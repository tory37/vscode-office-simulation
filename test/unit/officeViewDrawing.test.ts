import { beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_YOUR_LOOK } from "../../src/pixelGuy";
import { buildOfficeView, FakeCanvas, FakeOfficePage } from "../fakes/officePage";

const MOST_CALLS_PER_FRAME = 150;

const AGENTS = ["working", "working", "working", "idle", "idle", "asleep"].map((status, index) => ({
  id: `agent${index}`, seed: `seed-${index}`, status, title: `session ${index}`,
}));

function roomMessage(scene: string, extra: Record<string, unknown> = {}) {
  return {
    type: "office", scene, agents: AGENTS, you: DEFAULT_YOUR_LOOK, weather: "auto", visitors: "often", brawls: "often",
    activities: "lots", invasions: "off", heroEvents: "off", gatherings: "off", performances: "off", ...extra,
  };
}

let bundle = "";
beforeAll(async () => {
  bundle = await buildOfficeView();
});

function openRoom(scene: string, extra: Record<string, unknown> = {}, startedAt = new Date(2026, 5, 15, 13)): FakeOfficePage {
  const page = new FakeOfficePage(bundle, startedAt);
  page.resize(289, 205);
  page.send(roomMessage(scene, extra));
  page.play(2);
  return page;
}

// The floor is the first picture drawn each frame.
function floorOf(page: FakeOfficePage): FakeCanvas {
  return page.canvas.images[0];
}

describe("canvas calls per frame", () => {
  it.each([
    ["riverbed", {}], ["reef", {}], ["office", {}], ["forest", {}],
    ["riverbed", { weather: "storm" }], ["riverbed", { weather: "snow" }], ["riverbed", { weather: "blizzard" }],
    ["riverbed", { sky: "night" }], ["reef", { sky: "night" }],
  ])("stay low in the %s with %o", (scene, extra) => {
    expect(openRoom(scene, extra).callsPerFrame(8)).toBeLessThan(MOST_CALLS_PER_FRAME);
  });
});

describe("resizing the view", () => {
  it("draws the room again at once, so the cleared canvas never shows", () => {
    const page = openRoom("riverbed");
    page.canvas.images.length = 0;
    page.resize(420, 300);
    expect(page.canvas.images.length).toBeGreaterThan(0);
  });
});

describe("the floor", () => {
  it("is reused from frame to frame", () => {
    const page = openRoom("riverbed");
    const floor = floorOf(page);
    const drawings = floor.drawings;
    page.play(10);
    expect(floorOf(page)).toBe(floor);
    expect(floor.drawings).toBe(drawings);
  });

  it.each<[string, (page: FakeOfficePage) => void]>([
    ["the scene changes", (page) => page.send(roomMessage("reef"))],
    ["the view's size changes", (page) => page.resize(420, 300)],
    ["only the screen's pixel ratio changes", (page) => { page.window.devicePixelRatio = 2; page.resize(289, 205); }],
    ["the log's strip moves the room down", (page) => page.send(roomMessage("riverbed", { chatter: "log" }))],
  ])("is drawn again when %s", (_, change) => {
    const page = openRoom("riverbed");
    const floor = floorOf(page);
    const drawings = floor.drawings;
    change(page);
    page.play(2);
    expect(floorOf(page)).toBe(floor);
    expect(floor.drawings).toBe(drawings + 1);
  });
});

describe("the frame loop", () => {
  it("runs once a frame however often the view hides and shows", () => {
    const page = openRoom("office");
    for (let time = 0; time < 5; time++) {
      page.setHidden(true);
      page.setHidden(false);
    }
    expect([page.frame(), page.frame(), page.frame()]).toEqual([1, 1, 1]);
  });

  it("stops while the view is hidden", () => {
    const page = openRoom("office");
    page.setHidden(true);
    expect([page.frame(), page.frame()]).toEqual([0, 0]);
  });
});
