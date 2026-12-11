import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as vscode from "vscode";
import { createOfficeApi } from "../../src/api";
import { agentsFromHost, lineFromHost, youStatusFromHost } from "../../src/apiAgents";
import { OfficeDirector } from "../../src/officeDirector";
import { OfficePanelProvider } from "../../src/officePanel";
import { PERFORMANCE_KINDS } from "../../src/officePerformances";
import { HERO_EVENT_KINDS } from "../../src/officeHeroics";
import type { OfficeHeroEventKind, OfficeShowKind, OfficeSimulationApi, OfficeVisitorKind } from "../../src/officeSimulationApi";
import { VISITOR_KINDS } from "../../src/officeVisitors";
import { pixelGuyLook } from "../../src/pixelGuy";
import { RACES } from "../../src/pixelRaces";
import { guyFromContext, GuyLooks } from "../../src/guyLooks";
import { YourGuy } from "../../src/yourGuy";
import { fake, FakeWebviewView, Uri } from "../fakes/vscode";

function memento(): vscode.Memento {
  const values = new Map<string, unknown>();
  return {
    keys: () => [...values.keys()],
    get: <T>(key: string, fallback?: T) => (values.has(key) ? (values.get(key) as T) : fallback),
    update: async (key: string, value: unknown) => void values.set(key, value),
  } as vscode.Memento;
}

function guyAndLooks(office: OfficePanelProvider, state = memento()): [YourGuy, GuyLooks] {
  const yourGuy = new YourGuy(office, state);
  return [yourGuy, new GuyLooks(office, yourGuy, state)];
}

describe("agentsFromHost", () => {
  it("maps statuses, defaults the seed to the id, and takes the first highlighted guy", () => {
    const { agents, focusedId } = agentsFromHost([
      { id: "a", status: "busy", title: "Fix it" },
      { id: "b", status: "idle", seed: "bee", highlighted: true },
      { id: "c", status: "asleep", highlighted: true },
    ], true);
    expect(agents).toEqual([
      { id: "a", seed: "a", status: "working", title: "Fix it" },
      { id: "b", seed: "bee", status: "idle", title: "" },
      { id: "c", seed: "c", status: "asleep", title: "" },
    ]);
    expect(focusedId).toBe("b");
  });

  it("drops bad entries, duplicates, and the id reserved for your guy", () => {
    const { agents } = agentsFromHost([null, 3, { id: "" , status: "busy" }, { id: "a", status: "working" }, { id: "you", status: "busy" },
      { id: "b", status: "busy" }, { id: "b", status: "idle" }], true);
    expect(agents.map((agent) => agent.id)).toEqual(["b"]);
    expect(agentsFromHost("nope", true).agents).toEqual([]);
  });

  it("fills a partial custom look from the seed's look", () => {
    const { agents } = agentsFromHost([{ id: "a", status: "busy", look: { shirt: "#123456", hairStyle: "nope" } }], true);
    expect(agents[0].look).toEqual({ ...pixelGuyLook("a", true), shirt: "#123456" });
  });

  it("reads your guy's status and a line to say", () => {
    expect(youStatusFromHost("busy")).toBe("busy");
    expect(youStatusFromHost("away")).toBe("auto");
    expect(lineFromHost("  hello  ", 99)).toEqual({ text: "hello", seconds: 20 });
    expect(lineFromHost("x".repeat(200), undefined)?.text).toHaveLength(80);
    expect(lineFromHost("   ", 2)).toBeUndefined();
  });
});

