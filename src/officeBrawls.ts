// Pure: hero brawls. When guys in the room wear DC heroes (All DC, or their own look), now and then a few of the free
// ones square off and have it out in the middle of the floor: not an event, just something that happens. Each fights
// with his own power: heat vision, a ring's construct in his corps' color, batarangs, the lasso, the Canary Cry, a
// stretch, vines, a backwards spell, a hammer, a flurry at super speed. Blows pop comic words, some knock a guy flat
// seeing stars for a moment, then he's up again. When it's over the one who landed the most strikes a pose, the rest
// grumble, and everyone goes back to what he was doing. The more heroes in the room, the more often it happens.

import { HeroId, heroSpec } from "./pixelHeroes";

export type BrawlFrequency = "off" | "rare" | "normal" | "often";

export const BRAWL_FREQUENCIES: readonly BrawlFrequency[] = ["off", "rare", "normal", "often"];

export function brawlFrequency(value: unknown): BrawlFrequency {
  return BRAWL_FREQUENCIES.includes(value as BrawlFrequency) ? (value as BrawlFrequency) : "normal";
}

// How a power looks going from him to his foe. punch: up close. flurry: up close, three blows at super speed. slam: a
// hammer, a mace, or plain strength, with a shockwave. laser, bolt, fireball: a beam, a crackle, a ball across.
// ring: a lantern's beam with a construct on the end. thrown: a batarang (or a bullet) spinning across. arrow: an
// arrow. sonic: rings of sound (or a wave of water). lasso: a golden rope. stretch: an arm across the room. vines:
// vines up out of the floor. magic: sparkles and a circle of runes. sword: a slash.
export type PowerStyle =
  | "punch" | "flurry" | "slam" | "laser" | "bolt" | "fireball" | "ring" | "thrown" | "arrow" | "sonic" | "lasso" | "stretch"
  | "vines" | "magic" | "sword";

export interface HeroPower {
  // What it's called, for the docs.
  move: string;
  style: PowerStyle;
  color: string;
  // Tiles off he can use it from: about one for a punch.
  reach: number;
  // Hits flying around the room, not run on foot: hovers a little off the floor.
  flies: boolean;
  // Tiles a second closing in.
  speed: number;
  // What pops off a hit, and what he calls out.
  words: readonly string[];
  cries: readonly string[];
}

const MELEE = 1.1;
const RUN = 5.6;

function power(move: string, style: PowerStyle, color: string, words: readonly string[], cries: readonly string[], options: { reach?: number; flies?: boolean; speed?: number } = {}): HeroPower {
  const ranged = style !== "punch" && style !== "flurry" && style !== "slam" && style !== "sword";
  return { move, style, color, reach: options.reach ?? (ranged ? 3 : MELEE), flies: options.flies === true, speed: options.speed ?? RUN, words, cries };
}

const RING_WORDS = ["FWOOSH!", "KRANG!", "WHAMM!", "SHOOM!"];

