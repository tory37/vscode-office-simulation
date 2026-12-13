// The weather, drawn: clouds, lightning, and rainbows in the sky; rain, drizzle, sleet, hail, snow, blizzards, fog,
// sand, heat shimmer, and blowing leaves over outdoor rooms; puddles and snow on the ground; umbrellas; rain and snow
// on the office and library windows; and drips in the cave. What the weather is comes from officeWeather.
// Coordinates are room pixels, one tile is 16; the room's x = 0 is the drawn area's left edge.

import type { OfficeSceneId } from "../officeLayout";
import type { Ground, Strike, Weather } from "../officeWeather";
import type { Kit } from "./scenery";

const TILE = 16;

const noise = (value: number) => {
  const wave = Math.sin(value * 12.9898) * 43758.5453;
  return wave - Math.floor(wave);
};

// value mod span, never negative, so things blowing left wrap too.
function wrap(value: number, span: number): number {
  return ((value % span) + span) % span;
}

// ----- The sky -----

// How much of the sun and moon still shows through the clouds.
export function bodyVisibility(weather: Weather): number {
  return Math.max(0, Math.min(1, 1 - (weather.cover - 0.55) / 0.35)) * (1 - weather.fog * 0.8) * (1 - weather.sand * 0.6);
}

// Clouds drifting across the back row's sky, more and bigger as cover grows, racing in the wind, and a solid deck
// with a lumpy underside when it's overcast.
export function drawClouds(kit: Kit, weather: Weather, width: number, seconds: number, color: string): void {
  const { rect, context } = kit;
  const speed = 1.5 + weather.wind * 14;
  const count = Math.ceil((width / 70) * (0.6 + weather.cover * 3));
  const span = width + 30;
  for (let cloud = 0; cloud < count; cloud++) {
    const size = 0.8 + noise(cloud * 5) * 0.6 + weather.cover * 0.7;
    const cloudWidth = Math.round(9 * size);
    const x = Math.floor(wrap(seconds * speed * (0.7 + noise(cloud * 3) * 0.6) + (cloud * span) / count + noise(cloud) * 30, span) - 15);
    const y = 1 + (cloud % 3) + Math.floor(noise(cloud * 11) * 2);
    rect(x, y + 1, cloudWidth, 2, color);
    rect(x + 2, y, Math.max(2, cloudWidth - 5), 1, color);
    if (size > 1.3) {
      rect(x + 1, y + 3, cloudWidth - 2, 1, color);
    }
  }
  const deck = (weather.cover - 0.6) / 0.4;
  if (deck > 0) {
    context.globalAlpha = Math.min(1, deck);
    rect(0, 0, width, 3, color);
    for (let x = 0; x < width; x += 3) {
      const drift = Math.floor(x + seconds * speed);
      rect(x, 3, 3, 1 + Math.floor(noise(Math.floor(drift / 3)) * 3), color);
    }
    context.globalAlpha = 1;
  }
}

// A rainbow after the rain, across the sky from the sun, while the sun is low enough to make one.
export function drawRainbow(kit: Kit, strength: number, width: number, sunX: number): void {
  if (strength <= 0.02) {
    return;
  }
  const { rect, context } = kit;
  const colors = ["#FF5A5A", "#FFA94D", "#FFE066", "#69DB7C", "#4DABF7", "#9775FA"];
  const centerX = Math.round(width - sunX);
  const centerY = 22;
  context.globalAlpha = strength * 0.5;
  colors.forEach((color, band) => {
    const radius = 24 - band;
    for (let dx = -radius; dx <= radius; dx++) {
      const y = Math.round(centerY - Math.sqrt(radius * radius - dx * dx));
      if (y < TILE) {
        rect(centerX + dx, y, 1, 1, color);
      }
    }
  });
  context.globalAlpha = 1;
}

// A bolt from the clouds to the horizon, for the moment of the strike.
export function drawBolt(kit: Kit, strike: Strike, width: number, age: number, bottom: number): void {
  if (age < 0 || age > 0.28 || (age > 0.07 && age < 0.13)) {
    return;
  }
  const { rect } = kit;
  let x = Math.round(strike.x * width);
  for (let y = 0; y < bottom; y++) {
    rect(x, y, 1, 1, "#FFFFFF");
    if (y % 3 === 2) {
      x += noise(strike.id * 7 + y) < 0.5 ? -1 : 1;
      rect(x, y, 1, 1, "#DDE6FF");
    }
    if (y === 4) {
      // A fork.
      for (let branch = 1; branch < 4; branch++) {
        rect(x + branch, y + branch, 1, 1, "#C8D4FF");
      }
    }
  }
}

