import * as crypto from "crypto";
import * as fs from "fs";
import * as vscode from "vscode";
import { activityLevel, activitySwaps } from "./officeActivities";
import { BUBBLE_LOOKS, BUBBLE_SIZE, BubbleLook, bubbleLook, bubbleSize, CHATTER_LABELS, CHATTER_STYLES, chatterStyle, TALK_FREQUENCIES, TalkFrequency, talkFrequency } from "./officeChatter";
import { OFFICE_SCENES, officeSceneId } from "./officeLayout";
import type { AgentInput, YouStatus } from "./officeSim";
import { SCENE_EVENT_KINDS, SceneEventKind } from "./sceneEventSchedule";
import { isPerformanceKind, PERFORMANCE_KINDS, PERFORMANCES, performanceFrequency, PerformanceKindId } from "./officePerformances";
import { visitorFrequency } from "./officeVisitors";
import { INVASION_KINDS, INVASIONS, invasionFrequency, InvasionKindId, isInvasionKind } from "./officeInvasions";
import { GATHERING_KINDS, GATHERINGS, gatheringFrequency, GatheringKindId, isGatheringKind } from "./officeGatherings";
import { gatheringDescription, invasionDescription, showDescription } from "./officeTriggers";
import { HERO_EVENT_KINDS, HERO_EVENTS, heroEventFrequency, HeroEventKindId, isHeroEventKind } from "./officeHeroics";
import { brawlFrequency } from "./officeBrawls";
import { SkyOverride, skyNow, skyToggle } from "./officeDaylight";
import { PixelGuyLook, readLook, yourLook } from "./pixelGuy";
import { WEATHER, WEATHER_KINDS, WeatherSetting, weatherSetting } from "./officeWeather";
import { assignHeroes, heroFromRoster, shuffleHeroes } from "./heroRoster";
import { heroPowers, HeroId } from "./pixelHeroes";

export const OFFICE_PANEL_VIEW_ID = "officeSim.office";
// True while another extension hosts the Office in its own view; the Office's own view hides.
const HOSTED_CONTEXT = "officeSim.hosted";

// An agent as the webview takes it: a custom look, when there is one, replaces the look from the seed.
// `custom`: the look is one the Office keeps for him (GuyLooks), so his context menu offers a reset.
export type OfficeAgentInput = AgentInput & { look?: PixelGuyLook; custom?: boolean };
const SCENE_SETTING = "officeSim.scene";
const YOU_SETTING = "officeSim.you";
const YOUR_LOOK_SETTING = "officeSim.yourLook";
const CRITTERS_SETTING = "officeSim.critters";
const FLIERS_SETTING = "officeSim.fliers";
const RACES_SETTING = "officeSim.races";
const DAY_NIGHT_SETTING = "officeSim.dayNight";
export const WEATHER_SETTING = "officeSim.weather";
const VISITORS_SETTING = "officeSim.visitors";
const PERFORMANCES_SETTING = "officeSim.performances";
const INVASIONS_SETTING = "officeSim.invasions";
const GATHERINGS_SETTING = "officeSim.gatherings";
const HERO_EVENTS_SETTING = "officeSim.heroEvents";
const BRAWLS_SETTING = "officeSim.brawls";
export const QUIET_SETTING = "officeSim.quiet";
// How long the Night button's day or night lasts before the clock takes over again.
export const SKY_OVERRIDE_MS = 10 * 60_000;
const CHATTER_SETTING = "officeSim.chatter";
const TALK_SETTING = "officeSim.talk";
const ACTIVITIES_SETTING = "officeSim.activities";
const ACTIVITY_SWAPS_SETTING = "officeSim.activitySwaps";
const BUBBLE_LOOK_SETTING = "officeSim.bubbleLook";
const BUBBLE_SIZE_SETTING = "officeSim.bubbleSize";
// All DC mode: every guy in the room wears a DC hero.
export const ALL_DC_SETTING = "officeSim.allDC";

export function allDCOn(): boolean {
  return vscode.workspace.getConfiguration().get<boolean>(ALL_DC_SETTING, false) === true;
}

export interface OfficePanelDeps {
  extensionUri: vscode.Uri;
}

