// Pure: when the Office view draws its next frame. It draws about 30 times a second, 15 on battery. Between frames it
// waits on a timer, then asks for one animation frame: asking for every animation frame and skipping some would keep
// the browser busy at the screen's full rate.

export const FRAME_MS = 1000 / 30;
export const BATTERY_FRAME_MS = 1000 / 15;
// The timer ends this much early, so the animation frame after it is the one that's due and not the next.
const TIMER_LEAD_MS = 6;

// The browser's clockwork, passed in so tests can drive it.
export interface FrameClock {
  now(): number;
  setTimer(callback: () => void, milliseconds: number): number;
  clearTimer(handle: number): void;
  requestFrame(callback: (now: number) => void): number;
  cancelFrame(handle: number): void;
}

export class FramePacer {
  private timer: number | undefined;
  private request: number | undefined;
  private lastFrameAt: number | undefined;
  private nextFrameAt = 0;
  private frameMs = FRAME_MS;

  // draw gets the time in seconds, and the seconds since the last frame (undefined on the first one after a start).
  constructor(private readonly clock: FrameClock, private readonly draw: (now: number, elapsed: number | undefined) => void) {}

  // Starting again while it runs replaces the frame that was coming, so there's only ever one loop.
  start(): void {
    this.stop();
    this.requestFrame();
  }

  stop(): void {
    if (this.timer !== undefined) {
      this.clock.clearTimer(this.timer);
    }
    if (this.request !== undefined) {
      this.clock.cancelFrame(this.request);
    }
    this.timer = undefined;
    this.request = undefined;
    this.lastFrameAt = undefined;
    this.nextFrameAt = 0;
  }

  setOnBattery(onBattery: boolean): void {
    this.frameMs = onBattery ? BATTERY_FRAME_MS : FRAME_MS;
  }

  private requestFrame(): void {
    this.request = this.clock.requestFrame((now) => {
      this.request = undefined;
      // Paced by the clock, not by the frame's time: a frame asked for from a timer can run at once.
      const clockNow = this.clock.now();
      this.nextFrameAt = Math.max(this.nextFrameAt, clockNow) + this.frameMs;
      // The next frame is set first, so an error in one frame doesn't stop the loop.
      this.timer = this.clock.setTimer(() => {
        this.timer = undefined;
        this.requestFrame();
      }, Math.max(0, this.nextFrameAt - clockNow - TIMER_LEAD_MS));
      const seconds = now / 1000;
      const elapsed = this.lastFrameAt === undefined ? undefined : seconds - this.lastFrameAt;
      this.lastFrameAt = seconds;
      this.draw(seconds, elapsed);
    });
  }
}

// What navigator.getBattery resolves to, as much of it as this needs.
export interface Battery {
  charging: boolean;
  addEventListener(type: "chargingchange", listener: () => void): void;
}

// Tells the pacer when the machine goes on or off battery. Stays at the normal rate where the browser won't say.
export async function followBattery(pacer: FramePacer, getBattery: (() => Promise<Battery>) | undefined): Promise<void> {
  try {
    const battery = await getBattery?.();
    if (battery === undefined) {
      return;
    }
    const update = () => pacer.setOnBattery(!battery.charging);
    battery.addEventListener("chargingchange", update);
    update();
  } catch {
    // No battery to ask about.
  }
}
