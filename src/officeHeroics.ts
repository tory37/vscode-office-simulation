// Pure: superhero events. Villains hit the Office like an invasion (the same warning, chase, and knockdowns), then a
// signal goes up and DC heroes swoop in: each picks a villain, closes in, and knocks him flat with a POW! Once every
// villain is down they slink off with a parting line, the heroes strike a pose, the room comes to and thanks them,
// and the heroes take off. Cartoon trouble, like the invasions: nobody's hurt.

import type { PixelGuyLook } from "./pixelGuy";
import type { HeroId } from "./pixelHeroes";
import { ATTACK_SECONDS, InvasionKindId, InvasionSpec, INVASIONS, invaderCount } from "./officeInvasions";

export type HeroEventKindId = "batSignal" | "justiceLeague" | "teenTitans" | "lanternCorps" | "speedForce";

export const HERO_EVENT_KINDS: readonly HeroEventKindId[] = ["batSignal", "justiceLeague", "teenTitans", "lanternCorps", "speedForce"];

// What goes up on the back wall until the heroes come: a bat in a spotlight, a lantern's ring, a lightning bolt, the
// League's star, or a T.
export type HeroSignal = "bat" | "lantern" | "bolt" | "star" | "titans";

// The villains' side: an invasion's moves (base) under their own names, looks, and lines.
export interface VillainSpec {
  base: InvasionKindId;
  titles: readonly string[];
  // One look per title, laid over a human guy (no race).
  looks: readonly Partial<PixelGuyLook>[];
  // Over the base invasion's: the banner, the tint, the zap's color, and the lines.
  overrides: Partial<Pick<InvasionSpec, "banner" | "tint" | "zapColor" | "wordColor" | "warning" | "taunts" | "exitLines" | "screams" | "caught" | "wake" | "doorWord" | "puff">>;
  // What a villain says as a hero knocks him down.
  beaten: readonly string[];
}

export interface HeroEventSpec {
  id: HeroEventKindId;
  label: string;
  description: string;
  signal: HeroSignal;
  signalColor: string;
  // The heroes who answer, in order; as many come as there are villains (at least two, unless the team is one).
  team: readonly HeroId[];
  villains: VillainSpec;
  // What a hero calls out as he lands, during the fight, and once it's won.
  arrive: readonly string[];
  fight: readonly string[];
  victory: readonly string[];
  // What pops off a hero's punch.
  hitWords: readonly string[];
}

