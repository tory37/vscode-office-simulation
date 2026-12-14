// Pure: what the character maker offers for a look. A race narrows the choices (no cap over horns, no beard on a
// beak), and its own skins, hair, and eyes come first in the swatches.

import { Accessory, HairStyle, LOOK_PALETTES, lookWithRace, PixelGuyLook, pixelGuyLook } from "./pixelGuy";
import { RACES, raceSpec, RaceId } from "./pixelRaces";
import {
  HERO_PIECE_LABELS, HERO_PIECES, HERO_TEAMS, HEROES, HeroId, HeroKit, HeroPiece, heroSpec, HeroSpec, HeroTeam, KIT_COLOR_LABELS, KitColor, kitColor,
  lookHero, PIECE_COLOR_KEYS, pieceColors, pieceSources,
} from "./pixelHeroes";

export const EYE_COLORS = ["#1A1A2E", "#3D8BFD", "#4CAF50", "#8D5524", "#7E57C2", "#E53935", "#F2C94C", "#9E9E9E"];
export const MARK_COLORS = ["#FFFFFF", "#1A1A22", "#E8B931", "#C0392B", "#2E86AB", "#4CB944", "#7950F2", "#F06595"];
const BEARD_COLORS = ["#2C1B12", "#5A3825", "#A0522D", "#D9772B", "#D9A441", "#B8B8B8", "#2E2E2E"];

export const HAIR_STYLE_LABELS: Record<HairStyle, string> = {
  short: "Short", long: "Long", spiky: "Spiky", bob: "Bob", bald: "Bald", mohawk: "Mohawk", bun: "Bun", curly: "Curly", ponytail: "Ponytail",
};

export const ACCESSORY_LABELS: Record<Accessory, string> = {
  none: "None", glasses: "Glasses", headphones: "Headphones", cap: "Cap", beard: "Beard", fullBeard: "Full beard",
};

// The maker's race list has one more: DC Hero, which puts a hero's costume on in place of a race. The look underneath
// (race and all) is kept, so picking a race again takes the costume off and gives it back.
export const DC_RACE = "dc";
export type MakerRace = RaceId | typeof DC_RACE;

export interface MakerOptions {
  // The races, DC Hero after Human.
  races: readonly { id: MakerRace; label: string }[];
  // The DC heroes by team, for the hero picker.
  heroTeams: readonly { team: HeroTeam; heroes: readonly { id: HeroId; label: string }[] }[];
  skins: readonly string[];
  hairs: readonly string[];
  hairStyles: readonly HairStyle[];
  eyes: readonly string[];
  accessories: readonly Accessory[];
  accessoryColors: readonly string[];
  beards: readonly string[];
  shirts: readonly string[];
  pants: readonly string[];
  shoes: readonly string[];
  // One palette per mark, or none when the race has no marks.
  marks: readonly (readonly string[])[];
  // The race always draws a full beard, or bare arms, whatever the look says.
  alwaysBeard: boolean;
  alwaysSleeveless: boolean;
}

const unique = (lists: readonly (readonly string[] | undefined)[]) => [...new Set(lists.flatMap((list) => list ?? []))];

export function makerOptions(look: PixelGuyLook): MakerOptions {
  const spec = raceSpec(look.race);
  const blocked = new Set<Accessory>(spec.blocks ?? []);
  return {
    races: [
      ...RACES.slice(0, 1).map((race) => ({ id: race.id, label: race.label })),
      { id: DC_RACE, label: "DC Hero" },
      ...RACES.slice(1).map((race) => ({ id: race.id, label: race.label })),
    ],
    heroTeams: HERO_TEAMS.map((team) => ({
      team,
      heroes: HEROES.filter((hero) => hero.team === team).map((hero) => ({ id: hero.id, label: hero.label })),
    })).filter((group) => group.heroes.length > 0),
    skins: unique([spec.skins, look.race === undefined ? LOOK_PALETTES.skins : undefined]),
    hairs: unique([spec.hairs, LOOK_PALETTES.hairs]),
    hairStyles: spec.hairStyles ?? LOOK_PALETTES.hairStyles,
    eyes: unique([spec.eyes, EYE_COLORS]),
    accessories: LOOK_PALETTES.accessories.filter((accessory) => !blocked.has(accessory)),
    accessoryColors: LOOK_PALETTES.accessoryColors,
    beards: unique([BEARD_COLORS, LOOK_PALETTES.hairs]),
    shirts: LOOK_PALETTES.shirts,
    pants: LOOK_PALETTES.pants,
    shoes: LOOK_PALETTES.shoes,
    marks: look.race === undefined || spec.marks === undefined ? [] : spec.marks.map((palette) => unique([palette, MARK_COLORS])),
    alwaysBeard: spec.beard === true,
    alwaysSleeveless: spec.sleeveless === true,
  };
}