// The Office view: your guy at his station, plus a worker for each agent another extension sends in through the API.
// The simulation runs in the webview (src/officeView); this side sends it the settings and agents whenever they
// change, and passes on what happens there (a guy clicked).
export class OfficePanelProvider implements vscode.WebviewViewProvider, vscode.Disposable {
  private readonly webviews = new Set<vscode.Webview>();
  private readonly views = new Set<vscode.WebviewView>();
  // A show asked for before the view was open, played once it says it's ready.
  private pendingShow: { kind: PerformanceKindId | "random" } | undefined;
  // The same for an invasion.
  private pendingInvasion: { kind: InvasionKindId | "random" } | undefined;
  // And a superhero event.
  private pendingHeroEvent: { kind: HeroEventKindId | "random" } | undefined;
  // And a group gathering.
  private pendingGathering: { kind: GatheringKindId | "random" } | undefined;
  private readonly listeners: vscode.Disposable[];
  // Set once another extension sends agents or drives your guy through the API: the Claude Code bridge then leaves
  // them to it.
  hostOwnsAgents = false;
  hostOwnsMainGuy = false;
  private agents: OfficeAgentInput[] = [];
  private focusedId: string | undefined;
  private youStatus: YouStatus = "auto";
  // The Night button's sky, until the timer gives it back to the clock.
  private skyOverride: SkyOverride | undefined;
  private skyTimer: ReturnType<typeof setTimeout> | undefined;
  // Views other extensions host through attachView. While one is open, the Office's own view hides.
  private readonly hostedViews = new Set<vscode.WebviewView>();
  private readonly clickEmitter = new vscode.EventEmitter<string>();
  // A guy was clicked: his agent id, or "you".
  readonly onDidClickAgent = this.clickEmitter.event;
  private readonly showStartEmitter = new vscode.EventEmitter<PerformanceKindId>();
  readonly onDidStartShow = this.showStartEmitter.event;
  private readonly showEndEmitter = new vscode.EventEmitter<PerformanceKindId>();
  readonly onDidEndShow = this.showEndEmitter.event;
  private readonly invasionStartEmitter = new vscode.EventEmitter<InvasionKindId>();
  readonly onDidStartInvasion = this.invasionStartEmitter.event;
  private readonly invasionEndEmitter = new vscode.EventEmitter<InvasionKindId>();
  readonly onDidEndInvasion = this.invasionEndEmitter.event;
  private readonly heroEventStartEmitter = new vscode.EventEmitter<HeroEventKindId>();
  readonly onDidStartHeroEvent = this.heroEventStartEmitter.event;
  private readonly heroEventEndEmitter = new vscode.EventEmitter<HeroEventKindId>();
  readonly onDidEndHeroEvent = this.heroEventEndEmitter.event;
  private readonly gatheringStartEmitter = new vscode.EventEmitter<GatheringKindId>();
  readonly onDidStartGathering = this.gatheringStartEmitter.event;
  private readonly gatheringEndEmitter = new vscode.EventEmitter<GatheringKindId>();
  readonly onDidEndGathering = this.gatheringEndEmitter.event;
  private readonly eventEndEmitter = new vscode.EventEmitter<SceneEventKind>();
  readonly onDidFinishEvent = this.eventEndEmitter.event;
  // The character maker's open request: the webview it's in, the look it started from, and who's waiting.
  private makerRequest: { id: string; webview: vscode.Webview; initial: PixelGuyLook; resolve: (look: PixelGuyLook | undefined) => void } | undefined;
  // All DC mode's heroes by seed ("you" for your guy), kept while the mode is on so nobody changes costume.
  private heroes = new Map<string, HeroId>();
  // Set by the shield while All DC is on: the next deal is a shuffle with it.
  private shuffleRandom: (() => number) | undefined;
  private customLooks = new Map<string, PixelGuyLook>();
  private readonly looksEmitter = new vscode.EventEmitter<void>();
  // The looks seeds give changed: All DC went on or off, or a guy got his hero.
  readonly onDidChangeLooks = this.looksEmitter.event;
  private readonly readyEmitter = new vscode.EventEmitter<vscode.Webview>();
  // A webview started and has its first state.
  readonly onDidBecomeReady = this.readyEmitter.event;

  constructor(private readonly deps: OfficePanelDeps) {
    this.listeners = [
      vscode.workspace.onDidChangeConfiguration((change) => {
        if (change.affectsConfiguration(ALL_DC_SETTING)) {
          this.heroes.clear();
          this.looksEmitter.fire();
        }
        if ([ALL_DC_SETTING, SCENE_SETTING, YOU_SETTING, YOUR_LOOK_SETTING, CRITTERS_SETTING, FLIERS_SETTING, DAY_NIGHT_SETTING, WEATHER_SETTING, VISITORS_SETTING, PERFORMANCES_SETTING, INVASIONS_SETTING, HERO_EVENTS_SETTING, BRAWLS_SETTING, GATHERINGS_SETTING, QUIET_SETTING, CHATTER_SETTING, TALK_SETTING, BUBBLE_LOOK_SETTING, BUBBLE_SIZE_SETTING, RACES_SETTING, ACTIVITIES_SETTING, ACTIVITY_SWAPS_SETTING].some((setting) => change.affectsConfiguration(setting))) {
          this.postAll();
        }
      }),
    ];
  }

