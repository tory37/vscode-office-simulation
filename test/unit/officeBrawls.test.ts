import { describe, expect, it } from "vitest";
import { brawlFrequency, brawlGap, HERO_POWERS, heroName, MAX_BRAWLERS, planBrawl } from "../../src/officeBrawls";
import { buildOfficeLayout } from "../../src/officeLayout";
import { planInvasion } from "../../src/officeInvasions";
import {
  agentPose, AgentInput, brawlers, canBrawl, createOffice, OfficeState, startBrawl, startInvasion, stepOffice, syncOffice,
} from "../../src/officeSim";
import { seededRandom } from "../../src/pixelGuy";
import { HERO_IDS, HeroId } from "../../src/pixelHeroes";

const input = (id: string, status: AgentInput["status"]): AgentInput => ({ id, seed: id, status, title: `Session ${id}` });

function run(state: OfficeState, seconds: number, random: () => number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.05) {
    stepOffice(state, 0.05, random);
  }
}

function room(statuses: AgentInput["status"][], seed = 3): { state: OfficeState; random: () => number } {
  const random = seededRandom(seed);
  const state = createOffice(buildOfficeLayout(14, 9, "office"));
  syncOffice(state, statuses.map((status, index) => input(`g${index}`, status)), random, "seated");
  // Off their chairs and on their feet.
  run(state, 12, random);
  return { state, random };
}

const fighters = (pairs: [string, HeroId, string][]) => ({ fighters: pairs.map(([id, hero, foeId]) => ({ id, hero, foeId })), length: 14 });

describe("officeBrawls", () => {
  it("gives every hero a power of his own", () => {
    for (const hero of HERO_IDS) {
      const power = HERO_POWERS[hero];
      expect(power, hero).toBeDefined();
      expect(power.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(power.reach).toBeGreaterThan(1);
      expect(power.words.length).toBeGreaterThan(0);
      expect(power.cries.length).toBeGreaterThan(0);
    }
    expect(HERO_POWERS.wonderWoman.style).toBe("lasso");
    expect(HERO_POWERS.blackCanary.style).toBe("sonic");
    expect(HERO_POWERS.flash.style).toBe("flurry");
    expect(HERO_POWERS.sinestro).toMatchObject({ style: "ring", color: "#F5D02E" });
    expect(heroName("atrocitus")).toBe("Atrocitus");
    expect(heroName("flash")).toBe("Flash");
  });

  it("comes more often the more heroes there are, and never with fewer than two or off", () => {
    const mean = (heroes: number) => {
      const random = seededRandom(7);
      let total = 0;
      for (let index = 0; index < 400; index++) {
        total += brawlGap(random, "normal", heroes);
      }
      return total / 400;
    };
    expect(brawlGap(seededRandom(1), "normal", 1)).toBe(Number.POSITIVE_INFINITY);
    expect(brawlGap(seededRandom(1), "off", 8)).toBe(Number.POSITIVE_INFINITY);
    expect(mean(4)).toBeLessThan(mean(2));
    expect(mean(8)).toBeLessThan(mean(4));
    expect(mean(50)).toBeGreaterThanOrEqual(45);
    expect(brawlFrequency("often")).toBe("often");
    expect(brawlFrequency("sometimes")).toBe("normal");
  });

  it("pairs off two to six of the candidates, each against someone else in it", () => {
    expect(planBrawl(seededRandom(1), [{ id: "a", hero: "batman" }])).toBeUndefined();
    const candidates = HERO_IDS.slice(0, 10).map((hero, index) => ({ id: `g${index}`, hero }));
    const sizes = new Set<number>();
    for (let seed = 1; seed < 60; seed++) {
      const plan = planBrawl(seededRandom(seed), candidates);
      expect(plan).toBeDefined();
      const ids = plan?.fighters.map((fighter) => fighter.id) ?? [];
      sizes.add(ids.length);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThanOrEqual(2);
      expect(ids.length).toBeLessThanOrEqual(MAX_BRAWLERS);
      for (const fighter of plan?.fighters ?? []) {
        expect(fighter.foeId).not.toBe(fighter.id);
        expect(ids).toContain(fighter.foeId);
      }
    }
    expect(sizes.size).toBeGreaterThan(2);
  });

  it("has the free heroes fight with their powers, then lets them go", () => {
    const { state, random } = room(["idle", "idle", "idle", "working"]);
    expect(canBrawl(state.agents[3])).toBe(false);
    expect(startBrawl(state, fighters([["g0", "superman", "g1"], ["g1", "batman", "g0"], ["g2", "flash", "g1"], ["g3", "wonderWoman", "g0"]]), random)).toBe(true);
    expect(brawlers(state).map((agent) => agent.id).sort()).toEqual(["g0", "g1", "g2"]);
    let words = 0;
    let zaps = 0;
    let downs = 0;
    let poses = 0;
    for (let elapsed = 0; elapsed < 40 && state.brawl !== undefined; elapsed += 0.05) {
      stepOffice(state, 0.05, random);
      words = Math.max(words, state.brawl?.hits.length ?? 0);
      zaps += state.brawl?.zaps.length ?? 0;
      downs += brawlers(state).filter((agent) => agent.mode === "down" && agentPose(agent, state.time).lying === true).length;
      poses += brawlers(state).filter((agent) => agent.mode === "pose").length;
    }
    expect(state.brawl).toBeUndefined();
    expect(words).toBeGreaterThan(0);
    expect(zaps).toBeGreaterThan(0);
    expect(downs).toBeGreaterThan(0);
    expect(poses).toBeGreaterThan(0);
    expect(brawlers(state)).toEqual([]);
    expect(state.agents[3].mode).toBe("type");
    run(state, 10, random);
    expect(state.agents.every((agent) => agent.mode !== "struggle" && agent.mode !== "attack")).toBe(true);
  });

  it("lets a fighter go back to work mid-brawl, and ends it with one left", () => {
    const { state, random } = room(["idle", "idle"]);
    expect(startBrawl(state, fighters([["g0", "greenLantern", "g1"], ["g1", "sinestro", "g0"]]), random)).toBe(true);
    run(state, 2, random);
    syncOffice(state, [input("g0", "working"), input("g1", "idle")], random);
    expect(state.agents[0].brawler).toBeUndefined();
    run(state, 6, random);
    expect(state.brawl).toBeUndefined();
    run(state, 15, random);
    expect(state.agents[0].mode).toBe("type");
  });

  it("won't start with fewer than two free, and an invasion breaks it up", () => {
    const { state, random } = room(["idle", "working"]);
    expect(startBrawl(state, fighters([["g0", "batman", "g1"], ["g1", "robin", "g0"]]), random)).toBe(false);
    const other = room(["idle", "idle", "idle"], 5);
    expect(startBrawl(other.state, fighters([["g0", "batman", "g1"], ["g1", "robin", "g0"]]), other.random)).toBe(true);
    const plan = planInvasion(other.random, "zombies", 3);
    expect(startInvasion(other.state, { kind: "zombies", length: plan.length, invaders: plan.titles.map((title, index) => ({ id: `z${index}`, seed: `z${index}`, title })) }, other.random)).toBe(true);
    expect(other.state.brawl).toBeUndefined();
    expect(brawlers(other.state)).toEqual([]);
  });
});
