import { describe, expect, it } from "vitest";
import { changeHero, changeKitColor, changeKitPiece, changeKitPowers, clearKit, kitPieceOptions, randomKit } from "../../src/characterMaker";
import { suitedUp } from "../../src/heroRoster";
import { DEFAULT_YOUR_LOOK, FRAME_HEIGHT, FRAME_WIDTH, pixelGuyFrame, pixelGuyLook, POSE_FRAMES, Pose, readLook, seededRandom, wornLook, yourLook } from "../../src/pixelGuy";
import { HERO_IDS, HERO_PIECES, HEROES, heroPowers, heroSpec, kitWorn, lookHero, mixHero, pieceSources, readHeroKit } from "../../src/pixelHeroes";
import { seedWithRace } from "../../src/pixelRaces";

const POSES = Object.keys(POSE_FRAMES) as Pose[];
const FACINGS = ["down", "up", "left", "right"] as const;
const frameOk = (grid: (string | null)[][]) => grid.length === FRAME_HEIGHT && grid.every((row) => row.length === FRAME_WIDTH)
  && grid.flat().every((color) => color === null || /^#[0-9A-F]{6}$/i.test(color));

describe("hero pieces", () => {
  it("is the hero as he comes with an empty kit, and his own pieces named", () => {
    for (const hero of HEROES.filter((spec) => spec.planet !== true)) {
      const pieces = Object.fromEntries(HERO_PIECES.map((piece) => [piece, hero.id]));
      const look = { ...pixelGuyLook(`kit-${hero.id}`, false), hero: hero.id };
      const plain = JSON.stringify(pixelGuyFrame(look, "walk", "down", 1));
      expect(JSON.stringify(pixelGuyFrame({ ...look, heroKit: { pieces: {}, colors: {} } }, "walk", "down", 1))).toBe(plain);
      expect(JSON.stringify(pixelGuyFrame({ ...look, heroKit: readHeroKit({ pieces }) }, "walk", "down", 1))).toBe(plain);
    }
  });

  it("swaps a piece of a costume for another hero's, or takes it off", () => {
    const batman = { ...DEFAULT_YOUR_LOOK, hero: "batman" as const };
    const caped = changeKitPiece(batman, "back", "superman");
    expect(lookHero(caped)?.cape).toBe(heroSpec("superman")?.cape);
    expect(lookHero(caped)?.masks).toEqual(["batCowl"]);
    const bare = changeKitPiece(batman, "back", "none");
    expect(lookHero(bare)?.back).toBeUndefined();
    expect(JSON.stringify(pixelGuyFrame(bare, "stand", "up", 0))).not.toBe(JSON.stringify(pixelGuyFrame(batman, "stand", "up", 0)));
    // The suit from another hero, the powers still Batman's.
    const suited = changeKitPiece(batman, "suit", "flash");
    expect(wornLook(suited).shirt).toBe(heroSpec("flash")?.shirt);
    expect(heroPowers(suited)).toBe("batman");
  });

  it("wears pieces over his own clothes, keeping his race, skin, and clothes", () => {
    const own = pixelGuyLook(seedWithRace("kit-own", "elf"), true);
    const look = changeKitPiece(changeKitPiece(own, "back", "superman"), "head", "batman");
    expect(kitWorn(look.heroKit)).toBe(true);
    const worn = wornLook(look);
    expect(worn.race).toBe("elf");
    expect(worn.shirt).toBe(own.shirt);
    expect(worn.skin).toBe(own.skin);
    expect(worn.hairStyle).toBe("bald");
    expect(lookHero(look)?.back).toBe("cape");
    // The suit isn't a piece without a costume.
    expect(kitPieceOptions(own).map((option) => option.piece)).not.toContain("suit");
    expect(kitPieceOptions({ ...own, hero: "flash" }).map((option) => option.piece)).toContain("suit");
    // Boots cover bare shins and toes.
    const booted = wornLook(changeKitPiece(DEFAULT_YOUR_LOOK, "boots", "superman"));
    expect(booted.shorts).toBe(false);
    expect(booted.flipFlops).toBe(false);
    expect(booted.shoes).toBe(heroSpec("superman")?.shoes);
  });

  it("colors a piece, and a new hero for the piece brings his colors back", () => {
    const look = changeKitColor(changeKitPiece(DEFAULT_YOUR_LOOK, "back", "superman"), "cape", "#00FF00");
    expect(lookHero(look)?.cape).toBe("#00FF00");
    expect(kitPieceOptions(look).find((option) => option.piece === "back")?.colors).toEqual([{ key: "cape", label: "Cape", value: "#00FF00" }]);
    expect(lookHero(changeKitPiece(look, "back", "batman"))?.cape).toBe(heroSpec("batman")?.cape);
    // Over his own clothes, the head's colors are only the mask's.
    const masked = changeKitPiece(DEFAULT_YOUR_LOOK, "head", "robin");
    expect(kitPieceOptions(masked).find((option) => option.piece === "head")?.colors.map((color) => color.key)).toEqual(["mask", "lens"]);
  });

  it("takes the kit off when it's empty, and all at once", () => {
    const look = changeKitPiece(DEFAULT_YOUR_LOOK, "chest", "superman");
    expect(changeKitPiece(look, "chest", "own").heroKit).toBeUndefined();
    expect(clearKit(look).heroKit).toBeUndefined();
    expect(changeKitPowers(changeKitPowers(DEFAULT_YOUR_LOOK, "flash"), "none").heroKit).toBeUndefined();
  });

  it("offers only heroes who have each piece", () => {
    for (const piece of HERO_PIECES) {
      expect(pieceSources(piece).length).toBeGreaterThan(0);
    }
    expect(pieceSources("held").sort()).toEqual(HEROES.filter((hero) => hero.held !== undefined).map((hero) => hero.id).sort());
    expect(pieceSources("head", false)).not.toContain("superman");
    expect(pieceSources("head", false)).toContain("batman");
    expect(pieceSources("suit", false)).toEqual([]);
  });

  it("draws random kits over any race and costume in every pose and facing", () => {
    const random = seededRandom(7);
    for (let index = 0; index < 40; index++) {
      const base = pixelGuyLook(seedWithRace(`kit-${index}`, index % 2 === 0 ? "minotaur" : "goblin"), true);
      const look = randomKit(index % 3 === 0 ? { ...base, hero: HERO_IDS[index % HERO_IDS.length] } : base, random);
      for (const pose of POSES) {
        for (const facing of FACINGS) {
          if (!frameOk(pixelGuyFrame(look, pose, facing, 1))) {
            expect.fail(`${JSON.stringify(look.heroKit)} ${pose} ${facing}`);
          }
        }
      }
    }
  });

  it("is never a planet, even from Mogo", () => {
    expect(mixHero("mogo", { pieces: { suit: "batman" }, colors: {} }).planet).toBeUndefined();
    expect(mixHero(undefined, { pieces: { chest: "mogo" }, colors: {} }).planet).toBeUndefined();
  });

  it("reads a kit from outside a field at a time", () => {
    const kit = readHeroKit({
      pieces: { back: "superman", held: "batman", head: "none", hat: "flash", chest: "thanos" },
      colors: { cape: "#123456", mask: "red", sparkle: "#FFFFFF" },
      powers: "flash",
    });
    expect(kit).toEqual({ pieces: { back: "superman", head: "none" }, colors: { cape: "#123456" }, powers: "flash" });
    expect(readHeroKit("cape")).toBeUndefined();
    const look = readLook({ heroKit: { pieces: { back: "superman" } } }, DEFAULT_YOUR_LOOK);
    expect(look.heroKit?.pieces.back).toBe("superman");
    expect(readLook({ heroKit: null }, look).heroKit).toBeUndefined();
    expect(yourLook({ heroKit: { pieces: { back: "superman" }, powers: "flash" } }).heroKit?.powers).toBe("flash");
  });

  it("keeps his own pieces in All DC mode, and fights with the kit's powers", () => {
    const look = changeKitPowers(changeKitPiece(DEFAULT_YOUR_LOOK, "back", "superman"), "flash");
    expect(suitedUp(look, "batman")).toBe(look);
    expect(heroPowers(look)).toBe("flash");
    // Powers alone are no costume: he's suited up.
    expect(suitedUp(changeKitPowers(DEFAULT_YOUR_LOOK, "flash"), "batman").hero).toBe("batman");
    expect(heroPowers(changeHero(look, "batman"))).toBe("batman");
  });
});