// Switches the race and fits the rest of the look to it: its own skin, hair, and eyes, a style and accessory it allows.
export function changeRace(look: PixelGuyLook, race: RaceId): PixelGuyLook {
  let next = lookWithRace(look, race);
  if (race === "human") {
    // Back to a human skin and hair if the old race's don't suit.
    if (!LOOK_PALETTES.skins.includes(next.skin)) {
      next = { ...next, skin: LOOK_PALETTES.skins[1] };
    }
    if (!LOOK_PALETTES.hairs.includes(next.hair)) {
      next = { ...next, hair: LOOK_PALETTES.hairs[1] };
    }
  }
  const options = makerOptions(next);
  if (!options.hairStyles.includes(next.hairStyle)) {
    next = { ...next, hairStyle: options.hairStyles[0] };
  }
  if (!options.accessories.includes(next.accessory)) {
    next = { ...next, accessory: "none" };
  }
  return next;
}

// A random look: a random seed's, with your guy's extras (eyes, beard color, bare arms and shins, flip flops) mixed in.
export function randomLook(random: () => number): PixelGuyLook {
  const pick = <Item>(items: readonly Item[]) => items[Math.min(items.length - 1, Math.floor(random() * items.length))];
  const look = pixelGuyLook(`maker|${Math.floor(random() * 1e9)}`, true);
  const options = makerOptions(look);
  return {
    ...look,
    eyes: look.eyes ?? pick(EYE_COLORS),
    beard: pick(options.beards),
    accessory: pick(options.accessories),
    sleeveless: options.alwaysSleeveless || random() < 0.3,
    shorts: random() < 0.3,
    flipFlops: random() < 0.15,
  };
}

// Puts on a hero's costume, or takes it off with "none". The look underneath stays as it was.
export function changeHero(look: PixelGuyLook, hero: HeroId | "none"): PixelGuyLook {
  const next = { ...look };
  if (hero === "none") {
    delete next.hero;
  } else {
    next.hero = hero;
  }
  return next;
}

// The race the maker shows for a look: DC Hero while he wears one.
export function makerRace(look: PixelGuyLook): MakerRace {
  return look.hero !== undefined ? DC_RACE : (look.race ?? "human");
}

// A pick from the maker's race list. DC Hero puts on a hero (a random one, unless he wears one already); any other
// race takes the costume off and switches to that race.
export function pickMakerRace(look: PixelGuyLook, race: MakerRace, random: () => number): PixelGuyLook {
  if (race === DC_RACE) {
    return look.hero !== undefined ? look : changeHero(look, randomHero(random));
  }
  return changeRace(changeHero(look, "none"), race);
}

export function randomHero(random: () => number): HeroId {
  return HEROES[Math.min(HEROES.length - 1, Math.floor(random() * HEROES.length))].id;
}

// Hero pieces in the maker: one row per piece, each a pick of the heroes who have it, and its colors. Over a costume
// the suit is a piece too, and a piece not picked is the costume's own; over his own clothes it's none.
export interface KitPieceOption {
  piece: HeroPiece;
  label: string;
  // The pick: a hero id, "none", or "own" (the costume's own piece, or none without a costume).
  current: HeroId | "none" | "own";
  sources: readonly { id: HeroId; label: string }[];
  colors: readonly { key: KitColor; label: string; value: string }[];
}

