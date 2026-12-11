import { describe, expect, it } from "vitest";
import { changeRace, DC_RACE, makerOptions, makerRace, pickMakerRace, randomLook } from "../../src/characterMaker";
import { DEFAULT_YOUR_LOOK, LOOK_PALETTES, pixelGuyLook, seededRandom } from "../../src/pixelGuy";
import { HERO_IDS, HERO_TEAMS } from "../../src/pixelHeroes";
import { RACES, raceSpec } from "../../src/pixelRaces";

describe("character maker", () => {
  it("offers every race and DC Hero, and a human everything", () => {
    const options = makerOptions(DEFAULT_YOUR_LOOK);
    expect(options.races.map((race) => race.id)).toEqual([RACES[0].id, DC_RACE, ...RACES.slice(1).map((race) => race.id)]);
    expect(options.hairStyles).toEqual(LOOK_PALETTES.hairStyles);
    expect(options.accessories).toEqual(LOOK_PALETTES.accessories);
    expect(options.marks).toEqual([]);
  });

  it("narrows the choices to what a race allows, with its own colors first", () => {
    for (const race of RACES.filter((spec) => spec.id !== "human")) {
      const look = changeRace(DEFAULT_YOUR_LOOK, race.id);
      const options = makerOptions(look);
      expect(look.race).toBe(race.id);
      expect(options.hairStyles).toContain(look.hairStyle);
      expect(options.accessories).toContain(look.accessory);
      for (const blocked of race.blocks ?? []) {
        expect(options.accessories).not.toContain(blocked);
      }
      if (race.skins !== undefined) {
        expect(options.skins[0]).toBe(race.skins[0]);
        expect(look.skin).toBe(race.skins[0]);
      }
      expect(options.marks).toHaveLength(race.marks === undefined ? 0 : 3);
      expect(look.marks).toHaveLength(3);
    }
  });

  it("keeps the clothes across a race change, and human takes the race off", () => {
    const orc = changeRace(DEFAULT_YOUR_LOOK, "orc");
    expect(orc.shirt).toBe(DEFAULT_YOUR_LOOK.shirt);
    expect(orc.flipFlops).toBe(true);
    const back = changeRace(orc, "human");
    expect(back.race).toBeUndefined();
    expect(back.marks).toBeUndefined();
    expect(LOOK_PALETTES.skins).toContain(back.skin);
    expect(raceSpec(back.race).id).toBe("human");
  });

  it("makes random looks the maker can show", () => {
    const random = seededRandom(5);
    for (let count = 0; count < 50; count++) {
      const look = randomLook(random);
      const options = makerOptions(look);
      expect(options.accessories).toContain(look.accessory);
      expect(options.hairStyles).toContain(look.hairStyle);
      expect(look.eyes).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(randomLook(seededRandom(1))).not.toEqual(pixelGuyLook("x"));
  });

  it("groups every hero under its team, in the teams' order", () => {
    const { heroTeams } = makerOptions(DEFAULT_YOUR_LOOK);
    expect(heroTeams.flatMap((group) => group.heroes.map((hero) => hero.id)).sort()).toEqual([...HERO_IDS].sort());
    const order = heroTeams.map((group) => HERO_TEAMS.indexOf(group.team));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("puts a hero on with DC Hero, and takes it off with a race, giving the look underneath back", () => {
    const elf = changeRace(DEFAULT_YOUR_LOOK, RACES[2].id);
    expect(makerRace(elf)).toBe(RACES[2].id);
    const suited = pickMakerRace(elf, DC_RACE, seededRandom(3));
    expect(makerRace(suited)).toBe(DC_RACE);
    expect(HERO_IDS).toContain(suited.hero);
    expect(suited.race).toBe(elf.race);
    expect(pickMakerRace({ ...suited, hero: "raven" }, DC_RACE, seededRandom(4)).hero).toBe("raven");
    const back = pickMakerRace(suited, RACES[2].id, seededRandom(5));
    expect(back.hero).toBeUndefined();
    expect(back).toEqual(elf);
    expect(makerRace(pickMakerRace(suited, "human", seededRandom(6)))).toBe("human");
  });
});
