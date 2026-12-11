import { describe, expect, it } from "vitest";
import { assignHeroes, shuffleHeroes } from "../../src/heroRoster";
import { seededRandom } from "../../src/pixelGuy";
import { HERO_IDS } from "../../src/pixelHeroes";

describe("shuffling All DC's heroes", () => {
  const entries = [{ seed: "you" }, { seed: "a" }, { seed: "b", hero: "flash" as const }, { seed: "c" }];

  it("holds a look's own hero and gives everyone else a new one nobody else has", () => {
    const dealt = assignHeroes(new Map(), entries);
    for (let round = 0; round < 20; round++) {
      const shuffled = shuffleHeroes(dealt, entries, seededRandom(round + 1));
      expect(shuffled.get("b")).toBe("flash");
      for (const seed of ["you", "a", "c"]) {
        expect(shuffled.get(seed)).not.toBe(dealt.get(seed));
      }
      expect(new Set(entries.map((entry) => shuffled.get(entry.seed))).size).toBe(entries.length);
    }
  });

  it("keeps guys who left, and gives a room bigger than the heroes a hero each, all different until they run out", () => {
    const crowd = Array.from({ length: HERO_IDS.length + 3 }, (_, index) => ({ seed: `guy ${index}` }));
    const previous = new Map(assignHeroes(new Map([["gone", "robin" as const]]), crowd));
    const shuffled = shuffleHeroes(previous, crowd, seededRandom(99));
    expect(shuffled.get("gone")).toBe("robin");
    for (const { seed } of crowd) {
      expect(HERO_IDS).toContain(shuffled.get(seed));
    }
    expect(new Set(crowd.slice(0, HERO_IDS.length).map(({ seed }) => shuffled.get(seed))).size).toBe(HERO_IDS.length);
  });
});
