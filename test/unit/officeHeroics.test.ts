import { describe, expect, it } from "vitest";
import {
  HERO_EVENT_KINDS, HERO_EVENTS, heroEventFrequency, heroEventGap, isHeroEventKind, planHeroEvent, thanksLine, villainInvasion,
} from "../../src/officeHeroics";
import { INVASIONS } from "../../src/officeInvasions";
import { buildOfficeLayout } from "../../src/officeLayout";
import { agentPose, AgentInput, createOffice, OfficeState, startInvasion, stepOffice, syncOffice, syncYou } from "../../src/officeSim";
import { parseTrigger, TRIGGER_ITEMS } from "../../src/officeTriggers";
import { pixelGuyFrame, pixelGuyLook, seededRandom } from "../../src/pixelGuy";
import { isHeroId } from "../../src/pixelHeroes";
import type { HeroEventKindId } from "../../src/officeHeroics";

const input = (id: string, status: AgentInput["status"]): AgentInput => ({ id, seed: id, status, title: `Session ${id}` });

function room(seed: number, guys = 8): { state: OfficeState; random: () => number } {
  const random = seededRandom(seed);
  const state = createOffice(buildOfficeLayout(16, 9, "office"));
  syncOffice(state, Array.from({ length: guys }, (_, index) => input(`g${index}`, (["working", "idle", "asleep"] as const)[index % 3])), random, "seated");
  syncYou(state, "you|look", random);
  for (let elapsed = 0; elapsed < 15; elapsed += 0.05) {
    stepOffice(state, 0.05, random);
  }
  return { state, random };
}

function heroEvent(state: OfficeState, kind: HeroEventKindId, random: () => number): boolean {
  const plan = planHeroEvent(random, kind, state.agents.length);
  return startInvasion(state, {
    kind: HERO_EVENTS[kind].villains.base,
    length: plan.length,
    invaders: plan.villains.map((villain, index) => ({ id: `villain${index}`, seed: `villain|${kind}|${index}`, title: villain.title })),
    rescue: {
      kind,
      arriveAfter: plan.arriveAfter,
      heroes: plan.heroes.map((hero, index) => ({ id: `hero${index}`, seed: `hero|${hero}|${index}`, title: hero, hero })),
    },
  }, random);
}

describe("hero events", () => {
  it("has a full spec for every kind, with real heroes and a look per villain", () => {
    for (const kind of HERO_EVENT_KINDS) {
      const spec = HERO_EVENTS[kind];
      expect(spec.team.length).toBeGreaterThan(0);
      expect(spec.team.every(isHeroId)).toBe(true);
      expect(spec.villains.looks.length).toBe(spec.villains.titles.length);
      for (const list of [spec.arrive, spec.fight, spec.victory, spec.hitWords, spec.villains.beaten]) {
        expect(list.length).toBeGreaterThan(0);
      }
      const merged = villainInvasion(kind);
      expect(merged.attack).toBe(INVASIONS[spec.villains.base].attack);
      expect(merged.titles).toEqual(spec.villains.titles);
    }
    expect(isHeroEventKind("batSignal")).toBe(true);
    expect(isHeroEventKind("aliens")).toBe(false);
  });

  it("plans villains for the room and heroes to match, the team's lead first", () => {
    const random = seededRandom(3);
    for (const kind of HERO_EVENT_KINDS) {
      const plan = planHeroEvent(random, kind, 9);
      expect(plan.villains.length).toBeGreaterThan(0);
      expect(plan.heroes[0]).toBe(HERO_EVENTS[kind].team[0]);
      expect(plan.heroes.length).toBeGreaterThanOrEqual(Math.min(2, HERO_EVENTS[kind].team.length));
      expect(plan.arriveAfter).toBeLessThan(plan.length);
    }
    expect(thanksLine("Batman", () => 0)).toContain("Batman");
  });

  it("reads its frequency and spaces them out", () => {
    expect(heroEventFrequency("often")).toBe("often");
    expect(heroEventFrequency("nope")).toBe("normal");
    expect(heroEventFrequency(false)).toBe("off");
    expect(heroEventGap(() => 0, "often")).toBe(6 * 60);
  });

  it("is in Trigger Event", () => {
    expect(TRIGGER_ITEMS.filter((item) => item.group === "Heroes")).toHaveLength(HERO_EVENT_KINDS.length + 1);
    expect(parseTrigger("hero:batSignal")).toEqual({ kind: "hero", hero: "batSignal" });
    expect(parseTrigger("hero:avengers")).toBeUndefined();
  });

  for (const kind of HERO_EVENT_KINDS) {
    it(`plays ${kind} through: heroes land, knock every villain down, win, and take off`, () => {
      const { state, random } = room(kind.length * 7);
      expect(heroEvent(state, kind, random)).toBe(true);
      const seen = { landed: false, beaten: new Set<string>(), posed: false, flew: false, phases: [] as string[], words: new Set<string>() };
      const start = state.time;
      while (state.invasion !== undefined && state.time - start < 240) {
        stepOffice(state, 0.05, random);
        const invasion = state.invasion;
        if (invasion === undefined) {
          break;
        }
        if (seen.phases.at(-1) !== invasion.phase) {
          seen.phases.push(invasion.phase);
        }
        invasion.hits.forEach((hit) => seen.words.add(hit.word));
        for (const agent of state.agents) {
          if (agent.heroic !== undefined) {
            seen.landed ||= agent.mode === "land";
            seen.posed ||= agent.mode === "pose";
            seen.flew ||= agent.mode === "fly";
            // Every hero pose draws.
            const pose = agentPose(agent, state.time);
            expect(pixelGuyFrame({ ...pixelGuyLook(agent.seed), hero: agent.heroic.hero }, pose.pose, pose.facing, pose.frame)).toBeDefined();
          }
          if (agent.invader?.beaten === true) {
            seen.beaten.add(agent.id);
          }
        }
      }
      expect(state.invasion).toBeUndefined();
      expect(seen.phases).toEqual(["warning", "attack", "retreat", "aftermath"]);
      expect(seen.landed).toBe(true);
      expect(seen.beaten.size).toBeGreaterThan(0);
      expect(seen.posed).toBe(true);
      expect(seen.flew).toBe(true);
      expect(HERO_EVENTS[kind].hitWords.some((word) => seen.words.has(word))).toBe(true);
      // Everyone's back, and no hero or villain is left in the room.
      expect(state.agents.some((agent) => agent.heroic !== undefined || agent.invader !== undefined || agent.scare !== undefined)).toBe(false);
    });
  }
});
