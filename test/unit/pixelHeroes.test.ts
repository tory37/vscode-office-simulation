import { describe, expect, it } from "vitest";
import { changeHero, makerOptions } from "../../src/characterMaker";
import { assignHeroes, heroFromRoster, preferredHero, suitedUp } from "../../src/heroRoster";
import { FRAME_HEIGHT, FRAME_WIDTH, pixelGuyFrame, pixelGuyLook, POSE_FRAMES, Pose, readLook, wornLook, yourLook } from "../../src/pixelGuy";
import { HERO_IDS, HEROES, heroSpec, isHeroId } from "../../src/pixelHeroes";
import { seedWithRace } from "../../src/pixelRaces";

const POSES = Object.keys(POSE_FRAMES) as Pose[];
const FACINGS = ["down", "up", "left", "right"] as const;

describe("hero skins", () => {
  it("has a spec for every id with its own name", () => {
    expect(HEROES.map((hero) => hero.id)).toEqual([...HERO_IDS]);
    expect(new Set(HEROES.map((hero) => hero.label)).size).toBe(HEROES.length);
    expect(HERO_IDS.length).toBeGreaterThanOrEqual(20);
    expect(isHeroId("batman")).toBe(true);
    expect(isHeroId("thanos")).toBe(false);
  });

  it("draws every hero in every pose and facing at the frame size, over any race", () => {
    for (const hero of HERO_IDS) {
      const look = { ...pixelGuyLook(seedWithRace(`draw-${hero}`, "minotaur")), hero };
      for (const pose of POSES) {
        for (const facing of FACINGS) {
          for (let frame = 0; frame < POSE_FRAMES[pose]; frame++) {
            const grid = pixelGuyFrame(look, pose, facing, frame);
            const ok = grid.length === FRAME_HEIGHT && grid.every((row) => row.length === FRAME_WIDTH)
              && grid.flat().every((color) => color === null || /^#[0-9A-F]{6}$/i.test(color));
            if (!ok) {
              expect.fail(`${hero} ${pose} ${facing} ${frame}`);
            }
          }
        }
      }
    }
  });

  it("gives every hero a front look of his own", () => {
    const fronts = HERO_IDS.map((hero) => JSON.stringify(pixelGuyFrame({ ...pixelGuyLook("same"), hero }, "stand", "down", 0)));
    expect(new Set(fronts).size).toBe(HERO_IDS.length);
  });

  it("wears the costume over the look, keeping the look underneath", () => {
    const base = pixelGuyLook("someone", false);
    const look = { ...base, hero: "superman" as const };
    const worn = wornLook(look);
    expect(worn.shirt).toBe(heroSpec("superman")?.shirt);
    expect(worn.skin).toBe(base.skin);
    expect(worn.accessory).toBe("none");
    expect(changeHero(look, "none")).toEqual(base);
    // A raced guy is human under the suit, and a hero with his own skin brings it.
    const orc = pixelGuyLook(seedWithRace("someone", "orc"));
    expect(wornLook({ ...orc, hero: "batman" }).race).toBeUndefined();
    expect(wornLook({ ...orc, hero: "martianManhunter" }).skin).toBe(heroSpec("martianManhunter")?.skin);
  });

  it("draws a cape behind him from the side and over his back from behind", () => {
    const look = { ...pixelGuyLook("caped", false), hero: "superman" as const };
    const red = heroSpec("superman")?.cape;
    const back = pixelGuyFrame(look, "stand", "up", 0).flat();
    const front = pixelGuyFrame(look, "stand", "down", 0).flat();
    expect(back.filter((color) => color === red).length).toBeGreaterThan(front.filter((color) => color === red).length);
  });

  it("reads a hero from a saved look, and takes it off on null", () => {
    const base = pixelGuyLook("reader");
    expect(readLook({ hero: "flash" }, base).hero).toBe("flash");
    expect(readLook({ hero: "nope" }, base).hero).toBeUndefined();
    expect(readLook({ hero: null }, { ...base, hero: "flash" }).hero).toBeUndefined();
    expect(yourLook({ hero: "raven" }).hero).toBe("raven");
  });

  it("offers None and every hero in the maker", () => {
    const options = makerOptions(pixelGuyLook("maker"));
    expect(options.heroes[0].id).toBe("none");
    expect(options.heroes).toHaveLength(HERO_IDS.length + 1);
  });
});

describe("All DC roster", () => {
  it("deals different heroes while they go round, keeps them, and holds a hero a look already wears", () => {
    const seeds = Array.from({ length: 8 }, (_, index) => ({ seed: `guy-${index}` }));
    const first = assignHeroes(new Map(), [{ seed: "you", hero: "batman" }, ...seeds]);
    expect(first.get("you")).toBe("batman");
    expect(new Set(first.values()).size).toBe(9);
    // Order changes and a newcomer don't move anyone.
    const second = assignHeroes(first, [...seeds].reverse().concat([{ seed: "new" }]));
    for (const { seed } of seeds) {
      expect(second.get(seed)).toBe(first.get(seed));
    }
    expect([...seeds.map(({ seed }) => second.get(seed))]).not.toContain(second.get("new"));
  });

  it("doubles up only once every hero is taken", () => {
    const many = Array.from({ length: HERO_IDS.length + 5 }, (_, index) => ({ seed: `crowd-${index}` }));
    const roster = assignHeroes(new Map(), many);
    expect(new Set([...roster.values()]).size).toBe(HERO_IDS.length);
  });

  it("picks the next free hero after a seed's own", () => {
    const own = preferredHero("seed-x");
    expect(preferredHero("seed-x", new Set([own]))).not.toBe(own);
    const roster = new Map();
    expect(heroFromRoster(roster, "seed-x")).toBe(own);
    expect(roster.get("seed-x")).toBe(own);
  });

  it("keeps a look's own hero over the one dealt", () => {
    const look = pixelGuyLook("suit");
    expect(suitedUp(look, "flash").hero).toBe("flash");
    expect(suitedUp({ ...look, hero: "robin" }, "flash").hero).toBe("robin");
    expect(suitedUp(look, undefined)).toBe(look);
  });
});
