// Pure: DC superhero skins. A hero is a costume worn over a guy's own look when he's drawn: it sets the suit's colors
// (and, for a few, the skin and hair), takes off any race, and draws the costume's parts over the plain guy: a cowl, a
// domino mask, a hood, a tiara, or a top hat; a chest emblem; a belt, briefs, boots, and gloves or cuffs; and a cape,
// a cloak, or wings. The look underneath is kept, so taking the hero off gives the guy back.

import type { Accessory, HairStyle, Pose } from "./pixelGuy";
import { Canvas, isStepping, PaletteKey } from "./pixelCanvas";
import type { RaceSide } from "./pixelRaces";

export const HERO_IDS = [
  "superman", "batman", "wonderWoman", "flash", "greenLantern", "aquaman", "cyborg", "martianManhunter", "greenArrow",
  "shazam", "robin", "nightwing", "supergirl", "batgirl", "hawkman", "zatanna", "raven", "starfire", "beastBoy",
  "blueBeetle",
] as const;

export type HeroId = typeof HERO_IDS[number];

// What covers the head. A cowl comes with bat ears, lightning wings, or a hawk's wings, or covers the whole face.
export type HeroMask = "domino" | "batCowl" | "speedCowl" | "hawkHelmet" | "fullCowl" | "hood" | "tiara" | "topHat" | "visor";
// What sits on the chest, seen from the front.
export type HeroEmblem =
  | "shield" | "bat" | "bolt" | "bigBolt" | "lantern" | "eagle" | "straps" | "bird" | "badge" | "beetle" | "tux" | "gem"
  | "light" | "stripes" | "strap";

// The teams the character maker's hero picker groups heroes under, in its order.
export const HERO_TEAMS = [
  "Justice League", "Bat Family", "Super Family", "Teen Titans", "Lantern Corps", "Justice League Dark", "More Heroes",
] as const;

export type HeroTeam = typeof HERO_TEAMS[number];

export interface HeroSpec {
  id: HeroId;
  label: string;
  // The hero picker's group.
  team: HeroTeam;
  // The suit. A missing skin, hair, style, or eyes keeps the guy's own.
  shirt: string;
  pants: string;
  shoes: string;
  skin?: string;
  hair?: string;
  hairStyle?: HairStyle;
  eyes?: string;
  beard?: string;
  // Beards stay only when the hero has one; everything else comes off.
  accessory?: Accessory;
  sleeveless?: boolean;
  // A bare chest: the shirt is the guy's own skin.
  bareChest?: boolean;
  masks?: readonly HeroMask[];
  back?: "cape" | "cloak" | "wings" | "quiver";
  emblem?: HeroEmblem;
  // Fish scales over the shirt.
  scales?: boolean;
  // Each part is drawn only when the hero has its color.
  belt?: string;
  briefs?: string;
  boots?: string;
  gloves?: string;
  // Bracers over bare forearms, or cuffs at the wrists.
  cuffs?: string;
  cape?: string;
  // The emblem's main color and its second one (the shield's fill, the ring, a tiara's star, a hat's band).
  emblemColor?: string;
  accent?: string;
  mask?: string;
  // The eyes behind a mask; white unless given.
  lens?: string;
  // A gem on the forehead.
  gem?: string;
}

const RED = "#D21F26";
const BLUE = "#2456C6";
const YELLOW = "#F2C230";
const GOLD = "#E8B931";
const BLACK = "#17181C";
const WHITE = "#F4F4F8";
const GREEN = "#2F9E48";
const SILVER = "#C9CED6";