// ----- Windows -----

// What shows in a window pane: more cloud as it covers over, rain running down the glass, snow, fog, sand, and the
// flash of lightning.
export function drawPaneWeather(kit: Kit, left: number, top: number, paneWidth: number, paneHeight: number, weather: Weather, seconds: number, cloud: string, flash: number): void {
  kit.clip(left, top, paneWidth, paneHeight, () => paintPane(kit, left, top, paneWidth, paneHeight, weather, seconds, cloud, flash));
}

function paintPane(kit: Kit, left: number, top: number, paneWidth: number, paneHeight: number, weather: Weather, seconds: number, cloud: string, flash: number): void {
  const { rect, context } = kit;
  if (weather.cover > 0.4) {
    context.globalAlpha = Math.min(1, (weather.cover - 0.4) / 0.5);
    rect(left, top, paneWidth, 2, cloud);
    for (let x = 0; x < paneWidth; x += 2) {
      rect(left + x, top + 2, 2, Math.floor(noise(left + x + Math.floor(seconds * (0.3 + Math.abs(weather.wind)))) * 3), cloud);
    }
  }
  const tilt = weather.wind * 0.6;
  if (weather.rain > 0.05) {
    context.globalAlpha = 0.45 + weather.rain * 0.35;
    const drops = Math.ceil(weather.rain * 6);
    for (let drop = 0; drop < drops; drop++) {
      const fall = wrap(seconds * (40 + noise(drop + left) * 20) + noise(drop * 3 + left) * paneHeight * 2, paneHeight + 4) - 3;
      const x = Math.floor(wrap(noise(drop * 7 + left) * paneWidth + fall * tilt, paneWidth));
      rect(left + x, top + Math.floor(fall), 1, 2 + Math.round(weather.rain), "#C4DAF2");
    }
    // Drops sliding down the glass.
    for (let bead = 0; bead < 2; bead++) {
      const slide = wrap(seconds * (2 + bead) + noise(bead + left) * paneHeight, paneHeight);
      rect(left + 2 + Math.floor(noise(bead * 9 + left) * (paneWidth - 4)), top + Math.floor(slide), 1, 1, "#E8F2FF");
    }
  }
  if (weather.snow > 0.05 || weather.hail > 0.05) {
    context.globalAlpha = 0.9;
    const flakes = Math.ceil((weather.snow + weather.hail) * 5);
    for (let flake = 0; flake < flakes; flake++) {
      const fall = wrap(seconds * (weather.hail > weather.snow ? 50 : 6 + noise(flake) * 5) + noise(flake * 5 + left) * paneHeight, paneHeight);
      const x = wrap(noise(flake * 3 + left) * paneWidth + seconds * weather.wind * 20 + Math.sin(seconds + flake) * 1.5, paneWidth);
      rect(left + Math.floor(x), top + Math.floor(fall), 1, 1, "#FFFFFF");
    }
  }
  if (weather.fog > 0.05 || weather.sand > 0.05) {
    context.globalAlpha = Math.min(0.7, weather.fog * 0.6 + weather.sand * 0.55);
    rect(left, top, paneWidth, paneHeight, weather.sand > weather.fog ? "#D8A868" : "#DDE2E6");
  }
  if (flash > 0.05) {
    context.globalAlpha = flash * 0.9;
    rect(left, top, paneWidth, paneHeight, "#F4F6FF");
  }
  context.globalAlpha = 1;
}

// ----- Over an outdoor room -----

const LEAVES: Partial<Record<OfficeSceneId, readonly string[]>> = {
  forest: ["#C8742E", "#E0A23A", "#7FA84A", "#A0522D"],
  field: ["#E0A23A", "#9CC45A", "#C8742E"],
  riverbed: ["#7FA84A", "#C8742E", "#E0A23A"],
  beach: ["#E8D4A0", "#D8C08A"],
  desert: ["#D8B47A", "#B89060"],
  snowfield: ["#FFFFFF", "#DDE8F2"],
  rooftop: ["#F0F0E8", "#DADAD0", "#E8D8A0"],
};

