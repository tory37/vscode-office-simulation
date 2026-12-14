// The lists the docs site shows, taken from the code so the site can't drift from it. scripts/site.mjs bundles this
// into docs/siteData.js as the global OFFICE_SITE.
import { applyClaudeEvent, mainGuyFor, workersFor } from "../claudeActivity";
import { HOOK_COMMAND, HOOK_EVENTS, withOfficeHooks } from "../claudeHooks";
import { ACTIVITIES, ACTIVITY_KINDS } from "../officeActivities";
import { BUBBLE_LOOKS, CHATTER_LABELS, CHATTER_STYLES, TALK_FREQUENCIES } from "../officeChatter";
import { OFFICE_SCENES, OUTDOOR_SCENES } from "../officeLayout";
import { PERFORMANCE_KINDS, PERFORMANCES } from "../officePerformances";
import { INVASION_KINDS, INVASIONS } from "../officeInvasions";
import { GATHERING_KINDS, GATHERINGS } from "../officeGatherings";
import { HERO_EVENT_KINDS, HERO_EVENTS } from "../officeHeroics";
import { BRAWL_FREQUENCIES, HERO_POWERS } from "../officeBrawls";
import { VISITOR_KINDS } from "../officeVisitors";
import { sceneClimate, WEATHER, WEATHER_KINDS } from "../officeWeather";
import { DEFAULT_YOUR_LOOK } from "../pixelGuy";
import { RACES } from "../pixelRaces";
import { HERO_PIECE_LABELS, HERO_PIECES, HERO_TEAMS, HEROES, HeroId, pieceSources } from "../pixelHeroes";
import { assignHeroes, shuffleHeroes } from "../heroRoster";
import { EVENT_VARIANTS, SCENE_EVENT_KINDS } from "../sceneEventSchedule";

export const OFFICE_SITE = {
  scenes: OFFICE_SCENES.map((scene) => ({ ...scene, outdoor: OUTDOOR_SCENES.has(scene.id), climate: sceneClimate(scene.id) })),
  weathers: WEATHER_KINDS.map((id) => ({ id, label: WEATHER[id].label, description: WEATHER[id].description })),
  shows: PERFORMANCE_KINDS.map((id) => ({ id, label: PERFORMANCES[id].label })),
  events: [...SCENE_EVENT_KINDS],
  eventVariants: EVENT_VARIANTS,
  chatterStyles: CHATTER_STYLES.map((id) => ({ id, ...CHATTER_LABELS[id] })),
  bubbleLooks: [...BUBBLE_LOOKS],
  talkFrequencies: [...TALK_FREQUENCIES],
  visitorFrequencies: ["off", "rare", "normal", "often", "packed"],
  performanceFrequencies: ["off", "rare", "normal", "often"],
  invasions: INVASION_KINDS.map((id) => ({ id, label: INVASIONS[id].label })),
  invasionFrequencies: ["off", "rare", "normal", "often"],
  heroEvents: HERO_EVENT_KINDS.map((id) => ({ id, label: HERO_EVENTS[id].label, description: HERO_EVENTS[id].description })),
  heroEventFrequencies: ["off", "rare", "normal", "often"],
  brawlFrequencies: [...BRAWL_FREQUENCIES],
  gatherings: GATHERING_KINDS.map((id) => ({ id, label: GATHERINGS[id].label })),
  gatheringFrequencies: ["off", "rare", "normal", "often"],
  visitorKinds: [...VISITOR_KINDS],
  activities: ACTIVITY_KINDS.map((id) => ({ id, label: ACTIVITIES[id].label, play: ACTIVITIES[id].play })),
  activityLevels: ["off", "few", "some", "lots"],
  activitySwaps: ["never", "rare", "normal", "often"],
  races: RACES.map((race) => ({ id: race.id, label: race.label })),
  heroes: HEROES.map((hero) => ({ id: hero.id, label: hero.label, team: hero.team, power: HERO_POWERS[hero.id].move })),
  heroTeams: [...HERO_TEAMS],
  // The hero pieces the maker offers, and how many heroes each can come from (over his own clothes; the suit only over a costume).
  heroPieces: HERO_PIECES.map((id) => ({ id, label: HERO_PIECE_LABELS[id], heroes: pieceSources(id, id === "suit").length })),
  // All DC mode's dealing, as the extension does it: seeds in order (your guy first) to heroes.
  dealHeroes: (entries: { seed: string; hero?: HeroId }[], previous: Record<string, HeroId> = {}) =>
    Object.fromEntries([...assignHeroes(new Map(Object.entries(previous)), entries)].filter(([seed]) => entries.some((entry) => entry.seed === seed))),
  // The shield while All DC is on: a new deal, a hero a look wears held.
  shuffleHeroes: (entries: { seed: string; hero?: HeroId }[], previous: Record<string, HeroId> = {}) =>
    Object.fromEntries([...shuffleHeroes(new Map(Object.entries(previous)), entries, Math.random)].filter(([seed]) => entries.some((entry) => entry.seed === seed))),
  defaultLook: DEFAULT_YOUR_LOOK,
  // The Claude Code bridge's own logic, so the site's demo maps hook events exactly as the extension does.
  claude: { applyClaudeEvent, mainGuyFor, workersFor, hookEvents: [...HOOK_EVENTS], hookCommand: HOOK_COMMAND, exampleSettings: withOfficeHooks({}) },
};
