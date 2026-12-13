// Pure: turns a list of colored rectangles into pixels, the way a canvas fills them: edges that land inside a device
// pixel blend by how much of it they cover, and see-through colors blend over what's under them. The Office view draws
// its art through this, so hundreds of rectangles reach the canvas as one picture (officeView/piecePainter).

// Where room pixels land in device pixels.
export interface RoomView {
  scale: number;
  x: number;
  y: number;
}

// Whole device pixels.
export interface PixelBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

const FIELDS = 6;
// An edge this close to a whole device pixel is on it; the rest is rounding in the zoom.
const EDGE_SLACK = 1 / 1024;

// Rectangles in room pixels, back to front, each with a packed color (packColor) and an opacity.
export class RectList {
  private values = new Float64Array(FIELDS * 16);
  count = 0;

  clear(): void {
    this.count = 0;
  }

  add(x: number, y: number, width: number, height: number, color: number, alpha: number): void {
    const at = this.count * FIELDS;
    if (at === this.values.length) {
      const grown = new Float64Array(this.values.length * 2);
      grown.set(this.values);
      this.values = grown;
    }
    this.values[at] = x;
    this.values[at + 1] = y;
    this.values[at + 2] = width;
    this.values[at + 3] = height;
    this.values[at + 4] = color;
    this.values[at + 5] = alpha;
    this.count += 1;
  }

  equals(other: RectList): boolean {
    if (this.count !== other.count) {
      return false;
    }
    for (let at = 0; at < this.count * FIELDS; at++) {
      if (this.values[at] !== other.values[at]) {
        return false;
      }
    }
    return true;
  }

  // The device pixels the list touches inside the limits, or undefined when there are none.
  bounds(view: RoomView, limits: PixelBounds): PixelBounds | undefined {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (let at = 0; at < this.count * FIELDS; at += FIELDS) {
      left = Math.min(left, this.values[at]);
      top = Math.min(top, this.values[at + 1]);
      right = Math.max(right, this.values[at] + this.values[at + 2]);
      bottom = Math.max(bottom, this.values[at + 1] + this.values[at + 3]);
    }
    const leftEdge = Math.max(limits.left, Math.floor(deviceEdge(left, view.scale, view.x)));
    const topEdge = Math.max(limits.top, Math.floor(deviceEdge(top, view.scale, view.y)));
    const width = Math.min(limits.left + limits.width, Math.ceil(deviceEdge(right, view.scale, view.x))) - leftEdge;
    const height = Math.min(limits.top + limits.height, Math.ceil(deviceEdge(bottom, view.scale, view.y))) - topEdge;
    return width > 0 && height > 0 ? { left: leftEdge, top: topEdge, width, height } : undefined;
  }

  // Draws the list into RGBA bytes (rows of `stride` pixels, the bounds' corner first), clearing that part first.
  paint(view: RoomView, bounds: PixelBounds, bytes: Uint8ClampedArray, stride: number): void {
    const words = new Uint32Array(bytes.buffer);
    for (let row = 0; row < bounds.height; row++) {
      words.fill(0, row * stride, row * stride + bounds.width);
    }
    for (let at = 0; at < this.count * FIELDS; at += FIELDS) {
      const x = this.values[at];
      const y = this.values[at + 1];
      const left = Math.max(0, deviceEdge(x, view.scale, view.x) - bounds.left);
      const top = Math.max(0, deviceEdge(y, view.scale, view.y) - bounds.top);
      const right = Math.min(bounds.width, deviceEdge(x + this.values[at + 2], view.scale, view.x) - bounds.left);
      const bottom = Math.min(bounds.height, deviceEdge(y + this.values[at + 3], view.scale, view.y) - bounds.top);
      fillRect(bytes, words, stride, left, top, right, bottom, this.values[at + 4], this.values[at + 5]);
    }
  }
}

function deviceEdge(roomPixels: number, scale: number, offset: number): number {
  const edge = roomPixels * scale + offset;
  const whole = Math.round(edge);
  return Math.abs(edge - whole) < EDGE_SLACK ? whole : edge;
}

function fillRect(
  bytes: Uint8ClampedArray, words: Uint32Array, stride: number, left: number, top: number, right: number, bottom: number, color: number, alpha: number,
): void {
  if (right <= left || bottom <= top) {
    return;
  }
  const opacity = alpha * ((color & 255) / 255);
  const firstColumn = Math.floor(left);
  const lastColumn = Math.ceil(right) - 1;
  // The whole pixels between the edges; the edge columns may be covered only in part.
  const wholeFrom = Math.ceil(left);
  const wholeTo = Math.floor(right);
  const solid = littleEndian(color);
  for (let row = Math.floor(top); row < bottom; row++) {
    const rowOpacity = opacity * (Math.min(row + 1, bottom) - Math.max(row, top));
    const start = row * stride;
    if (firstColumn < wholeFrom) {
      blend(bytes, start + firstColumn, color, rowOpacity * (Math.min(wholeFrom, right) - left));
    }
    if (rowOpacity >= 1) {
      for (let column = wholeFrom; column < wholeTo; column++) {
        words[start + column] = solid;
      }
    } else {
      for (let column = wholeFrom; column < wholeTo; column++) {
        blend(bytes, start + column, color, rowOpacity);
      }
    }
    if (lastColumn >= wholeTo && lastColumn >= wholeFrom) {
      blend(bytes, start + lastColumn, color, rowOpacity * (right - lastColumn));
    }
  }
}

// One pixel of color over what's there. The bytes hold straight (not premultiplied) color, as image data does.
function blend(bytes: Uint8ClampedArray, pixel: number, color: number, opacity: number): void {
  if (opacity <= 0) {
    return;
  }
  const at = pixel * 4;
  const under = (bytes[at + 3] / 255) * (1 - opacity);
  const total = opacity + under;
  const share = opacity / total;
  bytes[at] = bytes[at] + (((color >>> 24) & 255) - bytes[at]) * share;
  bytes[at + 1] = bytes[at + 1] + (((color >>> 16) & 255) - bytes[at + 1]) * share;
  bytes[at + 2] = bytes[at + 2] + (((color >>> 8) & 255) - bytes[at + 2]) * share;
  bytes[at + 3] = total * 255;
}

// A solid pixel as image data's bytes read as one number: red first in memory.
function littleEndian(color: number): number {
  return (0xff000000 | (((color >>> 8) & 255) << 16) | (((color >>> 16) & 255) << 8) | ((color >>> 24) & 255)) >>> 0;
}

// #rgb, #rrggbb, #rrggbbaa, rgb(), or rgba() as one number, red in the high byte and opacity in the low one. Undefined
// for any other way to write a color.
export function packColor(text: string): number | undefined {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text)?.[1];
  if (hex !== undefined) {
    const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
    return parseInt(full.padEnd(8, "f"), 16);
  }
  const channels = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(text);
  if (channels === null) {
    return undefined;
  }
  const [red, green, blue] = channels.slice(1, 4).map((channel) => Math.min(255, Math.round(Number(channel))));
  const opacity = Math.min(255, Math.round(Number(channels[4] ?? 1) * 255));
  return ((red << 24) | (green << 16) | (blue << 8) | opacity) >>> 0;
}