  // Draws the Office in a view another extension contributes.
  attachView(webviewView: vscode.WebviewView): vscode.Disposable {
    this.hostedViews.add(webviewView);
    this.updateHosted();
    this.resolveWebviewView(webviewView);
    const detach = () => {
      if (this.hostedViews.delete(webviewView)) {
        this.updateHosted();
      }
    };
    const disposeListener = webviewView.onDidDispose(detach);
    return new vscode.Disposable(() => {
      disposeListener.dispose();
      detach();
    });
  }

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    const webview = webviewView.webview;
    const distUri = vscode.Uri.joinPath(this.deps.extensionUri, "dist");
    webview.options = { enableScripts: true, localResourceRoots: [distUri] };
    const scriptUri = vscode.Uri.joinPath(distUri, "officeView.js");
    const styleUri = vscode.Uri.joinPath(distUri, "officeView.css");
    // Reinstalling the same version keeps the same URL, so the build time busts the webview's cached copy.
    const stamp = { query: `v=${scriptStamp(scriptUri)}` };
    webview.html = officeHtml(webview, webview.asWebviewUri(scriptUri).with(stamp), webview.asWebviewUri(styleUri).with(stamp));
    this.webviews.add(webview);
    this.views.add(webviewView);
    const messageListener = webview.onDidReceiveMessage((message: unknown) => this.handleMessage(webview, message));
    webviewView.onDidDispose(() => {
      if (this.makerRequest?.webview === webview) {
        this.finishMaker(undefined);
      }
      this.webviews.delete(webview);
      this.views.delete(webviewView);
      messageListener.dispose();
    });
  }

  // Puts on a show in the Office now, opening the view first if it isn't showing.
  playShow(kind: PerformanceKindId | "random"): void {
    const message = { type: "performance", kind };
    if (![...this.views].some((view) => view.visible)) {
      this.pendingShow = this.webviews.size === 0 ? { kind } : undefined;
      void vscode.commands.executeCommand(`${OFFICE_PANEL_VIEW_ID}.focus`);
    }
    this.webviews.forEach((webview) => void webview.postMessage(message));
  }

  // Ends whatever's playing in every open Office: a show, an invasion, a gathering, visitors, a scene event.
  stopEverything(): void {
    this.broadcast({ type: "stop" });
  }

  // The Night button: night while it's day (or day while it's night) for SKY_OVERRIDE_MS, or back to the clock if
  // it's on already. Returns the sky now, or undefined for the clock.
  toggleSky(now = new Date()): SkyOverride | undefined {
    clearTimeout(this.skyTimer);
    this.skyOverride = this.skyOverride === undefined ? skyToggle(skyNow(now)) : undefined;
    if (this.skyOverride !== undefined) {
      this.skyTimer = setTimeout(() => {
        this.skyOverride = undefined;
        this.postAll();
      }, SKY_OVERRIDE_MS);
    }
    this.postAll();
    return this.skyOverride;
  }

  // Starts an invasion in the Office now, opening the view first if it isn't showing. Nothing happens if one is on.
  playInvasion(kind: InvasionKindId | "random"): void {
    const message = { type: "invasion", kind };
    if (![...this.views].some((view) => view.visible)) {
      this.pendingInvasion = this.webviews.size === 0 ? { kind } : undefined;
      void vscode.commands.executeCommand(`${OFFICE_PANEL_VIEW_ID}.focus`);
    }
    this.webviews.forEach((webview) => void webview.postMessage(message));
  }

  // Starts a superhero event in the Office now: villains break in and the heroes come to the rescue. Opens the view
  // first if it isn't showing. Nothing happens if an invasion is on.
  playHeroEvent(kind: HeroEventKindId | "random"): void {
    const message = { type: "heroEvent", kind };
    if (![...this.views].some((view) => view.visible)) {
      this.pendingHeroEvent = this.webviews.size === 0 ? { kind } : undefined;
      void vscode.commands.executeCommand(`${OFFICE_PANEL_VIEW_ID}.focus`);
    }
    this.webviews.forEach((webview) => void webview.postMessage(message));
  }

  // Starts a group gathering in the Office now, opening the view first if it isn't showing. Nothing happens if one is
  // on, or nobody's free to come.
  playGathering(kind: GatheringKindId | "random"): void {
    const message = { type: "gathering", kind };
    if (![...this.views].some((view) => view.visible)) {
      this.pendingGathering = this.webviews.size === 0 ? { kind } : undefined;
      void vscode.commands.executeCommand(`${OFFICE_PANEL_VIEW_ID}.focus`);
    }
    this.webviews.forEach((webview) => void webview.postMessage(message));
  }

  // Opens the character maker over the Office on a look, showing the Office first if it's hidden, and resolves to the
  // saved look, or undefined when it's cancelled or the Office closes. A new request cancels one still open.
  async editLook(initial: PixelGuyLook, title: string): Promise<PixelGuyLook | undefined> {
    const view = await this.visibleView();
    if (view === undefined) {
      return undefined;
    }
    this.finishMaker(undefined);
    const id = crypto.randomBytes(8).toString("hex");
    return new Promise((resolve) => {
      this.makerRequest = { id, webview: view.webview, initial, resolve };
      void view.webview.postMessage({ type: "maker", requestId: id, look: initial, title });
    });
  }

  // A view the person can see: a host's, else the Office's own (opened and waited on when needed).
  private async visibleView(): Promise<vscode.WebviewView | undefined> {
    const views = [...this.hostedViews, ...this.views];
    const shown = views.find((view) => view.visible);
    if (shown !== undefined) {
      return shown;
    }
    const target = views[0];
    if (target !== undefined) {
      target.show(false);
      return target;
    }
    const ready = new Promise<vscode.WebviewView | undefined>((resolve) => {
      const timer = setTimeout(() => {
        listener.dispose();
        resolve(undefined);
      }, 15000);
      const listener = this.onDidBecomeReady((webview) => {
        clearTimeout(timer);
        listener.dispose();
        resolve([...this.views, ...this.hostedViews].find((view) => view.webview === webview));
      });
    });
    void vscode.commands.executeCommand(`${OFFICE_PANEL_VIEW_ID}.focus`);
    return ready;
  }

  private finishMaker(look: PixelGuyLook | undefined): void {
    const request = this.makerRequest;
    this.makerRequest = undefined;
    request?.resolve(look === undefined ? undefined : readLook(look, request.initial));
  }

  // Sends a message to every open Office.
  broadcast(message: unknown): void {
    this.webviews.forEach((webview) => void webview.postMessage(message));
  }

  // The workers in the room besides you, and whose guy wears the crown.
  setAgents(agents: readonly OfficeAgentInput[], focusedId?: string): void {
    this.agents = [...agents];
    this.focusedId = focusedId;
    this.postAll();
  }

  // An agent in the room by id, with the look the Office keeps for him over his own.
  agentById(id: string): OfficeAgentInput | undefined {
    return this.roomAgents().find((agent) => agent.id === id);
  }

  // The looks the Office keeps for agents (GuyLooks), by id, over the looks they come with.
  setCustomLooks(looks: ReadonlyMap<string, PixelGuyLook>): void {
    this.customLooks = new Map(looks);
    this.postAll();
  }

  private roomAgents(): OfficeAgentInput[] {
    return this.agents.map((agent) => {
      const look = this.customLooks.get(agent.id);
      return look === undefined ? agent : { ...agent, look, custom: true };
    });
  }

  // A seed's hero in All DC mode, or undefined while it's off or for your guy, who wears a hero only by his own look.
  // A seed not in the room yet gets one and keeps it.
  heroFor(seed: string): HeroId | undefined {
    return allDCOn() && seed !== "you" ? heroFromRoster(this.heroes, seed) : undefined;
  }

  // The shield: turns All DC mode on, or while it's on, deals everyone in the room a new hero (a hero picked in the
  // character maker stays).
  shuffleHeroes(random: () => number = Math.random): void {
    if (!allDCOn()) {
      void vscode.workspace.getConfiguration().update(ALL_DC_SETTING, true, vscode.ConfigurationTarget.Global);
      return;
    }
    this.shuffleRandom = random;
    this.postAll();
    if (this.shuffleRandom !== undefined) {
      // No view open to deal for: deal now, so the next one opens on the new heroes.
      this.roster(this.yourLookNow());
    }
  }

  // Deals the room's heroes to the agents in order. Your guy is dealt none; his own hero is only held, so no one else
  // wears it. Fires onDidChangeLooks when anyone's changed.
  private roster(you: PixelGuyLook | null): Record<string, HeroId> {
    const entries = [
      ...(you === null || heroPowers(you) === undefined ? [] : [{ seed: "you", hero: heroPowers(you) }]),
      ...this.roomAgents().map((agent) => ({ seed: agent.seed, hero: agent.look === undefined ? undefined : heroPowers(agent.look) })),
    ];
    const random = this.shuffleRandom;
    this.shuffleRandom = undefined;
    const next = random === undefined ? assignHeroes(this.heroes, entries) : shuffleHeroes(this.heroes, entries, random);
    const changed = entries.some((entry) => this.heroes.get(entry.seed) !== next.get(entry.seed));
    this.heroes = next;
    if (changed) {
      this.looksEmitter.fire();
    }
    return Object.fromEntries(entries.map((entry) => [entry.seed, next.get(entry.seed) as HeroId]));
  }

  setYouStatus(status: YouStatus): void {
    this.youStatus = status;
    this.postAll();
  }

  dispose(): void {
    clearTimeout(this.skyTimer);
    this.listeners.forEach((listener) => listener.dispose());
    [this.clickEmitter, this.looksEmitter, this.readyEmitter, this.showStartEmitter, this.showEndEmitter, this.invasionStartEmitter, this.invasionEndEmitter, this.heroEventStartEmitter, this.heroEventEndEmitter, this.gatheringStartEmitter, this.gatheringEndEmitter, this.eventEndEmitter].forEach((emitter) => emitter.dispose());
  }

  private handleMessage(webview: vscode.Webview, message: unknown): void {
    if (typeof message !== "object" || message === null) {
      return;
    }
    const { type, id, kind, requestId, look } = message as { type?: unknown; id?: unknown; kind?: unknown; requestId?: unknown; look?: unknown };
    if (type === "ready") {
      void webview.postMessage(this.message());
      if (this.pendingShow !== undefined) {
        void webview.postMessage({ type: "performance", kind: this.pendingShow.kind });
        this.pendingShow = undefined;
      }
      if (this.pendingInvasion !== undefined) {
        void webview.postMessage({ type: "invasion", kind: this.pendingInvasion.kind });
        this.pendingInvasion = undefined;
      }
      if (this.pendingHeroEvent !== undefined) {
        void webview.postMessage({ type: "heroEvent", kind: this.pendingHeroEvent.kind });
        this.pendingHeroEvent = undefined;
      }
      if (this.pendingGathering !== undefined) {
        void webview.postMessage({ type: "gathering", kind: this.pendingGathering.kind });
        this.pendingGathering = undefined;
      }
      this.readyEmitter.fire(webview);
    } else if (type === "makerDone" && requestId === this.makerRequest?.id) {
      this.finishMaker(look === null || typeof look !== "object" ? undefined : (look as PixelGuyLook));
    } else if (type === "click" && typeof id === "string") {
      this.clickEmitter.fire(id);
    } else if (type === "showStart" && isPerformanceKind(kind)) {
      this.showStartEmitter.fire(kind);
    } else if (type === "showEnd" && isPerformanceKind(kind)) {
      this.showEndEmitter.fire(kind);
    } else if (type === "invasionStart" && isInvasionKind(kind)) {
      this.invasionStartEmitter.fire(kind);
    } else if (type === "invasionEnd" && isInvasionKind(kind)) {
      this.invasionEndEmitter.fire(kind);
    } else if (type === "heroEventStart" && isHeroEventKind(kind)) {
      this.heroEventStartEmitter.fire(kind);
    } else if (type === "heroEventEnd" && isHeroEventKind(kind)) {
      this.heroEventEndEmitter.fire(kind);
    } else if (type === "gatheringStart" && isGatheringKind(kind)) {
      this.gatheringStartEmitter.fire(kind);
    } else if (type === "gatheringEnd" && isGatheringKind(kind)) {
      this.gatheringEndEmitter.fire(kind);
    } else if (type === "eventEnd" && SCENE_EVENT_KINDS.includes(kind as SceneEventKind)) {
      this.eventEndEmitter.fire(kind as SceneEventKind);
    }
  }

  private updateHosted(): void {
    void vscode.commands.executeCommand("setContext", HOSTED_CONTEXT, this.hostedViews.size > 0);
  }

  private postAll(): void {
    if (this.webviews.size === 0) {
      return;
    }
    const message = this.message();
    this.webviews.forEach((webview) => void webview.postMessage(message));
  }

  private message(): {
    type: "office";
    scene: string;
    agents: OfficeAgentInput[];
    you: PixelGuyLook | null;
    critters: boolean;
    fliers: boolean;
    dayNight: boolean;
    weather: WeatherSetting;
    visitors: string;
    performances: string;
    invasions: string;
    heroEvents: string;
    brawls: string;
    gatherings: string;
    quiet: boolean;
    sky: SkyOverride | null;
    chatter: string;
    talk: string;
    activities: string;
    activitySwaps: string;
    bubbleLook: string;
    bubbleSize: number;
    races: boolean;
    allDC: boolean;
    heroes: Record<string, HeroId> | null;
    focusedId: string | null;
    youStatus: YouStatus;
  } {
    const configuration = vscode.workspace.getConfiguration();
    const you = this.yourLookNow();
    return {
      type: "office",
      scene: currentScene(),
      agents: this.roomAgents(),
      you,
      critters: configuration.get<boolean>(CRITTERS_SETTING, true),
      fliers: configuration.get<boolean>(FLIERS_SETTING, true),
      dayNight: configuration.get<boolean>(DAY_NIGHT_SETTING, true),
      weather: weatherSetting(configuration.get<unknown>(WEATHER_SETTING)),
      visitors: visitorFrequency(configuration.get<unknown>(VISITORS_SETTING)),
      performances: performanceFrequency(configuration.get<unknown>(PERFORMANCES_SETTING)),
      invasions: invasionFrequency(configuration.get<unknown>(INVASIONS_SETTING)),
      heroEvents: heroEventFrequency(configuration.get<unknown>(HERO_EVENTS_SETTING)),
      brawls: brawlFrequency(configuration.get<unknown>(BRAWLS_SETTING)),
      gatherings: gatheringFrequency(configuration.get<unknown>(GATHERINGS_SETTING)),
      quiet: configuration.get<boolean>(QUIET_SETTING, false) === true,
      sky: this.skyOverride ?? null,
      chatter: chatterStyle(configuration.get<unknown>(CHATTER_SETTING)),
      talk: talkFrequency(configuration.get<unknown>(TALK_SETTING)),
      activities: activityLevel(configuration.get<unknown>(ACTIVITIES_SETTING)),
      activitySwaps: activitySwaps(configuration.get<unknown>(ACTIVITY_SWAPS_SETTING)),
      bubbleLook: bubbleLook(configuration.get<unknown>(BUBBLE_LOOK_SETTING)),
      bubbleSize: bubbleSize(configuration.get<unknown>(BUBBLE_SIZE_SETTING)),
      races: configuration.get<boolean>(RACES_SETTING, true),
      allDC: allDCOn(),
      heroes: allDCOn() ? this.roster(you) : null,
      focusedId: this.focusedId ?? null,
      youStatus: this.youStatus,
    };
  }

  // Your guy's look, or null with officeSim.you off.
  private yourLookNow(): PixelGuyLook | null {
    const configuration = vscode.workspace.getConfiguration();
    return configuration.get<boolean>(YOU_SETTING, true) ? yourLook(configuration.get<unknown>(YOUR_LOOK_SETTING)) : null;
  }
}

