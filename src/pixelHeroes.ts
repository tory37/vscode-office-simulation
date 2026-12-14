// Pure: DC superhero skins. A hero is a costume worn over a guy's own look when he's drawn: it sets the suit's colors
// (and, for a few, the skin and hair), takes off any race, and draws the costume's parts over the plain guy: a cowl, a
// domino mask, a hood, a tiara, a top hat, a helmet, or goggles; a chest emblem; a belt, briefs, boots, and gloves
// or cuffs; a jacket, a trench coat, or a robe; a cape, a cloak, wings, a quiver, or a sword; a lantern ring; a
// hammer or a staff in hand; and a few faces and heads of their own. Mogo is the odd one out: no guy at all, just a
// planet. The look underneath is kept, so taking the hero off gives the guy back.

import type { Accessory, HairStyle, Pose } from "./pixelGuy";
import { Canvas, isStepping, PaletteKey } from "./pixelCanvas";
import type { RaceSide } from "./pixelRaces";

export const HERO_IDS = [
  "superman", "batman", "wonderWoman", "flash", "greenLantern", "aquaman", "cyborg", "martianManhunter", "greenArrow",
  "shazam", "robin", "nightwing", "supergirl", "batgirl", "hawkman", "zatanna", "raven", "starfire", "beastBoy",
  "blueBeetle", "hawkgirl", "blackCanary", "atom", "firestorm", "vixen", "huntress", "batwoman", "redHood", "superboy",
  "powerGirl", "steel", "kidFlash", "wonderGirl", "atrocitus", "larfleeze", "sinestro", "saintWalker", "indigoOne",
  "starSapphire", "blackHand", "whiteLantern", "mogo", "constantine", "swampThing", "doctorFate", "boosterGold",
  "plasticMan", "blackLightning", "static", "misterMiracle", "bigBarda", "captainAtom", "stargirl", "metamorpho",
  "deathstroke",
] as const;

export type HeroId = typeof HERO_IDS[number];

// What covers the head. A cowl comes with bat ears, lightning wings, or a hawk's wings, or covers the whole face. A
// helmet covers the whole head (Fate's with a T for the eyes); an open one leaves the face out. Goggles are two big
// lenses on a strap, the visor band one across the eyes, and the split mask is two colors down the middle, one eye.
export type HeroMask =
  | "domino" | "batCowl" | "speedCowl" | "hawkHelmet" | "fullCowl" | "hood" | "tiara" | "topHat" | "visor" | "helmet"
  | "fateHelmet" | "openHelmet" | "goggles" | "visorBand" | "split";
// What sits on the chest, seen from the front.
export type HeroEmblem =
  | "shield" | "bat" | "bolt" | "bigBolt" | "lantern" | "eagle" | "straps" | "bird" | "badge" | "beetle" | "tux" | "gem"
  | "light" | "stripes" | "strap" | "atom" | "cross" | "star" | "smallBolt" | "zigzag" | "totem" | "amulet";