export const HEROES: readonly HeroSpec[] = [
  {
    id: "superman", label: "Superman", team: "Justice League", shirt: BLUE, pants: BLUE, shoes: RED, hair: "#1C1C24", hairStyle: "short",
    back: "cape", cape: RED, emblem: "shield", emblemColor: RED, accent: YELLOW, belt: YELLOW, briefs: RED, boots: RED,
  },
  {
    id: "batman", label: "Batman", team: "Justice League", shirt: "#5E6470", pants: "#5E6470", shoes: "#1F2026", hairStyle: "bald",
    masks: ["batCowl"], mask: "#1F2026", back: "cape", cape: "#1F2026", emblem: "bat", emblemColor: "#101014",
    belt: GOLD, boots: "#1F2026", gloves: "#1F2026",
  },
  {
    id: "wonderWoman", label: "Wonder Woman", team: "Justice League", shirt: "#C3202F", pants: "#1F3FA8", shoes: "#C3202F", hair: "#15110F",
    hairStyle: "long", sleeveless: true, masks: ["tiara"], emblem: "eagle", emblemColor: GOLD, accent: "#C3202F",
    belt: GOLD, boots: "#C3202F", cuffs: SILVER,
  },
  {
    id: "flash", label: "The Flash", team: "Justice League", shirt: RED, pants: RED, shoes: YELLOW, hairStyle: "bald", masks: ["speedCowl"],
    mask: RED, emblem: "bolt", emblemColor: YELLOW, accent: WHITE, belt: YELLOW, boots: YELLOW, gloves: RED,
  },
  {
    id: "greenLantern", label: "Green Lantern", team: "Lantern Corps", shirt: GREEN, pants: BLACK, shoes: GREEN, masks: ["domino"],
    mask: GREEN, emblem: "lantern", emblemColor: BLACK, accent: WHITE, boots: GREEN, gloves: WHITE,
  },
  {
    id: "aquaman", label: "Aquaman", team: "Justice League", shirt: "#E8892B", pants: "#2E8B57", shoes: "#2E8B57", hair: "#E2B544",
    hairStyle: "long", accessory: "fullBeard", beard: "#D9A441", scales: true, belt: GOLD, boots: "#2E8B57",
    gloves: "#2E8B57",
  },
  {
    id: "cyborg", label: "Cyborg", team: "Justice League", shirt: "#A9B2BC", pants: "#A9B2BC", shoes: "#6E7782", skin: "#6B4A3A",
    hairStyle: "bald", masks: ["visor"], mask: "#C3CAD2", accent: "#E02424", emblem: "light", emblemColor: "#E02424",
    belt: "#6E7782", boots: "#7D8792", gloves: "#7D8792",
  },
  {
    id: "martianManhunter", label: "Martian Manhunter", team: "Justice League", shirt: "#3E9B4F", pants: "#2B4FB0", shoes: "#2B4FB0",
    skin: "#3E9B4F", eyes: "#E02424", hairStyle: "bald", sleeveless: true, back: "cape", cape: "#2B4FB0",
    emblem: "straps", emblemColor: "#D32F2F", belt: "#D32F2F", boots: "#2B4FB0",
  },
  {
    id: "greenArrow", label: "Green Arrow", team: "Justice League", shirt: "#2F7D32", pants: "#1F5422", shoes: "#5A3A22", hair: "#D9A441",
    accessory: "beard", beard: "#D9A441", masks: ["hood", "domino"], mask: "#2F7D32", back: "quiver",
    emblem: "strap", emblemColor: "#5A3A22", accent: "#D32F2F", belt: "#5A3A22", boots: "#5A3A22", gloves: "#5A3A22",
  },
  {
    id: "shazam", label: "Shazam", team: "Justice League", shirt: RED, pants: RED, shoes: YELLOW, hair: "#1C1C24", hairStyle: "short",
    back: "cape", cape: "#F2EFE6", emblem: "bigBolt", emblemColor: YELLOW, belt: YELLOW, boots: YELLOW, cuffs: YELLOW,
  },
  {
    id: "robin", label: "Robin", team: "Bat Family", shirt: RED, pants: "#2F7D32", shoes: "#1F2026", hair: "#1C1C24", hairStyle: "short",
    masks: ["domino"], mask: BLACK, back: "cape", cape: YELLOW, emblem: "badge", emblemColor: YELLOW, belt: GOLD,
    gloves: "#2F7D32", boots: "#1F2026",
  },
  {
    id: "nightwing", label: "Nightwing", team: "Bat Family", shirt: BLACK, pants: BLACK, shoes: BLACK, hair: "#1C1C24", hairStyle: "short",
    masks: ["domino"], mask: BLACK, emblem: "bird", emblemColor: "#2E7DE0", gloves: BLACK, boots: BLACK,
  },
  {
    id: "supergirl", label: "Supergirl", team: "Super Family", shirt: BLUE, pants: RED, shoes: RED, hair: "#F0D27A", hairStyle: "long",
    back: "cape", cape: RED, emblem: "shield", emblemColor: RED, accent: YELLOW, belt: YELLOW, boots: RED,
  },
  {
    id: "batgirl", label: "Batgirl", team: "Bat Family", shirt: "#3F3550", pants: "#3F3550", shoes: YELLOW, hair: "#C8452D",
    hairStyle: "long", masks: ["batCowl"], mask: "#3F3550", back: "cape", cape: "#3F3550", emblem: "bat",
    emblemColor: YELLOW, belt: YELLOW, boots: YELLOW, gloves: YELLOW,
  },
  {
    id: "hawkman", label: "Hawkman", team: "Justice League", shirt: "#000000", bareChest: true, pants: "#2F7D32", shoes: "#7A4A24",
    hairStyle: "bald", sleeveless: true, masks: ["hawkHelmet"], mask: "#D9A93A", back: "wings", cape: "#9A7650",
    emblem: "straps", emblemColor: "#7A4A24", belt: "#7A4A24", boots: "#7A4A24",
  },
  {
    id: "zatanna", label: "Zatanna", team: "Justice League Dark", shirt: BLACK, pants: "#3A3A44", shoes: BLACK, hair: "#15110F", hairStyle: "long",
    masks: ["topHat"], mask: BLACK, emblem: "tux", emblemColor: "#C3202F", accent: WHITE, gloves: WHITE,
  },
  {
    id: "raven", label: "Raven", team: "Teen Titans", shirt: BLACK, pants: BLACK, shoes: BLACK, skin: "#CFC6DA", hair: "#2A2050",
    hairStyle: "bob", masks: ["hood"], mask: "#2B2C6B", back: "cloak", cape: "#2B2C6B", gem: "#D32F2F",
    belt: "#C9A227",
  },
  {
    id: "starfire", label: "Starfire", team: "Teen Titans", shirt: "#6A2C91", pants: "#6A2C91", shoes: "#6A2C91", skin: "#E8892B",
    hair: "#C3202F", hairStyle: "long", eyes: "#3DDC84", sleeveless: true, emblem: "gem", emblemColor: "#3DDC84",
    boots: "#6A2C91", cuffs: SILVER,
  },
  {
    id: "beastBoy", label: "Beast Boy", team: "Teen Titans", shirt: "#5B2C83", pants: "#5B2C83", shoes: BLACK, skin: "#6CC24A",
    hair: "#4E9A2E", hairStyle: "spiky", eyes: "#2E7D32", emblem: "stripes", emblemColor: BLACK, gloves: BLACK,
    boots: BLACK,
  },
  {
    id: "blueBeetle", label: "Blue Beetle", team: "Teen Titans", shirt: "#1E5FD1", pants: "#1E5FD1", shoes: BLACK, hairStyle: "bald",
    masks: ["fullCowl"], mask: "#1E5FD1", lens: YELLOW, emblem: "beetle", emblemColor: BLACK, boots: BLACK,
    gloves: BLACK,
  },
];