export const HERO_POWERS: Record<HeroId, HeroPower> = {
  superman: power("heat vision", "laser", "#FF3030", ["ZARK!", "SIZZLE!", "POW!"], ["Up, up, and—POW!", "Easy now.", "I'm holding back."], { flies: true }),
  batman: power("batarang", "thrown", "#2A2C33", ["THWACK!", "KRAK!", "BAM!"], ["I'm Batman.", "Always be prepared.", "Predictable."], { reach: 3.5 }),
  wonderWoman: power("Lasso of Truth", "lasso", "#F2C230", ["YOINK!", "THWIP!", "WHAM!"], ["For Themyscira!", "Great Hera!", "Tell the truth!"]),
  flash: power("super-speed flurry", "flurry", "#FFD21F", ["ZIP!", "ZAP!", "ZOOM!", "WHOOSH!"], ["Fastest man alive!", "Too slow!", "Blink and you miss it."], { speed: 11 }),
  greenLantern: power("ring construct", "ring", "#3DDC84", RING_WORDS, ["In brightest day!", "Ring, give me a hammer!", "Will power!"], { flies: true }),
  aquaman: power("tidal wave", "sonic", "#3FA7D6", ["SPLOOSH!", "KER-SPLASH!", "GLUB!"], ["For Atlantis!", "Outrageous!", "Feel the tide!"]),
  cyborg: power("sonic cannon", "laser", "#9FE6FF", ["BZZT!", "VWOOM!", "KZZT!"], ["Booyah!", "Locked on.", "Running the numbers…"], { reach: 3.2 }),
  martianManhunter: power("phase-through punch", "punch", "#3E9B4F", ["WHUMP!", "THOOM!", "POW!"], ["I read your next move.", "Hello, Megan.", "Oreo break after this."], { flies: true }),
  greenArrow: power("boxing-glove arrow", "arrow", "#2F7D32", ["THWOK!", "BOINK!", "FWIP!"], ["Bullseye!", "Trick arrow!", "Should've ducked."], { reach: 3.6 }),
  shazam: power("lightning", "bolt", "#FFE14A", ["KRA-KOOM!", "ZAKK!", "SHAZAM!"], ["SHAZAM!", "Holy moley!", "Wisdom of Solomon!"], { flies: true }),
  robin: power("birdarang", "thrown", "#C3202F", ["THWACK!", "BIFF!", "ZONK!"], ["Holy haymaker!", "Bird's the word!", "Batman taught me that."], { reach: 3.2 }),
  nightwing: power("escrima sticks", "flurry", "#2A6BD1", ["KRAK!", "WHAP!", "TAK!"], ["Nice and easy.", "Acrobatics, baby!", "Flip!"], { speed: 7 }),
  supergirl: power("heat vision", "laser", "#FF3030", ["ZARK!", "SIZZLE!", "WHAM!"], ["For Krypton!", "Try to keep up!", "Up we go!"], { flies: true }),
  batgirl: power("batarang", "thrown", "#F2C230", ["WHAP!", "BAM!", "THWACK!"], ["Oracle's watching.", "Gotcha!", "Burnside rules!"], { reach: 3.2 }),
  hawkman: power("Nth metal mace", "slam", "#C9A24A", ["KRUNCH!", "THOOM!", "WHAMM!"], ["Thanagar strikes!", "Taste the mace!", "AAARGH!"], { flies: true }),
  zatanna: power("backwards spell", "magic", "#C08BFF", ["!WOP", "!MAB", "!KCAW"], ["!ti hctaB", "!pots", "Abracadabra!"], { reach: 3.2 }),
  raven: power("dark magic", "bolt", "#B04BFF", ["AZARATH!", "THOOM!", "SHHH!"], ["Azarath Metrion Zinthos!", "I'm not in the mood.", "Leave me alone."], { flies: true }),
  starfire: power("starbolts", "fireball", "#7CF06A", ["FWOOM!", "BLAZZ!", "ZOOM!"], ["Glorious battle!", "Do you yield?", "X'hal!"], { flies: true }),
  beastBoy: power("gorilla punch", "slam", "#6CC24A", ["GROAR!", "THUD!", "OOK!"], ["Dude!", "Gorilla time!", "Whoa, did you see that?"]),
  blueBeetle: power("scarab cannon", "laser", "#3FA7FF", ["VZZT!", "KZOOM!", "BZOW!"], ["Khaji Da, help!", "Arm cannon!", "Ay, dios mío!"], { flies: true }),
  hawkgirl: power("mace", "slam", "#E8C04A", ["KRUNCH!", "WHAM!", "THOOM!"], ["Thanagarian justice!", "Hit 'em hard!", "My turn!"], { flies: true }),
  blackCanary: power("Canary Cry", "sonic", "#E9F4FF", ["SKREEE!", "WHAAA!", "SKRONK!"], ["Cover your ears!", "Pretty bird, huh?", "AAAAAAH!"]),
  atom: power("shrinking flurry", "flurry", "#2A5BD0", ["TINY POW!", "PING!", "BIP!"], ["Size isn't everything!", "Down to the atom!", "Up here—no, down here!"], { speed: 7 }),
  firestorm: power("nuclear fire", "fireball", "#FF9A1F", ["FWOOM!", "KA-BLAM!", "SIZZLE!"], ["Flame on—wait, wrong guy.", "Nuclear man!", "Professor, now?"], { flies: true }),
  vixen: power("animal spirit", "slam", "#F0841E", ["RAWR!", "SNARL!", "WHAM!"], ["Strength of the elephant!", "Speed of the cheetah!", "Tantu Totem!"]),
  huntress: power("crossbow bolt", "arrow", "#8A3FD1", ["THWIP!", "THUNK!", "FWIP!"], ["Nobody's helpless.", "Fair warning.", "Bullseye."], { reach: 3.4 }),
  batwoman: power("batarang", "thrown", "#C8202A", ["THWACK!", "WHAP!", "KRAK!"], ["Gotham's mine too.", "Bat-time.", "Lights out."], { reach: 3.2 }),
  redHood: power("rubber bullets", "thrown", "#F2C230", ["BLAM!", "BANG!", "PWING!"], ["Relax, they're rubber.", "Hey, Bruce.", "Not pulling punches."], { reach: 3.6 }),
  superboy: power("tactile telekinesis", "slam", "#C3202F", ["WHAMM!", "KRAKA!", "THOOM!"], ["I'm not a kid!", "Conner, not Superboy.", "Watch this!"], { flies: true }),
  powerGirl: power("super-strength", "slam", "#2456C6", ["WHAMM!", "POW!", "KA-POW!"], ["Don't make me hit you.", "Eyes up here.", "Kara, two."], { flies: true }),
  steel: power("sledgehammer", "slam", "#B8C2CC", ["KLANG!", "BONG!", "THOOM!"], ["Hammer time.", "Engineering!", "Built to last."], { flies: true }),
  kidFlash: power("super-speed flurry", "flurry", "#FFD21F", ["ZIP!", "ZOOM!", "WHOOSH!"], ["Crash and burn!", "Gotta go fast!", "Whelmed!"], { speed: 10 }),
  wonderGirl: power("lasso", "lasso", "#F2C230", ["YOINK!", "WHAM!", "THWIP!"], ["Daughter of Zeus!", "Lasso up!", "My turn!"], { flies: true }),
  atrocitus: power("rage plasma", "fireball", "#E0342C", ["RAAGH!", "SPLURT!", "FWOOM!"], ["With blood and rage!", "RAAAGH!", "Burn!"], { flies: true }),
  larfleeze: power("orange construct", "ring", "#F28C28", ["MINE!", "GRAB!", "WHAMM!"], ["MINE!", "That's mine too!", "I want it!"], { flies: true }),
  sinestro: power("fear construct", "ring", "#F5D02E", RING_WORDS, ["Fear me!", "In blackest day…", "Pathetic."], { flies: true }),
  saintWalker: power("hope construct", "ring", "#4FA8FF", RING_WORDS, ["All will be well.", "Have hope!", "Peace, friend."], { flies: true }),
  indigoOne: power("compassion construct", "ring", "#6A4FD8", RING_WORDS, ["Nok!", "Tor lorek san…", "Feel it."], { flies: true }),
  starSapphire: power("love construct", "ring", "#FF6FB8", ["SMOOCH!", "WHAMM!", "SHOOM!"], ["For love!", "My heart's in it!", "Love conquers all!"], { flies: true }),
  blackHand: power("black ring", "ring", "#8A8F99", ["RISE!", "WHUMP!", "SHOOM!"], ["Rise.", "Everybody dies.", "Death is peace."], { flies: true }),
  whiteLantern: power("white light construct", "ring", "#F4F4FF", ["FWOOSH!", "SHINE!", "WHAMM!"], ["All the colors!", "Got a new trick.", "Watch the art!"], { flies: true }),
  mogo: power("gravity", "ring", "#4FA84A", ["MOGO!", "THOOM!", "KRUNCH!"], ["Mogo doesn't socialize.", "Mogo is here.", "…"], { flies: true, speed: 3 }),
  constantine: power("hellfire spell", "magic", "#FF8A3A", ["FWOOM!", "BLIMEY!", "POOF!"], ["Bloody hell.", "Got a light?", "Hold my cigarette."], { reach: 3.2 }),
  swampThing: power("vines", "vines", "#4A9A2C", ["SPLORCH!", "THWUMP!", "SKRITCH!"], ["The Green speaks.", "Rooted.", "Grow."], { reach: 3.2, speed: 3.6 }),
  doctorFate: power("ankh blast", "magic", "#F2C230", ["NABU!", "FWOOM!", "SHAZOOM!"], ["Nabu wills it.", "Fate decides.", "By the Helmet!"], { flies: true, reach: 3.2 }),
  boosterGold: power("power gauntlets", "laser", "#F2C230", ["PEW!", "ZORT!", "BZAP!"], ["Sponsored by—POW!", "Skeets, tell 'em!", "From the future!"], { flies: true }),
  plasticMan: power("stretch punch", "stretch", "#E8282B", ["BOING!", "SPROING!", "SPLAT!"], ["Stretch!", "Boing boing!", "Is this thing on?"], { reach: 3.6 }),
  blackLightning: power("lightning", "bolt", "#7FD7FF", ["KZZZT!", "ZAKK!", "BZZT!"], ["Lights out.", "Feel the power!", "Class dismissed."], { reach: 3.2 }),
  static: power("static shock", "bolt", "#5BD0FF", ["BZZT!", "ZAP!", "KRAKLE!"], ["Static shock!", "Sparkies!", "Bang-ah!"], { flies: true }),
  misterMiracle: power("Mother Box blast", "laser", "#7FE7FF", ["VWOOM!", "PING!", "ZWAP!"], ["Ta-da!", "No trap holds me!", "Escape artist!"]),
  bigBarda: power("mega rod", "slam", "#F2C230", ["KRAKA-BOOM!", "THOOM!", "WHAMM!"], ["Out of my way!", "Furies, attack!", "Scott, watch this."]),
  captainAtom: power("quantum blast", "laser", "#E0E8FF", ["ZOOM!", "KZOW!", "FWASH!"], ["Quantum field!", "Stand back!", "Captain's orders."], { flies: true }),
  stargirl: power("Cosmic Staff", "bolt", "#9FD0FF", ["ZING!", "TWINKLE!", "ZAPP!"], ["Cosmic Staff!", "Whoa, it worked!", "JSA, baby!"], { flies: true }),
  metamorpho: power("elemental fist", "slam", "#C08A4A", ["KRUMBLE!", "SPLASH!", "THOOM!"], ["Iron fist!", "Element Man!", "Rock and roll!"]),
  deathstroke: power("katana", "sword", "#D8DCE4", ["SHING!", "SLASH!", "KLANG!"], ["I'm the best there is.", "Contract's a contract.", "Too slow."]),
};

