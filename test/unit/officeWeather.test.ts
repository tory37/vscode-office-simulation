import { describe, expect, it } from "vitest";
import { DAYTIME_SKY, NIGHT_SKY, sceneLight } from "../../src/officeDaylight";
import { buildOfficeLayout } from "../../src/officeLayout";
import { createOffice, remarkOnWeather, syncOffice } from "../../src/officeSim";
import {
  BLEND_MS, forecastAt, grounded, groundAt, lightningAt, seasonColdness, steadyWeather, strikeIn, SYSTEM_MS, systemAt, umbrellaWeather,
  WEATHER, WEATHER_KINDS, WeatherKindId, weatherLight, weatherNow, weatherSetting, weatherWord,
} from "../../src/officeWeather";
import { seededRandom } from "../../src/pixelGuy";

const MINUTE = 60_000;
const START = Date.UTC(2026, 0, 1);

// Every kind a climate shows over a stretch of real time, sampled each minute.
function kindsOver(climate: Parameters<typeof forecastAt>[1], cold: number, days: number): Set<WeatherKindId> {
  const kinds = new Set<WeatherKindId>();
  for (let time = START; time < START + days * 24 * 60 * MINUTE; time += MINUTE) {
    kinds.add(forecastAt(time, climate, cold).kind);
  }
  return kinds;
}