const HERO_BY_ID = new Map<HeroId, HeroSpec>(HEROES.map((hero) => [hero.id, hero]));

export function heroSpec(id: HeroId | undefined): HeroSpec | undefined {
  return id === undefined ? undefined : HERO_BY_ID.get(id);
}

export function isHeroId(value: unknown): value is HeroId {
  return typeof value === "string" && HERO_BY_ID.has(value as HeroId);
}

const HUMAN_SKINS = ["#F9D4B4", "#EDB98A", "#D08B5B", "#AE5D29", "#8D4A28", "#614335"];
const HUMAN_HAIRS = ["#2C1B12", "#5A3825", "#A0522D", "#D9A441", "#E8D9A0", "#2E2E2E", "#B8B8B8"];

function colorHash(text: string): number {
  let hash = 0;
  for (let index = 0; index < text.length; index++) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash;
}

// Whatever a pixel guy look is, the fields a costume changes. Kept loose so this module needs nothing from pixelGuy.
interface Wearer {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  shirt: string;
  pants: string;
  shoes: string;
  accessory: Accessory;
  eyes?: string;
  beard?: string;
  sleeveless?: boolean;
  shorts?: boolean;
  flipFlops?: boolean;
  race?: string;
  marks?: [string, string, string];
  tie?: string;
}