export function heroPower(hero: HeroId): HeroPower {
  return HERO_POWERS[hero];
}

// "Atrocitus (Red Lantern)" to "Atrocitus", "The Flash" to "Flash", for lines.
export function heroName(hero: HeroId): string {
  const label = heroSpec(hero)?.label ?? hero;
  return label.replace(/\s*\(.*\)$/, "").replace(/^The /, "");
}

// How long one blow takes, by style: a punch, a flurry's three, a ranged shot crossing over.
export function strikeSeconds(style: PowerStyle): number {
  switch (style) {
    case "punch":
    case "sword":
      return 0.55;
    case "flurry":
      return 0.45;
    case "slam":
      return 0.7;
    default:
      return 0.8;
  }
}

// The chance a blow knocks him flat for a moment, by style; otherwise he reels.
export function knockdownChance(style: PowerStyle): number {
  return style === "slam" ? 0.45 : style === "punch" || style === "sword" ? 0.3 : 0.22;
}

// Lines. {foe} and {hero} stand for a fighter's name.
export const CHALLENGE_LINES: readonly string[] = [
  "Bring it, {foe}!", "{foe}! You and me!", "Not today, {foe}.", "Let's settle this, {foe}.", "Sparring time!", "Outside? No. Here.",
  "You took my parking spot, {foe}.", "That was MY yogurt, {foe}.", "Who's stronger? Let's find out.", "I've been waiting for this.",
];
export const TAUNT_LINES: readonly string[] = [
  "Is that all you've got, {foe}?", "Missed me!", "Ha!", "You call that a punch?", "Ow! Okay, okay.", "Getting tired, {foe}?",
  "Watch the monitors!", "Not the coffee machine!", "My turn!", "Hold still!",
];
export const WOKEN_LINES: readonly string[] = ["Huh? Oh, it's ON.", "Who woke me?!", "Five more min—FIGHT?", "I was resting my eyes!"];
export const UP_LINES: readonly string[] = ["I'm good!", "Lucky shot.", "Ow.", "That tickled.", "Is it over?", "Still standing… now."];
export const WIN_LINES: readonly string[] = ["Undefeated!", "Good spar.", "Who's next?", "Still got it.", "Same time tomorrow?", "Too easy."];
export const LOSE_LINES: readonly string[] = ["I let you win.", "Rematch.", "My cape got caught.", "Best two out of three?", "I wasn't ready.", "Okay, okay. Good one."];
export const DRAW_LINES: readonly string[] = ["Call it a draw?", "Truce.", "Back to work, I guess.", "Lunch?", "We'll finish this later."];
export const CROWD_LINES: readonly string[] = [
  "FIGHT! FIGHT! FIGHT!", "My money's on {hero}!", "Not again…", "Who's paying for that wall?", "Someone get HR.", "They do this every week.",
  "Ooh!", "That's gotta hurt.", "Go {hero}!", "Mind the plants!", "Is this a team-building thing?", "Popcorn, anyone?",
];
export const WORKER_LINES: readonly string[] = ["Some of us are WORKING.", "Take it outside!", "Keep it down!", "Can you not?", "Headphones on.", "Ugh, heroes."];