describe("the API's types match the code", () => {
  it("lists every show and visitor kind", () => {
    const shows: Record<OfficeShowKind, true> = { guitarist: true, band: true, lunch: true, snacks: true, comedian: true, magician: true, dj: true };
    const visitors: Record<OfficeVisitorKind, true> = {
      manager: true, vp: true, ceo: true, hr: true, it: true, sales: true, marketing: true, facilities: true, accounting: true, intern: true,
      legal: true, qa: true, security: true, design: true, product: true,
    };
    expect(Object.keys(shows).sort()).toEqual([...PERFORMANCE_KINDS].sort());
    expect(Object.keys(visitors).sort()).toEqual(VISITOR_KINDS.map((kind) => kind.id).sort());
  });

  it("lists every superhero event", () => {
    const heroEvents: Record<OfficeHeroEventKind, true> = { batSignal: true, justiceLeague: true, teenTitans: true, lanternCorps: true, speedForce: true };
    expect(Object.keys(heroEvents).sort()).toEqual([...HERO_EVENT_KINDS].sort());
  });
});

describe("the API", () => {
  let office: OfficePanelProvider;
  let api: OfficeSimulationApi;
  let view: FakeWebviewView;

  beforeEach(() => {
    fake.reset();
    office = new OfficePanelProvider({ extensionUri: Uri.file("/ext") as unknown as vscode.Uri });
    api = createOfficeApi(office, new OfficeDirector(office), ...guyAndLooks(office));
    view = new FakeWebviewView();
    office.resolveWebviewView(view as unknown as vscode.WebviewView);
    view.send({ type: "ready" });
  });

  it("sends agents and your guy's status with the room's state", () => {
    api.setAgents([{ id: "a", status: "busy", highlighted: true }]);
    api.setMainGuy("idle");
    const state = view.last("office");
    expect(state?.agents).toEqual([{ id: "a", seed: "a", status: "working", title: "" }]);
    expect(state?.focusedId).toBe("a");
    expect(state?.youStatus).toBe("idle");
  });

  it("plays events, tints, shows, visitors, and lines", () => {
    api.playEvent("hack", 7);
    api.playEvent("boom" as never);
    api.setTint(3);
    api.playShow("band");
    api.playShow("opera" as never);
    api.sendVisitor("ceo");
    api.startInvasion("zombies");
    api.startInvasion("goblins" as never);
    api.startHeroEvent("batSignal");
    api.startHeroEvent("avengers" as never);
    api.startGathering("yoga");
    api.startGathering("rave" as never);
    api.say("a", "hi there", 2);
    api.say("a", "");
    const types = view.posted.map((message) => message.type);
    expect(view.posted.filter((message) => message.type === "sceneEvent")).toEqual([{ type: "sceneEvent", kind: "hack", variant: 7 }]);
    expect(view.last("tint")).toEqual({ type: "tint", index: 3, burst: true });
    expect(view.posted.filter((message) => message.type === "performance").map((message) => message.kind)).toEqual(["band", "random"]);
    expect(view.last("visitor")).toEqual({ type: "visitor", kind: "ceo" });
    expect(view.posted.filter((message) => message.type === "invasion").map((message) => message.kind)).toEqual(["zombies", "random"]);
    expect(view.posted.filter((message) => message.type === "heroEvent").map((message) => message.kind)).toEqual(["batSignal", "random"]);
    expect(view.posted.filter((message) => message.type === "gathering").map((message) => message.kind)).toEqual(["yoga", "random"]);
    expect(types.filter((type) => type === "say")).toHaveLength(1);
    expect(view.last("say")).toEqual({ type: "say", id: "a", text: "hi there", seconds: 2 });
  });

  it("stops its own events and tint once a host takes over", () => {
    vi.useFakeTimers();
    try {
      const own = new OfficePanelProvider({ extensionUri: Uri.file("/ext") as unknown as vscode.Uri });
      const hostApi = createOfficeApi(own, new OfficeDirector(own), ...guyAndLooks(own));
      const hosted = new FakeWebviewView();
      own.resolveWebviewView(hosted as unknown as vscode.WebviewView);
      hosted.send({ type: "ready" });
      vi.advanceTimersByTime(3 * 60_000);
      expect(hosted.posted.some((message) => message.type === "sceneEvent")).toBe(true);
      hostApi.takeOverEvents();
      const before = hosted.posted.length;
      vi.advanceTimersByTime(60 * 60_000);
      expect(hosted.posted.slice(before).filter((message) => message.type === "sceneEvent" || message.type === "tint")).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("plays a requested event in the Office until a host listens, then hands it to the host", () => {
    const own = new OfficePanelProvider({ extensionUri: Uri.file("/ext") as unknown as vscode.Uri });
    const director = new OfficeDirector(own);
    const hostApi = createOfficeApi(own, director, ...guyAndLooks(own));
    const room = new FakeWebviewView();
    own.resolveWebviewView(room as unknown as vscode.WebviewView);
    room.send({ type: "ready" });
    director.requestEvent("hack");
    expect(room.last("sceneEvent")).toMatchObject({ kind: "hack" });
    const asked: string[] = [];
    hostApi.onDidRequestEvent((kind) => asked.push(kind));
    hostApi.takeOverEvents();
    const before = room.posted.length;
    director.requestEvent("error");
    expect(asked).toEqual(["error"]);
    expect(room.posted.slice(before).filter((message) => message.type === "sceneEvent")).toEqual([]);
    director.dispose();
  });

  it("passes on invasions starting and ending", () => {
    const heard: string[] = [];
    api.onDidStartInvasion((kind) => heard.push(`start ${kind}`));
    api.onDidEndInvasion((kind) => heard.push(`end ${kind}`));
    view.send({ type: "invasionStart", kind: "vampires" });
    view.send({ type: "invasionEnd", kind: "vampires" });
    view.send({ type: "invasionStart", kind: "goblins" });
    expect(heard).toEqual(["start vampires", "end vampires"]);
  });

  it("passes on superhero events starting and ending", () => {
    const heard: string[] = [];
    api.onDidStartHeroEvent((kind) => heard.push(`start ${kind}`));
    api.onDidEndHeroEvent((kind) => heard.push(`end ${kind}`));
    view.send({ type: "heroEventStart", kind: "teenTitans" });
    view.send({ type: "heroEventEnd", kind: "teenTitans" });
    view.send({ type: "heroEventStart", kind: "avengers" });
    expect(heard).toEqual(["start teenTitans", "end teenTitans"]);
  });

  it("passes on gatherings starting and ending", () => {
    const heard: string[] = [];
    api.onDidStartGathering((kind) => heard.push(`start ${kind}`));
    api.onDidEndGathering((kind) => heard.push(`end ${kind}`));
    view.send({ type: "gatheringStart", kind: "karaoke" });
    view.send({ type: "gatheringEnd", kind: "karaoke" });
    view.send({ type: "gatheringStart", kind: "rave" });
    expect(heard).toEqual(["start karaoke", "end karaoke"]);
  });

  it("passes on clicks, shows, and finished events", () => {
    const heard: string[] = [];
    api.onDidClickAgent((id) => heard.push(`click ${id}`));
    api.onDidStartShow((kind) => heard.push(`start ${kind}`));
    api.onDidEndShow((kind) => heard.push(`end ${kind}`));
    api.onDidFinishEvent((kind) => heard.push(`event ${kind}`));
    view.send({ type: "click", id: "you" });
    view.send({ type: "showStart", kind: "dj" });
    view.send({ type: "showEnd", kind: "dj" });
    view.send({ type: "eventEnd", kind: "error" });
    view.send({ type: "showStart", kind: "opera" });
    expect(heard).toEqual(["click you", "start dj", "end dj", "event error"]);
  });

  it("hides its own view while a host's view is attached", () => {
    const opened: number[] = [];
    api.onDidOpenView(() => opened.push(1));
    const hosted = new FakeWebviewView();
    const attachment = api.attachView(hosted as unknown as vscode.WebviewView);
    hosted.send({ type: "ready" });
    expect(opened).toEqual([1]);
    expect(hosted.last("office")).toBeDefined();
    expect(fake.commands).toContainEqual({ command: "setContext", args: ["officeSim.hosted", true] });
    attachment.dispose();
    expect(fake.commands.at(-1)).toEqual({ command: "setContext", args: ["officeSim.hosted", false] });
  });

  it("opens the maker in a view and resolves to the saved look, filled from the start", async () => {
    const start = api.lookFromSeed("abc");
    const pending = api.editLook(start, "Dress him up");
    await Promise.resolve();
    const request = view.last("maker") as { requestId: string; title: string; look: unknown };
    expect(request.title).toBe("Dress him up");
    expect(request.look).toEqual(start);
    view.send({ type: "makerDone", requestId: "wrong", look: { shirt: "#000000" } });
    view.send({ type: "makerDone", requestId: request.requestId, look: { shirt: "#010203", hairStyle: "nope" } });
    expect(await pending).toEqual({ ...start, shirt: "#010203" });
  });

  it("resolves a cancelled maker, or one a new request replaced, to undefined", async () => {
    const first = api.editLook(api.lookFromSeed("a"));
    await Promise.resolve();
    const second = api.editLook(api.lookFromSeed("b"));
    expect(await first).toBeUndefined();
    await Promise.resolve();
    const request = view.last("maker") as { requestId: string };
    view.send({ type: "makerDone", requestId: request.requestId, look: null });
    expect(await second).toBeUndefined();
  });

  it("saves your guy from the maker when you click him", async () => {
    const changes: unknown[] = [];
    api.onDidChangeYourLook((look) => changes.push(look));
    view.send({ type: "click", id: "you" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const request = view.last("maker") as { requestId: string };
    view.send({ type: "makerDone", requestId: request.requestId, look: { race: "orc" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((fake.settings.get("officeSim.yourLook") as { race: string }).race).toBe("orc");
    expect(changes).toHaveLength(1);
  });

  it("draws portraits and races for hosts", () => {
    expect(api.races()).toHaveLength(RACES.length);
    expect(api.raceOfSeed(api.seedWithRace("abc", "orc"))).toBe("orc");
    expect(api.seedWithRace("abc", "not-a-race")).toBe("abc");
    const svg = api.portraitSvg(api.lookFromSeed("abc"), { color: "#ff0000", pulse: true });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("#ff0000");
  });

  it("deals every guy a different DC hero in All DC mode, and says when looks change", () => {
    let changes = 0;
    api.onDidChangeLooks(() => changes++);
    expect(api.allDC()).toBe(false);
    expect(api.heroOfSeed("a")).toBeUndefined();
    expect(api.lookFromSeed("a").hero).toBeUndefined();
    expect(view.last("office")).toMatchObject({ allDC: false, heroes: null });
    fake.setSetting("officeSim.allDC", true);
    expect(changes).toBeGreaterThan(0);
    api.setAgents([{ id: "a", status: "busy" }, { id: "b", status: "idle" }, { id: "c", status: "idle", look: { ...pixelGuyLook("c"), hero: "batman" } }]);
    const heroes = view.last("office")?.heroes as Record<string, string>;
    expect(Object.keys(heroes).sort()).toEqual(["a", "b", "c"]);
    expect(api.heroOfSeed("you")).toBeUndefined();
    expect(heroes.c).toBe("batman");
    expect(new Set(Object.values(heroes)).size).toBe(3);
    expect(api.lookFromSeed("a").hero).toBe(heroes.a);
    expect(api.heroOfSeed("b")).toBe(heroes.b);
    expect(api.heroes().map((hero) => hero.id)).toContain("wonderWoman");
    // A portrait asked for before its guy comes in keeps that hero once he does.
    const early = api.heroOfSeed("d");
    api.setAgents([{ id: "a", status: "busy" }, { id: "d", status: "idle" }]);
    expect((view.last("office")?.heroes as Record<string, string>).d).toBe(early);
    fake.setSetting("officeSim.allDC", false);
    expect(view.last("office")).toMatchObject({ allDC: false, heroes: null });
    expect(api.lookFromSeed("a").hero).toBeUndefined();
  });

  it("turns All DC on with the shield, then shuffles everyone but a guy whose look has a hero", () => {
    api.setAgents([{ id: "a", status: "busy" }, { id: "b", status: "idle" }, { id: "c", status: "idle", look: { ...pixelGuyLook("c"), hero: "batman" } }]);
    office.shuffleHeroes();
    expect(api.allDC()).toBe(true);
    const before = view.last("office")?.heroes as Record<string, string>;
    let changes = 0;
    api.onDidChangeLooks(() => changes++);
    office.shuffleHeroes(() => 0.5);
    const after = view.last("office")?.heroes as Record<string, string>;
    expect(changes).toBe(1);
    expect(after.c).toBe("batman");
    for (const seed of ["a", "b"]) {
      expect(after[seed]).not.toBe(before[seed]);
    }
    expect(after.you).toBeUndefined();
    expect(new Set(Object.values(after)).size).toBe(3);
    // The next update keeps the shuffled heroes.
    api.setMainGuy("busy");
    expect(view.last("office")?.heroes).toEqual(after);
    fake.setSetting("officeSim.allDC", false);
  });

  it("customizes a guy from his right-click: the Office keeps his look until a host listens, and resets it", async () => {
    const own = new OfficePanelProvider({ extensionUri: Uri.file("/ext") as unknown as vscode.Uri });
    const ownView = new FakeWebviewView();
    own.resolveWebviewView(ownView as unknown as vscode.WebviewView);
    ownView.send({ type: "ready" });
    const state = memento();
    const [yourGuy, looks] = guyAndLooks(own, state);
    const hostApi = createOfficeApi(own, new OfficeDirector(own), yourGuy, looks);
    hostApi.setAgents([{ id: "a", status: "idle", title: "Fix it" }]);
    const editing = looks.customize("a");
    await vi.waitFor(() => expect(ownView.last("maker")).toBeDefined());
    const maker = ownView.last("maker") as { requestId: string; title: string; look: { hero?: string } };
    expect(maker.title).toBe("Customize Fix it");
    ownView.send({ type: "makerDone", requestId: maker.requestId, look: { ...maker.look, hero: "flash" } });
    await editing;
    const agent = (ownView.last("office")?.agents as { id: string; look?: { hero?: string }; custom?: boolean }[])[0];
    expect(agent).toMatchObject({ id: "a", custom: true, look: { hero: "flash" } });
    expect(Object.keys(state.get<Record<string, unknown>>("officeSim.guyLooks") ?? {})).toEqual(["a"]);
    // Kept over the host's look, and across a restart.
    hostApi.setAgents([{ id: "a", status: "busy" }]);
    expect((ownView.last("office")?.agents as { look?: { hero?: string } }[])[0].look?.hero).toBe("flash");
    const again = new GuyLooks(own, yourGuy, state);
    expect(own.agentById("a")?.look?.hero).toBe("flash");
    await again.reset("a");
    expect((ownView.last("office")?.agents as { custom?: boolean }[])[0].custom).toBeUndefined();
    // Once the host listens, it gets the request instead.
    const asked: string[] = [];
    hostApi.onDidRequestCustomize((id) => asked.push(id));
    const posted = ownView.posted.length;
    await looks.customize("a");
    await looks.customize("nobody");
    expect(asked).toEqual(["a"]);
    expect(ownView.posted.slice(posted).some((message) => message.type === "maker")).toBe(false);
    expect(guyFromContext({ webview: "officeSim.office", officeGuy: "a" })).toBe("a");
    expect(guyFromContext(undefined)).toBeUndefined();
  });

  it("draws a hero's portrait and reads a hero in a look", () => {
    const plain = api.portraitSvg(api.lookFromSeed("abc"));
    const suited = api.portraitSvg({ ...api.lookFromSeed("abc"), hero: "flash" });
    expect(suited).not.toBe(plain);
    expect(suited).toContain("#D21F26");
    expect(api.portraitSvg({ ...api.lookFromSeed("abc"), hero: "not-a-hero" })).toBe(plain);
  });
});
