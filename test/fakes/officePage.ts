// Runs the Office view's real bundle without a browser: just enough page for it, a canvas that counts what's drawn on
// it, and a clock the test moves.

import * as esbuild from "esbuild";

const DRAWING_CALLS = ["fillRect", "strokeRect", "clearRect", "drawImage", "putImageData", "fillText", "strokeText", "fill", "stroke"] as const;
const OTHER_CALLS = ["save", "restore", "translate", "rotate", "setTransform", "beginPath", "closePath", "rect", "clip", "moveTo", "lineTo", "arc", "ellipse"] as const;

export class FakeCanvas {
  width = 300;
  height = 150;
  clientWidth = 0;
  clientHeight = 0;
  style = {};
  dataset = {};
  drawings = 0;
  // What was drawn with drawImage since the last clear, in order.
  images: FakeCanvas[] = [];
  private readonly context: Record<string, unknown>;

  constructor(page: FakeOfficePage) {
    this.context = {
      canvas: this,
      globalAlpha: 1,
      fillStyle: "#000000",
      createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
      createRadialGradient: () => ({ addColorStop: () => undefined }),
      measureText: (text: string) => ({ width: text.length * 4 }),
    };
    for (const call of OTHER_CALLS) {
      this.context[call] = () => undefined;
    }
    for (const call of DRAWING_CALLS) {
      this.context[call] = (image: FakeCanvas) => {
        page.canvasCalls += 1;
        this.drawings += 1;
        if (call === "clearRect") {
          this.images = [];
        } else if (call === "drawImage") {
          this.images.push(image);
        }
      };
    }
  }

  getContext(): unknown {
    return this.context;
  }

  addEventListener(): void {}
}

export async function buildOfficeView(): Promise<string> {
  const result = await esbuild.build({
    entryPoints: ["src/officeView/main.ts"],
    bundle: true, write: false, format: "iife", platform: "browser", target: "es2022", outdir: "out",
  });
  return result.outputFiles.find((file) => file.path.endsWith(".js"))?.text ?? "";
}

export class FakeOfficePage {
  canvasCalls = 0;
  readonly canvas = new FakeCanvas(this);
  readonly window: Record<string, unknown> = { devicePixelRatio: 1 };
  private readonly document: Record<string, unknown>;
  private readonly listeners = new Map<string, (event?: unknown) => void>();
  private readonly frames = new Map<number, (now: number) => void>();
  private readonly timers = new Map<number, () => void>();
  private resized: () => void = () => undefined;
  private handles = 0;
  private seconds = 0;

  constructor(bundle: string, startedAt: Date) {
    const element = () => ({ textContent: "", hidden: false, style: {}, dataset: {}, addEventListener: () => undefined });
    const elements: Record<string, unknown> = { office: this.canvas, status: element(), scene: element(), tooltip: element() };
    const listen = (name: string, listener: (event?: unknown) => void) => this.listeners.set(name, listener);
    this.document = {
      hidden: false, body: {}, documentElement: {},
      getElementById: (id: string) => elements[id],
      createElement: () => new FakeCanvas(this),
      addEventListener: listen,
    };
    const now = () => startedAt.getTime() + this.seconds * 1000;
    const RealDate = Date;
    class PageDate extends RealDate {
      constructor(time?: number) {
        super(time ?? now());
      }
      static now(): number {
        return now();
      }
    }
    let seed = 1;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
    const page: Record<string, unknown> = {
      window: this.window,
      document: this.document,
      navigator: {},
      Date: PageDate,
      Math: Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(Math), random: { value: random } }),
      acquireVsCodeApi: () => ({ postMessage: () => undefined }),
      getComputedStyle: () => ({ getPropertyValue: () => "" }),
      MutationObserver: class { observe(): void {} },
      ResizeObserver: this.resizeObserver(),
      requestAnimationFrame: (callback: (now: number) => void) => this.keep(this.frames, callback),
      cancelAnimationFrame: (handle: number) => this.frames.delete(handle),
    };
    Object.assign(this.window, {
      addEventListener: listen,
      setTimeout: (callback: () => void) => this.keep(this.timers, callback),
      clearTimeout: (handle: number) => this.timers.delete(handle),
    });
    new Function(...Object.keys(page), bundle)(...Object.values(page));
  }

  send(message: unknown): void {
    this.listeners.get("message")?.({ data: message });
  }

  resize(width: number, height: number): void {
    this.canvas.clientWidth = width;
    this.canvas.clientHeight = height;
    this.resized();
  }

  setHidden(hidden: boolean): void {
    this.document.hidden = hidden;
    this.listeners.get("visibilitychange")?.();
  }

  // Runs the timers due and the animation frames they ask for. Returns how many frames ran.
  frame(seconds = 1 / 30): number {
    this.seconds += seconds;
    for (const [handle, callback] of [...this.timers]) {
      this.timers.delete(handle);
      callback();
    }
    const due = [...this.frames];
    for (const [handle, callback] of due) {
      this.frames.delete(handle);
      callback(this.seconds * 1000);
    }
    return due.length;
  }

  play(seconds: number): void {
    for (let frame = 0; frame < seconds * 30; frame++) {
      this.frame();
    }
  }

  // Canvas calls per frame over this many seconds, to every canvas.
  callsPerFrame(seconds: number): number {
    const before = this.canvasCalls;
    this.play(seconds);
    return (this.canvasCalls - before) / (seconds * 30);
  }

  private keep<T>(waiting: Map<number, T>, callback: T): number {
    this.handles += 1;
    waiting.set(this.handles, callback);
    return this.handles;
  }

  private resizeObserver(): unknown {
    const onResize = (callback: () => void) => {
      this.resized = callback;
    };
    return class {
      constructor(callback: () => void) {
        onResize(callback);
      }
      observe(): void {}
    };
  }
}
