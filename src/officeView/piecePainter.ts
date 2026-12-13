// Draws the room in pieces. Each desk, prop, wall, or cloud of rain lists its rectangles, and the list goes to the
// canvas as one picture, drawn again only when the list changes. Every fillRect on the view's canvas is a message to
// the GPU process, so thousands a frame cost far more than working the pixels out here.

import { packColor, PixelBounds, RectList, RoomView } from "../pixelRaster";

interface Piece {
  image: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  rects: RectList;
  // What a still piece was last drawn from.
  source: string | undefined;
  viewNumber: number;
  bounds: PixelBounds | undefined;
  usedAt: number;
}

// Frames between sweeps for pieces nothing draws anymore.
const SWEEP_FRAMES = 300;
const MAX_COLORS = 4000;
// Room pixels painted past the canvas's edges, so the screen shake doesn't show an edge.
const SHAKE_MARGIN = 4;

export class PiecePainter {
  private readonly pieces = new Map<string, Piece>();
  private readonly colors = new Map<string, number>();
  private listed = new RectList();
  private isListing = false;
  private view: RoomView = { scale: 1, x: 0, y: 0 };
  private viewNumber = 0;
  private limits: PixelBounds = { left: 0, top: 0, width: 0, height: 0 };
  private frame = 0;
  private shiftX = 0;
  private clipLeft = -Infinity;
  private clipTop = -Infinity;
  private clipRight = Infinity;
  private clipBottom = Infinity;
  // The pixels of the piece being drawn; grows to the biggest one.
  private pixels: ImageData | undefined;

  constructor(private readonly context: CanvasRenderingContext2D) {}

  // Call once a frame, before drawing. A new zoom, place, or canvas size draws every piece again.
  beginFrame(view: RoomView): void {
    const { width, height } = this.context.canvas;
    const margin = Math.ceil(SHAKE_MARGIN * view.scale);
    const limits = { left: -margin, top: -margin, width: width + margin * 2, height: height + margin * 2 };
    if (view.scale !== this.view.scale || view.x !== this.view.x || view.y !== this.view.y || limits.width !== this.limits.width || limits.height !== this.limits.height) {
      this.view = { ...view };
      this.limits = limits;
      this.viewNumber += 1;
    }
    this.frame += 1;
    if (this.frame % SWEEP_FRAMES === 0) {
      for (const [key, piece] of this.pieces) {
        if (this.frame - piece.usedAt > SWEEP_FRAMES) {
          this.pieces.delete(key);
        }
      }
    }
  }

  // A rectangle in room pixels: listed inside a piece, straight to the canvas outside one.
  readonly rect = (x: number, y: number, width: number, height: number, color: string): void => {
    if (!this.isListing) {
      this.context.fillStyle = color;
      this.context.fillRect(x, y, width, height);
      return;
    }
    const left = Math.max(this.clipLeft, Math.min(x, x + width) + this.shiftX);
    const top = Math.max(this.clipTop, Math.min(y, y + height));
    const right = Math.min(this.clipRight, Math.max(x, x + width) + this.shiftX);
    const bottom = Math.min(this.clipBottom, Math.max(y, y + height));
    const alpha = this.context.globalAlpha;
    if (right > left && bottom > top && alpha > 0) {
      this.listed.add(left, top, right - left, bottom - top, this.colorNumber(color), alpha);
    }
  };

  // Draws what paint draws as one picture. paint may only use rect, clip, shift, and the canvas's globalAlpha: anything
  // else goes straight to the canvas, under the piece.
  piece(key: string, paint: () => void): void {
    if (this.isListing) {
      paint();
      return;
    }
    this.list(paint);
    const piece = this.pieceFor(key);
    if (piece.viewNumber !== this.viewNumber || !piece.rects.equals(this.listed)) {
      this.redraw(piece);
    }
    this.show(piece);
  }

  // A piece that only changes when source does: paint isn't even called until then.
  stillPiece(key: string, source: string, paint: () => void): void {
    const piece = this.pieceFor(key);
    if (piece.viewNumber !== this.viewNumber || piece.source !== source) {
      this.list(paint);
      this.redraw(piece);
      piece.source = source;
    }
    this.show(piece);
  }