// Puddles where the ground is wet, rippling while it rains. Over the floor, under everything standing on it.
export function drawPuddles(kit: Kit, ground: Ground, weather: Weather, width: number, height: number, seconds: number): void {
  const { rect, context } = kit;
  if (ground.wet > 0.05) {
    const puddles = Math.floor((width * height) / 2600);
    for (let puddle = 0; puddle < puddles; puddle++) {
      // Bigger puddles first, smaller ones join as it gets wetter.
      const need = noise(puddle * 19 + 3);
      if (need > ground.wet) {
        continue;
      }
      const size = Math.min(1, (ground.wet - need) * 3);
      const puddleWidth = 4 + Math.round(size * (4 + noise(puddle * 7) * 7));
      const x = Math.floor(noise(puddle * 5 + 1) * width);
      const y = TILE + 2 + Math.floor(noise(puddle * 13 + 2) * (height - TILE - 5));
      context.globalAlpha = 0.5;
      rect(x + 2, y, puddleWidth - 4, 1, "#5E7C9C");
      rect(x, y + 1, puddleWidth, 1, "#5E7C9C");
      if (puddleWidth > 7) {
        rect(x + 2, y + 2, puddleWidth - 4, 1, "#5E7C9C");
      }
      context.globalAlpha = 0.55;
      rect(x + 1, y, Math.max(1, Math.floor(puddleWidth / 3)), 1, "#A8C8E8");
      if (weather.rain > 0.1) {
        const ring = Math.floor(seconds * 4 + puddle) % 4;
        if (noise(puddle + Math.floor(seconds * 4)) < weather.rain) {
          context.globalAlpha = 0.6;
          rect(x + Math.floor(noise(puddle * 3 + Math.floor(seconds * 4)) * puddleWidth), y + (ring > 1 ? 1 : 0), 1, 1, "#D8EAFA");
        }
      }
    }
    context.globalAlpha = 1;
  }
}

// Patches of snow where it's settled, over the puddles.
export function drawSnowCover(kit: Kit, ground: Ground, width: number, height: number, sceneId: OfficeSceneId): void {
  const { rect, context } = kit;
  if (ground.snow > 0.03 && sceneId !== "snowfield") {
    // Drifts first, in patches that grow together into a blanket as it settles.
    const cell = 4;
    for (let y = TILE; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        const patch = noise(Math.floor(x / 12) * 3.1 + Math.floor(y / 12) * 7.7) * 0.6 + noise(x * 0.37 + y * 1.91) * 0.4;
        if (patch < ground.snow) {
          context.globalAlpha = Math.min(0.92, 0.5 + (ground.snow - patch) * 2);
          rect(x, y, cell, cell, noise(x * 1.3 + y * 0.7) < 0.15 ? "#DCE6F0" : "#F2F6FA");
        }
      }
    }
    context.globalAlpha = 1;
  }
}