// The look as drawn with the costume on: the suit's colors over the guy's own, no race, no tie, and no bare shins or
// toes. The guy keeps his skin and hair unless the hero has its own.
export function costumed<Look extends Wearer>(look: Look, hero: HeroSpec): Look {
  const worn: Look = {
    ...look,
    shirt: hero.bareChest === true ? (hero.skin ?? look.skin) : hero.shirt,
    pants: hero.pants,
    shoes: hero.shoes,
    accessory: hero.accessory ?? "none",
    sleeveless: hero.sleeveless === true,
    shorts: false,
    flipFlops: false,
  };
  if (look.race !== undefined && look.race !== "human") {
    // Under the suit a guy of another race is human: a skin, hair, and eyes picked by his race's own colors.
    const pick = colorHash(`${look.skin}${look.hair}`);
    worn.skin = HUMAN_SKINS[pick % HUMAN_SKINS.length];
    worn.hair = HUMAN_HAIRS[pick % HUMAN_HAIRS.length];
    delete worn.eyes;
  }
  delete worn.race;
  delete worn.marks;
  delete worn.tie;
  if (hero.skin !== undefined) {
    worn.skin = hero.skin;
  }
  if (hero.hair !== undefined) {
    worn.hair = hero.hair;
  }
  if (hero.hairStyle !== undefined) {
    worn.hairStyle = hero.hairStyle;
  }
  if (hero.eyes !== undefined) {
    worn.eyes = hero.eyes;
  }
  if (hero.beard !== undefined) {
    worn.beard = hero.beard;
  }
  return worn;
}

// The costume's own colors, for its palette keys. A part a hero doesn't have is never drawn, so its color is moot.
export function heroColors(hero: HeroSpec | undefined): Record<"cape" | "emblem" | "accent" | "mask" | "belt" | "briefs" | "boot" | "glove" | "lens" | "gem", string> {
  return {
    cape: hero?.cape ?? BLACK,
    emblem: hero?.emblemColor ?? BLACK,
    accent: hero?.accent ?? WHITE,
    mask: hero?.mask ?? BLACK,
    belt: hero?.belt ?? BLACK,
    briefs: hero?.briefs ?? BLACK,
    boot: hero?.boots ?? BLACK,
    glove: hero?.gloves ?? hero?.cuffs ?? BLACK,
    lens: hero?.lens ?? WHITE,
    gem: hero?.gem ?? RED,
  };
}

export interface HeroView {
  side: RaceSide;
  pose: Pose;
  step: number;
  seated: boolean;
}

type Point = readonly [number, number];

function points(canvas: Canvas, list: readonly Point[], key: PaletteKey): void {
  for (const [x, y] of list) {
    canvas.set(x, y, key);
  }
}

// Sets a pixel only where nothing is drawn yet: behind the guy.
function behind(canvas: Canvas, x: number, y: number, key: PaletteKey): void {
  if (canvas.get(x, y) === null) {
    canvas.set(x, y, key);
  }
}

// The head's box, so a hand up by it isn't taken for the face.
function inHead(x: number, y: number, side: RaceSide): boolean {
  return side === "side" ? x >= 3 && x <= 8 && y >= 0 && y <= 6 : x >= 2 && x <= 7 && y >= 0 && y <= 6;
}

// Draws the costume over a guy who is already drawn, in the costumed look's colors.
export function drawHero(canvas: Canvas, hero: HeroSpec, view: HeroView): void {
  const { side } = view;
  // The suit first: scales, belt, briefs, and boots.
  canvas.each((key, x, y) => {
    if (hero.scales === true && key === "shirt" && y >= 7 && y <= 10 && (x + y) % 2 === 0) {
      canvas.set(x, y, "shirtShade");
    }
    if (hero.belt !== undefined && key === "shirtShade" && y === 11) {
      canvas.set(x, y, "belt");
    }
    if (hero.briefs !== undefined && key === "pants" && y === 12) {
      canvas.set(x, y, "briefs");
    }
    if (hero.boots !== undefined && (key === "pants" || key === "pantsShade") && y >= 14) {
      canvas.set(x, y, "boot");
    }
  });
  // Hands, and the sleeve just above them for cuffs.
  if (hero.gloves !== undefined || hero.cuffs !== undefined) {
    const hands: Point[] = [];
    canvas.each((key, x, y) => {
      if (key === "skin" && y <= 12 && !inHead(x, y, side)) {
        hands.push([x, y]);
      }
    });
    for (const [x, y] of hands) {
      if (hero.gloves !== undefined) {
        canvas.set(x, y, "glove");
      }
      if (hero.cuffs !== undefined) {
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
          const key = canvas.get(x + dx, y + dy);
          if ((key === "sleeve" || key === "sleeveShade") && !inHead(x + dx, y + dy, side)) {
            canvas.set(x + dx, y + dy, "glove");
          }
        }
      }
    }
  }
  if (hero.emblem !== undefined) {
    drawEmblem(canvas, hero.emblem, side);
  }
  if (hero.back !== undefined) {
    drawBack(canvas, hero.back, view);
  }
  for (const mask of hero.masks ?? []) {
    drawMask(canvas, mask, side);
  }
  if (hero.gem !== undefined && side === "front") {
    points(canvas, [[4, 2], [5, 2]], "gem");
  } else if (hero.gem !== undefined && side === "side") {
    canvas.set(7, 2, "gem");
  }
}