// The head's own touches: a pencil mustache, a widow's peak, a goatee, face markings, sunken eyes, a cigarette with its
// smoke, big pointed ears, hair of fire, and hair sticking up out of a cowl.
export type HeroHead =
  | "mustache" | "widowsPeak" | "goatee" | "markings" | "sunken" | "cigarette" | "bigEars" | "flame" | "hairOut";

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
  // A short cape stops at the waist; a sword hangs across the back, its hilt over a shoulder.
  back?: "cape" | "shortCape" | "cloak" | "wings" | "quiver" | "sword";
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
  // An open jacket, a trench coat to the knees, or a robe to the floor, with sleeves of the same.
  coat?: "jacket" | "trench" | "robe";
  coatColor?: string;
  // Sleeves in their own color (puffed at the shoulders), or a tee's, short over bare arms.
  sleeves?: string;
  puffy?: boolean;
  shortSleeves?: boolean;
  // A second costume color: a robe's edges, a split mask's other half, a belt's or the legs' stripes.
  trim?: string;
  beltStripes?: boolean;
  legStripes?: boolean;
  // Mesh over bare legs.
  fishnets?: boolean;
  // A lasso coiled at the hip, in the belt's color.
  lasso?: boolean;
  // What he holds in one hand, at his side or raised on a cheer, and its colors (the shaft, and the head or the top).
  // The gear colors also go to a sword on the back, a cigarette, and moss's roots.
  held?: "hammer" | "staff";
  gear?: string;
  gearLight?: string;
  // A lantern ring, glowing in its corps' color on one hand.
  ring?: string;
  head?: readonly HeroHead[];
  // The head touches' own color: markings, a goatee, smoke.
  detail?: string;
  // Moss in spots over the whole body.
  moss?: string;
  // A patchwork: the left arm, the right arm, the left leg, and the right leg each in its own color, as seen from the
  // front; the head is the skin and the chest the shirt. Mogo's land, clouds, and shine use the first three.
  patches?: readonly [string, string, string, string];
  // Filled out to the frame's edges, like a big race.
  bulky?: boolean;
  // His arms stretch up out of the frame on a cheer.
  stretchy?: boolean;
  // A tie down the shirt front, and a cap's color, for heroes who wear them.
  tie?: string;
  accessoryColor?: string;
  // No guy: a round planet that floats, rolls, and hovers at the seat, with a band across it.
  planet?: boolean;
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
    mask: GREEN, emblem: "lantern", emblemColor: BLACK, accent: WHITE, boots: GREEN, gloves: WHITE, ring: "#7CFF8A",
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
  {
    id: "hawkgirl", label: "Hawkgirl", team: "Justice League", shirt: "#2E8B4A", pants: "#2E8B4A", shoes: "#D9A93A",
    hair: "#C8452D", hairStyle: "long", sleeveless: true, masks: ["hawkHelmet"], mask: "#E2B23C", back: "wings",
    cape: "#B89464", emblem: "straps", emblemColor: YELLOW, belt: YELLOW, boots: "#D9A93A",
  },
  {
    id: "blackCanary", label: "Black Canary", team: "Justice League", shirt: "#141418", pants: "#1A1A20", shoes: BLACK,
    hair: "#F2D16B", hairStyle: "long", coat: "jacket", coatColor: "#33354A", fishnets: true, boots: BLACK,
  },
  {
    id: "atom", label: "The Atom", team: "Justice League", shirt: "#2A5BD0", pants: RED, shoes: RED, hairStyle: "bald",
    masks: ["fullCowl"], mask: "#2A5BD0", emblem: "atom", emblemColor: RED, accent: WHITE, belt: RED, boots: RED,
    gloves: RED,
  },
  {
    id: "firestorm", label: "Firestorm", team: "Justice League", shirt: RED, pants: RED, shoes: YELLOW, hair: "#FF9A1F",
    hairStyle: "bald", head: ["flame"], sleeves: "#F4F1EA", puffy: true, emblem: "atom", emblemColor: YELLOW,
    accent: "#FFE58A", belt: YELLOW, boots: YELLOW,
  },
  {
    id: "vixen", label: "Vixen", team: "Justice League", shirt: "#F0841E", pants: "#E9B83A", shoes: "#7A4A24",
    hair: "#15110F", hairStyle: "long", sleeveless: true, emblem: "totem", emblemColor: "#F2D36B", accent: "#4A2A12",
    belt: "#7A4A24", boots: "#7A4A24",
  },
  {
    id: "huntress", label: "Huntress", team: "Bat Family", shirt: "#6A2E9A", pants: BLACK, shoes: BLACK,
    hair: "#15110F", hairStyle: "long", masks: ["domino"], mask: "#3A1F55", back: "cape", cape: "#3A1F55",
    emblem: "cross", emblemColor: WHITE, belt: "#3A1F55", boots: BLACK, gloves: "#6A2E9A",
  },
  {
    id: "batwoman", label: "Batwoman", team: "Bat Family", shirt: "#1C1C22", pants: "#1C1C22", shoes: "#C8202A",
    hair: "#D2242C", hairStyle: "long", masks: ["batCowl"], mask: "#1C1C22", back: "cape", cape: "#C8202A",
    emblem: "bat", emblemColor: "#E0262E", boots: "#C8202A", gloves: "#C8202A",
  },
  {
    id: "redHood", label: "Red Hood", team: "Bat Family", shirt: "#3A3D46", pants: "#2A2C33", shoes: BLACK,
    hairStyle: "bald", masks: ["helmet"], mask: "#C8202A", lens: WHITE, coat: "jacket", coatColor: "#6B4226",
    emblem: "bat", emblemColor: "#D8262E", gloves: "#222226",
  },
  {
    id: "superboy", label: "Superboy", team: "Super Family", shirt: "#1C1C22", pants: "#3D5A9E", shoes: BLACK,
    hair: "#1C1C24", hairStyle: "short", shortSleeves: true, emblem: "shield", emblemColor: RED, accent: RED,
  },
  {
    id: "powerGirl", label: "Power Girl", team: "Super Family", shirt: "#F4F4F8", pants: "#F4F4F8", shoes: "#2456C6",
    hair: "#F0D27A", hairStyle: "bob", back: "cape", cape: RED, belt: "#2456C6", boots: "#2456C6", gloves: "#2456C6",
  },
  {
    id: "steel", label: "Steel", team: "Super Family", shirt: "#A9B2BC", pants: "#8E98A4", shoes: "#6E7782",
    hairStyle: "bald", masks: ["helmet"], mask: "#BCC4CE", lens: "#E02424", back: "cape", cape: RED, emblem: "shield",
    emblemColor: RED, accent: "#E8EBEF", boots: "#6E7782", gloves: "#6E7782", held: "hammer", gear: "#6B4A2E",
    gearLight: "#3E434C",
  },
  {
    id: "kidFlash", label: "Kid Flash", team: "Teen Titans", shirt: YELLOW, pants: RED, shoes: YELLOW, hair: "#D8462A",
    hairStyle: "bald", masks: ["speedCowl"], mask: YELLOW, head: ["hairOut"], emblem: "bolt", emblemColor: RED,
    accent: WHITE, gloves: RED, boots: YELLOW,
  },
  {
    id: "wonderGirl", label: "Wonder Girl", team: "Teen Titans", shirt: "#C3202F", pants: "#3D5A9E", shoes: "#C3202F",
    hair: "#F0D27A", hairStyle: "long", shortSleeves: true, emblem: "eagle", emblemColor: GOLD, belt: GOLD, lasso: true,
    gear: "#F2D36B", boots: "#C3202F",
  },
  {
    id: "atrocitus", label: "Atrocitus (Red Lantern)", team: "Lantern Corps", shirt: "#E0342C", pants: BLACK,
    shoes: "#E0342C", skin: "#9A2226", eyes: YELLOW, hairStyle: "bald", emblem: "lantern", emblemColor: BLACK,
    accent: WHITE, boots: "#E0342C", gloves: BLACK, ring: "#FF5A4A", bulky: true,
  },
  {
    id: "larfleeze", label: "Larfleeze (Orange Lantern)", team: "Lantern Corps", shirt: "#F28C28", pants: BLACK,
    shoes: "#F28C28", skin: "#C8682A", eyes: "#FFF2B0", hairStyle: "bald", head: ["bigEars"], detail: "#8A4018",
    emblem: "lantern", emblemColor: BLACK, accent: WHITE, boots: "#F28C28", gloves: BLACK, ring: "#FFB04A",
  },
  {
    id: "sinestro", label: "Sinestro (Yellow Lantern)", team: "Lantern Corps", shirt: "#F5D02E", pants: BLACK,
    shoes: "#F5D02E", skin: "#C2357E", hair: "#121214", hairStyle: "short", head: ["widowsPeak", "mustache"],
    emblem: "lantern", emblemColor: BLACK, accent: WHITE, boots: "#F5D02E", gloves: BLACK, ring: "#FFF07A",
  },
  {
    id: "saintWalker", label: "Saint Walker (Blue Lantern)", team: "Lantern Corps", shirt: "#F4F4F8", pants: "#F4F4F8",
    shoes: "#2A5BD0", skin: "#4A86D8", eyes: "#F4F4F8", hairStyle: "bald", coat: "robe", coatColor: "#2E64C8",
    trim: "#F4F4F8", emblem: "lantern", emblemColor: "#F4F4F8", accent: "#3FA0FF", ring: "#8FD0FF",
  },
  {
    id: "indigoOne", label: "Indigo-1 (Indigo Tribe)", team: "Lantern Corps", shirt: "#4B3A9E", pants: "#4B3A9E",
    shoes: "#2A1F5A", skin: "#8A5CC0", eyes: "#F4F4F8", hairStyle: "bald", head: ["markings"], detail: "#2A1A4A",
    coat: "robe", coatColor: "#33287A", trim: "#7B68EE", emblem: "lantern", emblemColor: "#2A1F5A", accent: "#9A8CFF",
    ring: "#B4A8FF", held: "staff", gear: "#B08A3A", gearLight: "#DCD4FF",
  },
  {
    id: "starSapphire", label: "Star Sapphire", team: "Lantern Corps", shirt: "#E05AA8", pants: "#7A3FB8",
    shoes: "#7A3FB8", hair: "#1C1420", hairStyle: "long", sleeveless: true, gem: "#C77DFF", emblem: "lantern",
    emblemColor: "#7A3FB8", accent: "#F4A8E0", boots: "#7A3FB8", ring: "#F08AE0",
  },
  {
    id: "blackHand", label: "Black Hand (Black Lantern)", team: "Lantern Corps", shirt: BLACK, pants: "#55585F",
    shoes: BLACK, skin: "#C9CDD2", hair: "#16161A", hairStyle: "short", eyes: "#08080A", head: ["sunken"],
    emblem: "lantern", emblemColor: BLACK, accent: "#8A8F98", boots: BLACK, ring: "#3A3D44",
  },
  {
    id: "whiteLantern", label: "Kyle Rayner (White Lantern)", team: "Lantern Corps", shirt: "#F4F4F8", pants: "#E2E5EC",
    shoes: "#F4F4F8", hair: "#1C1C24", hairStyle: "spiky", masks: ["domino"], mask: "#F4F4F8", lens: "#BFE8FF",
    emblem: "lantern", emblemColor: "#E2E5EC", accent: "#A8B0BC", boots: "#F4F4F8", gloves: "#F4F4F8", ring: "#FFFFFF",
  },
  {
    id: "mogo", label: "Mogo", team: "Lantern Corps", shirt: "#4FA84A", pants: "#4FA84A", shoes: "#4FA84A",
    skin: "#58B552", planet: true, patches: ["#2E7A34", "#E4F4DA", "#8EDC7A", "#2E7A34"], mask: "#16181C",
    emblem: "lantern", emblemColor: "#6CF07A",
  },
  {
    id: "constantine", label: "Constantine", team: "Justice League Dark", shirt: "#F0EEE6", pants: "#3A3A44",
    shoes: "#3A2A1E", hair: "#E2C266", hairStyle: "spiky", coat: "trench", coatColor: "#C8A16A", tie: "#B0262C",
    head: ["cigarette"], gear: "#F4F4F8", gearLight: "#FF7A2A", detail: "#B8BCC4",
  },
  {
    id: "swampThing", label: "Swamp Thing", team: "Justice League Dark", shirt: "#4A7A2C", pants: "#3E6A24",
    shoes: "#3E6A24", skin: "#4A7A2C", hair: "#2F5A1E", hairStyle: "curly", eyes: "#FF3A2A", sleeveless: true,
    moss: "#78A83A", gear: "#6B4A2A", bulky: true,
  },
  {
    id: "doctorFate", label: "Doctor Fate", team: "Justice League Dark", shirt: "#1F4FB8", pants: "#1F4FB8",
    shoes: GOLD, hairStyle: "bald", masks: ["fateHelmet"], mask: GOLD, lens: "#101018", back: "cape", cape: GOLD,
    emblem: "amulet", emblemColor: "#FFE58A", accent: GOLD, belt: GOLD, boots: GOLD, gloves: GOLD,
  },
  {
    id: "boosterGold", label: "Booster Gold", team: "More Heroes", shirt: GOLD, pants: "#2456C6", shoes: GOLD,
    hair: "#F0D27A", hairStyle: "short", masks: ["visorBand"], mask: GOLD, lens: "#3FC8F0", sleeves: "#2456C6",
    emblem: "star", emblemColor: "#2456C6", belt: "#2456C6", boots: GOLD, gloves: GOLD,
  },
  {
    id: "plasticMan", label: "Plastic Man", team: "More Heroes", shirt: RED, pants: RED, shoes: BLACK, hair: "#1C1C24",
    hairStyle: "short", masks: ["goggles"], mask: "#F4F4F8", lens: "#1A1A22", belt: BLACK, trim: YELLOW,
    beltStripes: true, boots: BLACK, stretchy: true,
  },
  {
    id: "blackLightning", label: "Black Lightning", team: "More Heroes", shirt: "#2050C0", pants: BLACK, shoes: BLACK,
    hair: "#1C1C24", hairStyle: "short", masks: ["goggles"], mask: BLACK, lens: "#BFE8FF", emblem: "zigzag",
    emblemColor: WHITE, boots: BLACK, gloves: BLACK,
  },
  {
    id: "static", label: "Static", team: "More Heroes", shirt: BLACK, pants: "#262A38", shoes: "#F4F4F8",
    hairStyle: "short", hair: "#1C1C24", accessory: "cap", accessoryColor: "#16161A", coat: "jacket",
    coatColor: "#2B5BD8", emblem: "smallBolt", emblemColor: WHITE,
  },
  {
    id: "misterMiracle", label: "Mister Miracle", team: "More Heroes", shirt: RED, pants: RED, shoes: "#2F8F3A",
    hairStyle: "bald", masks: ["fullCowl"], mask: RED, lens: YELLOW, back: "shortCape", cape: "#2F8F3A",
    emblem: "stripes", emblemColor: YELLOW, belt: YELLOW, boots: "#2F8F3A", gloves: "#2F8F3A",
  },
  {
    id: "bigBarda", label: "Big Barda", team: "More Heroes", shirt: "#2A3F8A", pants: "#2A3F8A", shoes: GOLD,
    hair: "#15110F", hairStyle: "long", masks: ["openHelmet"], mask: GOLD, emblem: "straps", emblemColor: GOLD,
    belt: GOLD, boots: GOLD, cuffs: GOLD, bulky: true,
  },
  {
    id: "captainAtom", label: "Captain Atom", team: "More Heroes", shirt: "#C9CED6", pants: "#B4BBC6", shoes: "#9AA3AE",
    skin: "#D8DDE4", hair: "#EEF1F5", hairStyle: "short", eyes: "#F4F8FF", emblem: "atom", emblemColor: "#E02424",
    accent: "#FF6A5A",
  },
  {
    id: "stargirl", label: "Stargirl", team: "More Heroes", shirt: "#2456C6", pants: "#D21F26", shoes: "#D21F26",
    hair: "#F0D27A", hairStyle: "long", masks: ["domino"], mask: "#2456C6", emblem: "star", emblemColor: WHITE,
    trim: WHITE, legStripes: true, held: "staff", gear: "#C9CED6", gearLight: "#FFE14D",
  },
  {
    id: "metamorpho", label: "Metamorpho", team: "More Heroes", shirt: "#4E8C7A", pants: "#4E8C7A", shoes: "#4E8C7A",
    skin: "#C4B2DC", eyes: "#1A1A2E", hairStyle: "bald", briefs: BLACK,
    patches: ["#B4532F", "#D9C04A", "#5A8A4A", "#8A5A32"],
  },
  {
    id: "deathstroke", label: "Deathstroke", team: "More Heroes", shirt: "#26355A", pants: "#2C2F3A", shoes: "#2C2F3A",
    hairStyle: "bald", masks: ["split"], mask: "#E0741C", trim: "#2C2F3A", lens: WHITE, head: ["goatee"], detail: WHITE,
    back: "sword", gear: "#7A5A3A", gearLight: "#D4D9E0", belt: "#E0741C", cuffs: "#E0741C", boots: "#2C2F3A",
  },
];

