// Pure: All DC mode's roster. Every guy in the room wears a different DC hero while there are heroes to go round:
// a seed's own pick (a hash), or the next one free after it. A guy keeps his hero for as long as he's around, and a
// guy whose look already has a hero (from the character maker) keeps that one and holds it.

import { hashSeed, PixelGuyLook } from "./pixelGuy";
import { HERO_IDS, HeroId } from "./pixelHeroes";
import { seedWithoutRace } from "./pixelRaces";

// Who the roster has kept besides the guys in the room: enough for a sidebar of portraits.
const KEPT = 400;

// A seed's hero: its own pick, or the next one after it that nobody holds; when all are held, its own pick.
export function preferredHero(seed: string, held: ReadonlySet<HeroId> = new Set()): HeroId {
  const start = hashSeed(`${seedWithoutRace(seed)}|hero`) % HERO_IDS.length;
  for (let offset = 0; offset < HERO_IDS.length; offset++) {
    const hero = HERO_IDS[(start + offset) % HERO_IDS.length];
    if (!held.has(hero)) {
      return hero;
    }
  }
  return HERO_IDS[start];
}

export interface RosterEntry {
  seed: string;
  // A hero the guy's own look already wears.
  hero?: HeroId;
}

// The heroes for the guys in the room, in order (your guy first), over who had which before. Fixed heroes are held
// first; then each guy keeps his last hero if nobody in the room has it, or gets a free one. Guys who left keep their
// heroes in the roster (for portraits), behind the room's.
export function assignHeroes(previous: ReadonlyMap<string, HeroId>, entries: readonly RosterEntry[]): Map<string, HeroId> {
  const result = new Map<string, HeroId>();
  const held = new Set<HeroId>();
  for (const entry of entries) {
    if (entry.hero !== undefined && !result.has(entry.seed)) {
      result.set(entry.seed, entry.hero);
      held.add(entry.hero);
    }
  }
  for (const { seed } of entries) {
    if (result.has(seed)) {
      continue;
    }
    const last = previous.get(seed);
    const hero = last !== undefined && !held.has(last) ? last : preferredHero(seed, held);
    result.set(seed, hero);
    held.add(hero);
  }
  for (const [seed, hero] of previous) {
    if (result.size >= KEPT) {
      break;
    }
    if (!result.has(seed)) {
      result.set(seed, hero);
    }
  }
  return result;
}

// A seed's hero in a roster, adding it when it's new (a portrait asked before the guy came in).
export function heroFromRoster(roster: Map<string, HeroId>, seed: string): HeroId {
  const known = roster.get(seed);
  if (known !== undefined) {
    return known;
  }
  const hero = preferredHero(seed, new Set(roster.values()));
  if (roster.size < KEPT) {
    roster.set(seed, hero);
  }
  return hero;
}

// A look in All DC mode: its own hero if it has one, else the one given.
export function suitedUp(look: PixelGuyLook, hero: HeroId | undefined): PixelGuyLook {
  return look.hero !== undefined || hero === undefined ? look : { ...look, hero };
}