describe("officeWeather", () => {
  it("gives every kind a label, a description, and lines", () => {
    for (const id of WEATHER_KINDS) {
      expect(WEATHER[id].label.length).toBeGreaterThan(0);
      expect(WEATHER[id].description.length).toBeGreaterThan(0);
      expect(WEATHER[id].lines.length).toBeGreaterThan(1);
    }
  });

  it("reads the setting: auto, off, or a kind", () => {
    expect(weatherSetting("storm")).toBe("storm");
    expect(weatherSetting("off")).toBe("off");
    expect(weatherSetting("tornado")).toBe("auto");
    expect(weatherSetting(undefined)).toBe("auto");
  });

  it("is the same weather at the same moment everywhere", () => {
    const time = Date.UTC(2026, 11, 2, 15, 37);
    expect(forecastAt(time, "temperate", 0.8)).toEqual(forecastAt(time, "temperate", 0.8));
  });

  it("changes over the day and fades from one kind to the next", () => {
    const kinds = kindsOver("temperate", 0.5, 3);
    expect(kinds.size).toBeGreaterThan(4);
    // No level jumps between two seconds apart.
    for (let time = START; time < START + 2 * SYSTEM_MS; time += 15_000) {
      const now = forecastAt(time, "temperate", 0.5);
      const later = forecastAt(time + 1000, "temperate", 0.5);
      for (const key of ["cover", "gloom", "rain", "snow", "fog"] as const) {
        expect(Math.abs(now[key] - later[key])).toBeLessThan(0.02);
      }
    }
    expect(BLEND_MS).toBeLessThan(SYSTEM_MS / 4);
  });

  it("snows in a temperate winter, storms in its summer, and not the other way round", () => {
    const winter = kindsOver("temperate", 1, 10);
    const summer = kindsOver("temperate", 0, 10);
    expect(winter.has("snow")).toBe(true);
    expect(summer.has("snow")).toBe(false);
    expect(summer.has("blizzard")).toBe(false);
    expect(summer.has("storm")).toBe(true);
    expect(summer.has("heatwave")).toBe(true);
    expect(winter.has("heatwave")).toBe(false);
  });

  it("keeps each climate's weather: no snow at the beach, sand in the desert, snow on the snowfield", () => {
    const coastal = kindsOver("coastal", 1, 8);
    expect(coastal.has("snow")).toBe(false);
    expect(coastal.has("rain")).toBe(true);
    const arid = kindsOver("arid", 0.5, 8);
    expect(arid.has("sandstorm")).toBe(true);
    expect(arid.has("snow")).toBe(false);
    const polar = kindsOver("polar", 0.5, 8);
    expect(polar.has("snow")).toBe(true);
    expect(polar.has("blizzard")).toBe(true);
    expect(polar.has("rain")).toBe(false);
    expect(systemAt(12345, "airless", 0.5)).toBe("fair");
  });

  it("has no weather on the moon, fair skies when off (the snowfield still snows), and holds a kind", () => {
    const date = new Date(Date.UTC(2026, 11, 2, 12));
    expect(weatherNow("storm", "moon", date).kind).toBe("clear");
    expect(weatherNow("off", "field", date).kind).toBe("clear");
    expect(weatherNow("off", "snowfield", date).kind).toBe("snow");
    expect(weatherNow("blizzard", "office", date)).toEqual(steadyWeather("blizzard"));
  });

  it("puts the cold season in winter on each side of the equator", () => {
    // The guess is by the clock's daylight saving, so only check the reading is a 0-1 season.
    const january = seasonColdness(new Date(2026, 0, 15));
    const july = seasonColdness(new Date(2026, 6, 15));
    expect(Math.abs(january - july)).toBeGreaterThan(0.9);
  });

  it("brings a rainbow after rain, and only then", () => {
    let rainbows = 0;
    for (let time = START; time < START + 10 * 24 * 60 * MINUTE; time += MINUTE) {
      const weather = forecastAt(time, "temperate", 0.3);
      if (weather.rainbow > 0.5) {
        rainbows++;
        expect(["clear", "cloudy"]).toContain(weather.kind);
        expect(forecastAt(time - 10 * MINUTE, "temperate", 0.3).rain).toBeGreaterThan(0);
      }
    }
    expect(rainbows).toBeGreaterThan(0);
  });

  it("strikes lightning only in storms, and the same strike everywhere", () => {
    expect(strikeIn(1000, 0)).toBeUndefined();
    let strikes = 0;
    for (let tick = 0; tick < 2000; tick++) {
      if (strikeIn(tick, 1) !== undefined) strikes++;
    }
    // About one every 17 seconds.
    expect(strikes).toBeGreaterThan(100);
    expect(strikes).toBeLessThan(300);
    const tick = Array.from({ length: 2000 }, (_, index) => index).find((index) => strikeIn(index, 1) !== undefined) as number;
    const strike = strikeIn(tick, 1)!;
    expect(lightningAt(strike.at + 10, 1)).toEqual({ flash: 1, strike });
    expect(lightningAt(strike.at + 2000, 1).flash).toBeLessThan(0.05);
    expect(lightningAt(strike.at + 10, 0).flash).toBe(0);
  });

  it("leaves puddles after rain and snow on the ground after snow", () => {
    let wetAfterRain = false;
    let snowAfterSnow = false;
    for (let time = START; time < START + 5 * 24 * 60 * MINUTE; time += 10 * MINUTE) {
      const weather = forecastAt(time, "temperate", 1);
      const ground = groundAt(time, "temperate", 1);
      if (weather.kind === "rain" && weather.rain > 0.6) {
        expect(ground.wet).toBeGreaterThan(0.6);
        wetAfterRain = true;
      }
      if (weather.kind === "snow" && forecastAt(time - 30 * MINUTE, "temperate", 1).kind === "snow") {
        expect(ground.snow).toBeGreaterThan(0.5);
        snowAfterSnow = true;
      }
    }
    expect(wetAfterRain).toBe(true);
    expect(snowAfterSnow).toBe(true);
  });

  it("darkens outdoor scenes under storm clouds, the office a little, the server room only in a strike", () => {
    const storm = steadyWeather("storm");
    const field = weatherLight("field", sceneLight("field", DAYTIME_SKY), storm);
    const office = weatherLight("office", sceneLight("office", DAYTIME_SKY), storm);
    expect(field.darkness).toBeGreaterThan(0.3);
    expect(office.darkness).toBeGreaterThan(0.1);
    expect(office.darkness).toBeLessThan(field.darkness);
    expect(weatherLight("serverRoom", sceneLight("serverRoom", DAYTIME_SKY), storm)).toEqual(sceneLight("serverRoom", DAYTIME_SKY));
    expect(weatherLight("serverRoom", sceneLight("serverRoom", DAYTIME_SKY), storm, 1).darkness).toBeGreaterThan(0.4);
    expect(weatherLight("cave", sceneLight("cave", DAYTIME_SKY), storm, 1)).toEqual(sceneLight("cave", DAYTIME_SKY));
    // A strike lights the field up again for a moment.
    expect(weatherLight("field", sceneLight("field", DAYTIME_SKY), storm, 1).darkness).toBeLessThan(field.darkness);
    // Clear weather changes nothing much; clouds hide the stars.
    expect(weatherLight("field", sceneLight("field", DAYTIME_SKY), steadyWeather("clear")).darkness).toBeLessThan(0.01);
    expect(weatherLight("field", sceneLight("field", NIGHT_SKY), steadyWeather("overcast")).stars).toBeLessThan(0.01);
  });

  it("keeps fliers in and umbrellas up in the rough stuff", () => {
    expect(grounded(steadyWeather("storm"))).toBe(true);
    expect(grounded(steadyWeather("sandstorm"))).toBe(true);
    expect(grounded(steadyWeather("cloudy"))).toBe(false);
    expect(umbrellaWeather(steadyWeather("rain"))).toBe(true);
    expect(umbrellaWeather(steadyWeather("drizzle"))).toBe(false);
    expect(umbrellaWeather(steadyWeather("clear"))).toBe(false);
    expect(weatherWord(steadyWeather("clear"))).toBeUndefined();
    expect(weatherWord(steadyWeather("storm"))).toBe("thunderstorm");
  });

  it("has free guys remark on it, and looking up at thunder", () => {
    const random = seededRandom(4242);
    const state = createOffice(buildOfficeLayout(12, 8, "field", false));
    syncOffice(state, [
      { id: "a", seed: "a", status: "idle", title: "" },
      { id: "b", seed: "b", status: "idle", title: "" },
      { id: "c", seed: "c", status: "working", title: "" },
    ], random, "seated");
    state.agents.forEach((agent) => (agent.bubble = undefined));
    const spoke = remarkOnWeather(state, WEATHER.rain.lines, 5, random);
    expect(spoke.sort()).toEqual(["a", "b"]);
    expect(WEATHER.rain.lines).toContain(state.agents.find((agent) => agent.id === "a")?.bubble?.text);
    // Already talking: nobody's free.
    expect(remarkOnWeather(state, WEATHER.rain.lines, 5, random)).toEqual([]);
  });
});