const HERO_BY_ID = new Map<HeroId, HeroSpec>(HEROES.map((hero) => [hero.id, hero]));

export function heroSpec(id: HeroId | undefined): HeroSpec | undefined {
  return id === undefined ? undefined : HERO_BY_ID.get(id);
}

export function isHeroId(value: unknown): value is HeroId {
  return typeof value === "string" && HERO_BY_ID.has(value as HeroId);
}

// Hero pieces: a mask, an emblem, a cape, a coat, a belt, gloves and a ring, boots, or what he holds, each from any
// hero, in colors of your own. Worn over a guy's own clothes they make him a hero of his own (any race); over a hero's
// costume each one swaps out the hero's own piece ("none" takes it off), and there the suit can come from another
// hero too. Powers are the hero whose moves he fights with in a brawl; a costume's hero gives them otherwise.
export const HERO_PIECES = ["suit", "head", "chest", "back", "coat", "belt", "hands", "boots", "held"] as const;
export type HeroPiece = typeof HERO_PIECES[number];

export const HERO_PIECE_LABELS: Record<HeroPiece, string> = {
  suit: "Suit", head: "Mask", chest: "Emblem", back: "On his back", coat: "Coat and sleeves", belt: "Belt",
  hands: "Gloves and ring", boots: "Boots", held: "In hand",
};

// The colors a kit can set, each over the pieces' own. Shirt, pants, skin, and hair only count over a costume: over
// his own clothes they're the look's own.
export const KIT_COLORS = [
  "shirt", "pants", "skin", "hair", "mask", "lens", "emblem", "accent", "cape", "coat", "trim", "belt", "briefs",
  "gloves", "ring", "boots", "gear", "gearLight",
] as const;
export type KitColor = typeof KIT_COLORS[number];

export const KIT_COLOR_LABELS: Record<KitColor, string> = {
  shirt: "Shirt", pants: "Pants", skin: "Skin", hair: "Hair", mask: "Mask", lens: "Eyes", emblem: "Emblem",
  accent: "Accent", cape: "Cape", coat: "Coat", trim: "Trim", belt: "Belt", briefs: "Briefs", gloves: "Gloves",
  ring: "Ring", boots: "Boots", gear: "Handle", gearLight: "Head",
};

export interface HeroKit {
  // The hero each piece comes from, or "none" to leave it off. A piece not named is the costume's own, or none
  // without a costume.
  pieces: Partial<Record<HeroPiece, HeroId | "none">>;
  // Colors over the pieces' own.
  colors: Partial<Record<KitColor, string>>;
  // Whose powers he has without a costume, so he joins hero brawls; none keeps him out of them.
  powers?: HeroId;
}

// What each piece brings from its hero. Without a costume the head brings only the mask's own (and the hair style a
// mask needs), and the suit nothing: the look keeps its own skin, hair, eyes, and clothes.
const PIECE_FIELDS: Record<HeroPiece, readonly (keyof HeroSpec)[]> = {
  suit: ["shirt", "pants", "sleeveless", "bareChest", "scales", "fishnets", "legStripes", "moss", "patches", "bulky", "stretchy", "tie"],
  head: ["masks", "mask", "lens", "skin", "hair", "hairStyle", "eyes", "head", "detail", "gem", "accessory", "accessoryColor", "beard"],
  chest: ["emblem", "emblemColor", "accent"],
  back: ["back", "cape"],
  coat: ["coat", "coatColor", "sleeves", "puffy", "shortSleeves"],
  belt: ["belt", "beltStripes", "lasso", "briefs"],
  hands: ["gloves", "cuffs", "ring"],
  boots: ["boots", "shoes"],
  held: ["held", "gear", "gearLight"],
};
const OWN_HEAD_FIELDS: readonly (keyof HeroSpec)[] = ["masks", "mask", "lens", "hair", "hairStyle", "head", "detail", "gem"];