// Rain (streaks and splashes), drizzle, sleet, hail bouncing, snow and blizzards, blowing sand, heat
// shimmer, and leaves in the wind, over the whole room. Under the light map, so night dims it.
export function drawPrecipitation(kit: Kit, weather: Weather, width: number, height: number, seconds: number, sceneId: OfficeSceneId): void {
  const { rect, context } = kit;
  const area = width * height;
  if (weather.heat > 0.05) {
    context.globalAlpha = weather.heat * 0.14;
    for (let y = TILE + 6; y < height; y += 20) {
      const rise = wrap(y - seconds * 6, height - TILE) + TILE;
      for (let x = 0; x < width; x += 4) {
        rect(x, Math.round(rise + Math.sin(x / 6 + seconds * 3) * 1.5), 3, 1, "#FFF2CC");
      }
    }
  }
  if (weather.rain > 0.03) {
    const tilt = weather.wind * 0.7;
    const length = 2 + Math.round(weather.rain * 3);
    context.globalAlpha = 0.45 + weather.rain * 0.35;
    const drops = Math.floor((area / 330) * weather.rain);
    for (let drop = 0; drop < drops; drop++) {
      const speed = 120 + noise(drop * 3) * 50;
      const y = wrap(seconds * speed + noise(drop) * height, height + length);
      const x = wrap(noise(drop * 7) * width + y * tilt, width);
      for (let step = 0; step < length; step++) {
        rect(Math.floor(x + step * tilt), Math.floor(y + step - length), 1, 1, "#C8DCF4");
      }
    }
    // Splashes on the ground.
    context.globalAlpha = 0.55;
    const splashes = Math.floor((area / 1800) * weather.rain);
    for (let splash = 0; splash < splashes; splash++) {
      const beat = seconds * 3 + noise(splash) * 3;
      const slot = Math.floor(beat);
      if (beat - slot > 0.4) {
        continue;
      }
      const x = Math.floor(noise(splash * 13 + slot * 7) * width);
      const y = TILE + Math.floor(noise(splash * 17 + slot * 3) * (height - TILE));
      rect(x - 1, y, 1, 1, "#D0E4F8");
      rect(x + 1, y, 1, 1, "#D0E4F8");
      rect(x, y - 1, 1, 1, "#D0E4F8");
    }
  }
  if (weather.hail > 0.03) {
    context.globalAlpha = 0.95;
    const stones = Math.floor((area / 900) * weather.hail);
    for (let stone = 0; stone < stones; stone++) {
      const land = TILE + noise(stone * 3) * (height - TILE);
      const cycle = land + 10;
      const at = wrap(seconds * 150 + noise(stone) * cycle, cycle);
      const x = noise(stone * 7) * width + weather.wind * at * 0.3;
      if (at < land) {
        rect(Math.floor(wrap(x, width)), Math.floor(at), stone % 3 === 0 ? 2 : 1, stone % 3 === 0 ? 2 : 1, "#F2F8FF");
      } else {
        const bounce = at - land;
        rect(Math.floor(wrap(x + bounce * 0.4, width)), Math.floor(land - (bounce * (10 - bounce)) / 8), 1, 1, "#F2F8FF");
      }
    }
  }
  if (weather.snow > 0.03) {
    context.globalAlpha = 0.9;
    const flakes = Math.floor((area / 420) * weather.snow);
    const gust = weather.wind * 45;
    for (let flake = 0; flake < flakes; flake++) {
      const fall = (8 + noise(flake * 5) * 8) * (1 + Math.abs(weather.wind) * 1.5);
      const x = wrap(noise(flake) * width + Math.sin(seconds * 0.7 + flake) * 4 + seconds * (3 + gust * (0.7 + noise(flake * 2) * 0.6)), width);
      const y = wrap(noise(flake * 3) * height + seconds * fall, height);
      const big = weather.snow > 0.5 && flake % 5 === 0;
      rect(Math.floor(x), Math.floor(y), big ? 2 : 1, 1, "#FFFFFF");
      if (Math.abs(weather.wind) > 0.7 && flake % 2 === 0) {
        // Streaking sideways in a blizzard.
        rect(Math.floor(x) - Math.sign(weather.wind) * 2, Math.floor(y), 2, 1, "#E8F0F8");
      }
    }
  }
  if (weather.sand > 0.03) {
    context.globalAlpha = weather.sand * 0.18;
    rect(0, 0, width, height, "#D8A060");
    context.globalAlpha = 0.6;
    const grains = Math.floor((area / 500) * weather.sand);
    const dir = weather.wind >= 0 ? 1 : -1;
    for (let grain = 0; grain < grains; grain++) {
      const x = wrap(noise(grain) * width + dir * seconds * (110 + noise(grain * 3) * 60), width);
      const y = Math.floor(noise(grain * 7) * height + Math.sin(seconds * 2 + grain) * 2);
      rect(Math.floor(x), y, 3 + (grain % 4), 1, grain % 3 === 0 ? "#C8955A" : "#E8C890");
    }
  }
  const gusty = Math.abs(weather.wind) - 0.35;
  const leaves = LEAVES[sceneId];
  if (gusty > 0 && leaves !== undefined && weather.sand < 0.5) {
    context.globalAlpha = 1;
    const dir = weather.wind >= 0 ? 1 : -1;
    const count = Math.ceil((width / 30) * gusty);
    for (let leaf = 0; leaf < count; leaf++) {
      const x = wrap(noise(leaf * 5) * width + dir * seconds * (60 + noise(leaf) * 50), width + 20) - 10;
      const y = TILE + noise(leaf * 9) * (height - TILE * 2) + Math.sin(seconds * 4 + leaf) * 6;
      const flip = Math.floor(seconds * 8 + leaf) % 2;
      rect(Math.floor(x), Math.floor(y), flip === 0 ? 2 : 1, flip === 0 ? 1 : 2, leaves[leaf % leaves.length]);
    }
  }
  context.globalAlpha = 1;
}