// Chest emblems are 4-6 pixels across, on the chest from the front and as a pixel at the chest from the side.
const EMBLEMS: Record<HeroEmblem, { emblem: readonly Point[]; accent?: readonly Point[] }> = {
  // A shield: the fill inside its edge.
  shield: { emblem: [[3, 8], [6, 8], [4, 9], [5, 9]], accent: [[4, 8], [5, 8]] },
  // Wings out, ears up.
  bat: { emblem: [[2, 8], [4, 8], [5, 8], [7, 8], [3, 9], [4, 9], [5, 9], [6, 9]] },
  // A bolt in a circle.
  bolt: { accent: [[4, 8], [3, 9], [6, 9], [5, 10]], emblem: [[5, 8], [4, 9], [5, 9], [4, 10]] },
  // A bolt from shoulder to belly.
  bigBolt: { emblem: [[6, 7], [5, 8], [4, 9], [5, 9], [6, 9], [5, 10]] },
  // A ring with the lantern's middle.
  lantern: { accent: [[4, 8], [5, 8], [3, 9], [6, 9], [4, 10], [5, 10]], emblem: [[4, 9], [5, 9]] },
  // Wings across the top of the chest.
  eagle: { emblem: [[2, 8], [3, 8], [6, 8], [7, 8], [4, 9], [5, 9]] },
  // An X from the shoulders.
  straps: { emblem: [[2, 7], [3, 8], [4, 9], [5, 10], [7, 7], [6, 8], [5, 9], [4, 10]] },
  // A bird in a V across the chest.
  bird: { emblem: [[2, 7], [3, 8], [4, 9], [5, 9], [6, 8], [7, 7]] },
  // A round badge over the heart.
  badge: { emblem: [[3, 8], [3, 9]] },
  beetle: { emblem: [[4, 8], [5, 8], [3, 9], [4, 9], [5, 9], [6, 9], [4, 10], [5, 10]] },
  // A tuxedo's shirt front and bow tie.
  tux: { accent: [[4, 8], [5, 8], [4, 9], [5, 9], [4, 10], [5, 10]], emblem: [[4, 7], [5, 7]] },
  gem: { emblem: [[4, 8], [5, 8]] },
  light: { emblem: [[4, 9], [5, 9]] },
  stripes: { emblem: [[2, 7], [2, 8], [2, 9], [2, 10], [7, 7], [7, 8], [7, 9], [7, 10]] },
  // A quiver's strap over one shoulder.
  strap: { emblem: [[7, 7], [6, 8], [5, 9], [4, 10]] },
};

function drawEmblem(canvas: Canvas, emblem: HeroEmblem, side: RaceSide): void {
  const onShirt = (x: number, y: number) => {
    const key = canvas.get(x, y);
    return key === "shirt" || key === "shirtShade" || key === "skin";
  };
  if (side === "side") {
    if (onShirt(6, 8)) {
      canvas.set(6, 8, emblem === "tux" || emblem === "lantern" || emblem === "bolt" ? "accent" : "emblem");
    }
    return;
  }
  if (side === "back") {
    if (emblem === "straps" || emblem === "strap") {
      // Straps cross the back too.
      for (const [x, y] of EMBLEMS[emblem].emblem) {
        if (onShirt(9 - x, y)) {
          canvas.set(9 - x, y, "emblem");
        }
      }
    }
    return;
  }
  const spec = EMBLEMS[emblem];
  for (const [list, key] of [[spec.accent ?? [], "accent"], [spec.emblem, "emblem"]] as const) {
    for (const [x, y] of list) {
      if (onShirt(x, y)) {
        canvas.set(x, y, key);
      }
    }
  }
}