function scriptStamp(scriptUri: vscode.Uri): string {
  try {
    return String(Math.floor(fs.statSync(scriptUri.fsPath).mtimeMs));
  } catch {
    return String(Date.now());
  }
}

function currentScene(): string {
  return officeSceneId(vscode.workspace.getConfiguration().get<string>(SCENE_SETTING));
}

export function registerOfficeCommands(office: OfficePanelProvider): vscode.Disposable[] {
  return [
    // Takes a show kind as an argument (for a keybinding), or asks.
    vscode.commands.registerCommand("officeSim.playShow", async (kind?: unknown) => {
      if (isPerformanceKind(kind) || kind === "random") {
        office.playShow(kind);
        return;
      }
      const picked = await vscode.window.showQuickPick(
        [
          { label: "$(question) Surprise Me", id: "random" as const },
          ...PERFORMANCE_KINDS.map((id) => ({ label: PERFORMANCES[id].label, description: showDescription(id), id })),
        ],
        { placeHolder: "Which show?" },
      );
      if (picked !== undefined) {
        office.playShow(picked.id);
      }
    }),
    vscode.commands.registerCommand("officeSim.stop", () => office.stopEverything()),
    vscode.commands.registerCommand("officeSim.toggleNight", () => {
      const sky = office.toggleSky();
      void vscode.window.setStatusBarMessage(sky === undefined ? "Office: back to the clock" : `Office: ${sky} for ten minutes`, 3000);
    }),
    vscode.commands.registerCommand("officeSim.allDCOn", () => vscode.workspace.getConfiguration().update(ALL_DC_SETTING, true, vscode.ConfigurationTarget.Global)),
    vscode.commands.registerCommand("officeSim.shuffleHeroes", () => office.shuffleHeroes()),
    vscode.commands.registerCommand("officeSim.allDCOff", () => vscode.workspace.getConfiguration().update(ALL_DC_SETTING, false, vscode.ConfigurationTarget.Global)),
    vscode.commands.registerCommand("officeSim.quietOn", () => vscode.workspace.getConfiguration().update(QUIET_SETTING, true, vscode.ConfigurationTarget.Global)),
    vscode.commands.registerCommand("officeSim.quietOff", () => vscode.workspace.getConfiguration().update(QUIET_SETTING, false, vscode.ConfigurationTarget.Global)),
    vscode.commands.registerCommand("officeSim.openSettings", () => vscode.commands.executeCommand("workbench.action.openSettings", "officeSim")),
    // Takes an invasion kind as an argument (for a keybinding), or asks.
    vscode.commands.registerCommand("officeSim.startHeroEvent", async (kind?: unknown) => {
      if (isHeroEventKind(kind) || kind === "random") {
        office.playHeroEvent(kind);
        return;
      }
      const picked = await vscode.window.showQuickPick(
        [
          { label: "$(question) Surprise Me", id: "random" as const },
          ...HERO_EVENT_KINDS.map((id) => ({ label: HERO_EVENTS[id].label, description: HERO_EVENTS[id].description, id })),
        ],
        { placeHolder: "Which heroes?" },
      );
      if (picked !== undefined) {
        office.playHeroEvent(picked.id);
      }
    }),
    vscode.commands.registerCommand("officeSim.startInvasion", async (kind?: unknown) => {
      if (isInvasionKind(kind) || kind === "random") {
        office.playInvasion(kind);
        return;
      }
      const picked = await vscode.window.showQuickPick(
        [
          { label: "$(question) Surprise Me", id: "random" as const },
          ...INVASION_KINDS.map((id) => ({ label: INVASIONS[id].label, description: invasionDescription(id), id })),
        ],
        { placeHolder: "Which invasion?" },
      );
      if (picked !== undefined) {
        office.playInvasion(picked.id);
      }
    }),
    // Takes a gathering kind as an argument (for a keybinding), or asks.
    vscode.commands.registerCommand("officeSim.startGathering", async (kind?: unknown) => {
      if (isGatheringKind(kind) || kind === "random") {
        office.playGathering(kind);
        return;
      }
      const picked = await vscode.window.showQuickPick(
        [
          { label: "$(question) Surprise Me", id: "random" as const },
          ...GATHERING_KINDS.map((id) => ({ label: GATHERINGS[id].label, description: gatheringDescription(id), id })),
        ],
        { placeHolder: "Which gathering?" },
      );
      if (picked !== undefined) {
        office.playGathering(picked.id);
      }
    }),
    // Takes a style as an argument (for a keybinding), or asks for a style, a bubble look, or how often they talk.
    vscode.commands.registerCommand("officeSim.chatterStyle", async (style?: unknown) => {
      const configuration = vscode.workspace.getConfiguration();
      const given = CHATTER_STYLES.find((id) => id === style);
      if (given !== undefined) {
        await configuration.update(CHATTER_SETTING, given, vscode.ConfigurationTarget.Global);
        return;
      }
      const current = chatterStyle(configuration.get<unknown>(CHATTER_SETTING));
      const talk = talkFrequency(configuration.get<unknown>(TALK_SETTING));
      const look = bubbleLook(configuration.get<unknown>(BUBBLE_LOOK_SETTING));
      const size = bubbleSize(configuration.get<unknown>(BUBBLE_SIZE_SETTING));
      type Item = vscode.QuickPickItem & { style?: (typeof CHATTER_STYLES)[number]; talk?: TalkFrequency; look?: BubbleLook; size?: number };
      const items: Item[] = [
        { label: "Style", kind: vscode.QuickPickItemKind.Separator },
        ...CHATTER_STYLES.map((id) => ({
          label: id === current ? `$(check) ${CHATTER_LABELS[id].label}` : CHATTER_LABELS[id].label,
          description: CHATTER_LABELS[id].description,
          style: id,
        })),
        { label: "Bubbles", kind: vscode.QuickPickItemKind.Separator },
        ...BUBBLE_LOOKS.map((id) => ({
          label: id === look ? `$(check) ${BUBBLE_LOOK_LABELS[id].label}` : BUBBLE_LOOK_LABELS[id].label,
          description: BUBBLE_LOOK_LABELS[id].description,
          look: id,
        })),
        { label: "Bubble size", kind: vscode.QuickPickItemKind.Separator },
        ...BUBBLE_SIZE_STEPS.map((step) => ({
          label: step === size ? `$(check) Size: ${step}%` : `Size: ${step}%`,
          description: step === BUBBLE_SIZE.default ? "the usual" : step < BUBBLE_SIZE.default ? "smaller bubbles and text" : "bigger bubbles and text",
          size: step,
        })),
        ...(BUBBLE_SIZE_STEPS.includes(size) ? [] : [{ label: `$(check) Size: ${size}%`, description: "set in Settings", size }]),
        { label: "How often they talk", kind: vscode.QuickPickItemKind.Separator },
        ...TALK_FREQUENCIES.map((id) => ({
          label: id === talk ? `$(check) ${TALK_LABELS[id].label}` : TALK_LABELS[id].label,
          description: TALK_LABELS[id].description,
          talk: id,
        })),
      ];
      const picked = await vscode.window.showQuickPick(items, { placeHolder: "How the Office shows what the guys say, and how often they talk" });
      if (picked?.style !== undefined) {
        await configuration.update(CHATTER_SETTING, picked.style, vscode.ConfigurationTarget.Global);
      } else if (picked?.talk !== undefined) {
        await configuration.update(TALK_SETTING, picked.talk, vscode.ConfigurationTarget.Global);
      } else if (picked?.look !== undefined) {
        await configuration.update(BUBBLE_LOOK_SETTING, picked.look, vscode.ConfigurationTarget.Global);
      } else if (picked?.size !== undefined) {
        await configuration.update(BUBBLE_SIZE_SETTING, picked.size, vscode.ConfigurationTarget.Global);
      }
    }),
    // Takes a weather setting as an argument (for a keybinding: "auto", "off", or a kind), or asks.
    vscode.commands.registerCommand("officeSim.changeWeather", async (choice?: unknown) => {
      const configuration = vscode.workspace.getConfiguration();
      if (choice !== undefined && weatherSetting(choice) === choice) {
        await configuration.update(WEATHER_SETTING, choice, vscode.ConfigurationTarget.Global);
        return;
      }
      const current = weatherSetting(configuration.get<unknown>(WEATHER_SETTING));
      const check = (id: WeatherSetting, label: string) => (id === current ? `$(check) ${label}` : label);
      type Item = vscode.QuickPickItem & { id?: WeatherSetting };
      const items: Item[] = [
        { label: check("auto", "Forecast"), description: "changes on its own through the day, by the scene and the season", id: "auto" },
        { label: check("off", "Off"), description: "fair skies (the snowfield still snows)", id: "off" },
        { label: "Keep one", kind: vscode.QuickPickItemKind.Separator },
        ...WEATHER_KINDS.map((id) => ({ label: check(id, WEATHER[id].label), description: WEATHER[id].description, id })),
      ];
      const picked = await vscode.window.showQuickPick(items, { placeHolder: "The Office's weather" });
      if (picked?.id !== undefined) {
        await configuration.update(WEATHER_SETTING, picked.id, vscode.ConfigurationTarget.Global);
      }
    }),
    vscode.commands.registerCommand("officeSim.switchScene", async () => {
      const current = currentScene();
      const picked = await vscode.window.showQuickPick(
        OFFICE_SCENES.map((scene) => ({ label: scene.id === current ? `$(check) ${scene.label}` : scene.label, id: scene.id })),
        { placeHolder: "Office scene" },
      );
      if (picked !== undefined) {
        await vscode.workspace.getConfiguration().update(SCENE_SETTING, picked.id, vscode.ConfigurationTarget.Global);
      }
    }),
  ];
}

