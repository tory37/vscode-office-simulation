import { describe, expect, it } from "vitest";
import { changeHero } from "../../src/characterMaker";
import { assignHeroes, heroFromRoster, preferredHero, suitedUp } from "../../src/heroRoster";
import { FRAME_HEIGHT, FRAME_WIDTH, pixelGuyFrame, pixelGuyLook, POSE_FRAMES, Pose, readLook, wornLook, yourLook } from "../../src/pixelGuy";
import { HERO_IDS, HERO_TEAMS, HEROES, heroSpec, isHeroId } from "../../src/pixelHeroes";
import { seedWithRace } from "../../src/pixelRaces";

const POSES = Object.keys(POSE_FRAMES) as Pose[];
const FACINGS = ["down", "up", "left", "right"] as const;

describe("hero skins", () => {
  it("has a spec for every id with its own name", () => {
    expect(HEROES.map((hero) => hero.id)).toEqual([...HERO_IDS]);
    expect(new Set(HEROES.map((hero) => hero.label)).size).toBe(HEROES.length);
    expect(HERO_IDS.length).toBe(55);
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

  it("puts every hero on a team, and every team has heroes", () => {
    for (const hero of HEROES) {
      expect(HERO_TEAMS).toContain(hero.team);
    }
    for (const team of HERO_TEAMS) {
      expect(HEROES.some((hero) => hero.team === team)).toBe(true);
    }
    expect(heroSpec("mogo")?.team).toBe("Lantern Corps");
    expect(heroSpec("constantine")?.team).toBe("Justice League Dark");
  });

  it("changes the guy in every pose and facing", () => {
    const base = pixelGuyLook("plain", false);
    for (const hero of HERO_IDS) {
      for (const pose of POSES) {
        for (const facing of FACINGS) {
          const plain = JSON.stringify(pixelGuyFrame(base, pose, facing, 1));
          if (JSON.stringify(pixelGuyFrame({ ...base, hero }, pose, facing, 1)) === plain) {
            expect.fail(`${hero} ${pose} ${facing} looks like the plain guy`);
          }
        }
      }
    }
  });

  it("draws Mogo as a planet: round, no legs, floating, lower at a desk, and turning as he goes", () => {
    const look = { ...pixelGuyLook("planet", false), hero: "mogo" as const };
    const filled = (grid: (string | null)[][], row: number) => grid[row].filter((color, x) => color !== null && x > 0 && x < FRAME_WIDTH - 1).length;
    const lowest = (grid: (string | null)[][]) => Math.max(...grid.map((row, y) => (row.some((color) => color !== null) ? y : -1)));
    for (const facing of FACINGS) {
      const stand = pixelGuyFrame(look, "stand", facing, 0);
      // Round: as wide as the frame in the middle, narrower at the top and bottom, nothing below him but air.
      expect(filled(stand, 9)).toBe(10);
      const rows = stand.map((_, y) => filled(stand, y)).filter((count) => count > 0);
      expect(rows[0]).toBeLessThan(10);
      expect(rows[rows.length - 1]).toBeLessThan(10);
      expect(lowest(stand)).toBeLessThan(FRAME_HEIGHT - 3);
      // Hovering at the seat is lower than floating.
      expect(lowest(pixelGuyFrame(look, "type", facing, 0))).toBeGreaterThan(lowest(stand));
    }
    // No legs or arms: no shirt, pants, or shoes colors anywhere, in any pose.
    const suit = heroSpec("mogo");
    for (const pose of POSES) {
      for (const facing of FACINGS) {
        for (let frame = 0; frame < POSE_FRAMES[pose]; frame++) {
          const colors = pixelGuyFrame(look, pose, facing, frame).flat();
          expect(colors).not.toContain(look.shirt);
          expect(colors).not.toContain(look.pants);
          expect(colors).not.toContain(look.shoes);
          expect(colors).not.toContain(suit?.shirt);
        }
      }
    }
    // He turns as he walks.
    const steps = [0, 1, 2, 3].map((step) => JSON.stringify(pixelGuyFrame(look, "walk", "right", step)));
    expect(new Set(steps).size).toBe(4);
  });

  it("puts a lantern ring on each corps' hand in its color", () => {
    for (const hero of HEROES.filter((spec) => spec.team === "Lantern Corps" && spec.planet !== true)) {
      const front = pixelGuyFrame({ ...pixelGuyLook("ring", false), hero: hero.id }, "stand", "down", 0).flat();
      expect(front, hero.id).toContain(hero.ring?.toUpperCase());
    }
  });

  it("holds a staff or a hammer standing, not at the desk", () => {
    const base = pixelGuyLook("holder", false);
    for (const id of ["steel", "stargirl", "indigoOne"] as const) {
      const head = heroSpec(id)?.gearLight;
      expect(pixelGuyFrame({ ...base, hero: id }, "stand", "down", 0).flat(), id).toContain(head);
      expect(pixelGuyFrame({ ...base, hero: id }, "stand", "right", 0).flat(), id).toContain(head);
      expect(pixelGuyFrame({ ...base, hero: id }, "type", "down", 0).flat(), id).not.toContain(head);
    }
  });

  it("flickers Firestorm's hair as he walks", () => {
    const look = { ...pixelGuyLook("fire", false), hero: "firestorm" as const };
    const top = (step: number) => JSON.stringify(pixelGuyFrame(look, "walk", "down", step).slice(0, 4));
    expect(top(0)).not.toBe(top(1));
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