function drawBack(canvas: Canvas, kind: "cape" | "cloak" | "wings" | "quiver", view: HeroView): void {
  const { side, seated } = view;
  const flutter = isStepping(view.pose) && (view.step === 1 || view.step === 3);
  if (kind === "quiver") {
    if (side === "back") {
      canvas.rect(5, 7, 2, 4, "emblem");
      points(canvas, [[5, 6], [6, 5]], "accent");
    } else if (side === "side") {
      canvas.rect(2, 7, 1, 4, "emblem");
      behind(canvas, 1, 6, "accent");
      behind(canvas, 2, 6, "accent");
    } else {
      behind(canvas, 1, 6, "accent");
    }
    return;
  }
  if (kind === "wings") {
    if (side === "back") {
      for (let y = 6; y <= 11; y++) {
        for (let x = 0; x <= 9; x++) {
          canvas.set(x, y, y % 2 === 0 ? "cape" : "capeShade");
        }
      }
      points(canvas, [[0, 4], [0, 5], [9, 4], [9, 5], [1, 5], [8, 5]], "cape");
    } else if (side === "side") {
      for (let y = 4; y <= 11; y++) {
        for (let x = 0; x <= 2; x++) {
          if (x + 4 <= y || x === 2) {
            behind(canvas, x, y, y % 2 === 0 ? "cape" : "capeShade");
          }
        }
      }
    } else {
      for (let y = 3; y <= 11; y++) {
        behind(canvas, 0, y, y % 2 === 0 ? "cape" : "capeShade");
        behind(canvas, 9, y, y % 2 === 0 ? "cape" : "capeShade");
      }
      for (let y = 4; y <= 6; y++) {
        behind(canvas, 1, y, "cape");
        behind(canvas, 8, y, "cape");
      }
    }
    return;
  }
  // A cape hangs to the calves; a cloak to the floor.
  const bottom = seated ? 12 : kind === "cloak" ? 14 : 13;
  if (side === "back") {
    for (let y = 7; y <= bottom; y++) {
      for (let x = 1; x <= 8; x++) {
        canvas.set(x, y, x === 3 || x === 6 ? "capeShade" : "cape");
      }
    }
    if (flutter) {
      canvas.set(view.step === 1 ? 1 : 8, bottom, null);
    }
    return;
  }
  if (side === "side") {
    for (let y = 7; y <= bottom - 1; y++) {
      behind(canvas, 2, y, "cape");
    }
    for (let y = 8; y <= bottom; y++) {
      behind(canvas, 1, y, "capeShade");
    }
    if (flutter || view.pose === "panic") {
      for (let y = 9; y <= bottom - 1; y++) {
        behind(canvas, 0, y, "cape");
      }
    }
    return;
  }
  // From the front: over the shoulders, and showing past the arms.
  points(canvas, [[2, 7], [7, 7]], "cape");
  for (let y = 8; y <= bottom; y++) {
    behind(canvas, 0, y, "capeShade");
    behind(canvas, 9, y, "capeShade");
  }
}