// The sizes the Chatter menu offers; Settings takes any from 50 to 150 in steps of 5.
const BUBBLE_SIZE_STEPS: readonly number[] = [50, 60, 70, 80, 90, 100, 115, 130, 150];

const BUBBLE_LOOK_LABELS: Record<BubbleLook, { label: string; description: string }> = {
  solid: { label: "Bubbles: Solid", description: "opaque bubbles" },
  soft: { label: "Bubbles: Soft", description: "the room shows through a little, solid when you hover" },
  faint: { label: "Bubbles: Faint", description: "smaller text, the room shows through more, solid when you hover" },
};

const TALK_LABELS: Record<TalkFrequency, { label: string; description: string }> = {
  off: { label: "Talk: Off", description: "no chats or mutters on their own" },
  rare: { label: "Talk: Rare", description: "now and then" },
  normal: { label: "Talk: Normal", description: "the usual" },
  often: { label: "Talk: Often", description: "a chatty room" },
};

function officeHtml(webview: vscode.Webview, scriptUri: vscode.Uri, styleUri: vscode.Uri): string {
  const nonce = crypto.randomBytes(16).toString("base64");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}' ${webview.cspSource}; script-src 'nonce-${nonce}' ${webview.cspSource};">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Office</title>
<link rel="stylesheet" href="${styleUri.toString()}">
<style nonce="${nonce}">
  html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; background: var(--vscode-sideBar-background); }
  canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; }
  .readout {
    position: absolute;
    font-family: var(--vscode-editor-font-family, monospace);
    font-size: 10px;
    line-height: 14px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--vscode-descriptionForeground);
    pointer-events: none;
    white-space: pre;
    text-shadow: 0 0 3px var(--vscode-sideBar-background);
  }
  .top { top: 4px; } .bottom { bottom: 4px; } .left { left: 8px; } .right { right: 8px; text-align: right; }
  .live { color: var(--vscode-textLink-foreground); }
  #tooltip { text-transform: none; letter-spacing: 0; max-width: calc(100% - 16px); overflow: hidden; text-overflow: ellipsis; }
</style>
</head>
<body>
<canvas id="office"></canvas>
<div class="readout top right"><span class="live" id="scene">office</span> // <span id="status">quiet</span></div>
<div class="readout bottom left" id="tooltip" hidden></div>
<script nonce="${nonce}" src="${scriptUri.toString()}"></script>
</body>
</html>`;
}
