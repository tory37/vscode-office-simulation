import type { OfficeSceneId } from "./officeLayout";
import { dayOfYear, guessLatitude, mix, SceneLight, sceneExposure } from "./officeDaylight";

// Pure: the Office's weather, in real time. Weather comes in systems, one every SYSTEM_MS of your clock: a run of
// kinds in order (clouds build, it rains, a storm comes through, it clears). Which system comes is picked from the
// time itself, by the scene's climate and the season, so every open Office (and the docs site) has the same weather
// at the same moment, and it changes on its own as the day goes. Kinds fade into each other over a few minutes.
// Outdoors you see all of it; the office and library see it through their windows and dim under dark clouds; the
// server room only notices when lightning makes the lights flicker, and the cave when rain drips through.

export const WEATHER_KINDS = [
  "clear", "cloudy", "overcast", "fog", "drizzle", "rain", "storm", "hail", "sleet", "snow", "blizzard", "windy", "sandstorm", "heatwave",
] as const;
export type WeatherKindId = (typeof WEATHER_KINDS)[number];

// What the view draws, all 0-1 except wind.
export interface Weather {
  // The kind that's on now (the stage it's in).
  kind: WeatherKindId;
  // How much of the sky the clouds cover.
  cover: number;
  // How much the clouds darken the day.
  gloom: number;
  rain: number;
  snow: number;
  hail: number;
  fog: number;
  // -1..1: how hard it blows, and which way (positive blows to the right).
  wind: number;
  sand: number;
  heat: number;
  // How often lightning strikes.
  lightning: number;
  // A rainbow after rain, fading out over the first minutes of the clearing.
  rainbow: number;
}

type WeatherLevels = Omit<Weather, "kind" | "rainbow">;

export interface WeatherKind {
  label: string;
  description: string;
  levels: Partial<WeatherLevels>;
  // What the guys say when it comes on.
  lines: readonly string[];
}

export const WEATHER: Record<WeatherKindId, WeatherKind> = {
  clear: {
    label: "Clear",
    description: "a few small clouds drifting by",
    levels: { cover: 0.12 },
    lines: ["Sun's out!", "Nice out now.", "Cleared right up.", "Blue skies.", "Finally."],
  },
  cloudy: {
    label: "Cloudy",
    description: "clouds come and go over the sun",
    levels: { cover: 0.5, gloom: 0.08 },
    lines: ["Clouding over.", "Bit grey.", "Here come the clouds."],
  },
  overcast: {
    label: "Overcast",
    description: "one grey sheet of cloud, a little dim",
    levels: { cover: 1, gloom: 0.32 },
    lines: ["Grey day.", "Gloomy out.", "No sun today."],
  },
  fog: {
    label: "Fog",
    description: "banks of fog drift through and hide the sky",
    levels: { cover: 0.75, gloom: 0.22, fog: 1 },
    lines: ["Pea soup out there.", "Where'd everything go?", "Foggy!", "Can't see a thing."],
  },
  drizzle: {
    label: "Drizzle",
    description: "a fine rain, a few puddles",
    levels: { cover: 1, gloom: 0.38, rain: 0.3, wind: 0.08 },
    lines: ["Bit drizzly.", "Spitting out.", "Is that rain?"],
  },
  rain: {
    label: "Rain",
    description: "steady rain, puddles, umbrellas out",
    levels: { cover: 1, gloom: 0.5, rain: 0.7, wind: 0.25 },
    lines: ["Raining again.", "Good coding weather.", "Anyone bring an umbrella?", "Listen to that rain.", "Here it comes."],
  },
  storm: {
    label: "Thunderstorm",
    description: "heavy rain, dark sky, lightning and thunder",
    levels: { cover: 1, gloom: 0.75, rain: 1, wind: 0.6, lightning: 1 },
    lines: ["Storm's here.", "That's a big one.", "Save your work!", "Whoa, it's coming down."],
  },
  hail: {
    label: "Hail",
    description: "ice bouncing off everything, now and then a flash",
    levels: { cover: 1, gloom: 0.62, rain: 0.35, hail: 1, wind: 0.45, lightning: 0.35 },
    lines: ["Hail!", "Is that ice?", "Ow! Ow!", "My car!"],
  },
  sleet: {
    label: "Sleet",
    description: "half rain, half snow",
    levels: { cover: 1, gloom: 0.45, rain: 0.45, snow: 0.35, wind: 0.3 },
    lines: ["Ugh, sleet.", "Can't decide what it wants to be.", "Slushy out."],
  },
  snow: {
    label: "Snow",
    description: "flakes drifting down; outside, the ground goes white",
    levels: { cover: 1, gloom: 0.3, snow: 0.6, wind: 0.12 },
    lines: ["Snow!", "It's snowing!", "Snow day?", "Look at it come down."],
  },
  blizzard: {
    label: "Blizzard",
    description: "snow sideways in a howling wind",
    levels: { cover: 1, gloom: 0.55, snow: 1, wind: 1, fog: 0.35 },
    lines: ["We're snowed in.", "Can't see the door!", "Nobody's going home tonight."],
  },
  windy: {
    label: "Windy",
    description: "clouds racing, leaves and litter blowing past",
    levels: { cover: 0.35, wind: 0.9 },
    lines: ["Windy one.", "Hold onto your papers!", "Blowing a gale."],
  },
  sandstorm: {
    label: "Sandstorm",
    description: "sand blowing through in an orange haze",
    levels: { cover: 0.4, gloom: 0.4, sand: 1, wind: 1 },
    lines: ["Sand in everything.", "Cover the keyboards!", "Not again."],
  },
  heatwave: {
    label: "Heatwave",
    description: "not a cloud, a warm glow, the air shimmers",
    levels: { cover: 0, heat: 1 },
    lines: ["It's roasting.", "Is the AC on?", "I'm melting.", "Too hot to code."],
  },
};