function drawMask(canvas: Canvas, mask: HeroMask, side: RaceSide): void {
  switch (mask) {
    case "domino":
      if (side === "front") {
        points(canvas, [[2, 4], [4, 4], [5, 4], [7, 4]], "mask");
        points(canvas, [[3, 4], [6, 4]], "lens");
      } else if (side === "side") {
        points(canvas, [[5, 4], [7, 4]], "mask");
        canvas.set(6, 4, "lens");
      }
      return;
    case "batCowl":
    case "speedCowl":
    case "hawkHelmet":
    case "fullCowl":
      drawCowl(canvas, mask, side);
      return;
    case "hood":
      if (side === "front") {
        canvas.rect(2, 0, 6, 2, "mask");
        canvas.rect(1, 1, 1, 6, "mask");
        canvas.rect(8, 1, 1, 6, "mask");
        points(canvas, [[4, -1], [5, -1]], "mask");
        points(canvas, [[2, 2], [7, 2]], "maskShade");
      } else if (side === "back") {
        canvas.rect(1, 0, 8, 7, "mask");
        points(canvas, [[4, -1], [5, -1]], "mask");
        canvas.rect(4, 1, 2, 5, "maskShade");
      } else {
        canvas.rect(3, 0, 4, 1, "mask");
        canvas.rect(2, 1, 6, 1, "mask");
        canvas.rect(1, 2, 3, 5, "mask");
        canvas.set(3, -1, "mask");
        canvas.set(3, 2, "maskShade");
      }
      return;
    case "tiara":
      if (side === "front") {
        points(canvas, [[3, 1], [6, 1]], "emblem");
        points(canvas, [[4, 1], [5, 1]], "accent");
      } else if (side === "side") {
        points(canvas, [[5, 1], [6, 1]], "emblem");
        canvas.set(7, 1, "accent");
      }
      return;
    case "topHat":
      if (side === "side") {
        canvas.rect(3, -2, 4, 1, "mask");
        canvas.rect(3, -1, 4, 1, "accent");
        canvas.rect(2, 0, 7, 1, "mask");
      } else {
        canvas.rect(3, -2, 4, 1, "mask");
        canvas.rect(3, -1, 4, 1, "accent");
        canvas.rect(2, 0, 6, 1, "mask");
      }
      return;
    case "visor":
      // Half his face is metal, with a red eye.
      if (side === "front") {
        canvas.rect(3, 0, 4, 1, "mask");
        canvas.rect(5, 1, 3, 5, "mask");
        canvas.set(6, 6, "mask");
        canvas.set(6, 4, "accent");
        canvas.set(7, 3, "maskShade");
      } else if (side === "back") {
        canvas.rect(3, 0, 4, 1, "mask");
        canvas.rect(2, 1, 6, 4, "mask");
        canvas.rect(2, 3, 3, 1, "maskShade");
      } else {
        canvas.rect(3, 0, 4, 1, "mask");
        canvas.rect(3, 1, 2, 3, "mask");
      }
      return;
  }
}

function drawCowl(canvas: Canvas, kind: "batCowl" | "speedCowl" | "hawkHelmet" | "fullCowl", side: RaceSide): void {
  // A hawk's helmet leaves his eyes his own; the others have lenses.
  const eye: PaletteKey = kind === "hawkHelmet" ? "eye" : "lens";
  if (side === "front") {
    canvas.rect(3, 0, 4, 1, "mask");
    canvas.rect(2, 1, 6, 3, "mask");
    points(canvas, [[2, 4], [4, 4], [5, 4], [7, 4], [2, 5], [7, 5]], "mask");
    points(canvas, [[3, 4], [6, 4]], eye);
    if (kind === "fullCowl") {
      canvas.rect(3, 5, 4, 1, "mask");
      canvas.rect(3, 6, 4, 1, "maskShade");
    }
    if (kind === "hawkHelmet") {
      points(canvas, [[4, 5], [5, 5]], "mask");
    }
  } else if (side === "back") {
    canvas.rect(3, 0, 4, 1, "mask");
    canvas.rect(2, 1, 6, 5, "mask");
    canvas.rect(3, 6, 4, 1, "mask");
  } else {
    canvas.rect(3, 0, 4, 1, "mask");
    canvas.rect(3, 1, 5, 3, "mask");
    points(canvas, [[3, 4], [4, 4], [5, 4], [7, 4], [3, 5], [4, 5]], "mask");
    canvas.set(6, 4, eye);
    if (kind === "batCowl" || kind === "fullCowl" || kind === "hawkHelmet") {
      canvas.set(8, 4, "mask");
    }
    if (kind === "fullCowl") {
      canvas.rect(5, 5, 3, 1, "mask");
      canvas.rect(4, 6, 3, 1, "maskShade");
    }
  }
  switch (kind) {
    case "batCowl":
      if (side === "side") {
        canvas.set(4, -1, "mask");
      } else {
        points(canvas, [[2, 0], [7, 0], [2, -1], [7, -1]], "mask");
      }
      return;
    case "speedCowl":
      // Lightning wings over the ears.
      if (side === "side") {
        points(canvas, [[4, 3], [3, 2], [2, 1]], "emblem");
      } else {
        points(canvas, [[1, 3], [8, 3], [0, 2], [9, 2]], "emblem");
      }
      return;
    case "hawkHelmet":
      if (side === "side") {
        points(canvas, [[4, 3], [3, 2], [2, 1], [2, 0]], "mask");
      } else {
        points(canvas, [[1, 3], [8, 3], [1, 2], [8, 2], [0, 1], [9, 1], [0, 0], [9, 0]], "mask");
      }
      return;
    case "fullCowl":
      return;
  }
}
