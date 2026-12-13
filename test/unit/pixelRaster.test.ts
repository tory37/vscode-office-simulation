import { describe, expect, it } from "vitest";
import { packColor, RectList, RoomView } from "../../src/pixelRaster";

const RED = packColor("#FF0000") as number;
const BLUE = packColor("#0000FF") as number;
const LIMITS = { left: 0, top: 0, width: 100, height: 100 };

function paint(rects: RectList, view: RoomView = { scale: 1, x: 0, y: 0 }) {
  const bounds = rects.bounds(view, LIMITS);
  if (bounds === undefined) {
    throw new Error("nothing to paint");
  }
  const bytes = new Uint8ClampedArray(bounds.width * bounds.height * 4).fill(99);
  rects.paint(view, bounds, bytes, bounds.width);
  return { bounds, pixel: (x: number, y: number) => [...bytes.slice((y * bounds.width + x) * 4, (y * bounds.width + x) * 4 + 4)] };
}

describe("RectList", () => {
  it("fills whole pixels solid and clears the rest", () => {
    const rects = new RectList();
    rects.add(2, 3, 1, 1, RED, 1);
    rects.add(3, 4, 1, 1, BLUE, 1);
    const { bounds, pixel } = paint(rects, { scale: 2, x: 1, y: 0 });
    expect(bounds).toEqual({ left: 5, top: 6, width: 4, height: 4 });
    expect([pixel(0, 0), pixel(1, 1), pixel(2, 2), pixel(3, 0)]).toEqual([[255, 0, 0, 255], [255, 0, 0, 255], [0, 0, 255, 255], [0, 0, 0, 0]]);
  });

  it("covers part of a pixel at a zoom between whole ones", () => {
    const rects = new RectList();
    rects.add(0, 0, 1, 1, RED, 1);
    const { bounds, pixel } = paint(rects, { scale: 1.5, x: 0, y: 0 });
    expect(bounds).toEqual({ left: 0, top: 0, width: 2, height: 2 });
    expect([pixel(0, 0)[3], pixel(1, 0)[3], pixel(1, 1)[3]]).toEqual([255, 128, 64]);
  });

  it("blends see-through colors over what's under them, in order", () => {
    const rects = new RectList();
    rects.add(0, 0, 1, 1, RED, 1);
    rects.add(0, 0, 1, 1, BLUE, 0.5);
    expect(paint(rects).pixel(0, 0)).toEqual([128, 0, 128, 255]);
  });

  it("keeps to the limits, and has no bounds outside them", () => {
    const rects = new RectList();
    rects.add(-10, 98, 20, 20, RED, 1);
    expect(rects.bounds({ scale: 1, x: 0, y: 0 }, LIMITS)).toEqual({ left: 0, top: 98, width: 10, height: 2 });
    expect(rects.bounds({ scale: 1, x: 0, y: 50 }, LIMITS)).toBeUndefined();
    expect(new RectList().bounds({ scale: 1, x: 0, y: 0 }, LIMITS)).toBeUndefined();
  });

  it("equals only the same rectangles in the same order", () => {
    const listOf = (...colors: number[]) => {
      const rects = new RectList();
      colors.forEach((color) => rects.add(0, 0, 1, 1, color, 1));
      return rects;
    };
    expect(listOf(RED, BLUE).equals(listOf(RED, BLUE))).toBe(true);
    expect(listOf(RED, BLUE).equals(listOf(BLUE, RED))).toBe(false);
    expect(listOf(RED).equals(listOf(RED, BLUE))).toBe(false);
  });
});

describe("packColor", () => {
  it("reads the ways the art and themes write colors", () => {
    expect(packColor("#F00")).toBe(0xff0000ff);
    expect(packColor("#12345678")).toBe(0x12345678);
    expect(packColor("rgb(1, 2, 3)")).toBe(0x010203ff);
    expect(packColor("rgba(255,255,255,0.5)")).toBe(0xffffff80);
    expect(packColor("rebeccapurple")).toBeUndefined();
  });
});