  // Keeps what paint draws inside a box, in room pixels.
  readonly clip = (left: number, top: number, width: number, height: number, paint: () => void): void => {
    if (!this.isListing) {
      this.context.save();
      this.context.beginPath();
      this.context.rect(left, top, width, height);
      this.context.clip();
      paint();
      this.context.restore();
      return;
    }
    const outer = [this.clipLeft, this.clipTop, this.clipRight, this.clipBottom] as const;
    this.clipLeft = Math.max(this.clipLeft, left + this.shiftX);
    this.clipTop = Math.max(this.clipTop, top);
    this.clipRight = Math.min(this.clipRight, left + width + this.shiftX);
    this.clipBottom = Math.min(this.clipBottom, top + height);
    paint();
    [this.clipLeft, this.clipTop, this.clipRight, this.clipBottom] = outer;
  };

  // Moves what paint draws right by dx room pixels.
  shift(dx: number, paint: () => void): void {
    this.shiftX += dx;
    if (this.isListing) {
      paint();
    } else {
      this.context.save();
      this.context.translate(dx, 0);
      paint();
      this.context.restore();
    }
    this.shiftX -= dx;
  }

  // A canvas of pixel art this wide, from its colored pixels (for the guys' sprites).
  pixelImage(rows: readonly (readonly (string | null)[])[], width: number): HTMLCanvasElement {
    const image = document.createElement("canvas");
    image.width = width;
    image.height = rows.length;
    const context = image.getContext("2d") as CanvasRenderingContext2D;
    const art = new RectList();
    rows.forEach((row, y) => row.forEach((color, x) => {
      if (color !== null) {
        art.add(x, y, 1, 1, this.colorNumber(color), 1);
      }
    }));
    const pixels = context.createImageData(width, rows.length);
    art.paint({ scale: 1, x: 0, y: 0 }, { left: 0, top: 0, width, height: rows.length }, pixels.data, width);
    context.putImageData(pixels, 0, 0);
    return image;
  }

  private list(paint: () => void): void {
    this.listed.clear();
    this.isListing = true;
    try {
      paint();
    } finally {
      this.isListing = false;
    }
  }

  private pieceFor(key: string): Piece {
    let piece = this.pieces.get(key);
    if (piece === undefined) {
      const image = document.createElement("canvas");
      image.width = 1;
      image.height = 1;
      // Kept in ordinary memory: the pixels are worked out here, and drawing them takes one copy.
      const context = image.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
      piece = { image, context, rects: new RectList(), source: undefined, viewNumber: -1, bounds: undefined, usedAt: this.frame };
      this.pieces.set(key, piece);
    }
    piece.usedAt = this.frame;
    return piece;
  }

  private redraw(piece: Piece): void {
    [piece.rects, this.listed] = [this.listed, piece.rects];
    piece.viewNumber = this.viewNumber;
    piece.bounds = piece.rects.bounds(this.view, this.limits);
    if (piece.bounds === undefined) {
      return;
    }
    const { width, height } = piece.bounds;
    if (piece.image.width < width || piece.image.height < height) {
      piece.image.width = Math.max(piece.image.width, width);
      piece.image.height = Math.max(piece.image.height, height);
    }
    if (this.pixels === undefined || this.pixels.width < width || this.pixels.height < height) {
      this.pixels = this.context.createImageData(Math.max(this.pixels?.width ?? 0, width), Math.max(this.pixels?.height ?? 0, height));
    }
    piece.rects.paint(this.view, piece.bounds, this.pixels.data, this.pixels.width);
    piece.context.putImageData(this.pixels, 0, 0, 0, 0, width, height);
  }

  // The picture is already in device pixels, so it lands on them one to one.
  private show(piece: Piece): void {
    if (piece.bounds === undefined) {
      return;
    }
    const { left, top, width, height } = piece.bounds;
    const { scale, x, y } = this.view;
    this.context.drawImage(piece.image, 0, 0, width, height, (left - x) / scale - this.shiftX, (top - y) / scale, width / scale, height / scale);
  }

  private colorNumber(color: string): number {
    let packed = this.colors.get(color);
    if (packed === undefined) {
      packed = packColor(color) ?? this.canvasColor(color);
      if (this.colors.size > MAX_COLORS) {
        this.colors.clear();
      }
      this.colors.set(color, packed);
    }
    return packed;
  }

  // A theme color in any other form, as the canvas reads it.
  private canvasColor(color: string): number {
    this.context.fillStyle = color;
    return packColor(this.context.fillStyle) ?? 0;
  }
}