// What the guys say just after a lightning strike.
export const THUNDER_LINES: readonly string[] = ["Whoa!", "That was close!", "Eek!", "Did the power blink?", "One Mississippi...", "Yikes."];

const LEVEL_KEYS: (keyof WeatherLevels)[] = ["cover", "gloom", "rain", "snow", "hail", "fog", "wind", "sand", "heat", "lightning"];

export function weatherLevels(kind: WeatherKindId): WeatherLevels {
  const levels = WEATHER[kind].levels;
  return { cover: 0, gloom: 0, rain: 0, snow: 0, hail: 0, fog: 0, wind: 0, sand: 0, heat: 0, lightning: 0, ...levels };
}

export function isWeatherKind(value: unknown): value is WeatherKindId {
  return WEATHER_KINDS.includes(value as WeatherKindId);
}

// officeSim.weather: "auto" (it changes on its own), "off" (fair skies; the snowfield still snows), or one kind
// held for good.
export type WeatherSetting = "auto" | "off" | WeatherKindId;

export function weatherSetting(value: unknown): WeatherSetting {
  return value === "off" || isWeatherKind(value) ? value : "auto";
}

// ----- Climates and systems -----

export type ClimateId = "temperate" | "coastal" | "polar" | "arid" | "airless";

const SCENE_CLIMATES: Record<OfficeSceneId, ClimateId> = {
  office: "temperate",
  serverRoom: "temperate",
  forest: "temperate",
  field: "temperate",
  riverbed: "temperate",
  cave: "temperate",
  moon: "airless",
  beach: "coastal",
  snowfield: "polar",
  desert: "arid",
  reef: "coastal",
  library: "temperate",
  rooftop: "temperate",
};

export function sceneClimate(scene: OfficeSceneId): ClimateId {
  return SCENE_CLIMATES[scene];
}

type SystemId =
  | "fair" | "fairClouds" | "grey" | "showers" | "thunder" | "hailstorm" | "fog" | "blustery" | "snow" | "blizzard" | "sleet" | "sandstorm" | "heat";