// Colors more than one piece draws with: the first piece in the list that has a hero with the color gives it.
const SHARED_FIELDS: readonly { field: keyof HeroSpec; pieces: readonly HeroPiece[] }[] = [
  { field: "emblemColor", pieces: ["chest", "head", "back", "coat"] },
  { field: "accent", pieces: ["chest", "head", "back", "coat"] },
  { field: "trim", pieces: ["coat", "suit", "belt", "head"] },
  { field: "gear", pieces: ["held", "back", "belt", "head", "suit"] },
  { field: "gearLight", pieces: ["held", "back", "head"] },
];

// Whether a hero has a piece to give: over a costume (suited) every hero but Mogo has a head and a suit; over a guy's
// own clothes the head is a mask, a gem, or a head of his own, and there's no suit.
export function hasPiece(hero: HeroSpec, piece: HeroPiece, suited = true): boolean {
  switch (piece) {
    case "suit":
      return suited;
    case "head":
      return hero.planet !== true && (suited || (hero.masks ?? []).length > 0 || (hero.head ?? []).length > 0 || hero.gem !== undefined);
    case "chest":
      return hero.emblem !== undefined && hero.planet !== true;
    case "back":
      return hero.back !== undefined;
    case "coat":
      return hero.coat !== undefined || hero.sleeves !== undefined || hero.shortSleeves === true;
    case "belt":
      return hero.belt !== undefined || hero.briefs !== undefined || hero.lasso === true;
    case "hands":
      return hero.gloves !== undefined || hero.cuffs !== undefined || hero.ring !== undefined;
    case "boots":
      return hero.boots !== undefined;
    case "held":
      return hero.held !== undefined;
  }
}

// The heroes a piece can come from, in the heroes' order.
export function pieceSources(piece: HeroPiece, suited = true): HeroId[] {
  return HEROES.filter((hero) => hasPiece(hero, piece, suited)).map((hero) => hero.id);
}

// The colors a piece's color rows show, for the hero as mixed.
export function pieceColors(hero: HeroSpec, piece: HeroPiece, suited = true): KitColor[] {
  switch (piece) {
    case "suit":
      return !suited ? [] : [...(hero.bareChest === true ? [] : ["shirt" as const]), "pants", ...(hero.legStripes === true ? ["trim" as const] : [])];
    case "head":
      return [...(suited ? ["skin", "hair"] as const : []), ...((hero.masks ?? []).length > 0 ? ["mask", "lens"] as const : [])];
    case "chest":
      return hero.emblem === undefined ? [] : ["emblem", "accent"];
    case "back":
      return hero.back === undefined || hero.back === "quiver" ? [] : hero.back === "sword" ? ["gear", "gearLight"] : ["cape"];
    case "coat":
      return hero.coat === undefined && hero.sleeves === undefined ? [] : ["coat", ...(hero.coat === "robe" ? ["trim" as const] : [])];
    case "belt":
      return [
        ...(hero.belt !== undefined ? ["belt" as const] : []),
        ...(hero.briefs !== undefined ? ["briefs" as const] : []),
        ...(hero.beltStripes === true ? ["trim" as const] : []),
      ];
    case "hands":
      return [...(hero.gloves !== undefined || hero.cuffs !== undefined ? ["gloves" as const] : []), ...(hero.ring !== undefined ? ["ring" as const] : [])];
    case "boots":
      return hero.boots === undefined ? [] : ["boots"];
    case "held":
      return hero.held === undefined ? [] : ["gear", "gearLight"];
  }
}

// A kit color's value on a mixed hero, or undefined where the guy keeps his own (skin and hair).
export function kitColor(hero: HeroSpec, key: KitColor): string | undefined {
  const colors = heroColors(hero);
  const values: Record<KitColor, string | undefined> = {
    shirt: hero.shirt, pants: hero.pants, skin: hero.skin, hair: hero.hair, mask: colors.mask, lens: colors.lens,
    emblem: colors.emblem, accent: colors.accent, cape: colors.cape, coat: colors.coat, trim: colors.trim,
    belt: colors.belt, briefs: colors.briefs, gloves: colors.glove, ring: colors.ring, boots: colors.boot,
    gear: colors.gear, gearLight: colors.gearLight,
  };
  return values[key];
}

// The colors that go with each piece: a new hero for the piece clears them, so it comes in his colors.
export const PIECE_COLOR_KEYS: Record<HeroPiece, readonly KitColor[]> = {
  suit: ["shirt", "pants"],
  head: ["skin", "hair", "mask", "lens"],
  chest: ["emblem", "accent"],
  back: ["cape"],
  coat: ["coat", "trim"],
  belt: ["belt", "briefs"],
  hands: ["gloves", "ring"],
  boots: ["boots"],
  held: ["gear", "gearLight"],
};

// Whether a kit has any piece on, without a costume under it.
export function kitWorn(kit: HeroKit | undefined): boolean {
  return kit !== undefined && HERO_PIECES.some((piece) => piece !== "suit" && kit.pieces[piece] !== undefined && kit.pieces[piece] !== "none");
}

const mixed = new Map<string, HeroSpec>();

// The hero a kit makes, over a costume's hero or over nothing: each piece's fields from its own hero, the shared
// colors from the piece that draws with them, then the kit's colors over the lot. Never a planet.
export function mixHero(base: HeroId | undefined, kit: HeroKit): HeroSpec {
  const key = `${base ?? ""}|${JSON.stringify(kit.pieces)}|${JSON.stringify(kit.colors)}`;
  const known = mixed.get(key);
  if (known !== undefined) {
    return known;
  }
  const suited = base !== undefined;
  const baseSpec = base === undefined ? undefined : HERO_BY_ID.get(base);
  const sourceOf = (piece: HeroPiece): HeroSpec | undefined => {
    const id = kit.pieces[piece] ?? base;
    const source = id === undefined || id === "none" ? undefined : HERO_BY_ID.get(id);
    return source !== undefined && hasPiece(source, piece, suited) ? source : undefined;
  };
  const suit = sourceOf("suit") ?? baseSpec;
  const hero: Record<string, unknown> = {
    id: base ?? kit.powers ?? "superman", label: baseSpec?.label ?? "Hero", team: baseSpec?.team ?? "More Heroes",
    shirt: suit?.shirt ?? BLACK, pants: suit?.pants ?? BLACK, shoes: suit?.shoes ?? BLACK,
  };
  for (const piece of HERO_PIECES) {
    const source = sourceOf(piece);
    const fields = piece === "head" && !suited ? OWN_HEAD_FIELDS : PIECE_FIELDS[piece];
    for (const field of fields) {
      if (source?.[field] !== undefined) {
        hero[field] = source[field];
      }
    }
  }
  if (!suited && (hero.masks as readonly HeroMask[] | undefined ?? []).length === 0 && (hero.head as readonly HeroHead[] | undefined ?? []).length === 0) {
    // A gem alone leaves his hair as it is.
    delete hero.hairStyle;
  }
  for (const { field, pieces } of SHARED_FIELDS) {
    const giver = pieces.map(sourceOf).find((source) => source?.[field] !== undefined);
    if (giver !== undefined) {
      hero[field] = giver[field];
    }
  }
  const colors = kit.colors;
  const set = (field: keyof HeroSpec, color: string | undefined, onlyIfThere = false) => {
    if (color !== undefined && (!onlyIfThere || hero[field] !== undefined)) {
      hero[field] = color;
    }
  };
  if (suited) {
    set("shirt", colors.shirt);
    set("pants", colors.pants);
    set("skin", colors.skin);
    set("hair", colors.hair);
  }
  set("mask", colors.mask);
  set("lens", colors.lens);
  set("emblemColor", colors.emblem);
  set("accent", colors.accent);
  set("cape", colors.cape);
  set("coatColor", colors.coat, true);
  set("sleeves", colors.coat, true);
  set("trim", colors.trim);
  set("belt", colors.belt, true);
  set("briefs", colors.briefs, true);
  set("gloves", colors.gloves, true);
  set("cuffs", colors.gloves, true);
  set("ring", colors.ring, true);
  set("boots", colors.boots, true);
  set("gear", colors.gear);
  set("gearLight", colors.gearLight);
  if (colors.boots !== undefined && hero.boots !== undefined) {
    hero.shoes = colors.boots;
  }
  const spec = hero as unknown as HeroSpec;
  if (mixed.size >= 200) {
    mixed.clear();
  }
  mixed.set(key, spec);
  return spec;
}