// Fog banks drifting over the whole room, on top of the rest of the weather.
export function drawFog(kit: Kit, weather: Weather, width: number, height: number, seconds: number): void {
  const { rect, context } = kit;
  if (weather.fog > 0.03) {
    context.globalAlpha = weather.fog * 0.22;
    rect(0, 0, width, height, "#E4E8EC");
    const drift = (4 + Math.abs(weather.wind) * 14) * (weather.wind >= 0 ? 1 : -1);
    for (let bank = 0; bank < Math.ceil(height / 20) * 2; bank++) {
      const bankWidth = 40 + Math.floor(noise(bank * 3) * 50);
      const x = Math.floor(wrap(noise(bank) * width + seconds * drift * (0.6 + noise(bank * 5) * 0.8), width + bankWidth) - bankWidth);
      const y = Math.floor((bank * 10) % height + Math.sin(seconds * 0.2 + bank) * 3);
      context.globalAlpha = weather.fog * 0.26;
      rect(x, y, bankWidth, 10, "#EEF1F4");
      rect(x + 6, y - 3, bankWidth - 12, 3, "#EEF1F4");
      rect(x + 10, y + 10, bankWidth - 20, 2, "#EEF1F4");
    }
  }
  context.globalAlpha = 1;
}

// Water dripping from the cave's ceiling after rain up top.
export function drawDrips(kit: Kit, wet: number, width: number, height: number, seconds: number): void {
  const { rect, context } = kit;
  const drips = Math.ceil((width / 40) * wet);
  context.globalAlpha = 0.75;
  for (let drip = 0; drip < drips; drip++) {
    const x = Math.floor(noise(drip * 11) * width);
    const land = TILE * 2 + Math.floor(noise(drip * 3) * (height - TILE * 3));
    const cycle = 2.5 + noise(drip) * 2;
    const at = wrap(seconds + noise(drip * 5) * cycle, cycle);
    const y = TILE - 2 + at * at * 60;
    if (y < land) {
      rect(x, Math.floor(y), 1, 2, "#8EC8F0");
    } else if (y < land + 12) {
      rect(x - 1, land, 1, 1, "#8EC8F0");
      rect(x + 1, land, 1, 1, "#8EC8F0");
    }
  }
  context.globalAlpha = 1;
}

// The room lighting up with a strike.
export function drawFlash(kit: Kit, flash: number, strength: number, width: number, height: number): void {
  if (flash * strength <= 0.01) {
    return;
  }
  kit.context.globalAlpha = Math.min(0.6, flash * strength);
  kit.rect(0, 0, width, height, "#EEF2FF");
  kit.context.globalAlpha = 1;
}

// ----- Umbrellas -----

const UMBRELLA_COLORS = ["#E0464E", "#3A7BD5", "#F2C14E", "#4CAF50", "#9B59B6", "#2D2D2D", "#FF8A3D", "#F06595"];

// An umbrella over a standing guy's head, its color from his seed. box is his frame's top left, head room below it.
export function drawUmbrella(kit: Kit, box: { left: number; top: number }, seed: string, wind: number): void {
  const { rect } = kit;
  let sum = 0;
  for (let index = 0; index < seed.length; index++) {
    sum = (sum * 31 + seed.charCodeAt(index)) >>> 0;
  }
  const color = UMBRELLA_COLORS[sum % UMBRELLA_COLORS.length];
  // Leaning into the wind a little.
  const lean = Math.abs(wind) > 0.5 ? Math.sign(wind) : 0;
  const left = box.left + lean;
  const top = box.top - 6;
  rect(left + 9, top + 3, 1, 10, "#3A3A3A");
  rect(left + 3, top, 6, 1, color);
  rect(left + 1, top + 1, 10, 1, color);
  rect(left, top + 2, 12, 1, color);
  for (let x = 0; x < 12; x += 3) {
    rect(left + x, top + 3, 2, 1, color);
  }
  rect(left + 5, top - 1, 1, 1, "#3A3A3A");
}