// Each system's kinds in order, with how long each lasts relative to the others.
const SYSTEMS: Record<SystemId, readonly [WeatherKindId, number][]> = {
  fair: [["clear", 1]],
  fairClouds: [["clear", 1], ["cloudy", 1.5], ["clear", 1]],
  grey: [["cloudy", 1], ["overcast", 2], ["drizzle", 1.5], ["overcast", 1], ["cloudy", 1]],
  showers: [["cloudy", 1], ["rain", 1], ["cloudy", 0.8], ["drizzle", 0.6], ["rain", 1], ["cloudy", 1]],
  thunder: [["cloudy", 0.8], ["overcast", 0.7], ["rain", 0.8], ["storm", 1.8], ["rain", 0.8], ["cloudy", 1]],
  hailstorm: [["cloudy", 0.8], ["overcast", 0.6], ["storm", 1], ["hail", 0.8], ["storm", 0.6], ["rain", 0.8], ["cloudy", 1]],
  fog: [["fog", 2], ["cloudy", 1], ["clear", 1]],
  blustery: [["windy", 1.5], ["cloudy", 1], ["windy", 1]],
  snow: [["overcast", 1], ["snow", 3], ["cloudy", 1]],
  blizzard: [["overcast", 0.8], ["snow", 1], ["blizzard", 2], ["snow", 1], ["cloudy", 0.8]],
  sleet: [["overcast", 1], ["sleet", 1.5], ["snow", 1], ["cloudy", 1]],
  sandstorm: [["windy", 1], ["sandstorm", 2], ["windy", 1], ["clear", 1]],
  heat: [["clear", 1], ["heatwave", 3], ["clear", 1]],
};

// How likely each system is in a climate, by how cold the season is (0 midsummer, 1 midwinter).
function systemWeights(climate: ClimateId, cold: number): [SystemId, number][] {
  const warm = 1 - cold;
  const over = (value: number, from: number) => Math.max(0, value - from) / (1 - from);
  switch (climate) {
    case "temperate":
      return [
        ["fair", 3], ["fairClouds", 3], ["grey", 2 + cold], ["showers", 2.5], ["thunder", 0.4 + 2 * warm], ["hailstorm", 0.2 + 0.5 * warm],
        ["fog", 1 + cold], ["blustery", 1.5], ["snow", 4 * over(cold, 0.5)], ["blizzard", 2 * over(cold, 0.7)], ["sleet", 1.5 * over(cold, 0.45)],
        ["heat", 2.5 * over(warm, 0.7)],
      ];
    case "coastal":
      return [
        ["fair", 4], ["fairClouds", 3], ["grey", 1], ["showers", 2.5], ["thunder", 1 + warm], ["hailstorm", 0.2], ["fog", 1.5], ["blustery", 2],
        ["heat", 1.5 * over(warm, 0.5)],
      ];
    case "polar":
      return [
        ["fair", 2], ["fairClouds", 2], ["grey", 1], ["snow", 4], ["blizzard", 2], ["fog", 1.5], ["blustery", 1.5], ["sleet", 0.6 * warm],
      ];
    case "arid":
      return [
        ["fair", 6], ["fairClouds", 2], ["heat", 1 + 3 * warm], ["sandstorm", 2], ["blustery", 2], ["thunder", 0.4], ["showers", 0.3],
      ];
    case "airless":
      return [["fair", 1]];
  }
}

// How cold the season is where you probably are: 1 in mid-January (mid-July south of the equator), 0 half a year on.
export function seasonColdness(date: Date): number {
  const turn = guessLatitude(date) < 0 ? 0.5 : 0;
  return (1 + Math.cos(2 * Math.PI * ((dayOfYear(date) - 15) / 365 - turn))) / 2;
}

// How long one system lasts.
export const SYSTEM_MS = 90 * 60_000;
// How long one kind takes to fade into the next.
export const BLEND_MS = 4 * 60_000;
// How long a rainbow stays after the rain.
const RAINBOW_MS = 10 * 60_000;

const WET: ReadonlySet<WeatherKindId> = new Set(["drizzle", "rain", "storm", "hail"]);

// A number 0-1 from whole numbers, the same everywhere.
function hash(...values: number[]): number {
  let state = 0x2545f491;
  for (const value of values) {
    state = Math.imul(state ^ (value | 0), 0x85ebca6b);
    state ^= state >>> 13;
    state = Math.imul(state, 0xc2b2ae35);
    state ^= state >>> 16;
  }
  return (state >>> 0) / 4294967296;
}