// The hero a look wears: a costume's hero, with his kit's pieces swapped in, or the pieces alone over his own
// clothes, or undefined.
export function lookHero(look: { hero?: HeroId; heroKit?: HeroKit }): HeroSpec | undefined {
  if (look.hero !== undefined) {
    return look.heroKit === undefined ? HERO_BY_ID.get(look.hero) : mixHero(look.hero, look.heroKit);
  }
  return kitWorn(look.heroKit) ? mixHero(undefined, look.heroKit as HeroKit) : undefined;
}

// Whose powers a look fights with: the costume's hero, else the kit's powers.
export function heroPowers(look: { hero?: HeroId; heroKit?: HeroKit }): HeroId | undefined {
  return look.hero ?? look.heroKit?.powers;
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

// A kit from outside (a setting, an extension, the maker), a field at a time: a piece that isn't "none" or a hero with
// that piece, a color that isn't #rrggbb, or powers that aren't a hero are dropped. Undefined when it isn't an object.
export function readHeroKit(value: unknown): HeroKit | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  const fields = value as Record<string, unknown>;
  const kit: HeroKit = { pieces: {}, colors: {} };
  const pieces = typeof fields.pieces === "object" && fields.pieces !== null ? fields.pieces as Record<string, unknown> : {};
  for (const piece of HERO_PIECES) {
    const id = pieces[piece];
    if (id === "none") {
      kit.pieces[piece] = "none";
    } else if (isHeroId(id) && hasPiece(HERO_BY_ID.get(id) as HeroSpec, piece)) {
      kit.pieces[piece] = id;
    }
  }
  const colors = typeof fields.colors === "object" && fields.colors !== null ? fields.colors as Record<string, unknown> : {};
  for (const key of KIT_COLORS) {
    const color = colors[key];
    if (typeof color === "string" && HEX_COLOR.test(color)) {
      kit.colors[key] = color;
    }
  }
  if (isHeroId(fields.powers)) {
    kit.powers = fields.powers;
  }
  return kit;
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
  accessoryColor?: string;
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
  if (hero.tie !== undefined) {
    worn.tie = hero.tie;
  }
  if (hero.accessoryColor !== undefined) {
    worn.accessoryColor = hero.accessoryColor;
  }
  return worn;
}

// The look as drawn with hero pieces over his own clothes: he keeps his race, skin, hair, eyes, and clothes; a mask
// brings the hair style it needs, boots cover bare shins and toes, and a coat or sleeves cover bare arms.
export function geared<Look extends Wearer>(look: Look, hero: HeroSpec): Look {
  const worn: Look = { ...look };
  if (hero.hairStyle !== undefined) {
    worn.hairStyle = hero.hairStyle;
  }
  if (hero.boots !== undefined) {
    worn.shoes = hero.shoes;
    worn.shorts = false;
    worn.flipFlops = false;
  }
  if (hero.coat !== undefined || hero.sleeves !== undefined) {
    worn.sleeveless = false;
  }
  return worn;
}

export type HeroColorKey =
  | "cape" | "emblem" | "accent" | "mask" | "belt" | "briefs" | "boot" | "glove" | "lens" | "gem" | "coat" | "trim"
  | "gear" | "gearLight" | "ring" | "flame" | "flameCore" | "moss" | "detail" | "partA" | "partB" | "partC" | "partD";