export const HERO_EVENTS: Record<HeroEventKindId, HeroEventSpec> = {
  batSignal: {
    id: "batSignal",
    label: "Bat-Signal",
    description: "the Joker's gang crashes in; the Bat-Family answers the signal",
    signal: "bat",
    signalColor: "#F2C230",
    team: ["batman", "robin", "nightwing", "batgirl"],
    villains: {
      base: "raiders",
      titles: ["The Joker", "Harley Quinn", "Clown Goon", "Clown Goon", "Two-Face's Thug", "Penguin's Goon"],
      looks: [
        { skin: "#F4F1EA", hair: "#3FAF3A", hairStyle: "spiky", shirt: "#6A2C91", pants: "#6A2C91", shoes: "#E8892B", accessory: "none", tie: "#3FAF3A" },
        { skin: "#F4F1EA", hair: "#F0D27A", hairStyle: "bun", shirt: "#C3202F", pants: "#17181C", shoes: "#17181C", accessory: "none" },
        { shirt: "#3FAF3A", pants: "#6A2C91", hair: "#E2504B", hairStyle: "curly", accessory: "none" },
        { shirt: "#6A2C91", pants: "#3FAF3A", hair: "#3FA7D6", hairStyle: "curly", accessory: "none" },
        { shirt: "#E9ECEF", pants: "#17181C", hairStyle: "short", accessory: "none", tie: "#17181C" },
        { shirt: "#17181C", pants: "#17181C", hairStyle: "bald", accessory: "cap", accessoryColor: "#17181C" },
      ],
      overrides: {
        banner: "THE JOKER'S HERE",
        tint: "#8A3FD1",
        wordColor: "#B6FF3A",
        doorWord: "HA HA HA!",
        warning: ["did someone just laugh?", "is that… a whoopee cushion?", "why are there balloons", "HAHAHAHA?!"],
        taunts: ["why so serious?", "HAHAHAHA!", "smile!", "it's all a joke!", "puddin' says hi!", "knock knock!"],
        exitLines: ["this isn't over, Bats!", "the joke's on you… later!", "you'll never catch me!", "ow ow ow"],
        screams: ["CLOWNS!", "it's the Joker!", "not the clowns!", "somebody call Batman!"],
        caught: ["is that a joy buzzer?!", "not the pie!", "AAH clown!"],
        wake: ["was that the Joker?", "I've got pie in my ear", "never trust a clown", "I can still hear laughing"],
      },
      beaten: ["ow!", "no fair!", "not the face!", "you ruined the punchline!"],
    },
    arrive: ["I'm Batman.", "Gotham needs us!", "Holy hijinks!", "Robin, the goons!", "Not tonight, Joker."],
    fight: ["Criminals are a superstitious lot.", "Behind you!", "Nice try.", "This one's mine."],
    victory: ["Justice is served.", "Gotham's safe tonight.", "Holy cleanup, Batman!", "To the Batmobile!"],
    hitWords: ["POW!", "BAM!", "WHAP!", "KAPOW!", "BIFF!", "ZOWIE!", "THWACK!"],
  },
  justiceLeague: {
    id: "justiceLeague",
    label: "Justice League",
    description: "a Boom Tube drops Parademons in; the League arrives",
    signal: "star",
    signalColor: "#F2F2F8",
    team: ["superman", "wonderWoman", "flash", "greenLantern", "aquaman", "cyborg", "martianManhunter"],
    villains: {
      base: "demons",
      titles: ["Parademon", "Parademon", "Parademon", "Parademon", "Granny Goodness", "Steppenwolf"],
      looks: [
        { skin: "#5B6B3A", hairStyle: "bald", shirt: "#4A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "headphones", accessoryColor: "#9A7A2A" },
        { skin: "#5B6B3A", hairStyle: "bald", shirt: "#4A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "headphones", accessoryColor: "#9A7A2A" },
        { skin: "#5B6B3A", hairStyle: "bald", shirt: "#3A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "glasses", accessoryColor: "#E02424" },
        { skin: "#5B6B3A", hairStyle: "bald", shirt: "#3A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "glasses", accessoryColor: "#E02424" },
        { hair: "#E9ECEF", hairStyle: "bun", shirt: "#7A2A2A", pants: "#9A7A2A", accessory: "none" },
        { skin: "#8A9A9A", hairStyle: "bald", shirt: "#5A6A6A", pants: "#3A4A4A", accessory: "cap", accessoryColor: "#5A6A6A" },
      ],
      overrides: {
        banner: "BOOM TUBE",
        tint: "#3D8BFD",
        zapColor: "#FF6A1A",
        doorWord: "BOOM!",
        puff: ["#9FE6FF", "#3D8BFD"],
        warning: ["why is the air humming", "is that a… portal?", "my ears just popped", "something's coming through!"],
        taunts: ["FOR DARKSEID!", "APOKOLIPS RISES!", "kneel!", "the Anti-Life awaits!", "skreeee!"],
        exitLines: ["Darkseid will hear of this!", "back to Apokolips!", "skree…", "retreat!"],
        screams: ["BUG MONSTERS!", "what ARE those?!", "they have WINGS", "where's Superman when you need him?!"],
        caught: ["it's got me!", "put me down!", "why is it so sticky?!"],
        wake: ["were those… bugs?", "who's Darkseid?", "I need a vacation", "there's a hole in the ceiling"],
      },
      beaten: ["skree!", "for Darks—oof!", "no!", "aargh!"],
    },
    arrive: ["Up, up, and away!", "League, assemble!", "Fastest man alive, coming through!", "In brightest day…", "Booyah!", "For Themyscira!"],
    fight: ["Not on my watch.", "Stand down!", "Is that all?", "I've got this one."],
    victory: ["The League stands.", "That's what we do.", "Back to the Watchtower!", "Anyone hurt? No? Good."],
    hitWords: ["WHAM!", "KRAK!", "POW!", "BOOM!", "SMASH!", "WHOOSH!"],
  },
  teenTitans: {
    id: "teenTitans",
    label: "Teen Titans",
    description: "the H.I.V.E. sends robots; the Titans go",
    signal: "titans",
    signalColor: "#E8B931",
    team: ["robin", "raven", "starfire", "beastBoy", "cyborg"],
    villains: {
      base: "robots",
      titles: ["H.I.V.E. Drone", "H.I.V.E. Drone", "Gizmo", "Mammoth", "Jinx", "H.I.V.E. Drone"],
      looks: [
        { shirt: "#5A3A8A", pants: "#2A1A3A", accessory: "glasses", accessoryColor: "#E02424" },
        { shirt: "#5A3A8A", pants: "#2A1A3A", accessory: "glasses", accessoryColor: "#E02424" },
        { hairStyle: "bald", shirt: "#4CB944", pants: "#2B2D42", accessory: "glasses", accessoryColor: "#3FA7D6" },
        { hair: "#D08B5B", hairStyle: "long", shirt: "#7A5232", pants: "#5A3A22", accessory: "beard", sleeveless: true },
        { skin: "#E9DCEB", hair: "#F06595", hairStyle: "bun", shirt: "#2E2E2E", pants: "#7950F2", accessory: "none" },
        { shirt: "#5A3A8A", pants: "#2A1A3A", accessory: "glasses", accessoryColor: "#E02424" },
      ],
      overrides: {
        banner: "H.I.V.E. ATTACK",
        tint: "#B04BFF",
        zapColor: "#E040FB",
        warning: ["is something buzzing?", "the lights went purple", "who ordered robots", "uh oh"],
        taunts: ["the H.I.V.E. rules!", "crud-munchers!", "beep boop, losers!", "bad luck!"],
        exitLines: ["you'll pay for this, Titans!", "retreat! RETREAT!", "this is SO not fair!"],
        screams: ["ROBOTS!", "lasers! LASERS!", "where are the Titans?!"],
        caught: ["zapped!", "my hair!"],
        wake: ["did we just get rescued by teenagers?", "was that a green gorilla?", "I want a pizza now"],
      },
      beaten: ["ow, my circuits!", "no fair!", "BZZT—"],
    },
    arrive: ["Titans, GO!", "Booyah!", "Azarath Metrion Zinthos!", "Dude, robots!", "Glorious battle!"],
    fight: ["Booyah!", "Dude, nice!", "I am most victorious!", "Teamwork!"],
    victory: ["Titans together!", "Pizza time!", "BOOYAH!", "That was… acceptable."],
    hitWords: ["BOOYAH!", "POW!", "ZAP!", "WHAM!", "SONIC BOOM!", "KRAK!"],
  },
  lanternCorps: {
    id: "lanternCorps",
    label: "Lantern Corps",
    description: "the Sinestro Corps beams down; Green Lanterns answer",
    signal: "lantern",
    signalColor: "#3DDC84",
    team: ["greenLantern", "greenLantern", "greenLantern", "greenLantern"],
    villains: {
      base: "aliens",
      titles: ["Sinestro", "Sinestro Corps", "Sinestro Corps", "Sinestro Corps", "Arkillo", "Sinestro Corps"],
      looks: [
        { skin: "#D46AB0", hair: "#17181C", hairStyle: "short", shirt: "#F2C230", pants: "#17181C", shoes: "#17181C", accessory: "none" },
        { shirt: "#F2C230", pants: "#17181C", shoes: "#F2C230", accessory: "none" },
        { shirt: "#17181C", pants: "#F2C230", shoes: "#17181C", accessory: "none" },
        { shirt: "#F2C230", pants: "#17181C", shoes: "#F2C230", accessory: "glasses", accessoryColor: "#F2C230" },
        { skin: "#E8892B", hairStyle: "bald", shirt: "#F2C230", pants: "#17181C", accessory: "fullBeard", beard: "#5A3825" },
        { shirt: "#17181C", pants: "#F2C230", shoes: "#17181C", accessory: "none" },
      ],
      overrides: {
        banner: "SINESTRO CORPS",
        tint: "#F2C230",
        zapColor: "#F2C230",
        wordColor: "#FFE14A",
        warning: ["why is everything yellow", "I suddenly feel afraid", "the lights went gold", "is that a ring?"],
        taunts: ["FEAR ME!", "in blackest day!", "tremble!", "yellow is the color of fear!"],
        exitLines: ["this sector will be ours!", "fall back!", "Sinestro will return!"],
        screams: ["I'm TERRIFIED!", "yellow aliens!", "SO MUCH FEAR!"],
        caught: ["I'm scared!", "a yellow… claw?!"],
        wake: ["I'm not scared anymore", "why green?", "I feel… willful", "that was a lot of yellow"],
      },
      beaten: ["impossible!", "my ring!", "argh!"],
    },
    arrive: ["In brightest day!", "In blackest night!", "No evil shall escape my sight!", "Lanterns, light 'em up!"],
    fight: ["Will beats fear.", "Giant fist, coming up!", "Nice construct!"],
    victory: ["Beware our power, Green Lantern's light!", "Sector secured.", "The Corps stands."],
    hitWords: ["FWOOSH!", "KRAK!", "WHAM!", "GIANT FIST!", "ZAP!", "POW!"],
  },
  speedForce: {
    id: "speedForce",
    label: "The Flash",
    description: "the Rogues freeze the place; the Flash is there in a blink",
    signal: "bolt",
    signalColor: "#F2C230",
    team: ["flash", "flash"],
    villains: {
      base: "robots",
      titles: ["Captain Cold", "Heat Wave", "Mirror Master", "Weather Wizard", "Captain Boomerang", "Trickster"],
      looks: [
        { hair: "#5A3825", hairStyle: "short", shirt: "#3FA7D6", pants: "#E9ECEF", shoes: "#3FA7D6", accessory: "glasses", accessoryColor: "#17181C" },
        { hairStyle: "bald", shirt: "#E8892B", pants: "#9B2226", shoes: "#5C3D2E", accessory: "glasses", accessoryColor: "#3A3A44" },
        { shirt: "#7950F2", pants: "#4CB944", shoes: "#7950F2", accessory: "glasses", accessoryColor: "#9FE6FF" },
        { hair: "#2C1B12", hairStyle: "long", shirt: "#4CB944", pants: "#2F7D32", accessory: "none" },
        { hair: "#D9A441", hairStyle: "short", shirt: "#2456C6", pants: "#E9ECEF", accessory: "cap", accessoryColor: "#2456C6" },
        { hair: "#D9A441", hairStyle: "curly", shirt: "#E03131", pants: "#F3A712", accessory: "none" },
      ],
      overrides: {
        banner: "THE ROGUES",
        tint: "#9FE6FF",
        zapColor: "#9FE6FF",
        wordColor: "#E9FBFF",
        doorWord: "FREEZE!",
        warning: ["why is it so cold", "is that frost on my monitor", "my coffee froze!", "brr…"],
        taunts: ["chill out!", "you're on ice!", "Rogues rule!", "stay frosty!"],
        exitLines: ["you got lucky, Flash!", "cold day in Central City!", "scram!"],
        screams: ["it's freezing!", "my FINGERS", "somebody call the Flash!"],
        caught: ["I'm an ice cube!", "frozen!"],
        wake: ["was that a red blur?", "I'm thawing", "did time just stop?", "so fast…"],
      },
      beaten: ["too fast!", "didn't even see him!", "huh?!"],
    },
    arrive: ["My name is Barry Allen…", "Fastest man alive!", "Run, Barry, run!", "Somebody call for a speedster?"],
    fight: ["Too slow!", "Blink and you'll miss it.", "Lap two!"],
    victory: ["Never late.", "That's the fastest cleanup ever.", "See ya!"],
    hitWords: ["WHOOSH!", "ZIP!", "FWIP!", "POW!", "BAM!"],
  },
};

export function isHeroEventKind(value: unknown): value is HeroEventKindId {
  return typeof value === "string" && (HERO_EVENT_KINDS as readonly string[]).includes(value);
}

// A villain spec merged into its base invasion, as the sim reads it.
export function villainInvasion(kind: HeroEventKindId): InvasionSpec {
  const villains = HERO_EVENTS[kind].villains;
  return { ...INVASIONS[villains.base], ...villains.overrides, titles: villains.titles };
}

// How fast a hero closes in, tiles a second: the Flash is a blur.
export function heroSpeed(hero: HeroId): number {
  return hero === "flash" ? 11 : 5.6;
}

// Heroes who blast from a few tiles off instead of closing in: heat vision, a ring's beam, a sonic cannon, starbolts,
// and dark magic.
export const HERO_BLASTS: Partial<Record<HeroId, { color: string; style: "bolt" | "laser" | "fireball"; reach: number }>> = {
  superman: { color: "#FF3030", style: "laser", reach: 3 },
  supergirl: { color: "#FF3030", style: "laser", reach: 3 },
  greenLantern: { color: "#3DDC84", style: "laser", reach: 3.2 },
  cyborg: { color: "#9FE6FF", style: "laser", reach: 3.2 },
  starfire: { color: "#7CF06A", style: "fireball", reach: 3 },
  raven: { color: "#B04BFF", style: "bolt", reach: 3 },
};

// Heroes who fly rather than run: they hover a little off the floor.
export const FLYING_HEROES: ReadonlySet<HeroId> = new Set<HeroId>(["superman", "supergirl", "martianManhunter", "starfire", "raven", "greenLantern", "hawkman"]);

// What a hero says as he takes off.
export const TAKEOFF_LINES: readonly string[] = ["Stay safe, citizens!", "Call if you need us.", "Up, up, and away!", "Duty calls!", "Gotta run!", "Keep up the good work!"];

// When the heroes come, seconds into the attack, after the room has had a fright.
export const HERO_ARRIVAL: readonly [number, number] = [5, 8];
// How long the heroes stay for thanks after the villains go, and how long a punch takes.
export const HERO_STAY: readonly [number, number] = [6, 10];
export const HERO_PUNCH_SECONDS = 0.55;
export const HERO_REACH = 1.1;

export interface HeroEventPlan {
  kind: HeroEventKindId;
  label: string;
  // The villains: titles and looks, in order.
  villains: { title: string; look: Partial<PixelGuyLook> }[];
  heroes: HeroId[];
  arriveAfter: number;
  length: number;
}

export function planHeroEvent(random: () => number, kind: HeroEventKindId | undefined, guys: number): HeroEventPlan {
  const id = kind ?? HERO_EVENT_KINDS[Math.floor(random() * HERO_EVENT_KINDS.length) % HERO_EVENT_KINDS.length];
  const spec = HERO_EVENTS[id];
  const count = invaderCount(spec.villains.base, guys);
  // The lead villain comes first; the rest in order after him.
  const villains = Array.from({ length: count }, (_, index) => ({
    title: spec.villains.titles[index % spec.villains.titles.length],
    look: spec.villains.looks[index % spec.villains.looks.length],
  }));
  // The team leads with its first; as many as villains, two at least (the team's size at most).
  const heroCount = Math.max(Math.min(2, spec.team.length), Math.min(spec.team.length, count));
  const rest = spec.team.slice(1);
  const offset = Math.floor(random() * Math.max(1, rest.length));
  const heroes = [spec.team[0], ...Array.from({ length: heroCount - 1 }, (_, index) => rest[(offset + index) % rest.length])];
  return {
    kind: id,
    label: spec.label,
    villains,
    heroes,
    arriveAfter: HERO_ARRIVAL[0] + random() * (HERO_ARRIVAL[1] - HERO_ARRIVAL[0]),
    // Long enough that the heroes always get there before it ends on its own.
    length: ATTACK_SECONDS[0] + random() * (ATTACK_SECONDS[1] - ATTACK_SECONDS[0]),
  };
}

// What a guy says to the heroes as he comes to.
export function thanksLine(heroLabel: string, random: () => number): string {
  const lines = [`thanks, ${heroLabel}!`, `my hero!`, `${heroLabel}! in OUR office!`, `can I get an autograph?`, `wow. ${heroLabel}.`,
    `we owe you one, ${heroLabel}`, "is this real life", "best. day. ever."];
  return lines[Math.floor(random() * lines.length) % lines.length];
}

export type HeroEventFrequency = "off" | "rare" | "normal" | "often";

// Minutes between hero events, low and high.
export const HERO_EVENT_FREQUENCIES: Record<Exclude<HeroEventFrequency, "off">, readonly [number, number]> = {
  rare: [45, 90],
  normal: [20, 40],
  often: [6, 12],
};

export function heroEventFrequency(value: unknown): HeroEventFrequency {
  if (value === false) {
    return "off";
  }
  return value === "off" || (typeof value === "string" && value in HERO_EVENT_FREQUENCIES) ? (value as HeroEventFrequency) : "normal";
}

// Seconds until the next hero event; the first comes a little sooner, but never in the first few minutes.
export function heroEventGap(random: () => number, frequency: Exclude<HeroEventFrequency, "off"> = "normal", first = false): number {
  const [low, high] = HERO_EVENT_FREQUENCIES[frequency];
  const minutes = first ? low * (0.5 + random() * 0.5) : low + random() * (high - low);
  return minutes * 60;
}