const CLIMATE_SALT: Record<ClimateId, number> = { temperate: 11, coastal: 23, polar: 37, arid: 53, airless: 71 };

export function systemAt(slot: number, climate: ClimateId, cold: number): SystemId {
  const weights = systemWeights(climate, cold).filter(([, weight]) => weight > 0);
  const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = hash(slot, CLIMATE_SALT[climate]) * total;
  for (const [id, weight] of weights) {
    roll -= weight;
    if (roll < 0) {
      return id;
    }
  }
  return weights[weights.length - 1][0];
}

interface Stage {
  kind: WeatherKindId;
  start: number;
  end: number;
  // Which way the wind blows in this system.
  windSign: number;
}

function stagesOf(slot: number, climate: ClimateId, cold: number): Stage[] {
  const system = SYSTEMS[systemAt(slot, climate, cold)];
  const total = system.reduce((sum, [, length]) => sum + length, 0);
  const windSign = hash(slot, CLIMATE_SALT[climate], 5) < 0.5 ? -1 : 1;
  const stages: Stage[] = [];
  let start = slot * SYSTEM_MS;
  for (const [kind, length] of system) {
    const end = start + (length / total) * SYSTEM_MS;
    stages.push({ kind, start, end, windSign });
    start = end;
  }
  stages[stages.length - 1].end = (slot + 1) * SYSTEM_MS;
  return stages;
}

function levelsOf(stage: Stage): WeatherLevels {
  const levels = weatherLevels(stage.kind);
  return { ...levels, wind: levels.wind * stage.windSign };
}

function blend(first: WeatherLevels, second: WeatherLevels, amount: number): WeatherLevels {
  const result = { ...first };
  for (const key of LEVEL_KEYS) {
    result[key] = first[key] + (second[key] - first[key]) * amount;
  }
  return result;
}