export function fillLine(line: string, names: { foe?: string; hero?: string }): string {
  return line.replace("{foe}", names.foe ?? "pal").replace("{hero}", names.hero ?? "the cape");
}

// How long until the next brawl: about every `minutes` with two heroes in the room, and that much more often for each
// hero past two, never closer than the floor. Off, or fewer than two heroes: never.
const BRAWL_MINUTES: Record<Exclude<BrawlFrequency, "off">, { minutes: number; floor: number }> = {
  rare: { minutes: 15, floor: 120 },
  normal: { minutes: 6, floor: 45 },
  often: { minutes: 2.5, floor: 25 },
};

export function brawlGap(random: () => number, frequency: BrawlFrequency, heroes: number, first = false): number {
  if (frequency === "off" || heroes < 2) {
    return Number.POSITIVE_INFINITY;
  }
  const { minutes, floor } = BRAWL_MINUTES[frequency];
  const mean = (minutes * 60) / (heroes - 1);
  const gap = Math.max(floor, mean * (0.6 + random() * 0.8));
  return first ? gap / 2 : gap;
}

export interface BrawlCandidate {
  id: string;
  hero: HeroId;
}

export interface BrawlPlan {
  fighters: { id: string; hero: HeroId; foeId: string }[];
  // Seconds of fighting before it wraps up.
  length: number;
}

export const MAX_BRAWLERS = 6;

// Who fights whom, out of the free heroes: at least two, more the more there are (up to six); paired off, the odd one
// out jumping on someone. Undefined with fewer than two.
export function planBrawl(random: () => number, candidates: readonly BrawlCandidate[]): BrawlPlan | undefined {
  if (candidates.length < 2) {
    return undefined;
  }
  const pool = [...candidates];
  for (let index = pool.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1)) % (index + 1);
    [pool[index], pool[swap]] = [pool[swap], pool[index]];
  }
  const most = Math.min(MAX_BRAWLERS, pool.length);
  const size = Math.min(most, 2 + Math.floor(random() * (most - 1)));
  const chosen = pool.slice(0, size);
  const fighters = chosen.map((fighter, index) => {
    const partner = index ^ 1;
    const foe = partner < chosen.length ? chosen[partner] : chosen[Math.floor(random() * (chosen.length - 1)) % (chosen.length - 1)];
    return { id: fighter.id, hero: fighter.hero, foeId: foe.id };
  });
  return { fighters, length: 10 + size * 2 + random() * 6 };
}