// The costume's own colors, for its palette keys. A part a hero doesn't have is never drawn, so its color is moot.
export function heroColors(hero: HeroSpec | undefined): Record<HeroColorKey, string> {
  const patches = hero?.patches ?? [BLACK, BLACK, BLACK, BLACK];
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
    coat: hero?.coatColor ?? hero?.sleeves ?? BLACK,
    trim: hero?.trim ?? WHITE,
    gear: hero?.gear ?? BLACK,
    gearLight: hero?.gearLight ?? WHITE,
    ring: hero?.ring ?? WHITE,
    // Fire: the hair's color at the edges, a hot yellow inside.
    flame: hero?.hair ?? "#FF9A1F",
    flameCore: "#FFE85A",
    moss: hero?.moss ?? GREEN,
    detail: hero?.detail ?? BLACK,
    partA: patches[0],
    partB: patches[1],
    partC: patches[2],
    partD: patches[3],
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
  if (hero.planet === true) {
    drawPlanet(canvas, view);
    return;
  }
  // His hands, found before anything is drawn over them.
  const hands: Point[] = [];
  canvas.each((key, x, y) => {
    if (key === "skin" && y <= 12 && !inHead(x, y, side)) {
      hands.push([x, y]);
    }
  });
  if (hero.patches !== undefined) {
    patchwork(canvas, hands, side);
  }
  // The suit first: scales, moss, belt, briefs, boots, and what's on the legs.
  canvas.each((key, x, y) => {
    if (hero.scales === true && key === "shirt" && y >= 7 && y <= 10 && (x + y) % 2 === 0) {
      canvas.set(x, y, "shirtShade");
    }
    if (hero.belt !== undefined && key === "shirtShade" && y === 11) {
      canvas.set(x, y, hero.beltStripes === true && x % 2 === 1 ? "trim" : "belt");
    }
    if (hero.briefs !== undefined && key === "pants" && y === 12) {
      canvas.set(x, y, "briefs");
    }
    if (hero.boots !== undefined && (key === "pants" || key === "pantsShade") && y >= 14) {
      canvas.set(x, y, "boot");
    } else if (hero.fishnets === true && (key === "pants" || key === "pantsShade") && y >= 13 && (x + y) % 2 === 0) {
      canvas.set(x, y, "skinShade");
    } else if (hero.legStripes === true && (key === "pants" || key === "pantsShade") && y >= 12 && y % 2 === 1) {
      canvas.set(x, y, "trim");
    }
  });
  if (hero.moss !== undefined) {
    mossy(canvas, side);
  }
  if (hero.coat !== undefined || hero.sleeves !== undefined) {
    canvas.recolor("sleeve", "coat");
    canvas.recolor("sleeveShade", "coatShade");
    if (hero.puffy === true && side !== "side") {
      puffed(canvas);
    }
  }
  if (hero.shortSleeves === true) {
    // A tee: sleeves to the elbow, two pixels down the arm from the shoulder.
    canvas.each((key, x, y) => {
      if ((key === "sleeve" || key === "sleeveShade") && Math.abs(y - 7) >= 2 && !inHead(x, y, side)) {
        canvas.set(x, y, key === "sleeve" ? "skin" : "skinShade");
      }
    });
  }
  // Hands, and the sleeve just above them for cuffs.
  for (const [x, y] of hero.patches === undefined ? hands : []) {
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
  if (hero.coat !== undefined) {
    drawCoat(canvas, hero.coat, view);
  }
  if (hero.emblem !== undefined) {
    drawEmblem(canvas, hero.emblem, side);
  }
  if (hero.lasso === true) {
    drawLasso(canvas, side);
  }
  if (hero.ring !== undefined) {
    // On his right hand: the left one on screen from the front, the right one from behind.
    const hand = pickHand(hands, side === "back" ? "right" : "left");
    if (hand !== undefined) {
      canvas.set(hand[0], hand[1], "ring");
    }
  }
  if (hero.back !== undefined) {
    drawBack(canvas, hero.back, view);
  }
  for (const mask of hero.masks ?? []) {
    drawMask(canvas, mask, side);
  }
  for (const touch of hero.head ?? []) {
    drawHead(canvas, touch, view);
  }
  if (hero.gem !== undefined && side === "front") {
    points(canvas, [[4, 2], [5, 2]], "gem");
  } else if (hero.gem !== undefined && side === "side") {
    canvas.set(7, 2, "gem");
  }
  if (hero.held !== undefined && HOLDING_POSES.has(view.pose) && !view.seated) {
    const hand = pickHand(hands, side === "back" ? "left" : "right");
    if (hand !== undefined) {
      drawHeld(canvas, hero.held, hand, side);
    }
  }
  if (hero.stretchy === true && view.pose === "cheer") {
    stretched(canvas, hands, side);
  }
}

// Poses with a hand free at his side, or up in a cheer, to hold something.
const HOLDING_POSES: ReadonlySet<Pose> = new Set<Pose>(["stand", "walk", "talk", "cheer"]);

// The hand furthest to one side of the screen, or the only one from the side.
function pickHand(hands: readonly Point[], toward: "left" | "right"): Point | undefined {
  let best: Point | undefined;
  for (const hand of hands) {
    if (best === undefined || (toward === "left" ? hand[0] < best[0] : hand[0] > best[0])) {
      best = hand;
    }
  }
  return best;
}

// Each arm and leg its own color; the shoes go with the legs.
function patchwork(canvas: Canvas, hands: readonly Point[], side: RaceSide): void {
  // From behind, his left is on the screen's left.
  const [leftArm, rightArm, leftLeg, rightLeg]: PaletteKey[] = side === "back"
    ? ["partB", "partA", "partD", "partC"]
    : ["partA", "partB", "partC", "partD"];
  canvas.each((key, x, y) => {
    if ((key === "sleeve" || key === "sleeveShade") && !inHead(x, y, side)) {
      canvas.set(x, y, side === "side" || x < 5 ? leftArm : rightArm);
    } else if ((key === "pants" || key === "pantsShade" || key === "shoes") && y >= 13) {
      canvas.set(x, y, side === "side" ? leftLeg : x < 5 ? leftLeg : rightLeg);
    }
  });
  for (const [x, y] of hands) {
    canvas.set(x, y, side === "side" || x < 5 ? leftArm : rightArm);
  }
}

// Moss in spots over everything below the head, and roots winding through it.
function mossy(canvas: Canvas, side: RaceSide): void {
  const body = new Set<PaletteKey>([
    "shirt", "shirtShade", "pants", "pantsShade", "sleeve", "sleeveShade", "shoes", "skin",
  ]);
  canvas.each((key, x, y) => {
    if (key === null || !body.has(key) || inHead(x, y, side)) {
      return;
    }
    if ((x * 3 + y * 5) % 7 === 0) {
      canvas.set(x, y, "moss");
    } else if ((x + y * 2) % 9 === 4 && y >= 8) {
      canvas.set(x, y, "gear");
    }
  });
  // Moss creeping up his face, too.
  if (side === "front") {
    points(canvas, [[2, 5], [7, 3]], "moss");
    points(canvas, [[3, 3], [6, 3]], "hair");
  } else if (side === "side") {
    points(canvas, [[4, 5]], "moss");
    canvas.set(6, 3, "hair");
  }
}

// Puffed sleeves bulge a pixel out at the shoulder and upper arm.
function puffed(canvas: Canvas): void {
  canvas.each((key, x, y) => {
    if ((key === "coat" || key === "coatShade") && (x === 1 || x === 8) && y >= 7 && y <= 9) {
      behind(canvas, x === 1 ? 0 : 9, y, "coatShade");
    }
  });
}

// A jacket and a trench open down the front over the shirt; a robe closes below the belt and falls to his feet.
function drawCoat(canvas: Canvas, kind: "jacket" | "trench" | "robe", view: HeroView): void {
  const { side, seated } = view;
  const under = new Set<PaletteKey | null>([
    "shirt", "shirtShade", "belt", "pants", "pantsShade", "boot", "emblem", "accent",
  ]);
  const cover = (x: number, y: number, key: PaletteKey = "coat") => {
    if (under.has(canvas.get(x, y))) {
      canvas.set(x, y, key);
    }
  };
  const hem = kind === "jacket" ? 11 : seated ? 12 : kind === "trench" ? 13 : 14;
  if (side === "back") {
    for (let y = 7; y <= hem; y++) {
      for (let x = 2; x <= 7; x++) {
        if (y <= 12) {
          cover(x, y, x === 2 || x === 7 ? "coatShade" : "coat");
        } else {
          canvas.set(x, y, "coat");
        }
      }
    }
    if (kind === "trench") {
      canvas.rect(3, 10, 4, 1, "coatShade");
    }
    return;
  }
  if (side === "side") {
    for (let y = 7; y <= Math.min(hem, 12); y++) {
      for (let x = 3; x <= 5; x++) {
        cover(x, y);
      }
    }
    for (let y = 13; y <= hem; y++) {
      for (let x = 3; x <= (kind === "robe" ? 6 : 5); x++) {
        if (canvas.get(x, y) !== "shoes") {
          canvas.set(x, y, "coat");
        }
      }
      behind(canvas, 2, y, "coatShade");
    }
    if (kind !== "jacket") {
      behind(canvas, 2, 12, "coatShade");
    }
    if (kind === "robe") {
      for (let y = 12; y <= hem; y++) {
        canvas.set(6, y, "trim");
      }
    }
    return;
  }
  for (let y = 7; y <= 11; y++) {
    for (const x of [2, 3, 6, 7]) {
      cover(x, y);
    }
  }
  // Lapels.
  points(canvas, [[3, 7], [6, 7]], "coatShade");
  if (kind === "trench") {
    // The belt's ends, and the skirt flaring past the knees.
    points(canvas, [[2, 10], [3, 10], [6, 10], [7, 10]], "coatShade");
    for (let y = 12; y <= hem; y++) {
      canvas.set(2, y, "coat");
      canvas.set(7, y, "coat");
    }
    points(canvas, [[3, 12], [6, 12]], "coat");
  } else if (kind === "robe") {
    for (let y = 12; y <= hem; y++) {
      for (let x = 2; x <= 7; x++) {
        canvas.set(x, y, x === 4 || x === 5 ? "trim" : "coat");
      }
    }
    for (let y = 8; y <= 11; y++) {
      cover(3, y, "trim");
      cover(6, y, "trim");
    }
  }
}

// A rope coiled at the hip.
function drawLasso(canvas: Canvas, side: RaceSide): void {
  if (side === "front") {
    points(canvas, [[7, 12], [7, 13]], "gear");
    behind(canvas, 8, 12, "gear");
  } else if (side === "side") {
    points(canvas, [[3, 12], [3, 13]], "gear");
  } else {
    points(canvas, [[2, 12], [2, 13]], "gear");
  }
}

// A hammer hangs head down from his hand, or goes up head first on a cheer; a staff stands taller than him beside it.
function drawHeld(canvas: Canvas, kind: "hammer" | "staff", hand: Point, side: RaceSide): void {
  const [x, y] = hand;
  const raised = y <= 5;
  if (kind === "hammer") {
    if (raised) {
      canvas.set(x, y - 1, "gear");
      canvas.rect(x - 1, y - 3, 3, 2, "gearLight");
    } else {
      canvas.set(x, y + 1, "gear");
      canvas.rect(x - 1, y + 2, 3, 2, "gearLight");
    }
    return;
  }
  if (side === "side" && !raised) {
    // Held out in front of him, clear of his face, the hand reaching for it.
    const key = canvas.get(x, y) ?? "skin";
    canvas.set(x, y, "sleeveShade");
    canvas.set(7, y, key);
    for (let row = 2; row <= 15; row++) {
      if (row !== y) {
        behind(canvas, 8, row, "gear");
        if (row >= 7) {
          canvas.set(8, row, "gear");
        }
      }
    }
    points(canvas, [[8, 0], [8, 1], [9, 1]], "gearLight");
    behind(canvas, 7, 1, "gearLight");
    canvas.set(8, y, key);
    return;
  }
  const shaft = side === "side" ? x + 1 : x >= 5 ? Math.min(9, x + 1) : Math.max(0, x - 1);
  const top = raised ? y - 4 : y - 9;
  const bottom = raised ? y + 5 : 15;
  for (let row = top + 2; row <= bottom; row++) {
    if (!(shaft === x && row === y)) {
      canvas.set(shaft, row, "gear");
    }
  }
  // Its head: a star or a lantern, two pixels tall with a pixel out each side.
  points(canvas, [[shaft, top], [shaft, top + 1], [shaft - 1, top + 1], [shaft + 1, top + 1]], "gearLight");
}

// Arms that stretch on up out of the frame.
function stretched(canvas: Canvas, hands: readonly Point[], side: RaceSide): void {
  for (const [x, y] of hands) {
    const key = canvas.get(x, y);
    if (y > 3 || key === null) {
      continue;
    }
    const sleeve: PaletteKey = side === "side" ? "sleeveShade" : "sleeve";
    for (let row = -1; row <= y; row++) {
      canvas.set(x, row, sleeve);
    }
    canvas.set(x, -2, key);
  }
}

// The head's own touches, over the mask and hair.
function drawHead(canvas: Canvas, touch: HeroHead, view: HeroView): void {
  const { side } = view;
  const flick = view.step % 2;
  switch (touch) {
    case "mustache":
      if (side === "front") {
        canvas.rect(3, 5, 4, 1, "hair");
      } else if (side === "side") {
        points(canvas, [[6, 5], [7, 5]], "hair");
      }
      return;
    case "widowsPeak":
      if (side === "front") {
        points(canvas, [[2, 2], [7, 2]], "skin");
        points(canvas, [[4, 2], [5, 2]], "hair");
      }
      return;
    case "goatee":
      if (side === "front") {
        points(canvas, [[4, 6], [5, 6]], "detail");
      } else if (side === "side") {
        points(canvas, [[6, 6], [7, 6]], "detail");
      }
      return;
    case "markings":
      if (side === "front") {
        points(canvas, [[3, 5], [6, 5], [2, 3], [7, 3], [4, 1], [5, 1]], "detail");
      } else if (side === "side") {
        points(canvas, [[6, 5], [7, 3], [6, 1]], "detail");
      }
      return;
    case "sunken":
      if (side === "front") {
        points(canvas, [[3, 3], [6, 3], [3, 5], [6, 5]], "skinShade");
      } else if (side === "side") {
        points(canvas, [[6, 3], [6, 5]], "skinShade");
      }
      return;
    case "cigarette":
      // Out of the corner of his mouth, with a wisp of smoke curling up off the tip.
      if (side === "front") {
        points(canvas, [[6, 5], [7, 5]], "gear");
        canvas.set(8, 5, "gearLight");
        points(canvas, flick === 0 ? [[9, 4], [8, 3], [9, 2]] : [[8, 4], [9, 3], [8, 2]], "detail");
      } else if (side === "side") {
        canvas.set(8, 5, "gear");
        canvas.set(9, 5, "gearLight");
        points(canvas, flick === 0 ? [[9, 3], [8, 2]] : [[8, 3], [9, 2]], "detail");
      }
      return;
    case "bigEars":
      if (side === "side") {
        points(canvas, [[3, 3], [4, 3], [3, 2], [4, 2], [2, 1], [3, 1], [2, 0], [3, 0], [1, -1], [2, -1]], "skin");
        canvas.set(1, -2, "skin");
        points(canvas, [[3, 2], [3, 1], [2, 0]], "detail");
        return;
      }
      for (const [x, y] of [[1, 4], [1, 3], [1, 2], [0, 3], [0, 2], [0, 1], [0, 0], [0, -1]] as const) {
        canvas.set(x, y, "skin");
        canvas.set(9 - x, y, "skin");
      }
      if (side === "front") {
        points(canvas, [[1, 3], [8, 3], [1, 2], [8, 2], [0, 1], [9, 1]], "detail");
      }
      return;
    case "flame":
      drawFlame(canvas, side, flick);
      return;
    case "hairOut":
      if (side === "side") {
        points(canvas, [[3, -1], [4, -1], [5, -1], [3, -2]], "hair");
      } else {
        points(canvas, [[3, -1], [4, -1], [6, -1], [5, -2]], "hair");
      }
      return;
  }
}

// Hair of fire that flickers between two frames. Each row is x = 0 to 9: F the flame, C its core.
const FLAMES: Record<RaceSide, readonly (readonly string[])[]> = {
  front: [
    ["...F..F...", "..FCFFCF..", "..FCCCCF..", "..FFFFFF.."],
    ["....F..F..", "..FFCFCF..", "..FCCCCF..", "..FFFFFF.."],
  ],
  back: [
    ["...F..F...", "..FCFFCF..", "..FCCCCF..", "..FCCCCF..", "..FFFFFF.."],
    ["....F..F..", "..FFCFCF..", "..FCCCCF..", "..FCCCCF..", "..FFFFFF.."],
  ],
  side: [
    [".F..F.....", "..FCFFCF..", "..FCCCCF..", "..FFFFFF..", "..FF......"],
    ["..F..F....", ".FFCFCF...", "..FCCCCF..", "..FFFFFF..", "..FF......"],
  ],
};

function drawFlame(canvas: Canvas, side: RaceSide, flick: number): void {
  FLAMES[side][flick].forEach((row, index) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== ".") {
        canvas.set(x, index - 2, row[x] === "C" ? "flameCore" : "flame");
      }
    }
  });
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
  // Orbits crossing round a nucleus.
  atom: { emblem: [[3, 8], [6, 8], [3, 10], [6, 10], [4, 9], [5, 9]], accent: [[4, 9]] },
  cross: { emblem: [[4, 7], [5, 7], [3, 8], [4, 8], [5, 8], [6, 8], [4, 9], [5, 9], [4, 10], [5, 10]] },
  // A point up, arms out, and two feet.
  star: { emblem: [[4, 7], [5, 7], [3, 8], [4, 8], [5, 8], [6, 8], [4, 9], [5, 9], [3, 10], [6, 10]] },
  smallBolt: { emblem: [[5, 7], [5, 8], [4, 9], [5, 9], [4, 10]] },
  // A bolt from the shoulder: down, a jog across, and down again.
  zigzag: { emblem: [[7, 7], [6, 8], [4, 9], [5, 9], [6, 9], [4, 10], [3, 11]] },
  // A cord round the neck and its pendant.
  totem: { accent: [[3, 7], [6, 7]], emblem: [[4, 8], [5, 8]] },
  // A collar across the shoulders and an amulet at its middle.
  amulet: { accent: [[2, 7], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7]], emblem: [[4, 8], [5, 8]] },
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