function smooth(value: number): number {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// The weather for a climate at a moment of real time (ms since 1970), in a season (see seasonColdness).
export function forecastAt(time: number, climate: ClimateId, cold: number): Weather {
  const slot = Math.floor(time / SYSTEM_MS);
  const stages = [...stagesOf(slot - 1, climate, cold), ...stagesOf(slot, climate, cold), ...stagesOf(slot + 1, climate, cold)];
  // Neighbors of the same kind run together, so a fade only happens where the kind changes.
  const runs: Stage[] = [];
  for (const stage of stages) {
    const last = runs[runs.length - 1];
    if (last !== undefined && last.kind === stage.kind && last.windSign === stage.windSign) {
      last.end = stage.end;
    } else {
      runs.push({ ...stage });
    }
  }
  const index = runs.findIndex((stage) => time >= stage.start && time < stage.end);
  const stage = runs[index];
  let levels = levelsOf(stage);
  const previous = runs[index - 1];
  const next = runs[index + 1];
  const half = BLEND_MS / 2;
  if (previous !== undefined && time - stage.start < half) {
    levels = blend(levelsOf(previous), levels, smooth(0.5 + (time - stage.start) / BLEND_MS));
  } else if (next !== undefined && stage.end - time < half) {
    levels = blend(levels, levelsOf(next), smooth(0.5 - (stage.end - time) / BLEND_MS));
  }
  let rainbow = 0;
  if ((stage.kind === "clear" || stage.kind === "cloudy") && previous !== undefined && WET.has(previous.kind)) {
    const age = time - stage.start;
    rainbow = smooth((age - half * 0.5) / 60_000) * smooth((RAINBOW_MS - age) / (3 * 60_000));
  }
  return { kind: stage.kind, ...levels, rainbow };
}

// One kind, held (a setting).
export function steadyWeather(kind: WeatherKindId): Weather {
  return { kind, ...weatherLevels(kind), rainbow: 0 };
}

// The weather a scene has now for the setting. The moon has no air, so no weather at all.
export function weatherNow(setting: WeatherSetting, scene: OfficeSceneId, date: Date): Weather {
  const climate = sceneClimate(scene);
  if (climate === "airless") {
    return steadyWeather("clear");
  }
  if (setting === "off") {
    return steadyWeather(scene === "snowfield" ? "snow" : "clear");
  }
  if (setting !== "auto") {
    return steadyWeather(setting);
  }
  return forecastAt(date.getTime(), climate, seasonColdness(date));
}

// ----- The ground -----

export interface Ground {
  // Puddles, 0-1.
  wet: number;
  // Snow lying on the ground, 0-1.
  snow: number;
}

const GROUND_STEP_MS = 2 * 60_000;
const GROUND_HISTORY_MS = 2 * 60 * 60_000;

// What the last two hours of weather left on the ground: puddles dry over about 40 minutes; snow builds over a
// quarter of an hour and melts in rain, heat, or a mild season.
export function groundAt(time: number, climate: ClimateId, cold: number): Ground {
  let wet = 0;
  let snow = 0;
  for (let at = time - GROUND_HISTORY_MS; at <= time; at += GROUND_STEP_MS) {
    const weather = forecastAt(at, climate, cold);
    const minutes = GROUND_STEP_MS / 60_000;
    const water = Math.min(1, weather.rain * 1.2 + weather.hail * 0.5);
    wet = Math.max(water, wet - minutes / 40, 0);
    const melt = (weather.rain * 2 + weather.heat * 3 + Math.max(0, 0.6 - cold) + 0.15) * (minutes / 60);
    snow = Math.max(0, Math.min(1, snow + weather.snow * (minutes / 15) - melt));
  }
  return { wet: climate === "arid" ? Math.min(wet, 0.3) : wet, snow };
}

// What's lying around when the weather is held: rain leaves puddles, snow covers the ground.
export function steadyGround(weather: Weather): Ground {
  return { wet: Math.min(1, weather.rain * 1.2 + weather.hail * 0.5), snow: weather.snow > 0.5 ? 1 : weather.snow };
}

// ----- Lightning -----

export interface Strike {
  // Which strike, the same in every view.
  id: number;
  // When it struck, ms of real time.
  at: number;
  // Where across the sky, 0-1.
  x: number;
}

const STRIKE_TICK_MS = 1500;
// The chance of a strike in each tick of a full storm: about one every 17 seconds.
const STRIKE_CHANCE = 0.09;

export function strikeIn(tick: number, lightning: number): Strike | undefined {
  if (lightning <= 0 || hash(tick, 7) >= lightning * STRIKE_CHANCE) {
    return undefined;
  }
  return { id: tick, at: (tick + hash(tick, 13) * 0.8) * STRIKE_TICK_MS, x: 0.1 + hash(tick, 17) * 0.8 };
}

// How bright the lightning is now, 0-1 (a flash, a flicker, a second flash, then it fades), and the latest strike.
export function lightningAt(time: number, lightning: number): { flash: number; strike: Strike | undefined } {
  const tick = Math.floor(time / STRIKE_TICK_MS);
  let flash = 0;
  let latest: Strike | undefined;
  for (const candidate of [tick - 1, tick]) {
    const strike = strikeIn(candidate, lightning);
    if (strike === undefined || strike.at > time) {
      continue;
    }
    latest = strike;
    flash = Math.max(flash, flashAt((time - strike.at) / 1000));
  }
  return { flash, strike: latest };
}

function flashAt(age: number): number {
  if (age < 0.06) {
    return 1;
  }
  if (age < 0.12) {
    return 0.25;
  }
  if (age < 0.2) {
    return 0.85;
  }
  return 0.85 * Math.exp(-(age - 0.2) * 7);
}

// Seconds from the flash to the thunder.
export const THUNDER_DELAY = 1.2;

// Too rough out for things to fly.
export function grounded(weather: Weather): boolean {
  return weather.rain > 0.6 || weather.hail > 0.3 || weather.snow > 0.8 || weather.sand > 0.5 || Math.abs(weather.wind) > 0.85;
}

// Whether the guys outside would put up an umbrella.
export function umbrellaWeather(weather: Weather): boolean {
  return weather.rain + weather.hail * 0.6 + weather.snow * 0.3 > 0.4;
}

// ----- Light -----

// The scene's light under the weather. Clouds grey the sky and hide the stars; dark clouds dim the room, as much as
// the scene sees the sky (the office and library through their windows, a little); sand and heat warm it; fog
// pales the sky. A lightning flash lights everything up for a moment, and makes the server room's lights flicker.
export function weatherLight(scene: OfficeSceneId, light: SceneLight, weather: Weather, flash = 0): SceneLight {
  const exposure = sceneExposure(scene);
  if (sceneClimate(scene) === "airless") {
    return light;
  }
  if (scene === "serverRoom" || scene === "cave") {
    // No windows: only a strike nearby reaches in, as a dip in the lights.
    const dip = scene === "serverRoom" ? flash * 0.55 : 0;
    return dip > 0.01 ? { ...light, ambient: multiply(light.ambient, mix("#FFFFFF", "#2A3246", dip)), darkness: Math.max(light.darkness, dip) } : light;
  }
  const reach = scene === "reef" ? 0.6 : Math.sqrt(exposure);
  const cover = weather.cover;
  // The sky goes grey under cloud, a darker grey in a storm.
  const grey = greyOf(light.sky, 1 - weather.gloom * 0.45);
  let sky = mix(light.sky, grey, Math.pow(cover, 1.3) * 0.9);
  sky = mix(sky, multiply("#D0D4D8", greyOf(light.sky, 1)), weather.fog * 0.6);
  sky = mix(sky, multiply("#D9A35E", greyOf(light.sky, 1.15)), weather.sand * 0.75);
  sky = mix(sky, "#F4E6B8", weather.heat * 0.2 * (1 - light.stars));
  const cloud = mix(light.cloud, mix(greyOf(light.cloud, 0.55), "#4A505C", 0.3), weather.gloom * 0.9);
  const stars = light.stars * Math.pow(1 - cover, 2) * (1 - weather.fog) * (1 - weather.sand);
  // The dimming under the clouds, as much as the scene sees the sky.
  const dim = Math.min(1, weather.gloom * 0.5 + weather.fog * 0.08) * reach;
  let ambient = multiply(light.ambient, mix("#FFFFFF", "#5C6678", Math.min(1, dim * 1.5)));
  ambient = multiply(ambient, mix("#FFFFFF", "#E8B070", weather.sand * 0.55 * reach));
  ambient = multiply(ambient, mix("#FFFFFF", "#FFE2B8", weather.heat * 0.3 * reach));
  let darkness = Math.min(0.88, 1 - (1 - light.darkness) * (1 - dim));
  const lit = flash * reach;
  if (lit > 0.01) {
    ambient = mix(ambient, "#F2F4FF", lit * 0.85);
    darkness *= 1 - lit * 0.85;
    sky = mix(sky, "#E6EAFF", flash * 0.8);
  }
  return { ...light, ambient, darkness, sky, cloud, stars, sun: light.sun };
}

// A color's brightness as a grey, scaled.
function greyOf(hex: string, scale: number): string {
  const value = parseInt(hex.slice(1), 16);
  const luma = 0.3 * ((value >> 16) & 255) + 0.59 * ((value >> 8) & 255) + 0.11 * (value & 255);
  const level = Math.max(0, Math.min(255, Math.round(luma * scale)));
  return `#${((1 << 24) | (level << 16) | (level << 8) | level).toString(16).slice(1).toUpperCase()}`;
}

// Multiplies two #RRGGBB colors, like light on a surface.
function multiply(first: string, second: string): string {
  const a = parseInt(first.slice(1), 16);
  const b = parseInt(second.slice(1), 16);
  const channel = (shift: number) => Math.round((((a >> shift) & 255) * ((b >> shift) & 255)) / 255);
  return `#${((1 << 24) | (channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).slice(1).toUpperCase()}`;
}

// The word for the readout: nothing when it's clear.
export function weatherWord(weather: Weather): string | undefined {
  return weather.kind === "clear" ? undefined : WEATHER[weather.kind].label.toLowerCase();
}
