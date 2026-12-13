import { describe, expect, it } from "vitest";
import { Battery, followBattery, FramePacer } from "../../src/framePacing";

const REFRESH_MS = 1000 / 60;

// A 60 Hz screen: timers end on time, and a requested frame runs at the next refresh.
class FakeScreen {
  now = 0;
  // As Chromium does when nothing else on the page moves: the frame runs at once, with a time from the past.
  immediateFrames = false;
  requests = 0;
  private handles = 0;
  private readonly timers = new Map<number, { at: number; callback: () => void }>();
  private readonly frames = new Map<number, (now: number) => void>();

  readonly clock = {
    now: () => this.now,
    setTimer: (callback: () => void, milliseconds: number) => {
      this.timers.set(++this.handles, { at: this.now + milliseconds, callback });
      return this.handles;
    },
    clearTimer: (handle: number) => void this.timers.delete(handle),
    requestFrame: (callback: (now: number) => void) => {
      this.requests += 1;
      this.frames.set(++this.handles, callback);
      return this.handles;
    },
    cancelFrame: (handle: number) => void this.frames.delete(handle),
  };

  run(refreshes: number): void {
    for (let refresh = 0; refresh < refreshes; refresh++) {
      const refreshAt = this.now + REFRESH_MS;
      if (this.immediateFrames) {
        this.runImmediately(refreshAt);
        continue;
      }
      this.now = refreshAt;
      for (const [handle, timer] of [...this.timers]) {
        if (timer.at <= this.now) {
          this.timers.delete(handle);
          timer.callback();
        }
      }
      const due = [...this.frames];
      this.frames.clear();
      due.forEach(([, callback]) => callback(this.now));
    }
  }

  private runImmediately(end: number): void {
    for (;;) {
      const frames = [...this.frames];
      this.frames.clear();
      frames.forEach(([, callback]) => callback(this.now - 11));
      const next = [...this.timers].sort(([, first], [, second]) => first.at - second.at)[0];
      if (next === undefined || next[1].at > end) {
        break;
      }
      this.timers.delete(next[0]);
      this.now = Math.max(this.now, next[1].at);
      next[1].callback();
    }
    this.now = end;
  }
}

function startPacer() {
  const screen = new FakeScreen();
  const elapsed: (number | undefined)[] = [];
  const pacer = new FramePacer(screen.clock, (_now, seconds) => elapsed.push(seconds));
  pacer.start();
  return { screen, elapsed, pacer };
}

function fakeBattery(charging: boolean) {
  let listener: () => void = () => undefined;
  const battery: Battery = { charging, addEventListener: (_type, added) => { listener = added; } };
  return { battery, plug: (plugged: boolean) => { battery.charging = plugged; listener(); } };
}

describe("FramePacer", () => {
  it("draws 30 times a second, asking for no more animation frames than it draws", () => {
    const { screen, elapsed } = startPacer();
    screen.run(60);
    expect(elapsed).toHaveLength(30);
    expect(screen.requests).toBe(30);
    expect(elapsed[0]).toBeUndefined();
    expect(elapsed[1]).toBeCloseTo(1 / 30);
  });

  it("draws 15 times a second on battery", () => {
    const { screen, elapsed, pacer } = startPacer();
    pacer.setOnBattery(true);
    screen.run(60);
    expect(elapsed).toHaveLength(15);
    expect(elapsed[1]).toBeCloseTo(1 / 15);
  });

  it("keeps its rate when the browser runs a frame at once with an old time", () => {
    const { screen, elapsed, pacer } = startPacer();
    screen.immediateFrames = true;
    screen.run(120);
    expect(Math.abs(elapsed.length - 60)).toBeLessThanOrEqual(1);
    pacer.setOnBattery(true);
    screen.run(6);
    elapsed.length = 0;
    screen.run(120);
    expect(Math.abs(elapsed.length - 30)).toBeLessThanOrEqual(1);
  });

  it("keeps one loop when started again at any point in a frame", () => {
    for (const refreshes of [0, 1, 2]) {
      const { screen, elapsed, pacer } = startPacer();
      screen.run(refreshes);
      pacer.stop();
      pacer.start();
      pacer.start();
      elapsed.length = 0;
      screen.run(60);
      expect(elapsed).toHaveLength(30);
    }
  });

  it("draws nothing while stopped, and doesn't count that time when it starts again", () => {
    const { screen, elapsed, pacer } = startPacer();
    screen.run(10);
    pacer.stop();
    const drawn = elapsed.length;
    screen.run(600);
    expect(elapsed).toHaveLength(drawn);
    pacer.start();
    screen.run(1);
    expect(elapsed.at(-1)).toBeUndefined();
  });
});

describe("followBattery", () => {
  const framesPerSecond = ({ screen, elapsed }: ReturnType<typeof startPacer>) => {
    screen.run(4);
    elapsed.length = 0;
    screen.run(60);
    return elapsed.length;
  };

  it("slows down on battery and speeds back up when plugged in", async () => {
    const running = startPacer();
    const { battery, plug } = fakeBattery(false);
    await followBattery(running.pacer, async () => battery);
    expect(framesPerSecond(running)).toBe(15);
    plug(true);
    expect(framesPerSecond(running)).toBe(30);
    plug(false);
    expect(framesPerSecond(running)).toBe(15);
  });

  it("stays at the normal rate without a battery API, or when it refuses", async () => {
    const running = startPacer();
    await followBattery(running.pacer, undefined);
    await followBattery(running.pacer, () => Promise.reject(new Error("not allowed")));
    expect(framesPerSecond(running)).toBe(30);
  });
});