function drawBack(canvas: Canvas, kind: NonNullable<HeroSpec["back"]>, view: HeroView): void {
  const { side, seated } = view;
  const flutter = isStepping(view.pose) && (view.step === 1 || view.step === 3);
  if (kind === "sword") {
    // Slung across his back, the hilt up over his right shoulder.
    if (side === "back") {
      points(canvas, [[2, 11], [3, 10], [4, 9], [5, 8], [6, 7]], "gearLight");
      points(canvas, [[7, 6], [8, 5]], "gear");
      points(canvas, [[6, 6], [7, 7]], "gear");
    } else if (side === "side") {
      for (let y = 7; y <= 11; y++) {
        behind(canvas, 2, y, "gearLight");
      }
      behind(canvas, 2, 6, "gear");
      behind(canvas, 2, 5, "gear");
      behind(canvas, 1, 4, "gear");
    } else {
      behind(canvas, 1, 6, "gear");
      behind(canvas, 1, 5, "gear");
      behind(canvas, 0, 4, "gear");
      behind(canvas, 0, 6, "gear");
    }
    return;
  }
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
  // A cape hangs to the calves, a short one to the waist, and a cloak to the floor.
  const bottom = kind === "shortCape" ? 10 : seated ? 12 : kind === "cloak" ? 14 : 13;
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
    case "helmet":
    case "fateHelmet":
      drawHelmet(canvas, mask, side);
      return;
    case "openHelmet":
      // A war helmet over the brow, with cheek guards and a crest, the face and hair left out.
      if (side === "side") {
        canvas.rect(3, 0, 5, 1, "mask");
        canvas.rect(3, 1, 6, 2, "mask");
        canvas.rect(4, 3, 1, 3, "mask");
        points(canvas, [[4, -1], [5, -1]], "mask");
        canvas.set(4, 2, "maskShade");
      } else {
        canvas.rect(2, 0, 6, 1, "mask");
        canvas.rect(2, 1, 6, 2, "mask");
        points(canvas, [[4, -1], [5, -1], [4, -2]], "mask");
        if (side === "front") {
          canvas.rect(2, 3, 1, 3, "mask");
          canvas.rect(7, 3, 1, 3, "mask");
          canvas.rect(3, 2, 4, 1, "maskShade");
        } else {
          canvas.rect(4, 0, 2, 3, "maskShade");
        }
      }
      return;
    case "goggles":
      // Two big round lenses on a strap.
      if (side === "front") {
        points(canvas, [[1, 3], [8, 3], [4, 3], [5, 3], [2, 4], [7, 4]], "mask");
        canvas.rect(2, 3, 2, 1, "lens");
        canvas.rect(6, 3, 2, 1, "lens");
        points(canvas, [[3, 4], [6, 4]], "lens");
      } else if (side === "side") {
        canvas.rect(3, 3, 3, 1, "mask");
        points(canvas, [[6, 3], [7, 3], [7, 4], [8, 3]], "lens");
        points(canvas, [[6, 4], [8, 4]], "mask");
      } else {
        canvas.rect(1, 3, 8, 1, "mask");
      }
      return;
    case "visorBand":
      // A band of glass across his eyes, framed in the suit's color.
      if (side === "front") {
        canvas.rect(2, 4, 6, 1, "lens");
        canvas.rect(2, 3, 6, 1, "mask");
        points(canvas, [[1, 3], [1, 4], [8, 3], [8, 4]], "mask");
      } else if (side === "side") {
        canvas.rect(6, 4, 3, 1, "lens");
        canvas.rect(4, 3, 5, 1, "mask");
        canvas.set(4, 4, "mask");
      } else {
        canvas.rect(1, 3, 8, 2, "mask");
      }
      return;
    case "split":
      drawSplitMask(canvas, side);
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

// A helmet over the whole head, a little wider than it, with two lenses for eyes; Fate's has a T cut in it instead.
function drawHelmet(canvas: Canvas, kind: "helmet" | "fateHelmet", side: RaceSide): void {
  if (side === "side") {
    canvas.rect(3, 0, 5, 1, "mask");
    canvas.rect(2, 1, 7, 5, "mask");
    canvas.rect(3, 6, 5, 1, "maskShade");
    canvas.set(8, 1, null);
    if (kind === "fateHelmet") {
      points(canvas, [[6, 3], [7, 3], [8, 3], [7, 4], [7, 5]], "lens");
    } else {
      points(canvas, [[7, 3], [8, 3]], "lens");
    }
    return;
  }
  canvas.rect(2, 0, 6, 1, "mask");
  canvas.rect(1, 1, 8, 5, "mask");
  canvas.rect(2, 6, 6, 1, "maskShade");
  canvas.set(1, 1, null);
  canvas.set(8, 1, null);
  if (side === "back") {
    canvas.rect(4, 1, 2, 4, "maskShade");
    return;
  }
  if (kind === "fateHelmet") {
    canvas.rect(2, 3, 6, 1, "lens");
    canvas.rect(4, 4, 2, 2, "lens");
  } else {
    points(canvas, [[2, 3], [3, 3], [6, 3], [7, 3]], "lens");
  }
  canvas.set(3, 1, "maskShade");
}

// Two colors down the middle of the face, and one eye: the mask on the left half, the trim on the right. The mouth is
// left out for a goatee.
function drawSplitMask(canvas: Canvas, side: RaceSide): void {
  if (side === "side") {
    canvas.rect(3, 0, 4, 1, "trim");
    canvas.rect(3, 1, 5, 5, "trim");
    canvas.rect(6, 1, 2, 5, "mask");
    canvas.set(8, 4, "mask");
    canvas.set(7, 3, "lens");
    return;
  }
  const [left, right]: PaletteKey[] = side === "back" ? ["trim", "mask"] : ["mask", "trim"];
  canvas.rect(3, 0, 2, 1, left);
  canvas.rect(5, 0, 2, 1, right);
  canvas.rect(2, 1, 3, 5, left);
  canvas.rect(5, 1, 3, 5, right);
  if (side === "front") {
    // His one eye, a slit on the dark side.
    points(canvas, [[5, 4], [6, 4]], "lens");
  }
}

// Mogo's surface as it wraps round him, x = 0 to 19 for each of his ten rows: L land, C cloud, . grass. The band
// covers the fifth and sixth rows.
const PLANET_MAP = [
  "LL....CC..LLL......C",
  "LLL..CCCC..LL...LL..",
  ".LL.......LLL..LLLL.",
  "..........L...CCLL..",
  "....................",
  "....................",
  "..LLL.....CC....LL..",
  ".LLLLL..CCC....LLL..",
  "..LL.........LL....C",
  "CC.......LLL....CC..",
];
// Where each of his rows starts and ends.
const PLANET_ROWS: readonly Point[] = [[2, 7], [1, 8], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [1, 8], [2, 7]];

// Mogo: no guy, a planet. He floats off the floor and bobs as he goes, turning a quarter each step; at a desk he
// hovers at the seat; he naps lower, lies on the floor when downed, bounces on a cheer, and jitters in a panic. A
// black band with the lantern on its front goes round his middle.
function drawPlanet(canvas: Canvas, view: HeroView): void {
  const { side, pose, step } = view;
  canvas.rect(0, -2, 10, 18, null);
  let top = 2;
  if (pose === "down") {
    top = 6;
  } else if (pose === "sleep") {
    top = 5;
  } else if (view.seated) {
    top = 4;
  } else if (pose === "cheer") {
    top = step === 0 ? 0 : 2;
  } else if (pose === "panic") {
    top = step % 2 === 0 ? 1 : 3;
  } else if (isStepping(pose)) {
    top = 2 - (step % 2);
  }
  const turn = (side === "back" ? 10 : side === "side" ? 15 : 0) + (isStepping(pose) ? step * 5 : 0);
  PLANET_ROWS.forEach(([from, to], row) => {
    for (let x = from; x <= to; x++) {
      const ground = PLANET_MAP[row][(x + turn) % 20];
      let key: PaletteKey = ground === "L" ? "partA" : ground === "C" ? "partB" : "skin";
      if (key === "skin" && (x === to || row === 9 || (row === 8 && x >= 6))) {
        key = "skinShade";
      }
      canvas.set(x, top + row, key);
    }
  });
  // Shine up on the top left.
  for (const [x, y] of [[2, 1], [3, 1], [1, 2]] as const) {
    if (canvas.get(x, top + y) === "skin") {
      canvas.set(x, top + y, "partC");
    }
  }
  canvas.rect(0, top + 4, 10, 2, "mask");
  if (side === "back") {
    return;
  }
  // The lantern: a ring on a black plate, on the front, or round toward the way he faces.
  const left = side === "front" ? 3 : 5;
  canvas.rect(left, top + 3, 4, 4, "mask");
  points(canvas, [[left + 1, top + 3], [left + 2, top + 3], [left, top + 4], [left + 3, top + 4], [left, top + 5],
    [left + 3, top + 5], [left + 1, top + 6], [left + 2, top + 6]], "emblem");
}
