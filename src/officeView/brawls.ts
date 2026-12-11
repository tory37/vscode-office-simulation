// Hero brawls, drawn: each hero's power on its way from him to his foe (heat vision, a ring's construct, a batarang,
// an arrow, the Canary Cry, the lasso, a stretched arm, vines out of the floor, a spell, a sword's slash), a slam's
// shockwave on the floor, and the comic words off every blow. All in room pixels; a guy's box is the top-left of his
// 12-wide frame at the top of his head.

import type { Agent, BrawlState, BrawlZap } from "../officeSim";
import type { Facing } from "../pixelGuy";
import { drawWord, drawZap, GuyBox } from "./invasions";
import type { Kit } from "./scenery";

const TILE = 16;
const FRAME = 12;
const WORD_COLOR = "#FFE14A";

export function drawBrawlEffects(kit: Kit, brawl: BrawlState | undefined, agents: readonly Agent[], boxOf: (agent: Agent) => GuyBox | undefined, time: number): void {
  if (brawl === undefined) {
    return;
  }
  for (const slam of brawl.slams) {
    drawSlam(kit, slam.x * TILE + TILE / 2, slam.y * TILE + TILE - 2, time - slam.at, slam.color);
  }
  for (const zap of brawl.zaps) {
    const from = agents.find((agent) => agent.id === zap.fromId);
    const to = agents.find((agent) => agent.id === zap.toId);
    const fromBox = from === undefined ? undefined : boxOf(from);
    const toBox = to === undefined ? undefined : boxOf(to);
    if (from !== undefined && fromBox !== undefined && toBox !== undefined) {
      drawPower(kit, zap, fromBox, from.facing, toBox, time);
    }
  }
  kit.context.textBaseline = "middle";
  for (const hit of brawl.hits) {
    drawWord(kit, hit.word, hit.x * TILE + TILE / 2, hit.y * TILE - 2, time - hit.at, WORD_COLOR);
  }
}