export function kitPieceOptions(look: PixelGuyLook): KitPieceOption[] {
  const suited = look.hero !== undefined;
  const hero = lookHero(look);
  return HERO_PIECES.filter((piece) => suited || piece !== "suit").map((piece) => ({
    piece,
    label: HERO_PIECE_LABELS[piece],
    current: look.heroKit?.pieces[piece] ?? "own",
    sources: pieceSources(piece, suited).map((id) => ({ id, label: heroSpec(id)?.label ?? id })),
    colors: hero === undefined ? [] : pieceColors(hero, piece, suited).flatMap((key) => {
      const value = kitColor(hero, key) ?? (key === "skin" ? look.skin : key === "hair" ? look.hair : undefined);
      return value === undefined ? [] : [{ key, label: gearLabel(hero, piece, key) ?? KIT_COLOR_LABELS[key], value }];
    }),
  }));
}

// What a sword's, a hammer's, or a staff's two colors are called.
function gearLabel(hero: HeroSpec, piece: HeroPiece, key: KitColor): string | undefined {
  const names = piece === "back" && hero.back === "sword" ? ["Hilt", "Blade"]
    : piece === "held" && hero.held === "hammer" ? ["Handle", "Head"]
      : piece === "held" && hero.held === "staff" ? ["Staff", "Top"] : undefined;
  return names === undefined ? undefined : key === "gear" ? names[0] : key === "gearLight" ? names[1] : undefined;
}

// The colors the maker offers for hero pieces (any other from the picker beside them).
export const KIT_SWATCHES = [
  "#D21F26", "#F28C28", "#F2C230", "#2F9E48", "#2CB5A8", "#2456C6", "#1C2E6B", "#6A2C91", "#F4F4F8", "#C9CED6",
  "#17181C", "#7A4A24",
];

// The kit with a change, or none at all once it's empty.
function withKit(look: PixelGuyLook, kit: HeroKit): PixelGuyLook {
  const next = { ...look };
  if (Object.keys(kit.pieces).length === 0 && Object.keys(kit.colors).length === 0 && kit.powers === undefined) {
    delete next.heroKit;
  } else {
    next.heroKit = kit;
  }
  return next;
}

function kitOf(look: PixelGuyLook): HeroKit {
  return { pieces: { ...look.heroKit?.pieces }, colors: { ...look.heroKit?.colors }, ...(look.heroKit?.powers === undefined ? {} : { powers: look.heroKit.powers }) };
}

// Picks a piece's hero ("own" for the costume's own, or none without one). The piece's colors go back to his.
export function changeKitPiece(look: PixelGuyLook, piece: HeroPiece, pick: HeroId | "none" | "own"): PixelGuyLook {
  const kit = kitOf(look);
  if (pick === "own") {
    delete kit.pieces[piece];
  } else {
    kit.pieces[piece] = pick;
  }
  for (const key of PIECE_COLOR_KEYS[piece]) {
    delete kit.colors[key];
  }
  return withKit(look, kit);
}

export function changeKitColor(look: PixelGuyLook, key: KitColor, color: string): PixelGuyLook {
  const kit = kitOf(look);
  kit.colors[key] = color;
  return withKit(look, kit);
}

// Whose powers he fights with when he isn't wearing a costume (the costume's hero gives them otherwise).
export function changeKitPowers(look: PixelGuyLook, powers: HeroId | "none"): PixelGuyLook {
  const kit = kitOf(look);
  if (powers === "none") {
    delete kit.powers;
  } else {
    kit.powers = powers;
  }
  return withKit(look, kit);
}

// Takes every hero piece off: his own clothes, or the costume as it comes.
export function clearKit(look: PixelGuyLook): PixelGuyLook {
  const next = { ...look };
  delete next.heroKit;
  return next;
}

// Random hero pieces: most pieces from a random hero, a few left off, in their own colors, and random powers.
export function randomKit(look: PixelGuyLook, random: () => number): PixelGuyLook {
  const suited = look.hero !== undefined;
  const pick = <Item>(items: readonly Item[]) => items[Math.min(items.length - 1, Math.floor(random() * items.length))];
  const kit: HeroKit = { pieces: {}, colors: {} };
  for (const piece of HERO_PIECES.filter((each) => suited || each !== "suit")) {
    const always = piece === "suit" || piece === "head" || piece === "chest";
    kit.pieces[piece] = always || random() < 0.6 ? pick(pieceSources(piece, suited)) : "none";
  }
  if (!suited) {
    kit.powers = pick(HEROES).id;
  }
  return withKit(look, kit);
}