function drawPower(kit: Kit, zap: BrawlZap, from: GuyBox, facing: Facing, to: GuyBox, time: number): void {
  const length = Math.max(0.01, zap.until - zap.at);
  const t = Math.max(0, Math.min(1, (time - zap.at) / length));
  const start = { x: from.left + (facing === "left" ? 0 : facing === "right" ? FRAME : FRAME / 2), y: from.top + 8 };
  const end = { x: to.left + FRAME / 2, y: to.top + 7 };
  const at = (part: number) => ({ x: Math.round(start.x + (end.x - start.x) * part), y: Math.round(start.y + (end.y - start.y) * part) });
  const { context } = kit;
  switch (zap.style) {
    case "laser":
    case "bolt":
    case "fireball":
      drawZap(kit, from, facing, to, time, zap.until, zap.style, zap.color, length);
      return;
    case "ring": {
      // The beam out of the ring, and a big fist of light flying down it.
      const fist = at(Math.min(1, t * 1.4));
      context.globalAlpha = 0.7;
      line(kit, start, fist, zap.color, 1);
      context.globalAlpha = 1;
      kit.rect(fist.x - 3, fist.y - 3, 6, 5, zap.color);
      kit.rect(fist.x - 3, fist.y - 3, 6, 1, "#FFFFFF");
      kit.rect(fist.x - 1, fist.y - 2, 1, 3, "#FFFFFF");
      kit.rect(fist.x + 1, fist.y - 2, 1, 3, "#FFFFFF");
      kit.glow(fist.x, fist.y, 9, zap.color, 0.7);
      kit.glow(start.x, start.y, 3, zap.color, 0.6);
      return;
    }
    case "thrown": {
      // Spinning across on a little arc.
      const point = at(t);
      point.y -= Math.round(Math.sin(Math.PI * t) * 4);
      const spin = Math.floor(time * 24) % 2 === 0;
      kit.rect(point.x - (spin ? 3 : 1), point.y - (spin ? 1 : 2), spin ? 6 : 2, spin ? 2 : 4, "#FFFFFF");
      kit.rect(point.x - (spin ? 2 : 0), point.y - (spin ? 0 : 1), spin ? 4 : 1, spin ? 1 : 2, zap.color);
      return;
    }
    case "arrow": {
      const tip = at(Math.min(1, t * 1.3));
      const back = at(Math.max(0, Math.min(1, t * 1.3) - 0.18));
      line(kit, back, tip, "#D8C9A0", 1);
      kit.rect(back.x - 1, back.y - 1, 2, 2, zap.color);
      kit.rect(tip.x - 1, tip.y - 1, 3, 3, zap.color);
      return;
    }
    case "sonic":
      // Rings of sound (or a wave of water) rolling out to him.
      context.lineWidth = 1;
      for (let ring = 0; ring < 3; ring++) {
        const part = t * 1.3 - ring * 0.18;
        if (part < 0 || part > 1) {
          continue;
        }
        const point = at(part);
        context.globalAlpha = 0.9 - part * 0.5;
        context.strokeStyle = zap.color;
        context.beginPath();
        context.ellipse(point.x, point.y, 2 + part * 3, 3 + part * 4, 0, 0, Math.PI * 2);
        context.stroke();
      }
      context.globalAlpha = 1;
      return;
    case "lasso": {
      // Out to him, then a loop round his middle.
      const reach = Math.min(1, t * 2);
      context.strokeStyle = zap.color;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(start.x, start.y);
      for (let step = 1; step <= 6; step++) {
        const point = at((reach * step) / 6);
        context.lineTo(point.x, point.y + Math.sin(time * 12 + step) * (reach < 1 ? 1.5 : 0.5));
      }
      context.stroke();
      if (reach >= 1) {
        context.beginPath();
        context.ellipse(end.x, end.y + 2, 5, 2, 0, 0, Math.PI * 2);
        context.stroke();
        kit.glow(end.x, end.y + 2, 6, zap.color, 0.5);
      }
      return;
    }
    case "stretch": {
      // His arm, all the way across, with his glove on the end.
      const tip = at(Math.min(1, t * 1.8));
      line(kit, start, tip, zap.color, 2);
      kit.rect(tip.x - 2, tip.y - 2, 4, 4, "#F4F4F8");
      return;
    }
    case "vines": {
      // A root creeping across the floor, then vines up round him.
      const floorFrom = { x: from.left + FRAME / 2, y: from.top + 17 };
      const floorTo = { x: end.x, y: to.top + 17 };
      const creep = Math.min(1, t * 2);
      line(kit, floorFrom, { x: Math.round(floorFrom.x + (floorTo.x - floorFrom.x) * creep), y: Math.round(floorFrom.y + (floorTo.y - floorFrom.y) * creep) }, "#2E5A1A", 1);
      if (creep >= 1) {
        const height = Math.round((t - 0.5) * 2 * 14);
        for (const dx of [-5, 0, 5]) {
          for (let y = 0; y < height; y++) {
            const x = floorTo.x + dx + Math.round(Math.sin(y * 0.7 + dx) * 1.2);
            kit.rect(x, floorTo.y - y, 1, 1, y % 4 === 2 ? "#7FD04A" : zap.color);
          }
        }
      }
      return;
    }
    case "magic": {
      // Sparkles along the way, and a circle of runes round him.
      for (let spark = 0; spark < 6; spark++) {
        const part = Math.max(0, t - spark * 0.07);
        const point = at(part);
        kit.rect(point.x + Math.round(Math.sin(time * 30 + spark) * 2), point.y + Math.round(Math.cos(time * 27 + spark) * 2), 1, 1, spark % 2 === 0 ? zap.color : "#FFFFFF");
      }
      if (t > 0.6) {
        context.globalAlpha = Math.min(1, (t - 0.6) * 4);
        context.strokeStyle = zap.color;
        context.lineWidth = 1;
        context.beginPath();
        context.ellipse(end.x, to.top + 16, 7, 3, 0, 0, Math.PI * 2);
        context.stroke();
        for (let rune = 0; rune < 6; rune++) {
          const angle = time * 3 + (rune / 6) * Math.PI * 2;
          kit.rect(Math.round(end.x + Math.cos(angle) * 7), Math.round(to.top + 16 + Math.sin(angle) * 3), 1, 1, "#FFFFFF");
        }
        context.globalAlpha = 1;
        kit.glow(end.x, end.y, 8, zap.color, 0.5);
      }
      return;
    }
    case "sword": {
      // A bright arc of a slash across him.
      context.strokeStyle = "#FFFFFF";
      context.lineWidth = 1;
      context.globalAlpha = 1 - t * 0.6;
      context.beginPath();
      const sweep = -Math.PI * 0.8 + t * Math.PI * 0.9;
      context.arc(end.x, end.y, 6, sweep - 1, sweep);
      context.stroke();
      context.globalAlpha = 1;
      kit.glow(end.x, end.y, 5, zap.color, 0.5);
      return;
    }
    default:
      return;
  }
}

function line(kit: Kit, from: { x: number; y: number }, to: { x: number; y: number }, color: string, width: number): void {
  const { context } = kit;
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
}

// A ring of force rolling out across the floor from a slam, with dust kicked up.
function drawSlam(kit: Kit, x: number, y: number, age: number, color: string): void {
  if (age < 0 || age > 0.8) {
    return;
  }
  const { context } = kit;
  const fade = 1 - age / 0.8;
  context.globalAlpha = fade;
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.beginPath();
  context.ellipse(x, y, 3 + age * 22, 1 + age * 7, 0, 0, Math.PI * 2);
  context.stroke();
  for (let puff = 0; puff < 6; puff++) {
    const angle = (puff / 6) * Math.PI * 2;
    kit.rect(Math.round(x + Math.cos(angle) * (4 + age * 14)), Math.round(y - 2 + Math.sin(angle) * (1 + age * 4) - age * 6), 2, 1, "#CFC6B0");
  }
  context.globalAlpha = 1;
}
