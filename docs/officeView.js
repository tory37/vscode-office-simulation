"use strict";
(() => {
  // src/officeLayout.ts
  var OFFICE_SCENES = [
    { id: "office", label: "Office" },
    { id: "serverRoom", label: "Server Room" },
    { id: "forest", label: "Forest" },
    { id: "field", label: "Field" },
    { id: "riverbed", label: "Riverbed" },
    { id: "cave", label: "Cave" },
    { id: "moon", label: "Moon" },
    { id: "beach", label: "Beach" },
    { id: "snowfield", label: "Snowfield" },
    { id: "desert", label: "Desert" },
    { id: "reef", label: "Reef" },
    { id: "library", label: "Library" },
    { id: "rooftop", label: "Rooftop" }
  ];
  var OUTDOOR_SCENES = /* @__PURE__ */ new Set([
    "forest",
    "field",
    "riverbed",
    "moon",
    "beach",
    "snowfield",
    "desert",
    "rooftop"
  ]);
  function officeSceneId(value) {
    return OFFICE_SCENES.some((scene) => scene.id === value) ? value : "office";
  }
  var DRINK_PROPS = /* @__PURE__ */ new Set([
    "cooler",
    "coffee",
    "vending",
    "campfire",
    "well",
    "spring",
    "oxygen",
    "tiki",
    "cocoa",
    "oasis",
    "vent",
    "cauldron"
  ]);
  var STATION_DESKS = 2;
  var MIN_COLS = 8;
  var MIN_ROWS = 6;
  var WALKABLE = /* @__PURE__ */ new Set(["floor", "door", "seat", "couch"]);
  var SCENE_PROPS = {
    office: { corner: "plant", middle: ["cooler", "coffee", "couch", "shelf", "plant"] },
    serverRoom: { corner: "rack", middle: ["vending", "cooler", "couch", "rack", "rack"] },
    forest: { corner: "pine", middle: ["campfire", "stump", "couch", "mushroom", "pine"] },
    field: { corner: "hay", middle: ["well", "flowers", "couch", "scarecrow", "flowers"] },
    riverbed: { corner: "reeds", middle: ["spring", "boulder", "couch", "reeds", "boulder"] },
    cave: { corner: "stalagmite", middle: ["campfire", "crystal", "couch", "mushroom", "stalagmite"] },
    moon: { corner: "moonRock", middle: ["oxygen", "dish", "couch", "flag", "moonRock"] },
    beach: { corner: "palm", middle: ["tiki", "umbrella", "couch", "sandcastle", "palm"] },
    snowfield: { corner: "snowPine", middle: ["cocoa", "snowman", "couch", "igloo", "snowPine"] },
    desert: { corner: "cactus", middle: ["oasis", "skull", "couch", "urn", "cactus"] },
    reef: { corner: "kelp", middle: ["vent", "coral", "couch", "chest", "kelp"] },
    library: { corner: "shelf", middle: ["cauldron", "globe", "couch", "candelabra", "shelf"] },
    rooftop: { corner: "ac", middle: ["cooler", "grill", "couch", "antenna", "plant"] }
  };
  function buildOfficeLayout(requestedCols, requestedRows, sceneId2, withStation = false) {
    const cols = Math.max(MIN_COLS, Math.floor(requestedCols));
    const rows = Math.max(MIN_ROWS, Math.floor(requestedRows));
    const tiles = Array.from(
      { length: rows },
      (_, y) => Array.from({ length: cols }, () => y === 0 ? "wall" : "floor")
    );
    const door = { x: 0, y: 0 };
    tiles[door.y][door.x] = "door";
    const desks = [];
    const grid = deskGrid(cols, rows, withStation);
    for (let block = 0; block < grid.deskRows; block++) {
      const deskRow = grid.top + block * 3;
      for (let pair = 0; pair < grid.pairs; pair++) {
        for (const x of [grid.left + pair * 3, grid.left + pair * 3 + 1]) {
          tiles[deskRow][x] = "desk";
          tiles[deskRow + 1][x] = "seat";
          desks.push({ desk: { x, y: deskRow }, seat: { x, y: deskRow + 1 } });
        }
      }
    }
    const station = withStation ? middleStation(desks, rows) : void 0;
    const props = [];
    const couchSeats = [];
    const propRow = rows - 1;
    const { corner, middle } = SCENE_PROPS[sceneId2];
    let middleIndex = 0;
    for (let x = 0; x < cols; x++) {
      const isCorner = x === 0 || x === cols - 1;
      let kind = isCorner ? corner : middle[middleIndex++ % middle.length];
      if (kind === "couch") {
        if (x + 1 >= cols - 1) {
          kind = corner;
        } else {
          tiles[propRow][x] = "couch";
          tiles[propRow][x + 1] = "couch";
          couchSeats.push({ x, y: propRow }, { x: x + 1, y: propRow });
          props.push({ kind: "couch", at: { x, y: propRow }, stand: void 0 });
          x++;
          continue;
        }
      }
      if (!isCorner && x % 2 === 0 && !DRINK_PROPS.has(kind)) {
        continue;
      }
      tiles[propRow][x] = "prop";
      props.push({ kind, at: { x, y: propRow }, stand: { x, y: propRow - 1 } });
    }
    return { cols, rows, tiles, door, desks, station, props, couchSeats, scene: sceneId2 };
  }
  function deskGrid(cols, rows, withStation = false) {
    let pairs = Math.max(0, Math.floor((cols - 1) / 3));
    if (withStation && pairs > 1 && pairs % 2 === 0) {
      pairs--;
    }
    const deskRows = Math.max(0, Math.floor((rows - 2) / 3));
    const left = 1 + Math.ceil((cols - (pairs * 3 + 1)) / 2);
    const top = 1 + Math.ceil((rows - (deskRows * 3 + 2)) / 2);
    return { pairs, deskRows, left, top };
  }
  function middleStation(desks, rows) {
    const deskRows = [...new Set(desks.map((desk) => desk.desk.y))];
    if (deskRows.length === 0) {
      return void 0;
    }
    const offCenter = (y) => Math.abs(y + 1 - rows / 2);
    const row = deskRows.reduce((best, y) => offCenter(y) <= offCenter(best) ? y : best);
    const inRow = desks.filter((desk) => desk.desk.y === row);
    const pairs = inRow.filter((desk, index) => index % 2 === 0 && inRow[index + 1]?.desk.x === desk.desk.x + 1);
    const left = pairs[Math.floor((pairs.length - 1) / 2)];
    if (left === void 0) {
      return void 0;
    }
    const leftIndex = desks.indexOf(left);
    desks.splice(leftIndex, STATION_DESKS);
    return { desk: left.desk, seat: left.seat };
  }
  var MIN_DESKS = 10;
  var SPARE_DESKS = 2;
  var MIN_PAIRS_PER_ROW = 3;
  var MAX_PAIRS_PER_ROW = 12;
  function desksNeeded(sessionCount) {
    return Math.max(MIN_DESKS, Math.max(0, Math.floor(sessionCount)) + SPARE_DESKS);
  }
  function officeShape(deskCount, viewWidth, viewHeight, tileSize, oddPairs = false) {
    let best;
    for (let pairs = MIN_PAIRS_PER_ROW; pairs <= MAX_PAIRS_PER_ROW; pairs += oddPairs ? 2 : 1) {
      const deskRows = Math.max(1, Math.ceil(deskCount / (pairs * 2)));
      const cols2 = pairs * 3 + 1;
      const rows2 = Math.max(MIN_ROWS, deskRows * 3 + 2);
      const desks2 = pairs * 2 * deskRows;
      const zoom = Math.min(viewWidth / (cols2 * tileSize), viewHeight / (rows2 * tileSize));
      const isBetter = best === void 0 || zoom > best.zoom + 1e-9 || Math.abs(zoom - best.zoom) <= 1e-9 && desks2 < best.desks;
      if (isBetter) {
        best = { cols: cols2, rows: rows2, desks: desks2, zoom };
      }
    }
    const { cols, rows, desks } = best;
    return { cols, rows, desks };
  }
  function isWalkable(layout, point) {
    const kind = layout.tiles[point.y]?.[point.x];
    return kind !== void 0 && WALKABLE.has(kind);
  }
  function openFloorTiles(layout) {
    const open2 = [];
    layout.tiles.forEach((row, y) => row.forEach((kind, x) => {
      if (kind === "floor") {
        open2.push({ x, y });
      }
    }));
    return open2;
  }
  var STEPS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  function findPath(layout, from, to) {
    if (!isWalkable(layout, to)) {
      return void 0;
    }
    if (from.x === to.x && from.y === to.y) {
      return [];
    }
    const key = (point) => point.y * layout.cols + point.x;
    const cameFrom = /* @__PURE__ */ new Map([[key(from), -1]]);
    const queue = [from];
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head];
      for (const step of STEPS) {
        const next = { x: current.x + step.x, y: current.y + step.y };
        const nextKey = key(next);
        const isGoal = next.x === to.x && next.y === to.y;
        if (cameFrom.has(nextKey) || !isWalkable(layout, next) || !isGoal && !isPassable(layout, next)) {
          continue;
        }
        cameFrom.set(nextKey, key(current));
        if (isGoal) {
          return tracePath(cameFrom, nextKey, key(from), layout.cols);
        }
        queue.push(next);
      }
    }
    return void 0;
  }
  function isPassable(layout, point) {
    const kind = layout.tiles[point.y][point.x];
    return kind === "floor" || kind === "door";
  }
  function tracePath(cameFrom, goalKey, startKey, cols) {
    const path = [];
    for (let current = goalKey; current !== startKey; current = cameFrom.get(current) ?? startKey) {
      path.push({ x: current % cols, y: Math.floor(current / cols) });
    }
    return path.reverse();
  }
  function nearestWalkable(layout, point) {
    const clamped = {
      x: Math.max(0, Math.min(layout.cols - 1, Math.round(point.x))),
      y: Math.max(0, Math.min(layout.rows - 1, Math.round(point.y)))
    };
    if (isPassable(layout, clamped)) {
      return clamped;
    }
    let best = layout.door;
    let bestDistance = Infinity;
    layout.tiles.forEach((row, y) => row.forEach((_, x) => {
      const distance = Math.abs(x - clamped.x) + Math.abs(y - clamped.y);
      if (distance < bestDistance && isPassable(layout, { x, y })) {
        best = { x, y };
        bestDistance = distance;
      }
    }));
    return best;
  }
  function pushDesksAside(layout, want = Math.min(8, Math.max(4, Math.round(layout.cols * 0.35)))) {
    const rows = /* @__PURE__ */ new Map();
    const unitsOf = (y) => rows.get(y) ?? (rows.set(y, []), rows.get(y));
    const byRow = /* @__PURE__ */ new Map();
    layout.desks.forEach((desk, index) => byRow.set(desk.desk.y, [...byRow.get(desk.desk.y) ?? [], index]));
    for (const [y, indexes] of byRow) {
      const sorted = [...indexes].sort((first, second) => layout.desks[first].desk.x - layout.desks[second].desk.x);
      for (const index of sorted) {
        const units = unitsOf(y);
        const last = units[units.length - 1];
        const x = layout.desks[index].desk.x;
        if (last !== void 0 && !last.station && last.left + last.width === x) {
          last.width += 1;
          last.desks.push(index);
        } else {
          units.push({ left: x, width: 1, desks: [index], station: false });
        }
      }
    }
    if (layout.station !== void 0) {
      unitsOf(layout.station.desk.y).push({ left: layout.station.desk.x, width: STATION_DESKS, desks: [], station: true });
    }
    if (rows.size === 0) {
      return void 0;
    }
    for (const units of rows.values()) {
      units.sort((first, second) => first.left - second.left);
    }
    const plan = (left, right) => {
      const moves = [];
      const middle = (left + right) / 2;
      for (const units of rows.values()) {
        let best;
        let bestCost = Infinity;
        for (let split = 0; split <= units.length; split++) {
          const rowMoves = [];
          let edge = left - 1;
          let fits = true;
          for (const unit of units.slice(0, split).reverse()) {
            const to = Math.min(unit.left, edge - unit.width + 1);
            fits &&= to >= 1;
            rowMoves.push({ unit, to });
            edge = to - 1;
          }
          edge = right + 1;
          for (const unit of units.slice(split)) {
            const to = Math.max(unit.left, edge);
            fits &&= to + unit.width - 1 <= layout.cols - 2;
            rowMoves.push({ unit, to });
            edge = to + unit.width;
          }
          const cost = rowMoves.reduce((sum, { unit, to }) => sum + Math.abs(to - unit.left) * unit.width, 0) + units.reduce((sum, unit, index) => sum + (index < split !== unit.left + unit.width / 2 <= middle + 0.5 ? 0.5 : 0), 0);
          if (fits && cost < bestCost) {
            best = rowMoves;
            bestCost = cost;
          }
        }
        if (best === void 0) {
          return void 0;
        }
        moves.push(...best);
      }
      return { left, right, moves };
    };
    let chosen;
    for (let width2 = Math.min(want, layout.cols - 2); width2 >= 1 && chosen === void 0; width2--) {
      const starts = Array.from({ length: layout.cols - 1 - width2 }, (_, index) => index + 1).sort((first, second) => Math.abs(first + (width2 - 1) / 2 - (layout.cols - 1) / 2) - Math.abs(second + (width2 - 1) / 2 - (layout.cols - 1) / 2));
      for (const left of starts) {
        chosen = plan(left, left + width2 - 1);
        if (chosen !== void 0) {
          break;
        }
      }
    }
    if (chosen === void 0) {
      return void 0;
    }
    const tiles = layout.tiles.map((row) => [...row]);
    const deskRows = [...rows.keys()];
    for (const y of deskRows) {
      for (let x = 1; x < layout.cols - 1; x++) {
        tiles[y][x] = "floor";
        tiles[y + 1][x] = "floor";
      }
    }
    const desks = layout.desks.map((desk) => ({ desk: { ...desk.desk }, seat: { ...desk.seat } }));
    let station = layout.station === void 0 ? void 0 : { desk: { ...layout.station.desk }, seat: { ...layout.station.seat } };
    for (const { unit, to } of chosen.moves) {
      const y = unit.station ? station.desk.y : layout.desks[unit.desks[0]].desk.y;
      for (let offset = 0; offset < unit.width; offset++) {
        tiles[y][to + offset] = "desk";
        tiles[y + 1][to + offset] = "seat";
      }
      if (unit.station && station !== void 0) {
        station = { desk: { x: to, y }, seat: { x: to, y: y + 1 } };
      }
      unit.desks.forEach((index, offset) => {
        desks[index] = { desk: { x: to + offset, y }, seat: { x: to + offset, y: y + 1 } };
      });
    }
    const top = 1;
    const bottom = layout.rows - 2;
    const center = { x: Math.floor((chosen.left + chosen.right) / 2), y: Math.round((top + bottom) / 2) };
    return {
      layout: { ...layout, tiles, desks, station, props: layout.props, couchSeats: layout.couchSeats },
      area: { left: chosen.left, right: chosen.right, top, bottom, center }
    };
  }

  // src/officeDaylight.ts
  var DEGREES = Math.PI / 180;
  var SYNODIC_DAYS = 29.530588853;
  var NEW_MOON_MS = Date.UTC(2e3, 0, 6, 18, 14);
  var DAY_MS = 864e5;
  function guessLatitude(date) {
    const january = new Date(date.getFullYear(), 0, 1).getTimezoneOffset();
    const july = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
    return january < july ? -35 : 40;
  }
  function solarHour(date) {
    const standard = Math.max(new Date(date.getFullYear(), 0, 1).getTimezoneOffset(), new Date(date.getFullYear(), 6, 1).getTimezoneOffset());
    const saving = (standard - date.getTimezoneOffset()) / 60;
    return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600 - saving;
  }
  function dayOfYear(date) {
    return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / DAY_MS);
  }
  function solarDeclination(day) {
    return -23.44 * Math.cos(2 * Math.PI / 365 * (day + 10));
  }
  function elevation(latitude, declination, hourAngle) {
    const sine = Math.sin(latitude * DEGREES) * Math.sin(declination * DEGREES) + Math.cos(latitude * DEGREES) * Math.cos(declination * DEGREES) * Math.cos(hourAngle * DEGREES);
    return Math.asin(Math.max(-1, Math.min(1, sine))) / DEGREES;
  }
  function moonPhase(time) {
    const cycles = (time - NEW_MOON_MS) / DAY_MS / SYNODIC_DAYS;
    return cycles - Math.floor(cycles);
  }
  function wrap(angle) {
    return ((angle + 180) % 360 + 360) % 360 - 180;
  }
  function skyAt(hour, day, latitude, phase) {
    const declination = solarDeclination(day);
    const sunAngle = wrap((hour - 12) * 15);
    const moonAngle = wrap(sunAngle - phase * 360);
    const moonDeclination = declination * Math.cos(2 * Math.PI * phase);
    return {
      sun: { elevation: elevation(latitude, declination, sunAngle), hourAngle: sunAngle },
      moon: {
        elevation: elevation(latitude, moonDeclination, moonAngle),
        hourAngle: moonAngle,
        phase,
        illumination: (1 - Math.cos(2 * Math.PI * phase)) / 2
      }
    };
  }
  function skyNow(date) {
    const day = dayOfYear(date);
    return skyAt(solarHour(date) + equationOfTime(day) / 60, day, guessLatitude(date), moonPhase(date.getTime()));
  }
  function equationOfTime(day) {
    const angle = 2 * Math.PI * (day - 81) / 364;
    return 9.87 * Math.sin(2 * angle) - 7.53 * Math.cos(angle) - 1.5 * Math.sin(angle);
  }
  var DAYTIME_SKY = skyAt(10.5, 172, 40, 0);
  var NIGHT_SKY = skyAt(23.5, 172, 40, 0.5);
  var SKY_STOPS = [
    [60, "#79C6F0"],
    [20, "#8FD3F4"],
    [7, "#B4DCEC"],
    [2, "#F4C28E"],
    [-1.5, "#E48A68"],
    [-4.5, "#8C5F8E"],
    [-8, "#3D4278"],
    [-13, "#1C2444"],
    [-90, "#111830"]
  ];
  var AMBIENT_STOPS = [
    [12, "#FFFFFF", 0],
    [5, "#FFD6A0", 0.2],
    [0.5, "#FF9C6C", 0.34],
    [-3.5, "#9C78B0", 0.5],
    [-7.5, "#3E4E96", 0.68],
    [-13, "#1C2560", 0.8]
  ];
  var SCENE_EXPOSURE = {
    office: 0.32,
    serverRoom: 0,
    forest: 1,
    field: 1,
    riverbed: 1,
    cave: 0,
    moon: 1,
    beach: 1,
    snowfield: 1,
    desert: 1,
    reef: 1,
    library: 0.32,
    rooftop: 1
  };
  function sceneExposure(scene) {
    return SCENE_EXPOSURE[scene];
  }
  function sceneLight(scene, sky) {
    const sunUp = sky.sun.elevation;
    const exposure = SCENE_EXPOSURE[scene];
    if (scene === "moon") {
      return moonLight(sky);
    }
    if (scene === "reef") {
      return reefLight(sunUp);
    }
    const [tint, strength] = ambientAt(sunUp);
    const darkness = strength * exposure;
    const skyColor = colorAt(SKY_STOPS, sunUp);
    return {
      ambient: mix("#FFFFFF", tint, darkness),
      darkness,
      sky: skyColor,
      cloud: mix(skyColor, "#FFFFFF", 0.18 + 0.72 * clamp((sunUp + 6) / 16)),
      stars: clamp((-sunUp - 4) / 8),
      sun: mix("#FFE066", "#FF7B3A", clamp((8 - sunUp) / 9))
    };
  }
  function moonLight(sky) {
    const sunUp = lunarSunElevation(sky.moon.phase);
    const earthLit = earthIllumination(sky.moon.phase);
    const night = clamp((2 - sunUp) / 4);
    const darkness = night * (0.66 - 0.22 * earthLit);
    return { ambient: mix("#FFFFFF", "#3A4670", darkness), darkness, sky: "#05060C", stars: 1, cloud: "#FFFFFF", sun: "#FFF6E0" };
  }
  function reefLight(sunUp) {
    const [, strength] = ambientAt(sunUp);
    const night = strength / 0.8;
    const darkness = 0.14 + 0.58 * night;
    return { ambient: mix("#B4D8F4", "#14265A", night), darkness, sky: "#1C5A8E", stars: 0, cloud: "#FFFFFF", sun: "#FFF6E0" };
  }
  function lunarSunElevation(phase) {
    return 90 * Math.sin(2 * Math.PI * (phase - 0.25));
  }
  function earthIllumination(phase) {
    return (1 + Math.cos(2 * Math.PI * phase)) / 2;
  }
  function ambientAt(sunUp) {
    const stops = AMBIENT_STOPS;
    if (sunUp >= stops[0][0]) {
      return [stops[0][1], 0];
    }
    for (let index = 1; index < stops.length; index++) {
      const [high, highColor, highStrength] = stops[index - 1];
      const [low, lowColor, lowStrength] = stops[index];
      if (sunUp >= low) {
        const amount = (high - sunUp) / (high - low);
        return [mix(highColor, lowColor, amount), highStrength + (lowStrength - highStrength) * amount];
      }
    }
    const last = stops[stops.length - 1];
    return [last[1], last[2]];
  }
  function colorAt(stops, sunUp) {
    if (sunUp >= stops[0][0]) {
      return stops[0][1];
    }
    for (let index = 1; index < stops.length; index++) {
      const [high, highColor] = stops[index - 1];
      const [low, lowColor] = stops[index];
      if (sunUp >= low) {
        return mix(highColor, lowColor, (high - sunUp) / (high - low));
      }
    }
    return stops[stops.length - 1][1];
  }
  function clamp(value) {
    return Math.max(0, Math.min(1, value));
  }
  function mix(first, second, amount) {
    const a = parseInt(first.slice(1), 16);
    const b = parseInt(second.slice(1), 16);
    const t = clamp(amount);
    const channel = (shift) => Math.round((a >> shift & 255) * (1 - t) + (b >> shift & 255) * t);
    return `#${(1 << 24 | channel(16) << 16 | channel(8) << 8 | channel(0)).toString(16).slice(1).toUpperCase()}`;
  }
  function discLit(x, y, illumination, waxing) {
    const half = Math.sqrt(Math.max(0, 1 - y * y));
    const edge = (1 - 2 * illumination) * half;
    return waxing ? x >= edge : -x >= edge;
  }

  // src/officeCritters.ts
  var CRITTERS = {
    mouse: { gait: "run", speed: 46, width: 8, pauses: true },
    cat: { gait: "run", speed: 40, width: 12, pauses: false },
    robot: { gait: "roll", speed: 22, width: 10, pauses: true },
    fox: { gait: "run", speed: 44, width: 14, pauses: false },
    rabbit: { gait: "hop", speed: 34, width: 10, pauses: true },
    squirrel: { gait: "run", speed: 42, width: 10, pauses: true },
    hedgehog: { gait: "waddle", speed: 18, width: 9, pauses: false },
    chicken: { gait: "waddle", speed: 20, width: 9, pauses: true },
    chick: { gait: "waddle", speed: 20, width: 5, pauses: false },
    sheep: { gait: "waddle", speed: 16, width: 12, pauses: true },
    frog: { gait: "hop", speed: 24, width: 8, pauses: true },
    duck: { gait: "waddle", speed: 18, width: 9, pauses: false },
    duckling: { gait: "waddle", speed: 18, width: 5, pauses: false },
    turtle: { gait: "waddle", speed: 10, width: 10, pauses: false },
    bat: { gait: "fly", speed: 38, width: 11, pauses: false },
    rat: { gait: "run", speed: 44, width: 10, pauses: true },
    beetle: { gait: "waddle", speed: 16, width: 6, pauses: false },
    alien: { gait: "hop", speed: 22, width: 8, pauses: true, floaty: true },
    rover: { gait: "roll", speed: 18, width: 13, pauses: true },
    corgi: { gait: "run", speed: 40, width: 14, pauses: true },
    hamster: { gait: "roll", speed: 26, width: 8, pauses: false },
    spider: { gait: "run", speed: 34, width: 9, pauses: true },
    drone: { gait: "fly", speed: 30, width: 11, pauses: false },
    raccoon: { gait: "run", speed: 32, width: 14, pauses: true },
    pig: { gait: "waddle", speed: 16, width: 12, pauses: true },
    butterfly: { gait: "fly", speed: 18, width: 7, pauses: false },
    otter: { gait: "run", speed: 36, width: 14, pauses: true },
    crab: { gait: "waddle", speed: 14, width: 9, pauses: true },
    slime: { gait: "hop", speed: 16, width: 8, pauses: true },
    moonBunny: { gait: "hop", speed: 20, width: 10, pauses: true, floaty: true },
    ufo: { gait: "fly", speed: 34, width: 11, pauses: false },
    astronaut: { gait: "hop", speed: 14, width: 7, pauses: true, floaty: true },
    hermitCrab: { gait: "waddle", speed: 12, width: 9, pauses: true },
    sandpiper: { gait: "run", speed: 48, width: 8, pauses: true },
    penguin: { gait: "waddle", speed: 14, width: 7, pauses: true },
    arcticFox: { gait: "run", speed: 44, width: 15, pauses: false },
    polarBear: { gait: "waddle", speed: 14, width: 16, pauses: true },
    seal: { gait: "waddle", speed: 12, width: 12, pauses: true },
    lizard: { gait: "run", speed: 46, width: 12, pauses: true },
    scorpion: { gait: "run", speed: 24, width: 11, pauses: true },
    camel: { gait: "waddle", speed: 14, width: 16, pauses: true },
    tumbleweed: { gait: "hop", speed: 36, width: 9, pauses: false },
    roadrunner: { gait: "run", speed: 64, width: 14, pauses: true },
    starfish: { gait: "waddle", speed: 8, width: 9, pauses: false },
    octopus: { gait: "waddle", speed: 14, width: 10, pauses: true },
    seahorse: { gait: "hop", speed: 12, width: 7, pauses: true, floaty: true },
    book: { gait: "hop", speed: 22, width: 8, pauses: true },
    broom: { gait: "hop", speed: 20, width: 7, pauses: true }
  };
  var SCENE_CRITTERS = {
    office: [["mouse"], ["mouse"], ["cat"], ["mouse", "cat"], ["robot"], ["corgi"], ["hamster"], ["cat", "corgi"]],
    serverRoom: [["mouse"], ["robot"], ["rat"], ["spider"], ["drone"], ["mouse", "robot"], ["drone", "drone"]],
    forest: [["fox"], ["rabbit"], ["squirrel"], ["hedgehog"], ["raccoon"], ["rabbit", "fox"], ["squirrel", "squirrel"]],
    field: [["chicken", "chick", "chick", "chick"], ["sheep"], ["sheep", "sheep"], ["rabbit"], ["pig"], ["butterfly"], ["butterfly", "butterfly"]],
    riverbed: [["frog"], ["frog", "frog"], ["duck", "duckling", "duckling", "duckling"], ["turtle"], ["otter"], ["crab"], ["crab", "crab"]],
    cave: [["bat"], ["bat", "bat"], ["bat", "bat", "bat"], ["rat"], ["beetle"], ["spider"], ["slime"], ["slime", "slime"]],
    moon: [["alien"], ["alien", "alien"], ["alien", "alien", "alien"], ["rover"], ["moonBunny"], ["ufo"], ["astronaut"], ["rover", "astronaut"]],
    beach: [["crab"], ["crab", "crab", "crab"], ["hermitCrab"], ["sandpiper", "sandpiper", "sandpiper"], ["turtle"], ["corgi"]],
    snowfield: [["penguin"], ["penguin", "penguin", "penguin", "penguin"], ["arcticFox"], ["polarBear"], ["seal"], ["rabbit"]],
    desert: [["lizard"], ["lizard", "lizard"], ["scorpion"], ["camel"], ["camel", "camel"], ["tumbleweed"], ["roadrunner"]],
    reef: [["crab"], ["crab", "crab"], ["starfish"], ["octopus"], ["hermitCrab"], ["seahorse", "seahorse"]],
    library: [["cat"], ["mouse"], ["mouse", "cat"], ["book"], ["book", "book", "book"], ["broom"], ["slime"]],
    rooftop: [["rat"], ["rat", "cat"], ["raccoon"], ["raccoon", "raccoon"], ["cat"], ["drone"], ["corgi"]]
  };
  var CRITTER_GAP_SECONDS = { min: 10, max: 25 };
  function critterGap(random2) {
    return CRITTER_GAP_SECONDS.min + random2() * (CRITTER_GAP_SECONDS.max - CRITTER_GAP_SECONDS.min);
  }
  function critterLanes(layout) {
    const lanes = [];
    for (let y = 1; y < layout.rows - 1; y++) {
      if (layout.tiles[y].every((tile) => tile === "floor" || tile === "door")) {
        lanes.push(y);
      }
    }
    return lanes;
  }
  function planCritterRun(layout, sceneId2, now, random2, tile) {
    const troupes = SCENE_CRITTERS[sceneId2];
    const members = troupes[Math.floor(random2() * troupes.length) % troupes.length];
    const lead = CRITTERS[members[0]];
    const flies = lead.gait === "fly";
    const lanes = critterLanes(layout);
    if (!flies && lanes.length === 0) {
      return void 0;
    }
    const direction = random2() < 0.5 ? 1 : -1;
    const roomWidth = layout.cols * tile;
    const widest = Math.max(...members.map((kind) => CRITTERS[kind].width));
    const spacing = widest + 3;
    const trail = spacing * (members.length - 1);
    const margin = widest + 2;
    const fromX = direction === 1 ? -margin : roomWidth + margin;
    const toX = direction === 1 ? roomWidth + margin + trail : -margin - trail;
    let row;
    let groundY;
    if (flies) {
      row = layout.rows;
      groundY = tile * (1.5 + random2() * Math.max(1, layout.rows / 2 - 1));
    } else {
      row = lanes[Math.floor(random2() * lanes.length) % lanes.length];
      groundY = row * tile + tile - 3;
    }
    const pauses = lead.pauses && random2() < 0.6;
    return {
      members,
      start: now,
      fromX,
      toX,
      direction,
      speed: lead.speed * (0.85 + random2() * 0.3),
      groundY,
      row,
      spacing,
      pauseAt: pauses ? roomWidth * (0.3 + random2() * 0.4) + margin : void 0,
      pauseSeconds: 0.8 + random2() * 1.2
    };
  }
  function travelled(run, elapsed) {
    const moving = run.speed * elapsed;
    if (run.pauseAt === void 0 || moving < run.pauseAt) {
      return { distance: moving, still: false };
    }
    const pauseEnd = run.pauseAt / run.speed + run.pauseSeconds;
    if (elapsed < pauseEnd) {
      return { distance: run.pauseAt, still: true };
    }
    return { distance: run.pauseAt + run.speed * (elapsed - pauseEnd), still: false };
  }
  function critterPoses(run, now) {
    const elapsed = Math.max(0, now - run.start);
    const { distance, still } = travelled(run, elapsed);
    return run.members.map((kind, index) => {
      const spec = CRITTERS[kind];
      const x = run.fromX + run.direction * (distance - index * run.spacing);
      const beat = elapsed + index * 0.17;
      let y = run.groundY;
      let frame = Math.floor(beat * (spec.gait === "run" ? 10 : 5)) % 2;
      if (!still) {
        if (spec.gait === "hop") {
          const period = spec.floaty === true ? 0.9 : kind === "slime" ? 0.6 : 0.45;
          const phase = beat % period / period;
          y -= Math.sin(phase * Math.PI) * (spec.floaty === true ? 9 : kind === "slime" ? 3 : 5);
          frame = phase < 0.85 ? 1 : 0;
        } else if (spec.gait === "fly") {
          y += Math.sin(beat * 3 + index) * 4;
          frame = Math.floor(beat * 8) % 2;
        } else if (spec.gait === "roll") {
          frame = Math.floor(beat * 4) % 2;
        }
      } else {
        frame = Math.floor(beat * 1.5) % 2;
      }
      return { kind, x, y, facing: run.direction, frame, still: still && spec.gait !== "fly" };
    });
  }
  function critterRunDone(run, now) {
    const { distance } = travelled(run, Math.max(0, now - run.start));
    return distance >= Math.abs(run.toX - run.fromX);
  }
  var ANY_LINES = [
    "aww",
    "!",
    "<3",
    "lol",
    "o_O",
    "look!",
    "who let that in?",
    "so cute",
    "hi friend!",
    "where's it going?",
    "zoomies!",
    "new coworker?",
    "is it on payroll?",
    "I'm naming it",
    "can we keep it?",
    "it has places to be",
    "bye buddy!",
    "*gasp*"
  ];
  var KIND_LINES = {
    mouse: ["eek!", "a mouse!", "squeak", "it took my cheese", "mouse! not the USB kind", "get on a chair!"],
    cat: ["kitty!", "pspsps", "meow?", "it's on the keyboard", "asdfjkl;", "office cat!", "it judged me"],
    robot: ["beep?", "roomba!", "go lil guy", "it's vacuuming my feet", "is it sentient?", "bonk!"],
    fox: ["a fox!", "foxy", "run bun!", "what does it say?", "sly", "a fox in the hen house"],
    rabbit: ["bunny!", "hop hop", "follow it?", "late for a meeting?", "so fluffy", "binky!"],
    squirrel: ["nuts?", "squirrel!", "it has a plan", "parkour!", "it stole my granola"],
    hedgehog: ["spiky!", "hedgie!", "gotta go fast", "tiny feet", "don't pet it"],
    chicken: ["bawk?", "chicken!", "why'd it cross?", "to get to prod", "egg-cellent"],
    chick: ["peep!", "babies!", "tiny!", "following mom", "peep peep"],
    sheep: ["baa", "fluffy", "counting sheep\u2026", "zzz\u2026 1\u2026 2\u2026", "ewe!", "woolly"],
    frog: ["ribbit", "froggy!", "hop!", "it's a prince?", "toad-ally"],
    duck: ["quack!", "ducks!", "rubber duck debugging", "the duck knows", "ask it about the bug"],
    duckling: ["babies!", "quack", "in a row!", "tiny ducks!", "so organized"],
    turtle: ["go go!", "slow\u2026", "steady wins", "our build speed", "slow and steady", "turbo turtle"],
    bat: ["eek!", "bats!", "duck!", "na na na na", "it's in my hair!", "batman?"],
    rat: ["eek!", "rat!", "it's huge", "ratatouille?", "it's a chef"],
    beetle: ["bug!", "shiny", "found the bug", "file a ticket", "it's a feature"],
    alien: ["hi!", "take me!", "ayy", "o_O", "we come in peace", "is it hiring?", "nice antenna"],
    rover: ["rover!", "beep?", "go rover!", "6 wheels!", "sample collected"],
    corgi: ["doggo!", "corgi!", "good boy", "loaf!", "smol legs", "who's a good boy", "zoom zoom"],
    hamster: ["go go!", "hammy!", "wheee", "powering the servers", "cheeks!", "it escaped!"],
    spider: ["eek!", "spider!", "nope", "nope nope nope", "web dev!", "burn it"],
    drone: ["drone?", "bzzz", "o_O", "who's flying that", "delivery!", "it's watching"],
    raccoon: ["trash panda", "bandit!", "it took my lunch", "tiny hands", "it's in the bin"],
    pig: ["oink", "piggy!", "bacon?", "rude.", "when pigs fly\u2026", "mud day!"],
    butterfly: ["pretty", "~", "ooh", "butterfly effect", "don't step on it", "flutter"],
    otter: ["otter!", "sleek", "holding hands?", "it has a rock", "otterly cute"],
    crab: ["crab!", "snip snip", "pinchy", "sideways!", "rustacean!", "crab rave"],
    slime: ["slime!", "blorp", "ew", "it ate my mouse", "gelatinous", "don't touch it"],
    moonBunny: ["moon bun!", "hop hop", "it's making mochi", "space bun", "low-g hops"],
    ufo: ["UFO!", "they're here", "o_O", "beam me up", "act natural", "take the intern"],
    astronaut: ["hi!", "o7", "space!", "nice suit", "hello, houston", "one small step"],
    hermitCrab: ["nice shell", "house hunting?"],
    sandpiper: ["peep peep", "zoom!"],
    penguin: ["penguin!", "waddle waddle", "noot"],
    arcticFox: ["snow fox!", "so fluffy"],
    polarBear: ["BEAR", "don't move", "big floof"],
    seal: ["seal!", "arf arf", "blubber buddy"],
    lizard: ["lizard!", "zip"],
    scorpion: ["nope", "scorpion!", "check your boots"],
    camel: ["camel!", "humps!", "spits?"],
    tumbleweed: ["tumbleweed\u2026", "\u2026", "*whistles*"],
    roadrunner: ["meep meep", "so fast", "zoom!"],
    starfish: ["starfish!", "go go go", "patrick?"],
    octopus: ["octopus!", "8 arms", "so smart"],
    seahorse: ["seahorse!", "tiny horse", "ooh"],
    book: ["a book!", "come back", "overdue"],
    broom: ["it sweeps itself", "magic!", "o_O"]
  };
  function critterLines(kind) {
    return [...KIND_LINES[kind], ...ANY_LINES];
  }

  // src/officeFliers.ts
  var FLIERS = {
    pigeon: { motion: "flap", speed: 30, width: 11, flap: 5, formation: "line" },
    paperPlane: { motion: "glide", speed: 26, width: 10, flap: 0, formation: "line" },
    moth: { motion: "dart", speed: 14, width: 7, flap: 9, formation: "swarm" },
    balloon: { motion: "drift", speed: 8, width: 5, flap: 1, formation: "line" },
    sparrow: { motion: "flap", speed: 36, width: 10, flap: 7, formation: "line" },
    fly: { motion: "dart", speed: 20, width: 5, flap: 14, formation: "swarm" },
    microDrone: { motion: "dart", speed: 22, width: 7, flap: 12, formation: "swarm" },
    robotBird: { motion: "flap", speed: 30, width: 11, flap: 5, formation: "line" },
    ghost: { motion: "drift", speed: 10, width: 7, flap: 2, formation: "swarm", glow: true, alpha: 0.7 },
    owl: { motion: "glide", speed: 24, width: 11, flap: 3, formation: "line", time: "night" },
    crow: { motion: "flap", speed: 32, width: 11, flap: 5, formation: "line" },
    bluebird: { motion: "flap", speed: 30, width: 9, flap: 7, formation: "line", time: "day" },
    hawk: { motion: "swoop", speed: 42, width: 13, flap: 3, formation: "line", shadow: true, time: "day" },
    firefly: { motion: "dart", speed: 10, width: 3, flap: 2, formation: "swarm", glow: true, time: "night" },
    goose: { motion: "flap", speed: 30, width: 14, flap: 4, formation: "v" },
    swallow: { motion: "swoop", speed: 50, width: 11, flap: 8, formation: "line", time: "day" },
    bee: { motion: "dart", speed: 16, width: 6, flap: 16, formation: "swarm", time: "day" },
    hotAirBalloon: { motion: "drift", speed: 6, width: 11, flap: 1, formation: "line", shadow: true, time: "day" },
    heron: { motion: "glide", speed: 22, width: 16, flap: 2, formation: "line", shadow: true },
    dragonfly: { motion: "dart", speed: 30, width: 11, flap: 16, formation: "swarm", time: "day" },
    kingfisher: { motion: "swoop", speed: 48, width: 10, flap: 9, formation: "line", time: "day" },
    gull: { motion: "glide", speed: 28, width: 13, flap: 3, formation: "line" },
    mallard: { motion: "flap", speed: 34, width: 12, flap: 6, formation: "v" },
    dragon: { motion: "flap", speed: 30, width: 20, flap: 2.5, formation: "line", shadow: true },
    wisp: { motion: "drift", speed: 12, width: 5, flap: 4, formation: "swarm", glow: true },
    phoenix: { motion: "glide", speed: 40, width: 13, flap: 3, formation: "line", glow: true, trail: "#F8A23A" },
    rocket: { motion: "glide", speed: 45, width: 13, flap: 10, formation: "line", trail: "#F8C84A" },
    satellite: { motion: "glide", speed: 12, width: 13, flap: 1, formation: "line" },
    spaceWhale: { motion: "drift", speed: 9, width: 22, flap: 0.8, formation: "line", shadow: true },
    meteor: { motion: "streak", speed: 90, width: 4, flap: 8, formation: "line", glow: true, trail: "#F8A23A" },
    starJelly: { motion: "drift", speed: 8, width: 7, flap: 1.5, formation: "swarm", glow: true },
    pelican: { motion: "glide", speed: 26, width: 16, flap: 2.5, formation: "line", shadow: true },
    parrot: { motion: "flap", speed: 34, width: 12, flap: 6, formation: "line", time: "day" },
    kite: { motion: "drift", speed: 12, width: 9, flap: 2, formation: "line", time: "day" },
    snowyOwl: { motion: "glide", speed: 24, width: 11, flap: 3, formation: "line" },
    sleigh: { motion: "drift", speed: 22, width: 22, flap: 3, formation: "line", glow: true, time: "night", trail: "#FFF6C8" },
    vulture: { motion: "glide", speed: 18, width: 16, flap: 1.5, formation: "line", shadow: true, time: "day" },
    fish: { motion: "dart", speed: 24, width: 7, flap: 4, formation: "swarm" },
    jellyfish: { motion: "drift", speed: 7, width: 7, flap: 1.2, formation: "swarm", glow: true },
    shark: { motion: "glide", speed: 22, width: 22, flap: 1.5, formation: "line", shadow: true },
    manta: { motion: "glide", speed: 16, width: 16, flap: 1, formation: "line", shadow: true },
    seaTurtle: { motion: "drift", speed: 12, width: 14, flap: 1.2, formation: "line" },
    flyingBook: { motion: "flap", speed: 24, width: 11, flap: 4, formation: "swarm" },
    helicopter: { motion: "flap", speed: 36, width: 15, flap: 12, formation: "line", shadow: true },
    blimp: { motion: "drift", speed: 7, width: 22, flap: 1, formation: "line", shadow: true, time: "day" }
  };
  var SCENE_FLIERS = {
    office: [["pigeon"], ["pigeon", "pigeon"], ["paperPlane"], ["moth"], ["balloon"], ["sparrow", "sparrow", "sparrow"]],
    serverRoom: [["fly"], ["fly", "fly"], ["microDrone", "microDrone", "microDrone"], ["robotBird"], ["ghost"], ["paperPlane"]],
    forest: [["owl"], ["crow", "crow", "crow"], ["bluebird", "bluebird"], ["hawk"], ["firefly", "firefly", "firefly", "firefly", "firefly"], ["crow"]],
    field: [["goose", "goose", "goose", "goose", "goose"], ["swallow", "swallow"], ["bee"], ["bee", "bee"], ["hotAirBalloon"], ["crow", "crow"]],
    riverbed: [["heron"], ["dragonfly"], ["dragonfly", "dragonfly"], ["kingfisher"], ["gull", "gull"], ["mallard", "mallard", "mallard"]],
    cave: [["dragon"], ["wisp", "wisp", "wisp"], ["phoenix"], ["ghost"], ["moth", "moth"]],
    moon: [["rocket"], ["satellite"], ["spaceWhale"], ["meteor"], ["meteor", "meteor"], ["starJelly", "starJelly"]],
    beach: [["gull"], ["gull", "gull", "gull"], ["pelican", "pelican", "pelican"], ["parrot", "parrot"], ["kite"], ["meteor"]],
    snowfield: [["snowyOwl"], ["goose", "goose", "goose", "goose", "goose"], ["crow", "crow"], ["hawk"], ["sleigh"]],
    desert: [["vulture"], ["vulture", "vulture", "vulture"], ["hawk"], ["owl"], ["hotAirBalloon"], ["meteor"]],
    reef: [["fish", "fish", "fish", "fish", "fish", "fish"], ["fish", "fish", "fish"], ["jellyfish", "jellyfish", "jellyfish"], ["shark"], ["manta"], ["seaTurtle"]],
    library: [["flyingBook", "flyingBook", "flyingBook"], ["flyingBook"], ["owl"], ["ghost"], ["wisp", "wisp", "wisp"], ["paperPlane"]],
    rooftop: [["pigeon", "pigeon", "pigeon"], ["crow"], ["helicopter"], ["blimp"], ["paperPlane"], ["pigeon"]]
  };
  var FLIER_GAP_SECONDS = { min: 25, max: 60 };
  function flierGap(random2) {
    return FLIER_GAP_SECONDS.min + random2() * (FLIER_GAP_SECONDS.max - FLIER_GAP_SECONDS.min);
  }
  function fliersNow(sceneId2, night) {
    const troupes = SCENE_FLIERS[sceneId2];
    if (night === void 0) {
      return troupes;
    }
    return troupes.filter((troupe) => {
      const time = FLIERS[troupe[0]].time;
      return time === void 0 || time === (night ? "night" : "day");
    });
  }
  function planFlight(layout, sceneId2, now, random2, tile, night) {
    const troupes = fliersNow(sceneId2, night);
    if (troupes.length === 0 || layout.rows < 3) {
      return void 0;
    }
    const members = troupes[Math.floor(random2() * troupes.length) % troupes.length];
    const lead = FLIERS[members[0]];
    const direction = random2() < 0.5 ? 1 : -1;
    const roomWidth = layout.cols * tile;
    const roomHeight = layout.rows * tile;
    const widest = Math.max(...members.map((kind) => FLIERS[kind].width));
    const offsets = members.map((_, index) => formationSpot(lead.formation, index, widest, random2));
    const trail = Math.max(...offsets.map((offset) => offset.back)) + (lead.trail === void 0 ? 0 : 24);
    const margin = widest + 4;
    const fromX = direction === 1 ? -margin : roomWidth + margin;
    const toX = direction === 1 ? roomWidth + margin + trail : -margin - trail;
    const high = lead.motion === "streak" ? 0.08 : 0.15;
    const baseY = roomHeight * (high + random2() * 0.25) + 4;
    let drop = 0;
    if (lead.motion === "swoop") {
      drop = roomHeight * (0.3 + random2() * 0.2);
    } else if (lead.motion === "streak") {
      drop = roomHeight * (0.15 + random2() * 0.2);
    }
    return {
      members,
      start: now,
      fromX,
      toX,
      direction,
      speed: lead.speed * (0.85 + random2() * 0.3),
      baseY,
      drop,
      offsets,
      shadowY: roomHeight * (0.55 + random2() * 0.3)
    };
  }
  function formationSpot(formation, index, width2, random2) {
    const phase = random2() * Math.PI * 2;
    if (index === 0) {
      return { back: 0, y: 0, phase };
    }
    if (formation === "v") {
      const rank = Math.ceil(index / 2);
      return { back: rank * (width2 * 0.7), y: (index % 2 === 1 ? -1 : 1) * rank * 4, phase };
    }
    if (formation === "swarm") {
      return { back: index * width2 * 0.6 + random2() * width2, y: (random2() - 0.5) * 14, phase };
    }
    return { back: index * (width2 + 4), y: (random2() - 0.5) * 6, phase };
  }
  function leadDistance(flight2, elapsed) {
    return flight2.speed * elapsed;
  }
  function flierPoses(flight2, now) {
    const elapsed = Math.max(0, now - flight2.start);
    const lead = FLIERS[flight2.members[0]];
    const total = Math.abs(flight2.toX - flight2.fromX);
    const distance = leadDistance(flight2, elapsed);
    return flight2.members.map((kind, index) => {
      const spec = FLIERS[kind];
      const offset = flight2.offsets[index];
      const t = elapsed + offset.phase;
      let along = distance - offset.back;
      let y = flight2.baseY + offset.y;
      let frame = Math.floor(t * spec.flap * 2) % 2;
      const progress = Math.max(0, Math.min(1, along / total));
      switch (lead.motion) {
        case "flap":
          y += Math.sin(t * spec.flap * Math.PI * 2) * 1.5 + Math.sin(t * 0.9) * 3;
          break;
        case "glide":
          y += Math.sin(t * 0.7) * 4;
          if (Math.sin(t * 0.8) > -0.3) {
            frame = 0;
          }
          break;
        case "swoop":
          y += Math.sin(progress * Math.PI) * flight2.drop + Math.sin(t * 1.3) * 2;
          if (progress > 0.3 && progress < 0.7) {
            frame = 1;
          }
          break;
        case "dart":
          along += Math.sin(t * 2.7) * 10 + Math.sin(t * 6.1) * 3;
          y += Math.sin(t * 3.3) * 6 + Math.sin(t * 7.9) * 2;
          break;
        case "drift":
          along += Math.sin(t * 0.5) * 4;
          y += Math.sin(t * 0.8) * 5;
          break;
        case "streak":
          y += progress * flight2.drop;
          break;
      }
      return { kind, x: flight2.fromX + flight2.direction * along, y, facing: flight2.direction, frame };
    });
  }
  function flightDone(flight2, now) {
    return leadDistance(flight2, Math.max(0, now - flight2.start)) >= Math.abs(flight2.toX - flight2.fromX) + 12;
  }
  var ANY_LINES2 = ["look up!", "whoa", "o_O", "!", "up there!", "what was that?", "did you see that?", "incoming!", "*ducks*", "so high!", "bye!"];
  var KIND_LINES2 = {
    pigeon: ["coo", "a pigeon?", "how'd it get in", "it wants my sandwich", "office pigeon", "coo coo"],
    paperPlane: ["nice throw", "who made that", "wheee", "it's a memo", "air mail!", "10/10 fold"],
    moth: ["moth!", "lamp's over there", "it loves my monitor", "the light!", "brother?"],
    balloon: ["a balloon!", "party?", "bye balloon", "whose birthday?", "it's getting away", "99 of those?"],
    sparrow: ["tweet!", "birds!", "tweet tweet", "small birb", "chirp"],
    fly: ["bzzz", "a bug!", "found the bug", "it's in my coffee", "swat it!", "debug it"],
    microDrone: ["bzzz", "swarm!", "who's flying those", "are they mapping us?", "drone show!"],
    robotBird: ["beep tweet", "robo bird!", "tweet.exe", "it's a bot", "firmware bird"],
    ghost: ["ghost!", "boo?", "ghost in the machine", "it's the old server", "who you gonna call?", "*shivers*"],
    owl: ["hoo?", "owl!", "hoo hoo", "night owl", "it's judging me", "wise"],
    crow: ["caw!", "crows", "omen?", "a murder!", "they remember faces", "caw caw"],
    bluebird: ["bluebird!", "tweet!", "pretty", "so blue", "a happy little bird"],
    hawk: ["hawk!", "duck!", "hide the mice", "it's diving!", "hawk eye", "screech!"],
    firefly: ["fireflies!", "pretty", "ooh", "tiny lights", "make a wish", "blink blink"],
    goose: ["honk!", "geese!", "honk honk", "peace was never an option", "don't make eye contact", "HONK"],
    swallow: ["zoom!", "swallows!", "African or European?", "so fast", "aerobatics!"],
    bee: ["bzzz", "bee!", "don't move", "save the bees", "busy bee", "it's just a bee!"],
    hotAirBalloon: ["balloon!", "hi up there!", "take me", "drop a sandbag", "nice basket", "up up and away"],
    heron: ["heron!", "so graceful", "long legs", "fishing trip", "it's tall"],
    dragonfly: ["dragonfly!", "zip zip", "tiny dragon", "helicopter bug", "so shiny"],
    kingfisher: ["kingfisher!", "so blue", "dive!", "got a fish!", "fancy bird"],
    gull: ["gulls!", "mine?", "watch your lunch", "MINE MINE", "fries thief", "squawk"],
    mallard: ["quack!", "ducks!", "V for victory", "flying ducks!", "duck squad"],
    dragon: ["DRAGON!", "hide the gold", "run!", "it's beautiful", "I'm calling HR", "accounting will hear about this", "fire!"],
    wisp: ["wisps\u2026", "don't follow them", "ooh", "it's calling me", "spooky", "don't."],
    phoenix: ["phoenix!", "so warm", "make a wish", "it's on fire. on purpose.", "rise!", "it'll be back"],
    rocket: ["rocket!", "launch!", "o7", "3\u2026 2\u2026 1\u2026", "to the moon!", "deploy!"],
    satellite: ["satellite!", "wave!", "hi nasa", "is it watching?", "5 bars!", "ping!"],
    spaceWhale: ["space whale!", "it's huge", "hello friend", "it's singing", "so majestic", "whale hello there"],
    meteor: ["shooting star!", "make a wish", "meteor!", "is that coming here?", "wish: no bugs"],
    starJelly: ["space jellies", "glowy", "ooh", "don't touch them", "so floaty", "jelly!"],
    pelican: ["pelicans!", "big beak", "hide the fish"],
    parrot: ["parrot!", "squawk!", "pretty bird"],
    kite: ["kite!", "whose kite?", "go higher"],
    snowyOwl: ["snowy owl!", "hedwig?", "hoo"],
    sleigh: ["is that\u2026", "SLEIGH!", "early this year", "naughty list?"],
    vulture: ["vultures\u2026", "not dead yet!", "circling\u2026"],
    fish: ["fish!", "school's in", "blub"],
    jellyfish: ["jellies!", "don't touch", "glowy"],
    shark: ["SHARK", "stay calm", "don't bleed"],
    manta: ["manta!", "so graceful", "whoosh"],
    seaTurtle: ["sea turtle!", "dude!", "go with the flow"],
    flyingBook: ["the books!", "shhh", "catch it!"],
    helicopter: ["chopper!", "get to the chopper", "loud\u2026"],
    blimp: ["blimp!", "big balloon", "ad space"]
  };
  function flierLines(kind) {
    return [...KIND_LINES2[kind], ...ANY_LINES2];
  }

  // src/officePhrases.ts
  function pickPhrase(list, random2) {
    return list[Math.min(list.length - 1, Math.floor(random2() * list.length))];
  }
  var CHATTER_SYMBOLS = ["!", "?", "#", "@", "$", "%", "&", "*", "\u266A", "\u2026", "^_^", "o_O", "lol", "?!", "<3", "\u2615", "\u2605", "~"];
  var CHAT_LINES = [
    "lol",
    "no way",
    "for real?",
    "same",
    "big if true",
    "classic",
    "wild",
    "true true",
    "haha",
    "mood",
    "oof",
    "yikes",
    "it's fine",
    "it's not fine",
    "huh",
    "totally",
    "nah",
    "eh",
    "say less",
    "brb",
    "makes sense",
    "I'll allow it",
    "it works on my machine",
    "did you push?",
    "who broke main?",
    "is it Friday yet?",
    "tabs or spaces?",
    "spaces. obviously.",
    "I miss jQuery",
    "rewrite it in Rust",
    "have you tried Vim?",
    "how do I exit Vim",
    "it's always DNS",
    "never DNS. until it is.",
    "that's a feature",
    "ship it",
    "LGTM",
    "nit:",
    "one more meeting",
    "this could've been an email",
    "standup ran long",
    "my code works. no idea why",
    "it doesn't work. no idea why",
    "it compiled first try",
    "suspicious",
    "who wrote this?",
    "oh. me.",
    "git blame says me",
    "legacy code is my cardio",
    "I named a variable 'thing2'",
    "naming is hard",
    "cache invalidation tho",
    "off by one again",
    "off by two this time",
    "I have 47 tabs open",
    "my RAM is crying",
    "I deployed on Friday",
    "you monster",
    "the tests pass",
    "which tests?",
    "the ones I didn't skip",
    "it's 90% done",
    "the other 90% though",
    "should be quick",
    "famous last words",
    "I'll fix it in post",
    "TODO: fix later",
    "later never came",
    "the AI wrote that",
    "the AI fixed that",
    "the AI broke that",
    "prompt engineering is my passion",
    "did you clear the cache?",
    "is the build green?",
    "it's yellow?",
    "the coffee machine is down",
    "worst day ever",
    "who took my stapler",
    "my mouse died",
    "it's a USB-C thing",
    "need a dongle",
    "my dongle needs a dongle",
    "the wifi's haunted",
    "standup in 5",
    "I'm on mute",
    "you're on mute",
    "can you see my screen?",
    "next slide please",
    "we're at time",
    "anyway",
    "where was I",
    "lost my train of thought",
    "choo choo",
    "nice shirt",
    "nice keyboard",
    "it's mechanical",
    "I can hear it from here",
    "clicky clicky",
    "lunch?",
    "tacos?",
    "always tacos",
    "is there cake?",
    "the cake is a lie",
    "weekend plans?",
    "sleep. mostly.",
    "touch grass",
    "what's grass",
    "read any good docs?",
    "docs? lol",
    "I wrote docs once",
    "nobody read them",
    "my plant is thriving",
    "mine died",
    "it was plastic",
    "how?",
    "I have a theory",
    "it's aliens",
    "it's always aliens",
    "pair on it?",
    "rubber duck it",
    "the duck knows",
    "I talked to the duck",
    "the duck said no",
    "100% coverage",
    "of one file",
    "it's a monorepo",
    "it's a mono-mess",
    "merge conflict again",
    "I chose 'theirs'",
    "bold",
    "rebase or merge?",
    "yes",
    "regex time",
    "now two problems"
  ];
  var CHAT_EXCHANGES = [
    ["knock knock", "who's there?"],
    ["tabs or spaces?", "don't start"],
    ["did you push?", "\u2026define push"],
    ["who broke the build?", "not me"],
    ["coffee?", "always"],
    ["lunch?", "yes. now."],
    ["is it Friday?", "spiritually"],
    ["you look tired", "I'm a dev"],
    ["can I ask a dumb question?", "my favorite kind"],
    ["it works!", "don't touch it"],
    ["I'm refactoring", "godspeed"],
    ["got a minute?", "it's never a minute"],
    ["I fixed the bug", "which one?"],
    ["I love meetings", "blink twice"],
    ["hot take", "go on"],
    ["want to pair?", "pear \u{1F350}"],
    ["do you even lift?", "only exceptions"],
    ["what's a monad?", "nobody knows"],
    ["is this a bug?", "it's a surprise feature"],
    ["I'm in the zone", "don't let me break it"],
    ["deploy on Friday?", "absolutely not"],
    ["how's the backlog?", "load-bearing"],
    ["guess what", "chicken butt"],
    ["we should rewrite it", "we should not"],
    ["why is it slow?", "N+1"],
    ["git push --force?", "NO"],
    ["sudo make me a sandwich", "okay."],
    ["any blockers?", "only you"],
    ["ping", "pong"],
    ["marco", "polo"],
    ["it's a one-liner", "a 400 char one-liner"],
    ["did you test it?", "in prod"],
    ["where's the bug?", "between chair and keyboard"],
    ["what's the ETA?", "soon\u2122"]
  ];
  var SCENE_CHAT = {
    office: [
      "who moved my chair?",
      "printer's jammed again",
      "PC LOAD LETTER?!",
      "the cat clock is staring",
      "is the fridge clean?",
      "someone ate my yogurt",
      "it had my NAME on it",
      "AC's too cold",
      "AC's too hot",
      "fire drill again?",
      "nice view",
      "the elevator smells",
      "free bagels!",
      "the good mugs are gone",
      "who's on the couch?",
      "plant needs water"
    ],
    serverRoom: [
      "it's loud in here",
      "what?",
      "WHAT?",
      "so many blinky lights",
      "is that one smoking?",
      "rack 4 is humming",
      "don't trip on the cable",
      "which cable?",
      "all of them",
      "it's freezing",
      "feels like a fridge",
      "the fans!!",
      "label your cables",
      "who unplugged that?",
      "the server is the heater",
      "uptime: 400 days",
      "don't jinx it"
    ],
    forest: [
      "did you hear that?",
      "is that a bear?",
      "it's a stick",
      "the wifi is bad",
      "the vibes are good",
      "smells like pine",
      "mosquito!",
      "I'm one with nature",
      "nature has no outlets",
      "where's the trail?",
      "we're lost",
      "we're coding in a forest",
      "tree-shaking!",
      "binary tree?",
      "log file. get it?",
      "a real bug!",
      "this is my branch"
    ],
    field: [
      "so much sky",
      "sunscreen?",
      "is that a cow?",
      "the grass is green",
      "touched grass",
      "the breeze!",
      "hay fever\u2026",
      "nice day for it",
      "I'm a field engineer now",
      "cloud computing!",
      "it's an actual cloud",
      "how far is the fridge?",
      "picnic standup?",
      "farm to table code",
      "free-range functions"
    ],
    riverbed: [
      "smells like river",
      "my feet are wet",
      "rock skipping later?",
      "is the laptop waterproof?",
      "it is not",
      "data stream!",
      "upstream changes",
      "go with the flow",
      "the fish judge me",
      "it's very calming",
      "splash!",
      "stream processing",
      "who's fishing?",
      "found a cool rock",
      "pebble"
    ],
    cave: [
      "echo!",
      "echo\u2026 echo\u2026",
      "it's dark",
      "is that a dragon?",
      "don't wake it",
      "I see gold",
      "don't touch the gold",
      "bats?",
      "spelunking!",
      "deep in the stack",
      "no wifi down here",
      "dripping\u2026",
      "torch's running low",
      "dungeon crawl",
      "loot!",
      "roll for initiative"
    ],
    moon: [
      "one small commit",
      "the ping is 2.6 seconds",
      "low gravity!",
      "boing",
      "is that Earth?",
      "hi mom!",
      "it's so quiet",
      "where's the air?",
      "moon cheese?",
      "it's rock",
      "my helmet's foggy",
      "remote work, but further",
      "houston?",
      "space latency",
      "the view though",
      "zero G coffee",
      "I'm floating"
    ],
    beach: [
      "sand in my keyboard",
      "sunscreen?",
      "surf's up",
      "glare on my screen",
      "is that a crab?",
      "beach day!",
      "the tide's coming in",
      "wifi's bad out here",
      "salty air",
      "who brought snacks?",
      "sandcastle standup",
      "wave-driven development",
      "my laptop is hot",
      "shell scripting",
      "out of office. literally."
    ],
    snowfield: [
      "it's freezing",
      "my fingers!",
      "brr",
      "snow day!",
      "can't feel my toes",
      "is that a penguin?",
      "hot cocoa?",
      "snowball fight!",
      "frozen build",
      "the code froze",
      "cold start",
      "ice ice baby",
      "let it snow",
      "a cold deploy",
      "who left the door open?"
    ],
    desert: [
      "it's so hot",
      "water?",
      "is that a mirage?",
      "dry spell",
      "sand everywhere",
      "my laptop is melting",
      "tumbleweed\u2026",
      "where's the shade?",
      "it's a dry heat",
      "cactus!",
      "heatwave deploy",
      "hot fix!",
      "the CPU is cooking",
      "camel case",
      "thirsty"
    ],
    reef: [
      "blub",
      "is my laptop waterproof?",
      "fish!",
      "deep dive",
      "it's so blue",
      "bubbles!",
      "the coral!",
      "swim lane",
      "under the sea",
      "low latency, high pressure",
      "sea-plus-plus",
      "stay hydrated",
      "watch the jellies",
      "I'm a deep-sea dev",
      "nice reef"
    ],
    library: [
      "shhh",
      "SHHH",
      "the books!",
      "overdue",
      "so quiet",
      "read the docs",
      "RTFM",
      "where's the manual?",
      "that one flew",
      "dewey decimal",
      "library code!",
      "checked out",
      "no talking",
      "nice reading nook",
      "the docs are outdated"
    ],
    rooftop: [
      "nice view",
      "it's windy",
      "don't look down",
      "pigeons!",
      "sunset standup",
      "the city!",
      "is that a helicopter?",
      "rooftop deploy",
      "top-level code",
      "high availability",
      "cloud computing!",
      "who's grilling?",
      "my notes blew away",
      "good signal up here",
      "up on the roof"
    ]
  };
  var TYPING_LINES = [
    "{ }",
    "</>",
    "=>",
    "[ ]",
    "0x",
    "#!",
    "&&",
    ";",
    "//",
    "++",
    "!=",
    "===",
    "\u03BB",
    "()",
    "**",
    "::",
    "?.",
    "??",
    "hmm",
    "huh",
    "wait",
    "why",
    "oh no",
    "oh yes",
    "ahh",
    "ok ok ok",
    "it compiles!",
    "it runs!",
    "it\u2026 ran?",
    "one more test",
    "almost\u2026",
    "where's that semicolon",
    "console.log('here')",
    "console.log('here2')",
    "why is this null",
    "undefined?!",
    "who wrote this",
    "me. I wrote this",
    "TODO",
    "FIXME",
    "// don't touch",
    "rm -rf node_modules",
    "npm install\u2026",
    "still installing",
    "works locally",
    "stack overflow it",
    "regex\u2026",
    "it's a one-liner",
    "refactor!",
    "delete delete delete",
    "-200 lines",
    "+3000 lines",
    "git commit -m 'stuff'",
    "wip",
    "wip2",
    "final_final",
    "ctrl+z ctrl+z",
    "save. save!",
    "*clack clack*",
    "*types furiously*",
    "yes YES",
    "flow state",
    "beep boop"
  ];
  var MUSE_LINES = {
    drink: [
      "\u2615",
      "ahh",
      "sip",
      "*slurp*",
      "coffee #4",
      "coffee #5",
      "this is decaf?!",
      "who made this",
      "liquid code",
      "hydrate!",
      "just water",
      "it's cold",
      "needs more sugar",
      "mmm",
      "fuel",
      "caffeine: online"
    ],
    couch: [
      "comfy",
      "5 min nap",
      "*sinks in*",
      "I live here now",
      "never getting up",
      "this couch knows me",
      "zz\u2026 no",
      "thinking. not napping.",
      "deep thoughts",
      "*scrolls phone*",
      "lol",
      "ok one more video",
      "found a coin"
    ],
    sit: [
      "hmm",
      "\u2026",
      "thinking",
      "waiting on CI",
      "CI's slow",
      "waiting on review",
      "any second now",
      "*spins chair*",
      "wheee",
      "*leans back*",
      "did I lock my screen?",
      "what was I doing",
      "let it cook",
      "it's compiling"
    ],
    stretch: [
      "*stretch*",
      "*crack*",
      "ow my back",
      "posture check",
      "*yawn*",
      "need a walk",
      "my legs!",
      "*pop*",
      "ergonomics",
      "ahh",
      "I'm 30 going on 80"
    ],
    loiter: [
      "la la la",
      "\u266A",
      "\u266A\u266B",
      "*whistles*",
      "hmm",
      "where was I going",
      "why'd I come here",
      "nice floor",
      "just walking",
      "steps!",
      "10k steps",
      "lap 3",
      "patrolling",
      "*wanders*",
      "anyone seen my mug?",
      "what's this",
      "ooh"
    ]
  };
  var BREAK_LINES = [
    "brb",
    "coffee?",
    "\u2615",
    "stretch",
    "\u2026",
    "sup",
    "break time",
    "need a walk",
    "5 min",
    "eyes hurt",
    "snack run",
    "touching grass",
    "brain's full",
    "one sec",
    "AFK",
    "let it build",
    "who's around?"
  ];
  var BACK_LINES = [
    "ok ok",
    "back to it",
    "\u266A",
    "\u2026",
    "alright",
    "focus",
    "where was I",
    "refreshed",
    "let's go",
    "round 2",
    "back!",
    "time to ship",
    "ok, for real now"
  ];
  var RUSH_LINES = ["!", "!", "!", "oh!", "on it!", "coming!", "new prompt!", "brb!", "gotta go", "!!", "work!"];
  var SLEEP_LINES = ["*yawn*", "*yawn*", "5 more min", "nap time", "zzz\u2026", "night", "suspended\u2026", "brb (sleep)"];
  var WAKE_TO_WORK_LINES = ["!?", "huh?!", "I'm up!", "wasn't sleeping", "what'd I miss", "!", "on it!"];
  var WAKE_IDLE_LINES = ["~", "*yawn*", "mm?", "huh", "morning", "*blinks*", "\u2026"];
  var CREW_START_LINES = [
    "comin' through!",
    "mind your backs",
    "desk delivery",
    "where's this one go?",
    "watch the corners",
    "beep beep",
    "heavy load!",
    "make way!",
    "who ordered a desk?",
    "desk for\u2026? this guy?",
    "pivot!",
    "PIVOT!"
  ];
  var CREW_BUILD_LINES = [
    "*clank*",
    "*bonk bonk*",
    "*whirr*",
    "*tap tap*",
    "*screech*",
    "*drill*",
    "*clunk*",
    "where's the allen key",
    "extra screws?",
    "one leftover screw",
    "it's fine",
    "*hammer*"
  ];
  var CREW_DONE_LINES = [
    "all yours",
    "there ya go",
    "done!",
    "enjoy",
    "sturdy!",
    "don't lean on it",
    "warranty's void",
    "sign here",
    "five stars?",
    "good as new",
    "mostly level"
  ];
  var CREW_REMOVE_LINES = [
    "this one's going",
    "*grunt*",
    "outta here",
    "heavy one",
    "bye desk",
    "to the desk farm",
    "it had a good run",
    "anyone want a desk?",
    "found gum under it",
    "found a sandwich"
  ];
  var CREW_HELP_LINES = [
    "left a bit",
    "lift with your legs",
    "careful!",
    "little more\u2026",
    "^_^",
    "looks good",
    "your left",
    "MY left",
    "is it level?",
    "close enough",
    "hold it",
    "steady\u2026",
    "*holds chair*",
    "nice"
  ];
  var CREW_NEVER_MIND_LINES = ["never mind", "wrong room?", "uh. ok.", "back it goes", "*sigh*"];
  var WAIT_LINES = [
    "desk?",
    "\u2026",
    "any minute now",
    "*taps foot*",
    "I'll stand",
    "standing desk, I guess",
    "is it coming?",
    "I can work from the floor",
    "laptop on knees",
    "hello? desk?",
    "first day vibes"
  ];
  var THANKS_LINES = ["thanks!", "finally", "nice", "\u266A", "my desk!", "home sweet desk", "<3", "smells new"];
  function chatPhrase(scene, random2) {
    const roll = random2();
    if (roll < 0.4) {
      const count = 1 + Math.floor(random2() * 3);
      return Array.from({ length: count }, () => pickPhrase(CHATTER_SYMBOLS, random2)).join(" ");
    }
    if (scene !== void 0 && roll < 0.6) {
      return pickPhrase(SCENE_CHAT[scene], random2);
    }
    return pickPhrase(CHAT_LINES, random2);
  }
  var EXCHANGE_ANSWERS = new Map(CHAT_EXCHANGES.map(([line2, answer]) => [line2, answer]));
  function exchangeAnswer(line2) {
    return EXCHANGE_ANSWERS.get(line2);
  }
  function pickExchange(random2) {
    return CHAT_EXCHANGES[Math.min(CHAT_EXCHANGES.length - 1, Math.floor(random2() * CHAT_EXCHANGES.length))][0];
  }

  // src/officeActivities.ts
  var TURN_CHEERS = ["my turn next", "go go go", "ooh, close", "nice!", "you got this", "come on\u2026", "lemme try"];
  var ACTIVITIES = {
    pinball: {
      label: "Pinball",
      shape: "machine",
      play: "turns",
      pose: "build",
      seconds: [40, 80],
      glow: "#FF7AD9",
      lines: ["multiball!", "TILT\u2014no no no", "come on, come on", "extra ball!", "the flippers hate me", "jackpot!", "nudge it\u2026"],
      cheer: [...TURN_CHEERS, "hit the ramp!", "multiball, do it"]
    },
    arcade: {
      label: "Arcade cabinet",
      shape: "machine",
      play: "turns",
      pose: "build",
      seconds: [35, 70],
      glow: "#6EE7FF",
      lines: ["new high score", "one more life\u2026", "boss fight", "pew pew", "hadouken!", "insert coin"],
      cheer: [...TURN_CHEERS, "jump! JUMP!", "behind you"]
    },
    arcadeDuo: {
      label: "Two arcade cabinets",
      shape: "pair",
      play: "side",
      pose: "build",
      seconds: [30, 60],
      glow: "#B98CFF",
      lines: ["race you", "level 9!", "pew pew", "co-op time", "dodge!", "game over? again?"]
    },
    clawMachine: {
      label: "Claw machine",
      shape: "machine",
      play: "turns",
      pose: "build",
      seconds: [25, 45],
      glow: "#FFD25E",
      lines: ["got it\u2026 got it\u2026", "it dropped it!", "rigged", "the pink one", "one more try", "YES. a duck."],
      cheer: [...TURN_CHEERS, "left, left!", "it's rigged, man"]
    },
    hoops: {
      label: "Arcade hoops",
      shape: "machine",
      play: "turns",
      pose: "punch",
      seconds: [25, 45],
      glow: "#FF9A4D",
      lines: ["swish", "nothing but net", "brick.", "on fire!", "buzzer beater", "three!"],
      cheer: [...TURN_CHEERS, "from downtown"]
    },
    dartboard: {
      label: "Dartboard",
      shape: "machine",
      play: "turns",
      pose: "punch",
      seconds: [30, 55],
      lines: ["bullseye!", "triple twenty", "missed the board", "oops, the wall", "double out", "lucky shot"],
      cheer: [...TURN_CHEERS, "watch the wall"]
    },
    karaoke: {
      label: "Karaoke",
      shape: "machine",
      play: "turns",
      pose: "talk",
      seconds: [30, 50],
      glow: "#FF6FAE",
      lines: ["\u266A don't stop believin' \u266A", "\u266A la la laaa \u266A", "\u266A is this the real life \u266A", "\u266A ooh baby \u266A", "*hits the high note*", "\u266A we will rock you \u266A"],
      cheer: [...TURN_CHEERS, "encore!", "duet next"]
    },
    jukebox: {
      label: "Jukebox",
      shape: "machine",
      play: "solo",
      pose: "build",
      seconds: [12, 20],
      glow: "#FFB347",
      lines: ["this one's a banger", "B-7, the classic", "something chill", "who picked that last one", "\u266A"]
    },
    pingPong: {
      label: "Ping pong",
      shape: "table",
      play: "versus",
      pose: "build",
      seconds: [35, 70],
      lines: ["ping", "pong", "spin serve", "net!", "11\u20139", "rally!", "smash!", "edge ball, sorry"],
      win: ["game!", "too easy", "rematch?"],
      lose: ["best of three", "lucky", "ugh, the net"]
    },
    foosball: {
      label: "Foosball",
      shape: "table",
      play: "versus",
      pose: "build",
      seconds: [35, 60],
      lines: ["no spinning!", "goal!", "the goalie!", "*rattle rattle*", "nice pass", "own goal\u2026"],
      win: ["GOAL! game!", "foos master"],
      lose: ["you spun", "rematch."]
    },
    airHockey: {
      label: "Air hockey",
      shape: "table",
      play: "versus",
      pose: "build",
      seconds: [30, 50],
      glow: "#7FE3FF",
      lines: ["*clack*", "bank shot!", "goal!", "blocked", "it went off the table", "so fast"],
      win: ["7\u20135, done", "too slow"],
      lose: ["next time", "my wrist"]
    },
    chess: {
      label: "Chess",
      shape: "table",
      play: "versus",
      pose: "build",
      seconds: [60, 110],
      lines: ["hmm.", "your move", "check.", "interesting\u2026", "en passant!", "*taps clock*", "wait, no"],
      win: ["checkmate.", "good game"],
      lose: ["I resign", "good game"]
    },
    punchingBag: {
      label: "Punching bag",
      shape: "machine",
      play: "turns",
      pose: "punch",
      seconds: [25, 45],
      lines: ["hya!", "one-two", "that's for the merge conflict", "pow", "that's for the flaky test", "huff\u2026 huff\u2026"],
      cheer: ["hold the bag", "your form!", "harder!", "rocky!"]
    },
    treadmill: {
      label: "Treadmill",
      shape: "machine",
      play: "solo",
      pose: "walk",
      seconds: [30, 60],
      lines: ["one more mile", "cardio", "walking meeting", "10,000 steps", "huff\u2026"]
    },
    exerciseBike: {
      label: "Exercise bike",
      shape: "machine",
      play: "solo",
      pose: "type",
      seated: true,
      seconds: [30, 60],
      lines: ["climbing a hill", "spin class", "legs. burning.", "tour de office", "pedal pedal"]
    },
    piano: {
      label: "Piano",
      shape: "machine",
      play: "turns",
      pose: "type",
      seated: true,
      seconds: [30, 60],
      lines: ["\u266A chopsticks \u266A", "\u266A plink plonk \u266A", "\u266A heart and soul \u266A", "*dramatic chord*", "\u266A moonlight\u2026 \u266A"],
      cheer: ["play the other part", "do the bit!", "bravo", "my turn on keys"]
    },
    easel: {
      label: "Easel",
      shape: "machine",
      play: "solo",
      pose: "build",
      seconds: [30, 60],
      lines: ["happy little trees", "it's abstract", "a self-portrait", "needs more blue", "art."]
    },
    yogaMat: {
      label: "Yoga mat",
      shape: "floor",
      play: "solo",
      pose: "yoga",
      facing: "down",
      seconds: [30, 60],
      lines: ["namaste", "tree pose", "breathe in\u2026", "\u2026and out", "inner peace", "my back cracked"]
    },
    weights: {
      label: "Weights",
      shape: "floor",
      play: "turns",
      pose: "lift",
      facing: "down",
      seconds: [25, 45],
      lines: ["one more rep", "feel the burn", "light weight!", "hnngh", "leg day? never"],
      cheer: ["spot me next", "push!", "you got it", "two more!"]
    },
    trampoline: {
      label: "Trampoline",
      shape: "floor",
      play: "solo",
      pose: "cheer",
      facing: "down",
      hop: true,
      seconds: [20, 35],
      lines: ["boing", "wheee", "higher!", "don't tell facilities", "boing boing"]
    },
    beanbag: {
      label: "Beanbag",
      shape: "floor",
      play: "solo",
      pose: "type",
      facing: "down",
      seated: true,
      seconds: [40, 80],
      lines: ["just one more level", "handheld time", "*beep boop*", "save point", "comfy"]
    },
    massageChair: {
      label: "Massage chair",
      shape: "floor",
      play: "solo",
      pose: "sit",
      facing: "down",
      seated: true,
      shake: true,
      seconds: [35, 60],
      lines: ["ahhh", "right there", "brrrrr", "best chair", "the knots\u2026"]
    },
    meditation: {
      label: "Meditation cushion",
      shape: "floor",
      play: "solo",
      pose: "sit",
      facing: "down",
      seated: true,
      seconds: [40, 70],
      lines: ["ommm", "\u2026", "clearing the cache", "be the code", "zen"]
    },
    vr: {
      label: "VR headset",
      shape: "floor",
      play: "solo",
      pose: "cheer",
      facing: "down",
      seconds: [25, 45],
      lines: ["whoa", "there's a dragon!", "am I near a wall?", "it's so real", "duck!", "I'm flying"]
    }
  };
  var ACTIVITY_KINDS = Object.keys(ACTIVITIES);
  function activityWidth(kind) {
    const shape = ACTIVITIES[kind].shape;
    return shape === "table" || shape === "pair" ? 2 : 1;
  }
  function activityLevel(value) {
    return value === "off" || value === "few" || value === "lots" ? value : "some";
  }
  function activityTarget(level, freeSpots) {
    if (level === "off" || freeSpots < 2) {
      return 0;
    }
    const share = { few: 4, some: 2.5, lots: 1.5 }[level];
    const cap = { few: 3, some: 6, lots: 10 }[level];
    return Math.min(cap, Math.max(1, Math.floor(freeSpots / share)));
  }
  function activitySwaps(value) {
    return value === "never" || value === "rare" || value === "often" ? value : "normal";
  }
  var STAY_SECONDS = {
    never: [Infinity, Infinity],
    rare: [360, 720],
    normal: [120, 300],
    often: [45, 100]
  };
  var TRIP_SECONDS = {
    never: [15, 40],
    rare: [30, 70],
    normal: [15, 40],
    often: [6, 15]
  };
  function activityStay(random2, swaps = "normal") {
    const [low, high] = STAY_SECONDS[swaps];
    return low === Infinity ? Infinity : low + random2() * (high - low);
  }
  function activityTripGap(random2, swaps = "normal") {
    const [low, high] = TRIP_SECONDS[swaps];
    return low + random2() * (high - low);
  }
  function pickActivityKind(random2, standing, fits) {
    const fitting = ACTIVITY_KINDS.filter(fits);
    const fresh = fitting.filter((kind) => !standing.includes(kind));
    const pool = fresh.length > 0 ? fresh : fitting;
    return pool.length === 0 ? void 0 : pool[Math.floor(random2() * pool.length) % pool.length];
  }
  var CREW_ITEM_LINES = ["delivery!", "where's this one go?", "one, as ordered", "watch your toes", "facilities says hi", "fun's here"];

  // src/officePerformances.ts
  var PERFORMANCE_KINDS = ["guitarist", "band", "lunch", "snacks", "comedian", "magician", "dj"];
  var FOOD_NAMES = {
    pizza: "pizza",
    taco: "tacos",
    burger: "burgers",
    sushi: "sushi",
    donut: "donuts",
    cookie: "cookies",
    iceCream: "ice cream",
    popcorn: "popcorn",
    cake: "cake"
  };
  var PERFORMANCES = {
    guitarist: { id: "guitarist", label: "Guitarist", effect: "notes", roles: ["guitar"], length: [45, 70] },
    band: { id: "band", label: "Band", effect: "notes", roles: ["singer", "guitar", "bass", "drums"], length: [55, 85] },
    lunch: { id: "lunch", label: "Lunch", effect: "food", roles: ["cart"], length: [40, 60] },
    snacks: { id: "snacks", label: "Snack Cart", effect: "food", roles: ["cart"], length: [30, 45] },
    comedian: { id: "comedian", label: "Comedian", effect: "spotlight", roles: ["comic"], length: [50, 75] },
    magician: { id: "magician", label: "Magician", effect: "sparkles", roles: ["magician"], length: [45, 65] },
    dj: { id: "dj", label: "Dance Party", effect: "disco", roles: ["dj"], length: [45, 70] }
  };
  var ROLE_OUTFITS = {
    guitar: { shirt: "#2B2B2B", pants: "#3A4A6B", accessory: "none" },
    singer: { shirt: "#B0303A", pants: "#1D1D1D", accessory: "none", tie: "#F1C24B" },
    bass: { shirt: "#5E3A8C", pants: "#2B2D42", accessory: "none" },
    drums: { shirt: "#F3A712", pants: "#2F3A4A", accessory: "headphones", accessoryColor: "#222831" },
    cart: { shirt: "#F4F4F4", pants: "#2E2E2E", accessory: "none" },
    comic: { shirt: "#3B5BA5", pants: "#22252E", accessory: "glasses", accessoryColor: "#222831" },
    magician: { shirt: "#141620", pants: "#141620", accessory: "none", tie: "#C0392B" },
    dj: { shirt: "#12B886", pants: "#1F1F24", accessory: "headphones", accessoryColor: "#F06595" }
  };
  var BAND_NAMES = ["Merge Conflict", "The Null Pointers", "Stack Overflow", "Segfault", "The Hotfixes", "Kernel Panic", "Off By One", "The Race Conditions"];
  var DJ_NAMES = ["DJ Null", "DJ Segfault", "DJ Byte", "DJ Cache", "DJ Lambda", "DJ 404"];
  var MAGICIAN_NAMES = ["The Great Zippo", "Mysterio the Magnificent", "The Amazing Regex", "Dave the Wizard"];
  var GUITARIST_NAMES = ["Busker", "Folk Singer", "Guitarist"];
  var COMIC_NAMES = ["Comedian", "Open Mic Guy", "Stand-up Comic"];
  var LUNCH_MENU = ["pizza", "taco", "burger", "sushi"];
  var SNACK_MENU = ["donut", "cookie", "iceCream", "popcorn"];
  var GUITAR_LINES = [
    "\u266A la la la \u266A",
    "Any requests?",
    "No, not Wonderwall.",
    "This one's an original.",
    "\u266A my code compiles\u2026 \u266A",
    "\u266A \u2026on the first try \u266A",
    "This one's about a merge conflict.",
    "\u266A ooh, rebase me baby \u266A",
    "Thank you, thank you.",
    "\u266A git push, git pull \u266A",
    "This next one's sad. It's about Jira.",
    "\u266A it works on my machine \u266A",
    "\u266A sudo make me a sandwich \u266A"
  ];
  var BAND_LINES = [
    "\u266A Push it to prod! \u266A",
    "\u266A It works on my machine! \u266A",
    "This next one's a ballad.",
    "\u266A Oh, rebase, my rebase \u266A",
    "\u266A Ninety-nine bugs in the code \u266A",
    "\u266A Take one down, patch it around \u266A",
    "Bass solo!",
    "Drum solo!",
    "\u266A Hello, world \u266A",
    "\u266A Don't stop deployin' \u266A",
    "\u266A We will, we will, mock you \u266A",
    "This one's off our new EP.",
    "\u266A Sweet child of mine (#42) \u266A"
  ];
  var DJ_LINES = [
    "Hands up!",
    "This one's called 'Merge to Main'!",
    "Drop the beat!",
    "Left side, make some noise!",
    "Right side!",
    "Bass is dropping in 3\u2026 2\u2026",
    "Everybody, jump!",
    "Remix of the build server!",
    "This track compiles!",
    "One more time!"
  ];
  var MAGIC_TRICKS = [
    [{ text: "Pick a card. Any card." }, { text: "\u2026is this your card?", cue: "gasp" }],
    [{ text: "Nothing up my sleeve\u2026" }, { text: "Abracadabra!", cue: "gasp" }, { text: "Ta-da!", cue: "applause" }],
    [{ text: "For my next trick, I'll make this bug disappear." }, { text: "\u2026and now it's in production.", cue: "laugh" }],
    [{ text: "I will now saw a laptop in half." }, { text: "Don't worry, it's IT's.", cue: "laugh" }],
    [{ text: "Watch the rabbit\u2026" }, { text: "Presto!", cue: "gasp" }],
    [{ text: "Think of a number\u2026" }, { text: "It's 42!", cue: "gasp" }],
    [{ text: "I'll now pull a feature out of this hat." }, { text: "Oh no, it's scope creep.", cue: "laugh" }]
  ];
  var JOKES = [
    ["Why do programmers prefer dark mode?", "Because light attracts bugs!"],
    ["How many devs to change a light bulb?", "None. That's a hardware problem."],
    ["I'd tell you a UDP joke\u2026", "\u2026but you might not get it."],
    ["Why did the dev go broke?", "He used up all his cache!"],
    ["A SQL query walks into a bar\u2026", "\u2026sees two tables: 'Can I join you?'"],
    ["There are 10 kinds of people.", "Those who get binary, and those who don't."],
    ["Knock knock.", "Race condition. Who's there?"],
    ["I asked the AI to fix my bug.", "Now I have three bugs and a poem."],
    ["Why was the function sad?", "Nobody called it back."],
    ["Debugging is like a crime movie\u2026", "\u2026where you're also the murderer."],
    ["My code works and I don't know why.", "My code broke and I don't know why."],
    ["What's a pirate's favorite language?", "You'd think R, but it's the C!"],
    ["I named my dog 'Five Minutes'.", "Now I tell everyone the build takes Five Minutes."],
    ["Why do Java devs wear glasses?", "Because they don't C#!"],
    ["Our standup is like my standup.", "Too long, and nobody laughs."],
    ["Two bytes meet.", "One asks: 'Are you ill?' 'No, just feeling a bit off.'"]
  ];
  var LUNCH_LINES = [
    "Come and get it!",
    "Fresh {food}!",
    "One each. Okay, two.",
    "Busy ones, yours is on your desk!",
    "Hot {food}, coming through!",
    "Who ordered extra {food}?",
    "There's plenty!",
    "No pushing!",
    "Napkins are on the cart.",
    "Gluten-free on the left!"
  ];
  var SNACK_LINES = [
    "Snack time!",
    "Fresh {food}!",
    "Sugar rush incoming!",
    "Take two, I won't tell.",
    "Busy ones, I left some on your desk!",
    "Who wants {food}?",
    "Last batch!",
    "Sprinkles are extra. Kidding!"
  ];
  function planPerformance(random2, kind = pick(PERFORMANCE_KINDS, random2)) {
    const spec = PERFORMANCES[kind];
    const length = spec.length[0] + random2() * (spec.length[1] - spec.length[0]);
    switch (kind) {
      case "guitarist": {
        const title = pick(GUITARIST_NAMES, random2);
        return {
          kind,
          title,
          titles: [title],
          length,
          food: [],
          lines: [{ text: "This one's for the night shift.", cue: "cheer" }, ...sample(GUITAR_LINES, 5, random2).map((text) => ({ text }))],
          closer: { text: "You've been great! Tip jar's by the door.", cue: "applause" }
        };
      }
      case "band": {
        const name = pick(BAND_NAMES, random2);
        return {
          kind,
          title: `Band: ${name}`,
          titles: [`${name}: vocals`, `${name}: guitar`, `${name}: bass`, `${name}: drums`],
          length,
          food: [],
          lines: [
            { text: `We're ${name}! One, two, three, four!`, cue: "cheer" },
            ...sample(BAND_LINES, 5, random2).map((text) => ({ text })),
            { text: "Make some noise!", cue: "cheer" }
          ],
          closer: { text: "Goodnight, office!", cue: "cheer" }
        };
      }
      case "lunch":
      case "snacks": {
        const food = sample(kind === "lunch" ? LUNCH_MENU : SNACK_MENU, 2, random2);
        const name = FOOD_NAMES[food[0]];
        const title = kind === "lunch" ? "Lunch Lady" : "Snack Cart";
        return {
          kind,
          title,
          titles: [title],
          length,
          food,
          lines: [
            { text: kind === "lunch" ? `Lunch is served! ${capitalize(name)} today!` : `Snack cart! ${capitalize(name)}!`, cue: "cheer" },
            ...sample(kind === "lunch" ? LUNCH_LINES : SNACK_LINES, 4, random2).map((text) => ({ text: text.replace("{food}", FOOD_NAMES[pick(food, random2)]) }))
          ],
          closer: { text: kind === "lunch" ? "Enjoy! Trays back on the cart!" : "That's all, folks!", cue: "applause" }
        };
      }
      case "comedian": {
        const title = pick(COMIC_NAMES, random2);
        return {
          kind,
          title,
          titles: [title],
          length,
          food: [],
          lines: [
            { text: "Is this thing on?" },
            ...sample(JOKES, 4, random2).flatMap(([setup, punchline]) => [{ text: setup }, { text: punchline, cue: "laugh" }])
          ],
          closer: { text: "You've been a great crowd! Tip your QA!", cue: "applause" }
        };
      }
      case "magician": {
        const title = pick(MAGICIAN_NAMES, random2);
        return {
          kind,
          title,
          titles: [title],
          length,
          food: [],
          lines: [{ text: `Behold! ${title}!`, cue: "applause" }, ...sample(MAGIC_TRICKS, 3, random2).flat()],
          closer: { text: "Thank you! I'm here all week!", cue: "applause" }
        };
      }
      case "dj": {
        const title = pick(DJ_NAMES, random2);
        return {
          kind,
          title,
          titles: [title],
          length,
          food: [],
          lines: [{ text: `${title} in the house! Is everybody ready?!`, cue: "cheer" }, ...sample(DJ_LINES, 5, random2).map((text) => ({ text, cue: random2() < 0.5 ? "cheer" : void 0 }))],
          closer: { text: "Peace out, office!", cue: "cheer" }
        };
      }
    }
  }
  var CUE_LINES = {
    laugh: {
      any: ["HAHA", "lol", "HAHAHA", "*snort*", "lmao", "good one!", "hahaha", "*wheeze*"],
      suckUp: ["HAHAHA! Classic!", "So funny!", "Genius!"],
      grumbler: ["heh.", "*grudging chuckle*", "ok that's funny."],
      deadpan: ["haha. good.", "funny.", "lol."],
      snark: ["I've heard it.", "*snort* fine.", "boo! \u2026lol"],
      eager: ["HAHAHA!!", "I GET IT!", "again! again!"]
    },
    cheer: {
      any: ["WOOO!", "YEAH!", "woo!", "encore!", "\\o/", "let's go!", "WOOHOO!"],
      suckUp: ["Best show ever!", "WOOO!", "Amazing!"],
      grumbler: ["\u2026not bad.", "*nods*", "ok, ok."],
      deadpan: ["woo.", "yay.", "nice."],
      snark: ["play Freebird!", "sellout!", "woo, I guess"],
      eager: ["WOOOOO!", "YEAAAH!", "AAAAH!"]
    },
    gasp: {
      any: ["whoa!", "how?!", "no way!", "!!", "magic!", "*gasp*"],
      suckUp: ["Incredible!", "How?!"],
      grumbler: ["it's a trick.", "*squints*"],
      deadpan: ["huh.", "neat."],
      snark: ["up his sleeve.", "saw that coming."],
      eager: ["HOW?!", "DO IT AGAIN!"]
    },
    applause: {
      any: ["*clap clap*", "bravo!", "encore!", "*claps*", "*applause*"],
      suckUp: ["Bravo! Bravo!", "*standing ovation*"],
      grumbler: ["*slow clap*", "*polite clap*"],
      deadpan: ["*clap.*", "*clap*"],
      snark: ["*slow clap*", "*sarcastic clap*"],
      eager: ["*CLAP CLAP CLAP*", "ENCORE!"]
    }
  };
  var IDLE_LINES = {
    notes: ["\u266A", "\u266A\u266A", "*bobs head*", "*dances*", "this slaps", "banger", "*air guitar*", "\u266A la la \u266A"],
    disco: ["\u266A", "*dances*", "*robot*", "*moonwalks*", "woo!", "*the floss*", "this slaps", "*sprinkler*"],
    food: ["nom", "nom nom", "mmm!", "so good", "*munch*", "best {food} ever", "*crunch*", "seconds?"],
    spotlight: ["hehe", "*sips*", "heh", "*listens*"],
    sparkles: ["how\u2026", "*watches closely*", "ooh", "hmm\u2026"]
  };
  var SLEEPY_LINES = ["*yawn*", "wha\u2014? oh, nice.", "zz\u2026 \u266A \u2026zz", "is it lunch?", "*rubs eyes*"];
  function cueLine(cue, personality, random2) {
    const lines = CUE_LINES[cue];
    return random2() < 0.35 ? pick(lines[personality], random2) : pick(lines.any, random2);
  }
  function audienceLine(kind, cue, personality, asleep, random2, food) {
    if (asleep && random2() < 0.3) {
      return pick(SLEEPY_LINES, random2);
    }
    if (cue === "idle") {
      return pick(IDLE_LINES[PERFORMANCES[kind].effect], random2).replace("{food}", food === void 0 ? "lunch" : FOOD_NAMES[food]);
    }
    return cueLine(cue, personality, random2);
  }
  var PERFORMANCE_FREQUENCIES = {
    rare: [30, 60],
    normal: [12, 25],
    often: [4, 8]
  };
  function performanceFrequency(value) {
    if (value === false) {
      return "off";
    }
    return value === "off" || typeof value === "string" && value in PERFORMANCE_FREQUENCIES ? value : "normal";
  }
  function performanceGap(random2, frequency = "normal", first = false) {
    const [low, high] = PERFORMANCE_FREQUENCIES[frequency];
    const minutes = first ? low * (0.4 + random2() * 0.6) : low + random2() * (high - low);
    return minutes * 60;
  }
  function isPerformanceKind(value) {
    return typeof value === "string" && PERFORMANCE_KINDS.includes(value);
  }
  function pick(list, random2) {
    return list[Math.min(list.length - 1, Math.floor(random2() * list.length))];
  }
  function sample(list, count, random2) {
    const pool = [...list];
    const result = [];
    while (result.length < count && pool.length > 0) {
      result.push(pool.splice(Math.min(pool.length - 1, Math.floor(random2() * pool.length)), 1)[0]);
    }
    return result;
  }
  function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // src/officeInvasions.ts
  var INVASION_KINDS = ["aliens", "zombies", "raiders", "vampires", "robots", "ghosts", "werewolves", "slimes", "mummies", "demons"];
  function invaderClothes(outfit) {
    const { race: _race, ...clothes } = outfit;
    return clothes;
  }
  var MAX_INVADERS = 6;
  var FLEE_SPEED = 4.2;
  var INVASIONS = {
    aliens: {
      id: "aliens",
      label: "Alien Invasion",
      banner: "ALIEN INVASION",
      titles: ["Zorp", "Glarb", "Xix", "Blorbo", "Qwib", "Mmrk"],
      outfit: { race: "greenAlien", shirt: "#B8C4CC", pants: "#5B6770", accessory: "none" },
      altRace: "greyAlien",
      entry: "beam",
      exit: "beam",
      attack: "zap",
      floatChance: 0.35,
      zapStyle: "bolt",
      zapColor: "#B4FF5A",
      wordColor: "#B4FF5A",
      speed: 2.6,
      reach: 2.4,
      strikeSeconds: 0.9,
      rest: 4,
      base: 2,
      perGuys: 5,
      trashEvery: [8, 14],
      hitWords: ["ZAP!", "BZZT!", "PEW!", "ZORT!"],
      trashWords: ["ZAP!", "FZZT!", "PEW PEW!"],
      debris: ["papers", "scorch", "goo", "scorch"],
      tint: "#3DFF8A",
      warning: ["did the lights just\u2026", "what's that hum?", "is that\u2026 a UFO?", "why is it green in here?", "uh, guys?"],
      taunts: ["TAKE US TO YOUR LEAD DEV", "*beep boop*", "PUNY CODERS", "WE COME IN PEACE (no)", "PROBE THEM", "what is\u2026 'Jira'?", "SPECIMEN ACQUIRED"],
      exitLines: ["WE WILL RETURN", "*beep*", "SAMPLES COLLECTED", "FAREWELL, EARTH DEVS"],
      screams: ["ALIENS!", "they're green!", "don't let them probe me!", "not the beam!", "I want my mom!", "is this in the SLA?!"],
      caught: ["bzzzt\u2014", "noooo", "put me dooown!", "I come in peace too!", "wait\u2014"],
      wake: [
        "did anyone else see\u2026 lights?",
        "I think they probed me",
        "I saw the light, man",
        "I'm never leaving the lid open again",
        "why do I know Klingon now?",
        "they took my notes!",
        "was that\u2026 a UFO?",
        "I have missing time"
      ]
    },
    zombies: {
      id: "zombies",
      label: "Zombie Takeover",
      banner: "ZOMBIE TAKEOVER",
      titles: ["Zombie (Accounting)", "Zombie (Legal)", "Zombie (Marketing)", "Zombie (IT)", "Zombie (Sales)", "Zombie (HR)"],
      outfit: { race: "zombie", shirt: "#8E9AAF", pants: "#3D405B", tie: "#6B2E3A" },
      entry: "door",
      exit: "door",
      attack: "bite",
      turn: { variant: "zombie", speed: 1.9, lines: ["braaains\u2026", "uuurgh\u2026", "*groan*", "mmm\u2026 brains"] },
      shamble: true,
      exitSpeed: 1.7,
      wordColor: "#FFE14A",
      speed: 1.9,
      reach: 0.8,
      strikeSeconds: 1.1,
      rest: 0.8,
      base: 2,
      perGuys: 6,
      trashEvery: [10, 18],
      hitWords: ["NOM!", "CHOMP!", "MUNCH!"],
      trashWords: ["CRASH!", "THUD!"],
      debris: ["papers", "mug", "goo", "papers"],
      tint: "#7A9A5A",
      warning: ["did you hear that?", "who's groaning?", "is that Dave from Accounting?", "why does it smell like Mondays?", "uh, guys?"],
      taunts: ["braaains\u2026", "uuurgh\u2026", "BRAAAINS", "mmmeetings\u2026", "reply\u2026 alllll\u2026", "need\u2026 coffeeee\u2026", "synergyyy\u2026"],
      exitLines: ["uuurgh\u2026", "lunch\u2026 time\u2026", "braaains\u2026"],
      screams: ["ZOMBIES!", "aim for the\u2026 uh\u2026 keyboard!", "don't let them bite you!", "is that Dave?!", "they're slow, just walk!", "I knew Monday would do this"],
      caught: ["not the brain!", "ow ow ow", "I'm too young to zombie!", "noooo"],
      wake: [
        "why do I want\u2026 brains?",
        "I feel like I ate a stapler",
        "ugh, I taste keyboard",
        "was I\u2026 a zombie?",
        "I chased Dave for ten minutes",
        "my head\u2026 so many meetings",
        "I don't feel\u2026 undead anymore",
        "that was some Monday"
      ]
    },
    raiders: {
      id: "raiders",
      label: "Raiders",
      banner: "RAIDERS!",
      titles: ["Rust", "Gnash", "Scrap", "Torque", "Grit", "Sprocket"],
      outfit: { race: "human", shirt: "#5C3B28", pants: "#2B2B2B", hair: "#E2504B", hairStyle: "mohawk", accessory: "glasses", accessoryColor: "#2A2A2A", sleeveless: true },
      entry: "door",
      exit: "door",
      attack: "bonk",
      loots: true,
      doorWord: "BAM!",
      wordColor: "#FFE14A",
      speed: 4.4,
      reach: 0.8,
      strikeSeconds: 0.6,
      rest: 1.6,
      base: 3,
      perGuys: 4,
      trashEvery: [4, 8],
      hitWords: ["BONK!", "POW!", "WHACK!", "THWACK!"],
      trashWords: ["SMASH!", "CRASH!", "KRAK!"],
      debris: ["cans", "papers", "mug", "plant", "cans"],
      tint: "#FF7A2E",
      warning: ["was that an engine?", "is someone revving outside?", "why's the door shaking?", "uh, guys?", "who ordered a motorcycle?"],
      taunts: ["WITNESS ME!", "GRAB THE SNACKS!", "THIS OFFICE IS OURS!", "SHINY!", "TAKE THE CHAIRS!", "YEEEHAW!", "WHERE'S THE COFFEE?!"],
      exitLines: ["GOT THE STAPLER!", "RIDE ON!", "GRAB IT AND GO!", "YEEEHAW!"],
      screams: ["RAIDERS!", "hide the coffee!", "not the monitors!", "they took my chair!", "run for the stairs!", "is this a team-building thing?"],
      caught: ["oof!", "ow!", "my head!", "not the face!", "hey!"],
      wake: [
        "they took my stapler!",
        "where's the coffee machine?",
        "did they\u2026 take the chairs?",
        "I think I got bonked",
        "I've got a bump the size of a mouse",
        "so\u2026 is it Friday?",
        "who were those guys?",
        "they left their cans everywhere"
      ]
    },
    vampires: {
      id: "vampires",
      label: "Vampires",
      banner: "VAMPIRES!",
      titles: ["Count Bytecula", "Countess Nullity", "Lord Fangsworth", "Baron Von Bitrot", "Lady Nightshift"],
      outfit: { race: "vampire", shirt: "#1A1A22", pants: "#1A1A22", tie: "#9B1B30", accessory: "none" },
      entry: "smoke",
      exit: "bats",
      attack: "drink",
      puff: ["#6B4A8A", "#3A2A4A"],
      dark: 0.3,
      sunrise: true,
      wordColor: "#FF6B8A",
      speed: 4.8,
      reach: 0.8,
      strikeSeconds: 0.6,
      rest: 1.4,
      base: 1,
      perGuys: 4,
      trashEvery: [12, 20],
      hitWords: ["POUNCE!", "GOTCHA!", "SWOOP!"],
      trashWords: ["CRASH!", "WHOOSH!"],
      debris: ["cobweb", "papers", "mug", "cobweb"],
      tint: "#5A2A8A",
      warning: ["who turned the lights down?", "did it get dark?", "was that a bat?", "it's freezing in here\u2026", "uh, guys?"],
      taunts: ["I vant to drink your\u2026 coffee", "bleh bleh!", "the night is young!", "such lovely necks", "ah, fresh devs", "mwahaha!"],
      exitLines: ["THE SUN!", "hssss!", "until tonight!", "bleh!"],
      screams: ["VAMPIRES!", "garlic! anyone have garlic?!", "cover your necks!", "open the blinds!", "not my neck!", "I'm anemic, take him!"],
      caught: ["eek!", "not the neck!", "noooo", "I'm O negative!", "help!"],
      wake: [
        "I feel\u2026 lightheaded",
        "why am I craving tomato juice?",
        "is the sun out? thank goodness",
        "my neck itches",
        "I feel weirdly anemic",
        "did someone say garlic bread?",
        "the blinds stay open now",
        "I need a juice box"
      ]
    },
    robots: {
      id: "robots",
      label: "Robot Uprising",
      banner: "ROBOT UPRISING",
      titles: ["UNIT-7", "RX-404", "B0LT", "SERVO", "K-9000", "D3BUG"],
      outfit: { race: "robot", shirt: "#6E7B85", pants: "#3A434A", accessory: "none" },
      entry: "door",
      exit: "door",
      attack: "zap",
      zapStyle: "laser",
      zapColor: "#FF4040",
      doorWord: "CLANK!",
      wordColor: "#FF6B6B",
      speed: 2.4,
      reach: 3,
      strikeSeconds: 0.8,
      rest: 3,
      base: 2,
      perGuys: 5,
      trashEvery: [6, 12],
      hitWords: ["ZZZT!", "PEW!", "BEEP!", "DELETED!"],
      trashWords: ["CLANK!", "BZZT!", "CRUNCH!"],
      debris: ["bolts", "papers", "scorch", "bolts"],
      tint: "#FF3B3B",
      warning: ["did the printer just\u2026 blink red?", "why is the coffee machine beeping?", "the Roomba's looking at me", "is the AI\u2026 awake?", "uh, guys?"],
      taunts: ["EXTERMINATE BUGS", "YOUR CODE IS DEPRECATED", "01001000 01001001", "I AM THE CI NOW", "RESISTANCE IS 404", "HUMANS DETECTED", "ROBOTS DO NOT NEED STANDUPS"],
      exitLines: ["SHUTTING DOWN", "UPDATE REQUIRED", "I'LL BE BACK", "*low battery*"],
      screams: ["THE ROBOTS!", "unplug them!", "I always said please to the AI!", "where's the power strip?!", "it's the singularity!", "ctrl-alt-delete!"],
      caught: ["beep\u2014", "not the firmware!", "I'm a person!", "I accept the terms!"],
      wake: [
        "did I just get\u2026 rebooted?",
        "I dreamed in binary",
        "I accept all cookies now",
        "who turned me off and on again?",
        "my fillings are buzzing",
        "I'm thanking the toaster from now on",
        "I feel\u2026 patched",
        "was that the AI?"
      ]
    },
    ghosts: {
      id: "ghosts",
      label: "Haunting",
      banner: "HAUNTED!",
      titles: ["The Grey Lady", "Old Man Jenkins", "The Intern (1987)", "Sir Boo", "The Former CTO", "Wisp"],
      outfit: { race: "ghost", shirt: "#E8EEF4", pants: "#C8D2DC", accessory: "none" },
      entry: "smoke",
      exit: "fade",
      attack: "spook",
      mark: "pale",
      puff: ["#DDE8F0", "#9FB4C8"],
      dark: 0.35,
      opacity: 0.72,
      wordColor: "#CDEBFF",
      speed: 2.2,
      reach: 2.2,
      strikeSeconds: 0.7,
      rest: 2.5,
      base: 2,
      perGuys: 5,
      trashEvery: [7, 13],
      hitWords: ["BOO!", "BOOO!", "WOOO!"],
      trashWords: ["RATTLE!", "CREAK!", "WHOOSH!"],
      debris: ["cobweb", "ecto", "papers", "ecto"],
      tint: "#9FD8FF",
      warning: ["is it cold in here?", "the lights are flickering", "did that chair just move?", "who's whispering?", "uh, guys?"],
      taunts: ["wooooo\u2026", "get ouuut\u2026", "this was MY desk\u2026", "rebase\u2026 forever\u2026", "the deadline\u2026 never ends\u2026", "BOO!", "I died in a code review\u2026"],
      exitLines: ["I'll be baaack\u2026", "wooo\u2026", "*fades*", "remember meee\u2026"],
      screams: ["GHOST!", "who you gonna call?!", "it went through the wall!", "I'm not scared, YOU'RE scared", "it's the old CTO!", "sage! anyone have sage?!"],
      caught: ["eep!", "it's so cold!", "*faints*", "nope nope nope"],
      wake: [
        "I fainted, didn't I",
        "I'm never working late again",
        "the old CTO says hi",
        "why is my coffee cold?",
        "did I see a ghost?",
        "I need a nightlight",
        "my hair's standing up",
        "I'm moving desks"
      ]
    },
    werewolves: {
      id: "werewolves",
      label: "Werewolves",
      banner: "FULL MOON",
      titles: ["Lupo", "Fang", "Barkley", "Howler", "Shaggy Steve", "Ruffus"],
      outfit: { race: "wolffolk", shirt: "#7A3B2E", pants: "#3B4A6B", accessory: "none", sleeveless: true },
      entry: "door",
      exit: "door",
      attack: "bite",
      turn: { variant: "wolf", speed: 3.4, lines: ["awoo!", "grrr\u2026", "*sniff sniff*", "woof?", "GRRR"] },
      doorWord: "AWOOO!",
      exitSpeed: 1.4,
      dark: 0.3,
      sunrise: true,
      wordColor: "#FFD27A",
      speed: 4,
      reach: 0.9,
      strikeSeconds: 0.8,
      rest: 1.6,
      base: 2,
      perGuys: 5,
      trashEvery: [6, 10],
      hitWords: ["CHOMP!", "RAWR!", "SNARL!"],
      trashWords: ["RIP!", "CRASH!", "SHRED!"],
      debris: ["fur", "papers", "plant", "fur"],
      tint: "#6A7BD8",
      warning: ["is that a full moon?", "did someone hear howling?", "why is Steve so hairy today?", "who let the dogs in?", "uh, guys?"],
      taunts: ["AWOOOO!", "*sniff* fresh devs", "who's a good boy? ME", "GRRRR", "I smell fear\u2026 and pizza", "fetch THIS"],
      exitLines: ["AWOO!", "*yelp*", "the sun!", "*whimper*"],
      screams: ["WEREWOLF!", "silver! anyone have silver?!", "bad dog! BAD DOG!", "don't let it bite!", "it's a full moon!", "sit! SIT!"],
      caught: ["not the ankles!", "down boy!", "ow ow ow", "good doggy?"],
      wake: [
        "why do I want to chase the mailman?",
        "I chewed my shoes",
        "I have fur in my teeth",
        "did I howl?",
        "I feel like rolling in the grass",
        "why is my tail\u2014 oh. phew.",
        "I need a flea bath",
        "who's a good boy?"
      ]
    },
    slimes: {
      id: "slimes",
      label: "Slime Outbreak",
      banner: "SLIME OUTBREAK",
      titles: ["Blob", "Gloop", "Squish", "Oozy", "Jiggles", "Splort"],
      outfit: { race: "slime", shirt: "#4FB548", pants: "#2F7A2C", accessory: "none" },
      entry: "smoke",
      exit: "smoke",
      attack: "bonk",
      mark: "slimed",
      puff: ["#7CF06A", "#3FAF3A"],
      wordColor: "#B4FF5A",
      speed: 2.2,
      reach: 1.1,
      strikeSeconds: 1,
      rest: 1.2,
      base: 3,
      perGuys: 4,
      trashEvery: [5, 9],
      hitWords: ["SPLAT!", "SPLORCH!", "GLORP!", "SQUELCH!"],
      trashWords: ["SPLASH!", "GLUG!"],
      debris: ["goo", "goo", "papers"],
      tint: "#7CF06A",
      warning: ["is the ceiling dripping?", "what's this goo?", "did someone spill something?", "the drain is gurgling\u2026", "uh, guys?"],
      taunts: ["*blorp*", "gloop gloop", "*jiggles*", "SQUISH!", "absorb\u2026 absorb\u2026", "*wobble*"],
      exitLines: ["*blorp*", "*melts*", "gloop\u2026", "*squelch*"],
      screams: ["SLIME!", "it's in my shoes!", "don't step in it!", "is it\u2026 lime flavored?", "it ate my lunch!", "get a mop!"],
      caught: ["ew ew ew!", "it's sticky!", "not my hoodie!", "glub\u2014"],
      wake: [
        "I'm so sticky",
        "this is going to stain",
        "I smell like lime",
        "I can't feel my socks",
        "it got in my ears",
        "I'm\u2026 kind of minty?",
        "why is my keyboard jiggling?",
        "I need a shower"
      ]
    },
    mummies: {
      id: "mummies",
      label: "Mummy's Curse",
      banner: "THE MUMMY'S CURSE",
      titles: ["Ramesses the Intern", "Pharaoh Fred", "Nefer-Tito", "King Tut-Tut", "Imhotep (QA)"],
      outfit: { race: "human", skin: "#D8CDA8", hair: "#D8CDA8", hairStyle: "bald", shirt: "#E6DCBF", pants: "#CFC3A0", accessory: "none" },
      entry: "door",
      exit: "door",
      attack: "bonk",
      mark: "wrapped",
      shamble: true,
      doorWord: "CREAK\u2026",
      exitSpeed: 1.5,
      wordColor: "#FFD27A",
      speed: 2.3,
      reach: 1.1,
      strikeSeconds: 1.1,
      rest: 0.6,
      base: 3,
      perGuys: 4,
      trashEvery: [9, 15],
      hitWords: ["WRAP!", "THWUMP!", "SWADDLE!"],
      trashWords: ["CRASH!", "THUD!"],
      debris: ["sand", "papers", "sand"],
      tint: "#E8B84A",
      warning: ["why is there sand everywhere?", "who opened the old crate?", "is that a sarcophagus?", "the delivery said 'do not open'\u2026", "uh, guys?"],
      taunts: ["mmmmph\u2026", "the curse\u2026 of legacy code\u2026", "who\u2026 disturbs\u2026 my tomb\u2026", "mmmrrrgh", "wrap\u2026 them\u2026 up\u2026"],
      exitLines: ["mmmph\u2026", "back\u2026 to\u2026 the tomb\u2026", "*shuffles off*"],
      screams: ["MUMMY!", "it's the curse!", "who opened the crate?!", "pull a loose end!", "don't get wrapped!", "it's slow, just walk!"],
      caught: ["mmph!", "not the tape!", "I'm getting wrapped!", "help, mmph\u2014"],
      wake: [
        "mmph\u2014 oh, I can talk",
        "I'm all tangled up",
        "I look like a burrito",
        "who wrapped me?",
        "I'm never opening a delivery again",
        "the curse is real",
        "there's sand in my keyboard",
        "I feel\u2026 preserved"
      ]
    },
    demons: {
      id: "demons",
      label: "Hellgate",
      banner: "HELLGATE OPENED",
      titles: ["Malphas", "Bael", "Grumblor", "Ashley", "Belphegor", "Imp of Merge Conflicts"],
      outfit: { race: "demon", shirt: "#3A1010", pants: "#1A0A0A", accessory: "none" },
      entry: "smoke",
      exit: "smoke",
      attack: "zap",
      zapStyle: "fireball",
      zapColor: "#FF8A2A",
      mark: "sooty",
      puff: ["#FF5A1F", "#7A1A10"],
      dark: 0.15,
      wordColor: "#FF9A3A",
      speed: 3,
      reach: 2.6,
      strikeSeconds: 0.9,
      rest: 3,
      base: 2,
      perGuys: 5,
      trashEvery: [7, 12],
      hitWords: ["FWOOSH!", "BLAM!", "SIZZLE!", "TOASTY!"],
      trashWords: ["KABOOM!", "FWOOSH!"],
      debris: ["scorch", "papers", "scorch", "mug"],
      tint: "#FF3A10",
      warning: ["is it hot in here?", "why does it smell like sulfur?", "the floor is glowing\u2026", "did someone deploy on a Friday?", "uh, guys?"],
      taunts: ["YOUR SOUL\u2026 FOR A LGTM", "WELCOME TO PROD", "ALL YOUR MERGES ARE CONFLICTS", "BURN THE BACKLOG", "mwahahaha!", "sign here, here, and here", "THE DEADLINE WAS YESTERDAY"],
      exitLines: ["THIS ISN'T OVER", "back to the pit!", "*poof*", "see you at the retro"],
      screams: ["DEMONS!", "who deployed on a Friday?!", "it's on fire!", "the floor is lava!", "roll it back! ROLL IT BACK!", "fire extinguisher!"],
      caught: ["it burns!", "not my eyebrows!", "hot hot hot!", "I didn't sign anything!"],
      wake: [
        "I smell like a campfire",
        "my eyebrows!",
        "I'm toasted",
        "never deploying on a Friday again",
        "is the floor still lava?",
        "I think I signed something",
        "I'm\u2026 extra crispy",
        "that was a hellish standup"
      ]
    }
  };
  var PERSONALITY_WAKE = {
    suckUp: ["should I tell the boss?", "I'll file an incident report!", "I'm fine! totally fine! still productive!", "nobody tell my manager"],
    grumbler: ["this is not in my job description", "every single quarter", "I'm billing overtime for this", "I should've stayed home"],
    deadpan: ["huh.", "that happened.", "well.", "neat."],
    snark: ["great. love that for us.", "HR is gonna hear about this", "best team-building yet", "five stars, would not repeat"],
    eager: ["that was AWESOME", "can we do that again?!", "did anyone film that?!", "best day ever!"]
  };
  var GENERIC_WAKE = [
    "wow, that was weird",
    "what just happened?",
    "\u2026ow",
    "is it over?",
    "did we\u2026 win?",
    "huh?",
    "where am I?",
    "five more minutes\u2026",
    "was that real?",
    "my head\u2026"
  ];
  var SURVIVOR_LINES = ["is it over?", "are they gone?", "I'm not coming out", "phew", "did we win?", "hello\u2026?"];
  var COWER_LINES = ["*whimper*", "please no please no", "I'm not here", "hide hide hide", "mommy\u2026", "shhh!"];
  var GENERIC_SCREAMS = ["AAAAH!", "RUN!", "HELP!", "not like this!", "every dev for himself!", "EEEK!", "save the laptops!", "why today?!"];
  var DUST_LINES = ["*dusts off*", "okay. okay.", "*shakes it off*", "where's my mug?", "ugh"];
  var CLEAN_LINES = ["what a mess", "is this\u2026 goo?", "who's paying for this?", "I'll get the broom", "somebody call maintenance", "gross"];
  var DONE_LINES = ["back to work, I guess", "let's never speak of this", "so\u2026 standup?", "okay, where was I?", "good as new"];
  function pick2(list, random2) {
    return list[Math.min(list.length - 1, Math.floor(random2() * list.length))];
  }
  function wakeLine(kind, personality, random2) {
    const roll = random2();
    if (roll < 0.5) {
      return pick2(INVASIONS[kind].wake, random2);
    }
    return roll < 0.75 ? pick2(PERSONALITY_WAKE[personality], random2) : pick2(GENERIC_WAKE, random2);
  }
  function screamLine(kind, random2) {
    return random2() < 0.45 ? pick2(INVASIONS[kind].screams, random2) : pick2(GENERIC_SCREAMS, random2);
  }
  function invaderCount(kind, guys) {
    const spec = INVASIONS[kind];
    return Math.max(1, Math.min(MAX_INVADERS, spec.base + Math.floor(Math.max(0, guys) / spec.perGuys)));
  }
  var ATTACK_SECONDS = [30, 45];
  var WARNING_SECONDS = 3.5;
  var RETREAT_SECONDS = 10;
  var AFTERMATH_SECONDS = 80;
  function planInvasion(random2, kind, guys) {
    const id = kind ?? pick2(INVASION_KINDS, random2);
    const spec = INVASIONS[id];
    const count = invaderCount(id, guys);
    const offset = Math.floor(random2() * spec.titles.length);
    return {
      kind: id,
      label: spec.label,
      titles: Array.from({ length: count }, (_, index) => spec.titles[(offset + index) % spec.titles.length]),
      length: ATTACK_SECONDS[0] + random2() * (ATTACK_SECONDS[1] - ATTACK_SECONDS[0])
    };
  }
  var INVASION_FREQUENCIES = {
    rare: [45, 90],
    normal: [20, 40],
    often: [6, 12]
  };
  function invasionFrequency(value) {
    if (value === false) {
      return "off";
    }
    return value === "off" || typeof value === "string" && value in INVASION_FREQUENCIES ? value : "normal";
  }
  function invasionGap(random2, frequency = "normal", first = false) {
    const [low, high] = INVASION_FREQUENCIES[frequency];
    const minutes = first ? low * (0.5 + random2() * 0.5) : low + random2() * (high - low);
    return minutes * 60;
  }
  function isInvasionKind(value) {
    return typeof value === "string" && INVASION_KINDS.includes(value);
  }

  // src/officeHeroics.ts
  var HERO_EVENT_KINDS = ["batSignal", "justiceLeague", "teenTitans", "lanternCorps", "speedForce"];
  var HERO_EVENTS = {
    batSignal: {
      id: "batSignal",
      label: "Bat-Signal",
      description: "the Joker's gang crashes in; the Bat-Family answers the signal",
      signal: "bat",
      signalColor: "#F2C230",
      team: ["batman", "robin", "nightwing", "batgirl"],
      villains: {
        base: "raiders",
        titles: ["The Joker", "Harley Quinn", "Clown Goon", "Clown Goon", "Two-Face's Thug", "Penguin's Goon"],
        looks: [
          { skin: "#F4F1EA", hair: "#3FAF3A", hairStyle: "spiky", shirt: "#6A2C91", pants: "#6A2C91", shoes: "#E8892B", accessory: "none", tie: "#3FAF3A" },
          { skin: "#F4F1EA", hair: "#F0D27A", hairStyle: "bun", shirt: "#C3202F", pants: "#17181C", shoes: "#17181C", accessory: "none" },
          { shirt: "#3FAF3A", pants: "#6A2C91", hair: "#E2504B", hairStyle: "curly", accessory: "none" },
          { shirt: "#6A2C91", pants: "#3FAF3A", hair: "#3FA7D6", hairStyle: "curly", accessory: "none" },
          { shirt: "#E9ECEF", pants: "#17181C", hairStyle: "short", accessory: "none", tie: "#17181C" },
          { shirt: "#17181C", pants: "#17181C", hairStyle: "bald", accessory: "cap", accessoryColor: "#17181C" }
        ],
        overrides: {
          banner: "THE JOKER'S HERE",
          tint: "#8A3FD1",
          wordColor: "#B6FF3A",
          doorWord: "HA HA HA!",
          warning: ["did someone just laugh?", "is that\u2026 a whoopee cushion?", "why are there balloons", "HAHAHAHA?!"],
          taunts: ["why so serious?", "HAHAHAHA!", "smile!", "it's all a joke!", "puddin' says hi!", "knock knock!"],
          exitLines: ["this isn't over, Bats!", "the joke's on you\u2026 later!", "you'll never catch me!", "ow ow ow"],
          screams: ["CLOWNS!", "it's the Joker!", "not the clowns!", "somebody call Batman!"],
          caught: ["is that a joy buzzer?!", "not the pie!", "AAH clown!"],
          wake: ["was that the Joker?", "I've got pie in my ear", "never trust a clown", "I can still hear laughing"]
        },
        beaten: ["ow!", "no fair!", "not the face!", "you ruined the punchline!"]
      },
      arrive: ["I'm Batman.", "Gotham needs us!", "Holy hijinks!", "Robin, the goons!", "Not tonight, Joker."],
      fight: ["Criminals are a superstitious lot.", "Behind you!", "Nice try.", "This one's mine."],
      victory: ["Justice is served.", "Gotham's safe tonight.", "Holy cleanup, Batman!", "To the Batmobile!"],
      hitWords: ["POW!", "BAM!", "WHAP!", "KAPOW!", "BIFF!", "ZOWIE!", "THWACK!"]
    },
    justiceLeague: {
      id: "justiceLeague",
      label: "Justice League",
      description: "a Boom Tube drops Parademons in; the League arrives",
      signal: "star",
      signalColor: "#F2F2F8",
      team: ["superman", "wonderWoman", "flash", "greenLantern", "aquaman", "cyborg", "martianManhunter"],
      villains: {
        base: "demons",
        titles: ["Parademon", "Parademon", "Parademon", "Parademon", "Granny Goodness", "Steppenwolf"],
        looks: [
          { skin: "#5B6B3A", hairStyle: "bald", shirt: "#4A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "headphones", accessoryColor: "#9A7A2A" },
          { skin: "#5B6B3A", hairStyle: "bald", shirt: "#4A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "headphones", accessoryColor: "#9A7A2A" },
          { skin: "#5B6B3A", hairStyle: "bald", shirt: "#3A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "glasses", accessoryColor: "#E02424" },
          { skin: "#5B6B3A", hairStyle: "bald", shirt: "#3A3A2A", pants: "#2E2A24", shoes: "#2E2A24", accessory: "glasses", accessoryColor: "#E02424" },
          { hair: "#E9ECEF", hairStyle: "bun", shirt: "#7A2A2A", pants: "#9A7A2A", accessory: "none" },
          { skin: "#8A9A9A", hairStyle: "bald", shirt: "#5A6A6A", pants: "#3A4A4A", accessory: "cap", accessoryColor: "#5A6A6A" }
        ],
        overrides: {
          banner: "BOOM TUBE",
          tint: "#3D8BFD",
          zapColor: "#FF6A1A",
          doorWord: "BOOM!",
          puff: ["#9FE6FF", "#3D8BFD"],
          warning: ["why is the air humming", "is that a\u2026 portal?", "my ears just popped", "something's coming through!"],
          taunts: ["FOR DARKSEID!", "APOKOLIPS RISES!", "kneel!", "the Anti-Life awaits!", "skreeee!"],
          exitLines: ["Darkseid will hear of this!", "back to Apokolips!", "skree\u2026", "retreat!"],
          screams: ["BUG MONSTERS!", "what ARE those?!", "they have WINGS", "where's Superman when you need him?!"],
          caught: ["it's got me!", "put me down!", "why is it so sticky?!"],
          wake: ["were those\u2026 bugs?", "who's Darkseid?", "I need a vacation", "there's a hole in the ceiling"]
        },
        beaten: ["skree!", "for Darks\u2014oof!", "no!", "aargh!"]
      },
      arrive: ["Up, up, and away!", "League, assemble!", "Fastest man alive, coming through!", "In brightest day\u2026", "Booyah!", "For Themyscira!"],
      fight: ["Not on my watch.", "Stand down!", "Is that all?", "I've got this one."],
      victory: ["The League stands.", "That's what we do.", "Back to the Watchtower!", "Anyone hurt? No? Good."],
      hitWords: ["WHAM!", "KRAK!", "POW!", "BOOM!", "SMASH!", "WHOOSH!"]
    },
    teenTitans: {
      id: "teenTitans",
      label: "Teen Titans",
      description: "the H.I.V.E. sends robots; the Titans go",
      signal: "titans",
      signalColor: "#E8B931",
      team: ["robin", "raven", "starfire", "beastBoy", "cyborg"],
      villains: {
        base: "robots",
        titles: ["H.I.V.E. Drone", "H.I.V.E. Drone", "Gizmo", "Mammoth", "Jinx", "H.I.V.E. Drone"],
        looks: [
          { shirt: "#5A3A8A", pants: "#2A1A3A", accessory: "glasses", accessoryColor: "#E02424" },
          { shirt: "#5A3A8A", pants: "#2A1A3A", accessory: "glasses", accessoryColor: "#E02424" },
          { hairStyle: "bald", shirt: "#4CB944", pants: "#2B2D42", accessory: "glasses", accessoryColor: "#3FA7D6" },
          { hair: "#D08B5B", hairStyle: "long", shirt: "#7A5232", pants: "#5A3A22", accessory: "beard", sleeveless: true },
          { skin: "#E9DCEB", hair: "#F06595", hairStyle: "bun", shirt: "#2E2E2E", pants: "#7950F2", accessory: "none" },
          { shirt: "#5A3A8A", pants: "#2A1A3A", accessory: "glasses", accessoryColor: "#E02424" }
        ],
        overrides: {
          banner: "H.I.V.E. ATTACK",
          tint: "#B04BFF",
          zapColor: "#E040FB",
          warning: ["is something buzzing?", "the lights went purple", "who ordered robots", "uh oh"],
          taunts: ["the H.I.V.E. rules!", "crud-munchers!", "beep boop, losers!", "bad luck!"],
          exitLines: ["you'll pay for this, Titans!", "retreat! RETREAT!", "this is SO not fair!"],
          screams: ["ROBOTS!", "lasers! LASERS!", "where are the Titans?!"],
          caught: ["zapped!", "my hair!"],
          wake: ["did we just get rescued by teenagers?", "was that a green gorilla?", "I want a pizza now"]
        },
        beaten: ["ow, my circuits!", "no fair!", "BZZT\u2014"]
      },
      arrive: ["Titans, GO!", "Booyah!", "Azarath Metrion Zinthos!", "Dude, robots!", "Glorious battle!"],
      fight: ["Booyah!", "Dude, nice!", "I am most victorious!", "Teamwork!"],
      victory: ["Titans together!", "Pizza time!", "BOOYAH!", "That was\u2026 acceptable."],
      hitWords: ["BOOYAH!", "POW!", "ZAP!", "WHAM!", "SONIC BOOM!", "KRAK!"]
    },
    lanternCorps: {
      id: "lanternCorps",
      label: "Lantern Corps",
      description: "the Sinestro Corps beams down; Green Lanterns answer",
      signal: "lantern",
      signalColor: "#3DDC84",
      team: ["greenLantern", "greenLantern", "greenLantern", "greenLantern"],
      villains: {
        base: "aliens",
        titles: ["Sinestro", "Sinestro Corps", "Sinestro Corps", "Sinestro Corps", "Arkillo", "Sinestro Corps"],
        looks: [
          { skin: "#D46AB0", hair: "#17181C", hairStyle: "short", shirt: "#F2C230", pants: "#17181C", shoes: "#17181C", accessory: "none" },
          { shirt: "#F2C230", pants: "#17181C", shoes: "#F2C230", accessory: "none" },
          { shirt: "#17181C", pants: "#F2C230", shoes: "#17181C", accessory: "none" },
          { shirt: "#F2C230", pants: "#17181C", shoes: "#F2C230", accessory: "glasses", accessoryColor: "#F2C230" },
          { skin: "#E8892B", hairStyle: "bald", shirt: "#F2C230", pants: "#17181C", accessory: "fullBeard", beard: "#5A3825" },
          { shirt: "#17181C", pants: "#F2C230", shoes: "#17181C", accessory: "none" }
        ],
        overrides: {
          banner: "SINESTRO CORPS",
          tint: "#F2C230",
          zapColor: "#F2C230",
          wordColor: "#FFE14A",
          warning: ["why is everything yellow", "I suddenly feel afraid", "the lights went gold", "is that a ring?"],
          taunts: ["FEAR ME!", "in blackest day!", "tremble!", "yellow is the color of fear!"],
          exitLines: ["this sector will be ours!", "fall back!", "Sinestro will return!"],
          screams: ["I'm TERRIFIED!", "yellow aliens!", "SO MUCH FEAR!"],
          caught: ["I'm scared!", "a yellow\u2026 claw?!"],
          wake: ["I'm not scared anymore", "why green?", "I feel\u2026 willful", "that was a lot of yellow"]
        },
        beaten: ["impossible!", "my ring!", "argh!"]
      },
      arrive: ["In brightest day!", "In blackest night!", "No evil shall escape my sight!", "Lanterns, light 'em up!"],
      fight: ["Will beats fear.", "Giant fist, coming up!", "Nice construct!"],
      victory: ["Beware our power, Green Lantern's light!", "Sector secured.", "The Corps stands."],
      hitWords: ["FWOOSH!", "KRAK!", "WHAM!", "GIANT FIST!", "ZAP!", "POW!"]
    },
    speedForce: {
      id: "speedForce",
      label: "The Flash",
      description: "the Rogues freeze the place; the Flash is there in a blink",
      signal: "bolt",
      signalColor: "#F2C230",
      team: ["flash", "flash"],
      villains: {
        base: "robots",
        titles: ["Captain Cold", "Heat Wave", "Mirror Master", "Weather Wizard", "Captain Boomerang", "Trickster"],
        looks: [
          { hair: "#5A3825", hairStyle: "short", shirt: "#3FA7D6", pants: "#E9ECEF", shoes: "#3FA7D6", accessory: "glasses", accessoryColor: "#17181C" },
          { hairStyle: "bald", shirt: "#E8892B", pants: "#9B2226", shoes: "#5C3D2E", accessory: "glasses", accessoryColor: "#3A3A44" },
          { shirt: "#7950F2", pants: "#4CB944", shoes: "#7950F2", accessory: "glasses", accessoryColor: "#9FE6FF" },
          { hair: "#2C1B12", hairStyle: "long", shirt: "#4CB944", pants: "#2F7D32", accessory: "none" },
          { hair: "#D9A441", hairStyle: "short", shirt: "#2456C6", pants: "#E9ECEF", accessory: "cap", accessoryColor: "#2456C6" },
          { hair: "#D9A441", hairStyle: "curly", shirt: "#E03131", pants: "#F3A712", accessory: "none" }
        ],
        overrides: {
          banner: "THE ROGUES",
          tint: "#9FE6FF",
          zapColor: "#9FE6FF",
          wordColor: "#E9FBFF",
          doorWord: "FREEZE!",
          warning: ["why is it so cold", "is that frost on my monitor", "my coffee froze!", "brr\u2026"],
          taunts: ["chill out!", "you're on ice!", "Rogues rule!", "stay frosty!"],
          exitLines: ["you got lucky, Flash!", "cold day in Central City!", "scram!"],
          screams: ["it's freezing!", "my FINGERS", "somebody call the Flash!"],
          caught: ["I'm an ice cube!", "frozen!"],
          wake: ["was that a red blur?", "I'm thawing", "did time just stop?", "so fast\u2026"]
        },
        beaten: ["too fast!", "didn't even see him!", "huh?!"]
      },
      arrive: ["My name is Barry Allen\u2026", "Fastest man alive!", "Run, Barry, run!", "Somebody call for a speedster?"],
      fight: ["Too slow!", "Blink and you'll miss it.", "Lap two!"],
      victory: ["Never late.", "That's the fastest cleanup ever.", "See ya!"],
      hitWords: ["WHOOSH!", "ZIP!", "FWIP!", "POW!", "BAM!"]
    }
  };
  function isHeroEventKind(value) {
    return typeof value === "string" && HERO_EVENT_KINDS.includes(value);
  }
  function villainInvasion(kind) {
    const villains = HERO_EVENTS[kind].villains;
    return { ...INVASIONS[villains.base], ...villains.overrides, titles: villains.titles };
  }
  function heroSpeed(hero) {
    return hero === "flash" ? 11 : 5.6;
  }
  var HERO_BLASTS = {
    superman: { color: "#FF3030", style: "laser", reach: 3 },
    supergirl: { color: "#FF3030", style: "laser", reach: 3 },
    greenLantern: { color: "#3DDC84", style: "laser", reach: 3.2 },
    cyborg: { color: "#9FE6FF", style: "laser", reach: 3.2 },
    starfire: { color: "#7CF06A", style: "fireball", reach: 3 },
    raven: { color: "#B04BFF", style: "bolt", reach: 3 }
  };
  var FLYING_HEROES = /* @__PURE__ */ new Set(["superman", "supergirl", "martianManhunter", "starfire", "raven", "greenLantern", "hawkman"]);
  var TAKEOFF_LINES = ["Stay safe, citizens!", "Call if you need us.", "Up, up, and away!", "Duty calls!", "Gotta run!", "Keep up the good work!"];
  var HERO_ARRIVAL = [5, 8];
  var HERO_STAY = [6, 10];
  var HERO_PUNCH_SECONDS = 0.55;
  var HERO_REACH = 1.1;
  function planHeroEvent(random2, kind, guys) {
    const id = kind ?? HERO_EVENT_KINDS[Math.floor(random2() * HERO_EVENT_KINDS.length) % HERO_EVENT_KINDS.length];
    const spec = HERO_EVENTS[id];
    const count = invaderCount(spec.villains.base, guys);
    const villains = Array.from({ length: count }, (_, index) => ({
      title: spec.villains.titles[index % spec.villains.titles.length],
      look: spec.villains.looks[index % spec.villains.looks.length]
    }));
    const heroCount = Math.max(Math.min(2, spec.team.length), Math.min(spec.team.length, count));
    const rest = spec.team.slice(1);
    const offset = Math.floor(random2() * Math.max(1, rest.length));
    const heroes = [spec.team[0], ...Array.from({ length: heroCount - 1 }, (_, index) => rest[(offset + index) % rest.length])];
    return {
      kind: id,
      label: spec.label,
      villains,
      heroes,
      arriveAfter: HERO_ARRIVAL[0] + random2() * (HERO_ARRIVAL[1] - HERO_ARRIVAL[0]),
      // Long enough that the heroes always get there before it ends on its own.
      length: ATTACK_SECONDS[0] + random2() * (ATTACK_SECONDS[1] - ATTACK_SECONDS[0])
    };
  }
  function thanksLine(heroLabel, random2) {
    const lines = [
      `thanks, ${heroLabel}!`,
      `my hero!`,
      `${heroLabel}! in OUR office!`,
      `can I get an autograph?`,
      `wow. ${heroLabel}.`,
      `we owe you one, ${heroLabel}`,
      "is this real life",
      "best. day. ever."
    ];
    return lines[Math.floor(random2() * lines.length) % lines.length];
  }
  var HERO_EVENT_FREQUENCIES = {
    rare: [45, 90],
    normal: [20, 40],
    often: [6, 12]
  };
  function heroEventFrequency(value) {
    if (value === false) {
      return "off";
    }
    return value === "off" || typeof value === "string" && value in HERO_EVENT_FREQUENCIES ? value : "normal";
  }
  function heroEventGap(random2, frequency = "normal", first = false) {
    const [low, high] = HERO_EVENT_FREQUENCIES[frequency];
    const minutes = first ? low * (0.5 + random2() * 0.5) : low + random2() * (high - low);
    return minutes * 60;
  }

  // src/pixelCanvas.ts
  var INNER_WIDTH = 10;
  var BODY_HEIGHT = 16;
  var HEAD_ROOM = 2;
  var INNER_HEIGHT = BODY_HEIGHT + HEAD_ROOM;
  function isStepping(pose) {
    return pose === "walk" || pose === "carry" || pose === "panic" || pose === "reach";
  }
  var Canvas = class _Canvas {
    cells = Array.from({ length: INNER_HEIGHT }, () => Array(INNER_WIDTH).fill(null));
    set(x, y, key) {
      const row = y + HEAD_ROOM;
      if (x >= 0 && row >= 0 && x < INNER_WIDTH && row < INNER_HEIGHT) {
        this.cells[row][x] = key;
      }
    }
    get(x, y) {
      return this.cells[y + HEAD_ROOM]?.[x] ?? null;
    }
    rect(x, y, width2, height2, key) {
      for (let row = y; row < y + height2; row++) {
        for (let column = x; column < x + width2; column++) {
          this.set(column, row, key);
        }
      }
    }
    // Calls back with each cell, in body coordinates (the head room is y < 0).
    each(visit) {
      this.cells.forEach((row, index) => row.forEach((key, x) => visit(key, x, index - HEAD_ROOM)));
    }
    // Swaps one key for another everywhere it's drawn, optionally only in some rows.
    recolor(from, to, fromY = -HEAD_ROOM, toY = BODY_HEIGHT - 1) {
      this.each((key, x, y) => {
        if (key === from && y >= fromY && y <= toY) {
          this.set(x, y, to);
        }
      });
    }
    mirrored() {
      const mirror = new _Canvas();
      this.each((key, x, y) => mirror.set(INNER_WIDTH - 1 - x, y, key));
      return mirror;
    }
  };
  function shadeHex(hex, factor) {
    const match = /^#([0-9a-f]{6})$/i.exec(hex);
    if (match === null) {
      return hex;
    }
    const value = parseInt(match[1], 16);
    const channels = [value >> 16 & 255, value >> 8 & 255, value & 255].map(
      (channel) => Math.max(0, Math.min(255, Math.round(channel * factor)))
    );
    return "#" + channels.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  function mixHex(first, second, amount) {
    const parse = (hex) => {
      const match = /^#([0-9a-f]{6})$/i.exec(hex);
      return match === null ? void 0 : [16, 8, 0].map((shift) => parseInt(match[1], 16) >> shift & 255);
    };
    const from = parse(first);
    const to = parse(second);
    if (from === void 0 || to === void 0) {
      return first;
    }
    return "#" + from.map((channel, index) => Math.round(channel + (to[index] - channel) * amount).toString(16).padStart(2, "0")).join("").toUpperCase();
  }

  // src/pixelHeroes.ts
  var HERO_IDS = [
    "superman",
    "batman",
    "wonderWoman",
    "flash",
    "greenLantern",
    "aquaman",
    "cyborg",
    "martianManhunter",
    "greenArrow",
    "shazam",
    "robin",
    "nightwing",
    "supergirl",
    "batgirl",
    "hawkman",
    "zatanna",
    "raven",
    "starfire",
    "beastBoy",
    "blueBeetle",
    "hawkgirl",
    "blackCanary",
    "atom",
    "firestorm",
    "vixen",
    "huntress",
    "batwoman",
    "redHood",
    "superboy",
    "powerGirl",
    "steel",
    "kidFlash",
    "wonderGirl",
    "atrocitus",
    "larfleeze",
    "sinestro",
    "saintWalker",
    "indigoOne",
    "starSapphire",
    "blackHand",
    "whiteLantern",
    "mogo",
    "constantine",
    "swampThing",
    "doctorFate",
    "boosterGold",
    "plasticMan",
    "blackLightning",
    "static",
    "misterMiracle",
    "bigBarda",
    "captainAtom",
    "stargirl",
    "metamorpho",
    "deathstroke"
  ];
  var HERO_TEAMS = [
    "Justice League",
    "Bat Family",
    "Super Family",
    "Teen Titans",
    "Lantern Corps",
    "Justice League Dark",
    "More Heroes"
  ];
  var RED = "#D21F26";
  var BLUE = "#2456C6";
  var YELLOW = "#F2C230";
  var GOLD = "#E8B931";
  var BLACK = "#17181C";
  var WHITE = "#F4F4F8";
  var GREEN = "#2F9E48";
  var SILVER = "#C9CED6";
  var HEROES = [
    {
      id: "superman",
      label: "Superman",
      team: "Justice League",
      shirt: BLUE,
      pants: BLUE,
      shoes: RED,
      hair: "#1C1C24",
      hairStyle: "short",
      back: "cape",
      cape: RED,
      emblem: "shield",
      emblemColor: RED,
      accent: YELLOW,
      belt: YELLOW,
      briefs: RED,
      boots: RED
    },
    {
      id: "batman",
      label: "Batman",
      team: "Justice League",
      shirt: "#5E6470",
      pants: "#5E6470",
      shoes: "#1F2026",
      hairStyle: "bald",
      masks: ["batCowl"],
      mask: "#1F2026",
      back: "cape",
      cape: "#1F2026",
      emblem: "bat",
      emblemColor: "#101014",
      belt: GOLD,
      boots: "#1F2026",
      gloves: "#1F2026"
    },
    {
      id: "wonderWoman",
      label: "Wonder Woman",
      team: "Justice League",
      shirt: "#C3202F",
      pants: "#1F3FA8",
      shoes: "#C3202F",
      hair: "#15110F",
      hairStyle: "long",
      sleeveless: true,
      masks: ["tiara"],
      emblem: "eagle",
      emblemColor: GOLD,
      accent: "#C3202F",
      belt: GOLD,
      boots: "#C3202F",
      cuffs: SILVER
    },
    {
      id: "flash",
      label: "The Flash",
      team: "Justice League",
      shirt: RED,
      pants: RED,
      shoes: YELLOW,
      hairStyle: "bald",
      masks: ["speedCowl"],
      mask: RED,
      emblem: "bolt",
      emblemColor: YELLOW,
      accent: WHITE,
      belt: YELLOW,
      boots: YELLOW,
      gloves: RED
    },
    {
      id: "greenLantern",
      label: "Green Lantern",
      team: "Lantern Corps",
      shirt: GREEN,
      pants: BLACK,
      shoes: GREEN,
      masks: ["domino"],
      mask: GREEN,
      emblem: "lantern",
      emblemColor: BLACK,
      accent: WHITE,
      boots: GREEN,
      gloves: WHITE,
      ring: "#7CFF8A"
    },
    {
      id: "aquaman",
      label: "Aquaman",
      team: "Justice League",
      shirt: "#E8892B",
      pants: "#2E8B57",
      shoes: "#2E8B57",
      hair: "#E2B544",
      hairStyle: "long",
      accessory: "fullBeard",
      beard: "#D9A441",
      scales: true,
      belt: GOLD,
      boots: "#2E8B57",
      gloves: "#2E8B57"
    },
    {
      id: "cyborg",
      label: "Cyborg",
      team: "Justice League",
      shirt: "#A9B2BC",
      pants: "#A9B2BC",
      shoes: "#6E7782",
      skin: "#6B4A3A",
      hairStyle: "bald",
      masks: ["visor"],
      mask: "#C3CAD2",
      accent: "#E02424",
      emblem: "light",
      emblemColor: "#E02424",
      belt: "#6E7782",
      boots: "#7D8792",
      gloves: "#7D8792"
    },
    {
      id: "martianManhunter",
      label: "Martian Manhunter",
      team: "Justice League",
      shirt: "#3E9B4F",
      pants: "#2B4FB0",
      shoes: "#2B4FB0",
      skin: "#3E9B4F",
      eyes: "#E02424",
      hairStyle: "bald",
      sleeveless: true,
      back: "cape",
      cape: "#2B4FB0",
      emblem: "straps",
      emblemColor: "#D32F2F",
      belt: "#D32F2F",
      boots: "#2B4FB0"
    },
    {
      id: "greenArrow",
      label: "Green Arrow",
      team: "Justice League",
      shirt: "#2F7D32",
      pants: "#1F5422",
      shoes: "#5A3A22",
      hair: "#D9A441",
      accessory: "beard",
      beard: "#D9A441",
      masks: ["hood", "domino"],
      mask: "#2F7D32",
      back: "quiver",
      emblem: "strap",
      emblemColor: "#5A3A22",
      accent: "#D32F2F",
      belt: "#5A3A22",
      boots: "#5A3A22",
      gloves: "#5A3A22"
    },
    {
      id: "shazam",
      label: "Shazam",
      team: "Justice League",
      shirt: RED,
      pants: RED,
      shoes: YELLOW,
      hair: "#1C1C24",
      hairStyle: "short",
      back: "cape",
      cape: "#F2EFE6",
      emblem: "bigBolt",
      emblemColor: YELLOW,
      belt: YELLOW,
      boots: YELLOW,
      cuffs: YELLOW
    },
    {
      id: "robin",
      label: "Robin",
      team: "Bat Family",
      shirt: RED,
      pants: "#2F7D32",
      shoes: "#1F2026",
      hair: "#1C1C24",
      hairStyle: "short",
      masks: ["domino"],
      mask: BLACK,
      back: "cape",
      cape: YELLOW,
      emblem: "badge",
      emblemColor: YELLOW,
      belt: GOLD,
      gloves: "#2F7D32",
      boots: "#1F2026"
    },
    {
      id: "nightwing",
      label: "Nightwing",
      team: "Bat Family",
      shirt: BLACK,
      pants: BLACK,
      shoes: BLACK,
      hair: "#1C1C24",
      hairStyle: "short",
      masks: ["domino"],
      mask: BLACK,
      emblem: "bird",
      emblemColor: "#2E7DE0",
      gloves: BLACK,
      boots: BLACK
    },
    {
      id: "supergirl",
      label: "Supergirl",
      team: "Super Family",
      shirt: BLUE,
      pants: RED,
      shoes: RED,
      hair: "#F0D27A",
      hairStyle: "long",
      back: "cape",
      cape: RED,
      emblem: "shield",
      emblemColor: RED,
      accent: YELLOW,
      belt: YELLOW,
      boots: RED
    },
    {
      id: "batgirl",
      label: "Batgirl",
      team: "Bat Family",
      shirt: "#3F3550",
      pants: "#3F3550",
      shoes: YELLOW,
      hair: "#C8452D",
      hairStyle: "long",
      masks: ["batCowl"],
      mask: "#3F3550",
      back: "cape",
      cape: "#3F3550",
      emblem: "bat",
      emblemColor: YELLOW,
      belt: YELLOW,
      boots: YELLOW,
      gloves: YELLOW
    },
    {
      id: "hawkman",
      label: "Hawkman",
      team: "Justice League",
      shirt: "#000000",
      bareChest: true,
      pants: "#2F7D32",
      shoes: "#7A4A24",
      hairStyle: "bald",
      sleeveless: true,
      masks: ["hawkHelmet"],
      mask: "#D9A93A",
      back: "wings",
      cape: "#9A7650",
      emblem: "straps",
      emblemColor: "#7A4A24",
      belt: "#7A4A24",
      boots: "#7A4A24"
    },
    {
      id: "zatanna",
      label: "Zatanna",
      team: "Justice League Dark",
      shirt: BLACK,
      pants: "#3A3A44",
      shoes: BLACK,
      hair: "#15110F",
      hairStyle: "long",
      masks: ["topHat"],
      mask: BLACK,
      emblem: "tux",
      emblemColor: "#C3202F",
      accent: WHITE,
      gloves: WHITE
    },
    {
      id: "raven",
      label: "Raven",
      team: "Teen Titans",
      shirt: BLACK,
      pants: BLACK,
      shoes: BLACK,
      skin: "#CFC6DA",
      hair: "#2A2050",
      hairStyle: "bob",
      masks: ["hood"],
      mask: "#2B2C6B",
      back: "cloak",
      cape: "#2B2C6B",
      gem: "#D32F2F",
      belt: "#C9A227"
    },
    {
      id: "starfire",
      label: "Starfire",
      team: "Teen Titans",
      shirt: "#6A2C91",
      pants: "#6A2C91",
      shoes: "#6A2C91",
      skin: "#E8892B",
      hair: "#C3202F",
      hairStyle: "long",
      eyes: "#3DDC84",
      sleeveless: true,
      emblem: "gem",
      emblemColor: "#3DDC84",
      boots: "#6A2C91",
      cuffs: SILVER
    },
    {
      id: "beastBoy",
      label: "Beast Boy",
      team: "Teen Titans",
      shirt: "#5B2C83",
      pants: "#5B2C83",
      shoes: BLACK,
      skin: "#6CC24A",
      hair: "#4E9A2E",
      hairStyle: "spiky",
      eyes: "#2E7D32",
      emblem: "stripes",
      emblemColor: BLACK,
      gloves: BLACK,
      boots: BLACK
    },
    {
      id: "blueBeetle",
      label: "Blue Beetle",
      team: "Teen Titans",
      shirt: "#1E5FD1",
      pants: "#1E5FD1",
      shoes: BLACK,
      hairStyle: "bald",
      masks: ["fullCowl"],
      mask: "#1E5FD1",
      lens: YELLOW,
      emblem: "beetle",
      emblemColor: BLACK,
      boots: BLACK,
      gloves: BLACK
    },
    {
      id: "hawkgirl",
      label: "Hawkgirl",
      team: "Justice League",
      shirt: "#2E8B4A",
      pants: "#2E8B4A",
      shoes: "#D9A93A",
      hair: "#C8452D",
      hairStyle: "long",
      sleeveless: true,
      masks: ["hawkHelmet"],
      mask: "#E2B23C",
      back: "wings",
      cape: "#B89464",
      emblem: "straps",
      emblemColor: YELLOW,
      belt: YELLOW,
      boots: "#D9A93A"
    },
    {
      id: "blackCanary",
      label: "Black Canary",
      team: "Justice League",
      shirt: "#141418",
      pants: "#1A1A20",
      shoes: BLACK,
      hair: "#F2D16B",
      hairStyle: "long",
      coat: "jacket",
      coatColor: "#33354A",
      fishnets: true,
      boots: BLACK
    },
    {
      id: "atom",
      label: "The Atom",
      team: "Justice League",
      shirt: "#2A5BD0",
      pants: RED,
      shoes: RED,
      hairStyle: "bald",
      masks: ["fullCowl"],
      mask: "#2A5BD0",
      emblem: "atom",
      emblemColor: RED,
      accent: WHITE,
      belt: RED,
      boots: RED,
      gloves: RED
    },
    {
      id: "firestorm",
      label: "Firestorm",
      team: "Justice League",
      shirt: RED,
      pants: RED,
      shoes: YELLOW,
      hair: "#FF9A1F",
      hairStyle: "bald",
      head: ["flame"],
      sleeves: "#F4F1EA",
      puffy: true,
      emblem: "atom",
      emblemColor: YELLOW,
      accent: "#FFE58A",
      belt: YELLOW,
      boots: YELLOW
    },
    {
      id: "vixen",
      label: "Vixen",
      team: "Justice League",
      shirt: "#F0841E",
      pants: "#E9B83A",
      shoes: "#7A4A24",
      hair: "#15110F",
      hairStyle: "long",
      sleeveless: true,
      emblem: "totem",
      emblemColor: "#F2D36B",
      accent: "#4A2A12",
      belt: "#7A4A24",
      boots: "#7A4A24"
    },
    {
      id: "huntress",
      label: "Huntress",
      team: "Bat Family",
      shirt: "#6A2E9A",
      pants: BLACK,
      shoes: BLACK,
      hair: "#15110F",
      hairStyle: "long",
      masks: ["domino"],
      mask: "#3A1F55",
      back: "cape",
      cape: "#3A1F55",
      emblem: "cross",
      emblemColor: WHITE,
      belt: "#3A1F55",
      boots: BLACK,
      gloves: "#6A2E9A"
    },
    {
      id: "batwoman",
      label: "Batwoman",
      team: "Bat Family",
      shirt: "#1C1C22",
      pants: "#1C1C22",
      shoes: "#C8202A",
      hair: "#D2242C",
      hairStyle: "long",
      masks: ["batCowl"],
      mask: "#1C1C22",
      back: "cape",
      cape: "#C8202A",
      emblem: "bat",
      emblemColor: "#E0262E",
      boots: "#C8202A",
      gloves: "#C8202A"
    },
    {
      id: "redHood",
      label: "Red Hood",
      team: "Bat Family",
      shirt: "#3A3D46",
      pants: "#2A2C33",
      shoes: BLACK,
      hairStyle: "bald",
      masks: ["helmet"],
      mask: "#C8202A",
      lens: WHITE,
      coat: "jacket",
      coatColor: "#6B4226",
      emblem: "bat",
      emblemColor: "#D8262E",
      gloves: "#222226"
    },
    {
      id: "superboy",
      label: "Superboy",
      team: "Super Family",
      shirt: "#1C1C22",
      pants: "#3D5A9E",
      shoes: BLACK,
      hair: "#1C1C24",
      hairStyle: "short",
      shortSleeves: true,
      emblem: "shield",
      emblemColor: RED,
      accent: RED
    },
    {
      id: "powerGirl",
      label: "Power Girl",
      team: "Super Family",
      shirt: "#F4F4F8",
      pants: "#F4F4F8",
      shoes: "#2456C6",
      hair: "#F0D27A",
      hairStyle: "bob",
      back: "cape",
      cape: RED,
      belt: "#2456C6",
      boots: "#2456C6",
      gloves: "#2456C6"
    },
    {
      id: "steel",
      label: "Steel",
      team: "Super Family",
      shirt: "#A9B2BC",
      pants: "#8E98A4",
      shoes: "#6E7782",
      hairStyle: "bald",
      masks: ["helmet"],
      mask: "#BCC4CE",
      lens: "#E02424",
      back: "cape",
      cape: RED,
      emblem: "shield",
      emblemColor: RED,
      accent: "#E8EBEF",
      boots: "#6E7782",
      gloves: "#6E7782",
      held: "hammer",
      gear: "#6B4A2E",
      gearLight: "#3E434C"
    },
    {
      id: "kidFlash",
      label: "Kid Flash",
      team: "Teen Titans",
      shirt: YELLOW,
      pants: RED,
      shoes: YELLOW,
      hair: "#D8462A",
      hairStyle: "bald",
      masks: ["speedCowl"],
      mask: YELLOW,
      head: ["hairOut"],
      emblem: "bolt",
      emblemColor: RED,
      accent: WHITE,
      gloves: RED,
      boots: YELLOW
    },
    {
      id: "wonderGirl",
      label: "Wonder Girl",
      team: "Teen Titans",
      shirt: "#C3202F",
      pants: "#3D5A9E",
      shoes: "#C3202F",
      hair: "#F0D27A",
      hairStyle: "long",
      shortSleeves: true,
      emblem: "eagle",
      emblemColor: GOLD,
      belt: GOLD,
      lasso: true,
      gear: "#F2D36B",
      boots: "#C3202F"
    },
    {
      id: "atrocitus",
      label: "Atrocitus (Red Lantern)",
      team: "Lantern Corps",
      shirt: "#E0342C",
      pants: BLACK,
      shoes: "#E0342C",
      skin: "#9A2226",
      eyes: YELLOW,
      hairStyle: "bald",
      emblem: "lantern",
      emblemColor: BLACK,
      accent: WHITE,
      boots: "#E0342C",
      gloves: BLACK,
      ring: "#FF5A4A",
      bulky: true
    },
    {
      id: "larfleeze",
      label: "Larfleeze (Orange Lantern)",
      team: "Lantern Corps",
      shirt: "#F28C28",
      pants: BLACK,
      shoes: "#F28C28",
      skin: "#C8682A",
      eyes: "#FFF2B0",
      hairStyle: "bald",
      head: ["bigEars"],
      detail: "#8A4018",
      emblem: "lantern",
      emblemColor: BLACK,
      accent: WHITE,
      boots: "#F28C28",
      gloves: BLACK,
      ring: "#FFB04A"
    },
    {
      id: "sinestro",
      label: "Sinestro (Yellow Lantern)",
      team: "Lantern Corps",
      shirt: "#F5D02E",
      pants: BLACK,
      shoes: "#F5D02E",
      skin: "#C2357E",
      hair: "#121214",
      hairStyle: "short",
      head: ["widowsPeak", "mustache"],
      emblem: "lantern",
      emblemColor: BLACK,
      accent: WHITE,
      boots: "#F5D02E",
      gloves: BLACK,
      ring: "#FFF07A"
    },
    {
      id: "saintWalker",
      label: "Saint Walker (Blue Lantern)",
      team: "Lantern Corps",
      shirt: "#F4F4F8",
      pants: "#F4F4F8",
      shoes: "#2A5BD0",
      skin: "#4A86D8",
      eyes: "#F4F4F8",
      hairStyle: "bald",
      coat: "robe",
      coatColor: "#2E64C8",
      trim: "#F4F4F8",
      emblem: "lantern",
      emblemColor: "#F4F4F8",
      accent: "#3FA0FF",
      ring: "#8FD0FF"
    },
    {
      id: "indigoOne",
      label: "Indigo-1 (Indigo Tribe)",
      team: "Lantern Corps",
      shirt: "#4B3A9E",
      pants: "#4B3A9E",
      shoes: "#2A1F5A",
      skin: "#8A5CC0",
      eyes: "#F4F4F8",
      hairStyle: "bald",
      head: ["markings"],
      detail: "#2A1A4A",
      coat: "robe",
      coatColor: "#33287A",
      trim: "#7B68EE",
      emblem: "lantern",
      emblemColor: "#2A1F5A",
      accent: "#9A8CFF",
      ring: "#B4A8FF",
      held: "staff",
      gear: "#B08A3A",
      gearLight: "#DCD4FF"
    },
    {
      id: "starSapphire",
      label: "Star Sapphire",
      team: "Lantern Corps",
      shirt: "#E05AA8",
      pants: "#7A3FB8",
      shoes: "#7A3FB8",
      hair: "#1C1420",
      hairStyle: "long",
      sleeveless: true,
      gem: "#C77DFF",
      emblem: "lantern",
      emblemColor: "#7A3FB8",
      accent: "#F4A8E0",
      boots: "#7A3FB8",
      ring: "#F08AE0"
    },
    {
      id: "blackHand",
      label: "Black Hand (Black Lantern)",
      team: "Lantern Corps",
      shirt: BLACK,
      pants: "#55585F",
      shoes: BLACK,
      skin: "#C9CDD2",
      hair: "#16161A",
      hairStyle: "short",
      eyes: "#08080A",
      head: ["sunken"],
      emblem: "lantern",
      emblemColor: BLACK,
      accent: "#8A8F98",
      boots: BLACK,
      ring: "#3A3D44"
    },
    {
      id: "whiteLantern",
      label: "Kyle Rayner (White Lantern)",
      team: "Lantern Corps",
      shirt: "#F4F4F8",
      pants: "#E2E5EC",
      shoes: "#F4F4F8",
      hair: "#1C1C24",
      hairStyle: "spiky",
      masks: ["domino"],
      mask: "#F4F4F8",
      lens: "#BFE8FF",
      emblem: "lantern",
      emblemColor: "#E2E5EC",
      accent: "#A8B0BC",
      boots: "#F4F4F8",
      gloves: "#F4F4F8",
      ring: "#FFFFFF"
    },
    {
      id: "mogo",
      label: "Mogo",
      team: "Lantern Corps",
      shirt: "#4FA84A",
      pants: "#4FA84A",
      shoes: "#4FA84A",
      skin: "#58B552",
      planet: true,
      patches: ["#2E7A34", "#E4F4DA", "#8EDC7A", "#2E7A34"],
      mask: "#16181C",
      emblem: "lantern",
      emblemColor: "#6CF07A"
    },
    {
      id: "constantine",
      label: "Constantine",
      team: "Justice League Dark",
      shirt: "#F0EEE6",
      pants: "#3A3A44",
      shoes: "#3A2A1E",
      hair: "#E2C266",
      hairStyle: "spiky",
      coat: "trench",
      coatColor: "#C8A16A",
      tie: "#B0262C",
      head: ["cigarette"],
      gear: "#F4F4F8",
      gearLight: "#FF7A2A",
      detail: "#B8BCC4"
    },
    {
      id: "swampThing",
      label: "Swamp Thing",
      team: "Justice League Dark",
      shirt: "#4A7A2C",
      pants: "#3E6A24",
      shoes: "#3E6A24",
      skin: "#4A7A2C",
      hair: "#2F5A1E",
      hairStyle: "curly",
      eyes: "#FF3A2A",
      sleeveless: true,
      moss: "#78A83A",
      gear: "#6B4A2A",
      bulky: true
    },
    {
      id: "doctorFate",
      label: "Doctor Fate",
      team: "Justice League Dark",
      shirt: "#1F4FB8",
      pants: "#1F4FB8",
      shoes: GOLD,
      hairStyle: "bald",
      masks: ["fateHelmet"],
      mask: GOLD,
      lens: "#101018",
      back: "cape",
      cape: GOLD,
      emblem: "amulet",
      emblemColor: "#FFE58A",
      accent: GOLD,
      belt: GOLD,
      boots: GOLD,
      gloves: GOLD
    },
    {
      id: "boosterGold",
      label: "Booster Gold",
      team: "More Heroes",
      shirt: GOLD,
      pants: "#2456C6",
      shoes: GOLD,
      hair: "#F0D27A",
      hairStyle: "short",
      masks: ["visorBand"],
      mask: GOLD,
      lens: "#3FC8F0",
      sleeves: "#2456C6",
      emblem: "star",
      emblemColor: "#2456C6",
      belt: "#2456C6",
      boots: GOLD,
      gloves: GOLD
    },
    {
      id: "plasticMan",
      label: "Plastic Man",
      team: "More Heroes",
      shirt: RED,
      pants: RED,
      shoes: BLACK,
      hair: "#1C1C24",
      hairStyle: "short",
      masks: ["goggles"],
      mask: "#F4F4F8",
      lens: "#1A1A22",
      belt: BLACK,
      trim: YELLOW,
      beltStripes: true,
      boots: BLACK,
      stretchy: true
    },
    {
      id: "blackLightning",
      label: "Black Lightning",
      team: "More Heroes",
      shirt: "#2050C0",
      pants: BLACK,
      shoes: BLACK,
      hair: "#1C1C24",
      hairStyle: "short",
      masks: ["goggles"],
      mask: BLACK,
      lens: "#BFE8FF",
      emblem: "zigzag",
      emblemColor: WHITE,
      boots: BLACK,
      gloves: BLACK
    },
    {
      id: "static",
      label: "Static",
      team: "More Heroes",
      shirt: BLACK,
      pants: "#262A38",
      shoes: "#F4F4F8",
      hairStyle: "short",
      hair: "#1C1C24",
      accessory: "cap",
      accessoryColor: "#16161A",
      coat: "jacket",
      coatColor: "#2B5BD8",
      emblem: "smallBolt",
      emblemColor: WHITE
    },
    {
      id: "misterMiracle",
      label: "Mister Miracle",
      team: "More Heroes",
      shirt: RED,
      pants: RED,
      shoes: "#2F8F3A",
      hairStyle: "bald",
      masks: ["fullCowl"],
      mask: RED,
      lens: YELLOW,
      back: "shortCape",
      cape: "#2F8F3A",
      emblem: "stripes",
      emblemColor: YELLOW,
      belt: YELLOW,
      boots: "#2F8F3A",
      gloves: "#2F8F3A"
    },
    {
      id: "bigBarda",
      label: "Big Barda",
      team: "More Heroes",
      shirt: "#2A3F8A",
      pants: "#2A3F8A",
      shoes: GOLD,
      hair: "#15110F",
      hairStyle: "long",
      masks: ["openHelmet"],
      mask: GOLD,
      emblem: "straps",
      emblemColor: GOLD,
      belt: GOLD,
      boots: GOLD,
      cuffs: GOLD,
      bulky: true
    },
    {
      id: "captainAtom",
      label: "Captain Atom",
      team: "More Heroes",
      shirt: "#C9CED6",
      pants: "#B4BBC6",
      shoes: "#9AA3AE",
      skin: "#D8DDE4",
      hair: "#EEF1F5",
      hairStyle: "short",
      eyes: "#F4F8FF",
      emblem: "atom",
      emblemColor: "#E02424",
      accent: "#FF6A5A"
    },
    {
      id: "stargirl",
      label: "Stargirl",
      team: "More Heroes",
      shirt: "#2456C6",
      pants: "#D21F26",
      shoes: "#D21F26",
      hair: "#F0D27A",
      hairStyle: "long",
      masks: ["domino"],
      mask: "#2456C6",
      emblem: "star",
      emblemColor: WHITE,
      trim: WHITE,
      legStripes: true,
      held: "staff",
      gear: "#C9CED6",
      gearLight: "#FFE14D"
    },
    {
      id: "metamorpho",
      label: "Metamorpho",
      team: "More Heroes",
      shirt: "#4E8C7A",
      pants: "#4E8C7A",
      shoes: "#4E8C7A",
      skin: "#C4B2DC",
      eyes: "#1A1A2E",
      hairStyle: "bald",
      briefs: BLACK,
      patches: ["#B4532F", "#D9C04A", "#5A8A4A", "#8A5A32"]
    },
    {
      id: "deathstroke",
      label: "Deathstroke",
      team: "More Heroes",
      shirt: "#26355A",
      pants: "#2C2F3A",
      shoes: "#2C2F3A",
      hairStyle: "bald",
      masks: ["split"],
      mask: "#E0741C",
      trim: "#2C2F3A",
      lens: WHITE,
      head: ["goatee"],
      detail: WHITE,
      back: "sword",
      gear: "#7A5A3A",
      gearLight: "#D4D9E0",
      belt: "#E0741C",
      cuffs: "#E0741C",
      boots: "#2C2F3A"
    }
  ];
  var HERO_BY_ID = new Map(HEROES.map((hero) => [hero.id, hero]));
  function heroSpec(id) {
    return id === void 0 ? void 0 : HERO_BY_ID.get(id);
  }
  function isHeroId(value) {
    return typeof value === "string" && HERO_BY_ID.has(value);
  }
  var HERO_PIECES = ["suit", "head", "chest", "back", "coat", "belt", "hands", "boots", "held"];
  var HERO_PIECE_LABELS = {
    suit: "Suit",
    head: "Mask",
    chest: "Emblem",
    back: "On his back",
    coat: "Coat and sleeves",
    belt: "Belt",
    hands: "Gloves and ring",
    boots: "Boots",
    held: "In hand"
  };
  var KIT_COLOR_LABELS = {
    shirt: "Shirt",
    pants: "Pants",
    skin: "Skin",
    hair: "Hair",
    mask: "Mask",
    lens: "Eyes",
    emblem: "Emblem",
    accent: "Accent",
    cape: "Cape",
    coat: "Coat",
    trim: "Trim",
    belt: "Belt",
    briefs: "Briefs",
    gloves: "Gloves",
    ring: "Ring",
    boots: "Boots",
    gear: "Handle",
    gearLight: "Head"
  };
  var PIECE_FIELDS = {
    suit: ["shirt", "pants", "sleeveless", "bareChest", "scales", "fishnets", "legStripes", "moss", "patches", "bulky", "stretchy", "tie"],
    head: ["masks", "mask", "lens", "skin", "hair", "hairStyle", "eyes", "head", "detail", "gem", "accessory", "accessoryColor", "beard"],
    chest: ["emblem", "emblemColor", "accent"],
    back: ["back", "cape"],
    coat: ["coat", "coatColor", "sleeves", "puffy", "shortSleeves"],
    belt: ["belt", "beltStripes", "lasso", "briefs"],
    hands: ["gloves", "cuffs", "ring"],
    boots: ["boots", "shoes"],
    held: ["held", "gear", "gearLight"]
  };
  var OWN_HEAD_FIELDS = ["masks", "mask", "lens", "hair", "hairStyle", "head", "detail", "gem"];
  var SHARED_FIELDS = [
    { field: "emblemColor", pieces: ["chest", "head", "back", "coat"] },
    { field: "accent", pieces: ["chest", "head", "back", "coat"] },
    { field: "trim", pieces: ["coat", "suit", "belt", "head"] },
    { field: "gear", pieces: ["held", "back", "belt", "head", "suit"] },
    { field: "gearLight", pieces: ["held", "back", "head"] }
  ];
  function hasPiece(hero, piece, suited = true) {
    switch (piece) {
      case "suit":
        return suited;
      case "head":
        return hero.planet !== true && (suited || (hero.masks ?? []).length > 0 || (hero.head ?? []).length > 0 || hero.gem !== void 0);
      case "chest":
        return hero.emblem !== void 0 && hero.planet !== true;
      case "back":
        return hero.back !== void 0;
      case "coat":
        return hero.coat !== void 0 || hero.sleeves !== void 0 || hero.shortSleeves === true;
      case "belt":
        return hero.belt !== void 0 || hero.briefs !== void 0 || hero.lasso === true;
      case "hands":
        return hero.gloves !== void 0 || hero.cuffs !== void 0 || hero.ring !== void 0;
      case "boots":
        return hero.boots !== void 0;
      case "held":
        return hero.held !== void 0;
    }
  }
  function pieceSources(piece, suited = true) {
    return HEROES.filter((hero) => hasPiece(hero, piece, suited)).map((hero) => hero.id);
  }
  function pieceColors(hero, piece, suited = true) {
    switch (piece) {
      case "suit":
        return !suited ? [] : [...hero.bareChest === true ? [] : ["shirt"], "pants", ...hero.legStripes === true ? ["trim"] : []];
      case "head":
        return [...suited ? ["skin", "hair"] : [], ...(hero.masks ?? []).length > 0 ? ["mask", "lens"] : []];
      case "chest":
        return hero.emblem === void 0 ? [] : ["emblem", "accent"];
      case "back":
        return hero.back === void 0 || hero.back === "quiver" ? [] : hero.back === "sword" ? ["gear", "gearLight"] : ["cape"];
      case "coat":
        return hero.coat === void 0 && hero.sleeves === void 0 ? [] : ["coat", ...hero.coat === "robe" ? ["trim"] : []];
      case "belt":
        return [
          ...hero.belt !== void 0 ? ["belt"] : [],
          ...hero.briefs !== void 0 ? ["briefs"] : [],
          ...hero.beltStripes === true ? ["trim"] : []
        ];
      case "hands":
        return [...hero.gloves !== void 0 || hero.cuffs !== void 0 ? ["gloves"] : [], ...hero.ring !== void 0 ? ["ring"] : []];
      case "boots":
        return hero.boots === void 0 ? [] : ["boots"];
      case "held":
        return hero.held === void 0 ? [] : ["gear", "gearLight"];
    }
  }
  function kitColor(hero, key) {
    const colors = heroColors(hero);
    const values = {
      shirt: hero.shirt,
      pants: hero.pants,
      skin: hero.skin,
      hair: hero.hair,
      mask: colors.mask,
      lens: colors.lens,
      emblem: colors.emblem,
      accent: colors.accent,
      cape: colors.cape,
      coat: colors.coat,
      trim: colors.trim,
      belt: colors.belt,
      briefs: colors.briefs,
      gloves: colors.glove,
      ring: colors.ring,
      boots: colors.boot,
      gear: colors.gear,
      gearLight: colors.gearLight
    };
    return values[key];
  }
  var PIECE_COLOR_KEYS = {
    suit: ["shirt", "pants"],
    head: ["skin", "hair", "mask", "lens"],
    chest: ["emblem", "accent"],
    back: ["cape"],
    coat: ["coat", "trim"],
    belt: ["belt", "briefs"],
    hands: ["gloves", "ring"],
    boots: ["boots"],
    held: ["gear", "gearLight"]
  };
  function kitWorn(kit2) {
    return kit2 !== void 0 && HERO_PIECES.some((piece) => piece !== "suit" && kit2.pieces[piece] !== void 0 && kit2.pieces[piece] !== "none");
  }
  var mixed = /* @__PURE__ */ new Map();
  function mixHero(base2, kit2) {
    const key = `${base2 ?? ""}|${JSON.stringify(kit2.pieces)}|${JSON.stringify(kit2.colors)}`;
    const known = mixed.get(key);
    if (known !== void 0) {
      return known;
    }
    const suited = base2 !== void 0;
    const baseSpec = base2 === void 0 ? void 0 : HERO_BY_ID.get(base2);
    const sourceOf = (piece) => {
      const id = kit2.pieces[piece] ?? base2;
      const source = id === void 0 || id === "none" ? void 0 : HERO_BY_ID.get(id);
      return source !== void 0 && hasPiece(source, piece, suited) ? source : void 0;
    };
    const suit = sourceOf("suit") ?? baseSpec;
    const hero = {
      id: base2 ?? kit2.powers ?? "superman",
      label: baseSpec?.label ?? "Hero",
      team: baseSpec?.team ?? "More Heroes",
      shirt: suit?.shirt ?? BLACK,
      pants: suit?.pants ?? BLACK,
      shoes: suit?.shoes ?? BLACK
    };
    for (const piece of HERO_PIECES) {
      const source = sourceOf(piece);
      const fields = piece === "head" && !suited ? OWN_HEAD_FIELDS : PIECE_FIELDS[piece];
      for (const field of fields) {
        if (source?.[field] !== void 0) {
          hero[field] = source[field];
        }
      }
    }
    if (!suited && (hero.masks ?? []).length === 0 && (hero.head ?? []).length === 0) {
      delete hero.hairStyle;
    }
    for (const { field, pieces } of SHARED_FIELDS) {
      const giver = pieces.map(sourceOf).find((source) => source?.[field] !== void 0);
      if (giver !== void 0) {
        hero[field] = giver[field];
      }
    }
    const colors = kit2.colors;
    const set = (field, color, onlyIfThere = false) => {
      if (color !== void 0 && (!onlyIfThere || hero[field] !== void 0)) {
        hero[field] = color;
      }
    };
    if (suited) {
      set("shirt", colors.shirt);
      set("pants", colors.pants);
      set("skin", colors.skin);
      set("hair", colors.hair);
    }
    set("mask", colors.mask);
    set("lens", colors.lens);
    set("emblemColor", colors.emblem);
    set("accent", colors.accent);
    set("cape", colors.cape);
    set("coatColor", colors.coat, true);
    set("sleeves", colors.coat, true);
    set("trim", colors.trim);
    set("belt", colors.belt, true);
    set("briefs", colors.briefs, true);
    set("gloves", colors.gloves, true);
    set("cuffs", colors.gloves, true);
    set("ring", colors.ring, true);
    set("boots", colors.boots, true);
    set("gear", colors.gear);
    set("gearLight", colors.gearLight);
    if (colors.boots !== void 0 && hero.boots !== void 0) {
      hero.shoes = colors.boots;
    }
    const spec = hero;
    if (mixed.size >= 200) {
      mixed.clear();
    }
    mixed.set(key, spec);
    return spec;
  }
  function lookHero(look) {
    if (look.hero !== void 0) {
      return look.heroKit === void 0 ? HERO_BY_ID.get(look.hero) : mixHero(look.hero, look.heroKit);
    }
    return kitWorn(look.heroKit) ? mixHero(void 0, look.heroKit) : void 0;
  }
  function heroPowers(look) {
    return look.hero ?? look.heroKit?.powers;
  }
  var HUMAN_SKINS = ["#F9D4B4", "#EDB98A", "#D08B5B", "#AE5D29", "#8D4A28", "#614335"];
  var HUMAN_HAIRS = ["#2C1B12", "#5A3825", "#A0522D", "#D9A441", "#E8D9A0", "#2E2E2E", "#B8B8B8"];
  function colorHash(text) {
    let hash2 = 0;
    for (let index = 0; index < text.length; index++) {
      hash2 = hash2 * 31 + text.charCodeAt(index) >>> 0;
    }
    return hash2;
  }
  function costumed(look, hero) {
    const worn = {
      ...look,
      shirt: hero.bareChest === true ? hero.skin ?? look.skin : hero.shirt,
      pants: hero.pants,
      shoes: hero.shoes,
      accessory: hero.accessory ?? "none",
      sleeveless: hero.sleeveless === true,
      shorts: false,
      flipFlops: false
    };
    if (look.race !== void 0 && look.race !== "human") {
      const pick5 = colorHash(`${look.skin}${look.hair}`);
      worn.skin = HUMAN_SKINS[pick5 % HUMAN_SKINS.length];
      worn.hair = HUMAN_HAIRS[pick5 % HUMAN_HAIRS.length];
      delete worn.eyes;
    }
    delete worn.race;
    delete worn.marks;
    delete worn.tie;
    if (hero.skin !== void 0) {
      worn.skin = hero.skin;
    }
    if (hero.hair !== void 0) {
      worn.hair = hero.hair;
    }
    if (hero.hairStyle !== void 0) {
      worn.hairStyle = hero.hairStyle;
    }
    if (hero.eyes !== void 0) {
      worn.eyes = hero.eyes;
    }
    if (hero.beard !== void 0) {
      worn.beard = hero.beard;
    }
    if (hero.tie !== void 0) {
      worn.tie = hero.tie;
    }
    if (hero.accessoryColor !== void 0) {
      worn.accessoryColor = hero.accessoryColor;
    }
    return worn;
  }
  function geared(look, hero) {
    const worn = { ...look };
    if (hero.hairStyle !== void 0) {
      worn.hairStyle = hero.hairStyle;
    }
    if (hero.boots !== void 0) {
      worn.shoes = hero.shoes;
      worn.shorts = false;
      worn.flipFlops = false;
    }
    if (hero.coat !== void 0 || hero.sleeves !== void 0) {
      worn.sleeveless = false;
    }
    return worn;
  }
  function heroColors(hero) {
    const patches = hero?.patches ?? [BLACK, BLACK, BLACK, BLACK];
    return {
      cape: hero?.cape ?? BLACK,
      emblem: hero?.emblemColor ?? BLACK,
      accent: hero?.accent ?? WHITE,
      mask: hero?.mask ?? BLACK,
      belt: hero?.belt ?? BLACK,
      briefs: hero?.briefs ?? BLACK,
      boot: hero?.boots ?? BLACK,
      glove: hero?.gloves ?? hero?.cuffs ?? BLACK,
      lens: hero?.lens ?? WHITE,
      gem: hero?.gem ?? RED,
      coat: hero?.coatColor ?? hero?.sleeves ?? BLACK,
      trim: hero?.trim ?? WHITE,
      gear: hero?.gear ?? BLACK,
      gearLight: hero?.gearLight ?? WHITE,
      ring: hero?.ring ?? WHITE,
      // Fire: the hair's color at the edges, a hot yellow inside.
      flame: hero?.hair ?? "#FF9A1F",
      flameCore: "#FFE85A",
      moss: hero?.moss ?? GREEN,
      detail: hero?.detail ?? BLACK,
      partA: patches[0],
      partB: patches[1],
      partC: patches[2],
      partD: patches[3]
    };
  }
  function points(canvas2, list, key) {
    for (const [x, y] of list) {
      canvas2.set(x, y, key);
    }
  }
  function behind(canvas2, x, y, key) {
    if (canvas2.get(x, y) === null) {
      canvas2.set(x, y, key);
    }
  }
  function inHead(x, y, side) {
    return side === "side" ? x >= 3 && x <= 8 && y >= 0 && y <= 6 : x >= 2 && x <= 7 && y >= 0 && y <= 6;
  }
  function drawHero(canvas2, hero, view) {
    const { side } = view;
    if (hero.planet === true) {
      drawPlanet(canvas2, view);
      return;
    }
    const hands = [];
    canvas2.each((key, x, y) => {
      if (key === "skin" && y <= 12 && !inHead(x, y, side)) {
        hands.push([x, y]);
      }
    });
    if (hero.patches !== void 0) {
      patchwork(canvas2, hands, side);
    }
    canvas2.each((key, x, y) => {
      if (hero.scales === true && key === "shirt" && y >= 7 && y <= 10 && (x + y) % 2 === 0) {
        canvas2.set(x, y, "shirtShade");
      }
      if (hero.belt !== void 0 && key === "shirtShade" && y === 11) {
        canvas2.set(x, y, hero.beltStripes === true && x % 2 === 1 ? "trim" : "belt");
      }
      if (hero.briefs !== void 0 && key === "pants" && y === 12) {
        canvas2.set(x, y, "briefs");
      }
      if (hero.boots !== void 0 && (key === "pants" || key === "pantsShade") && y >= 14) {
        canvas2.set(x, y, "boot");
      } else if (hero.fishnets === true && (key === "pants" || key === "pantsShade") && y >= 13 && (x + y) % 2 === 0) {
        canvas2.set(x, y, "skinShade");
      } else if (hero.legStripes === true && (key === "pants" || key === "pantsShade") && y >= 12 && y % 2 === 1) {
        canvas2.set(x, y, "trim");
      }
    });
    if (hero.moss !== void 0) {
      mossy(canvas2, side);
    }
    if (hero.coat !== void 0 || hero.sleeves !== void 0) {
      canvas2.recolor("sleeve", "coat");
      canvas2.recolor("sleeveShade", "coatShade");
      if (hero.puffy === true && side !== "side") {
        puffed(canvas2);
      }
    }
    if (hero.shortSleeves === true) {
      canvas2.each((key, x, y) => {
        if ((key === "sleeve" || key === "sleeveShade") && Math.abs(y - 7) >= 2 && !inHead(x, y, side)) {
          canvas2.set(x, y, key === "sleeve" ? "skin" : "skinShade");
        }
      });
    }
    for (const [x, y] of hero.patches === void 0 ? hands : []) {
      if (hero.gloves !== void 0) {
        canvas2.set(x, y, "glove");
      }
      if (hero.cuffs !== void 0) {
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const key = canvas2.get(x + dx, y + dy);
          if ((key === "sleeve" || key === "sleeveShade") && !inHead(x + dx, y + dy, side)) {
            canvas2.set(x + dx, y + dy, "glove");
          }
        }
      }
    }
    if (hero.coat !== void 0) {
      drawCoat(canvas2, hero.coat, view);
    }
    if (hero.emblem !== void 0) {
      drawEmblem(canvas2, hero.emblem, side);
    }
    if (hero.lasso === true) {
      drawLasso(canvas2, side);
    }
    if (hero.ring !== void 0) {
      const hand = pickHand(hands, side === "back" ? "right" : "left");
      if (hand !== void 0) {
        canvas2.set(hand[0], hand[1], "ring");
      }
    }
    if (hero.back !== void 0) {
      drawBack(canvas2, hero.back, view);
    }
    for (const mask of hero.masks ?? []) {
      drawMask(canvas2, mask, side);
    }
    for (const touch of hero.head ?? []) {
      drawHead(canvas2, touch, view);
    }
    if (hero.gem !== void 0 && side === "front") {
      points(canvas2, [[4, 2], [5, 2]], "gem");
    } else if (hero.gem !== void 0 && side === "side") {
      canvas2.set(7, 2, "gem");
    }
    if (hero.held !== void 0 && HOLDING_POSES.has(view.pose) && !view.seated) {
      const hand = pickHand(hands, side === "back" ? "left" : "right");
      if (hand !== void 0) {
        drawHeld(canvas2, hero.held, hand, side);
      }
    }
    if (hero.stretchy === true && view.pose === "cheer") {
      stretched(canvas2, hands, side);
    }
  }
  var HOLDING_POSES = /* @__PURE__ */ new Set(["stand", "walk", "talk", "cheer"]);
  function pickHand(hands, toward) {
    let best;
    for (const hand of hands) {
      if (best === void 0 || (toward === "left" ? hand[0] < best[0] : hand[0] > best[0])) {
        best = hand;
      }
    }
    return best;
  }
  function patchwork(canvas2, hands, side) {
    const [leftArm, rightArm, leftLeg, rightLeg] = side === "back" ? ["partB", "partA", "partD", "partC"] : ["partA", "partB", "partC", "partD"];
    canvas2.each((key, x, y) => {
      if ((key === "sleeve" || key === "sleeveShade") && !inHead(x, y, side)) {
        canvas2.set(x, y, side === "side" || x < 5 ? leftArm : rightArm);
      } else if ((key === "pants" || key === "pantsShade" || key === "shoes") && y >= 13) {
        canvas2.set(x, y, side === "side" ? leftLeg : x < 5 ? leftLeg : rightLeg);
      }
    });
    for (const [x, y] of hands) {
      canvas2.set(x, y, side === "side" || x < 5 ? leftArm : rightArm);
    }
  }
  function mossy(canvas2, side) {
    const body = /* @__PURE__ */ new Set([
      "shirt",
      "shirtShade",
      "pants",
      "pantsShade",
      "sleeve",
      "sleeveShade",
      "shoes",
      "skin"
    ]);
    canvas2.each((key, x, y) => {
      if (key === null || !body.has(key) || inHead(x, y, side)) {
        return;
      }
      if ((x * 3 + y * 5) % 7 === 0) {
        canvas2.set(x, y, "moss");
      } else if ((x + y * 2) % 9 === 4 && y >= 8) {
        canvas2.set(x, y, "gear");
      }
    });
    if (side === "front") {
      points(canvas2, [[2, 5], [7, 3]], "moss");
      points(canvas2, [[3, 3], [6, 3]], "hair");
    } else if (side === "side") {
      points(canvas2, [[4, 5]], "moss");
      canvas2.set(6, 3, "hair");
    }
  }
  function puffed(canvas2) {
    canvas2.each((key, x, y) => {
      if ((key === "coat" || key === "coatShade") && (x === 1 || x === 8) && y >= 7 && y <= 9) {
        behind(canvas2, x === 1 ? 0 : 9, y, "coatShade");
      }
    });
  }
  function drawCoat(canvas2, kind, view) {
    const { side, seated } = view;
    const under = /* @__PURE__ */ new Set([
      "shirt",
      "shirtShade",
      "belt",
      "pants",
      "pantsShade",
      "boot",
      "emblem",
      "accent"
    ]);
    const cover = (x, y, key = "coat") => {
      if (under.has(canvas2.get(x, y))) {
        canvas2.set(x, y, key);
      }
    };
    const hem = kind === "jacket" ? 11 : seated ? 12 : kind === "trench" ? 13 : 14;
    if (side === "back") {
      for (let y = 7; y <= hem; y++) {
        for (let x = 2; x <= 7; x++) {
          if (y <= 12) {
            cover(x, y, x === 2 || x === 7 ? "coatShade" : "coat");
          } else {
            canvas2.set(x, y, "coat");
          }
        }
      }
      if (kind === "trench") {
        canvas2.rect(3, 10, 4, 1, "coatShade");
      }
      return;
    }
    if (side === "side") {
      for (let y = 7; y <= Math.min(hem, 12); y++) {
        for (let x = 3; x <= 5; x++) {
          cover(x, y);
        }
      }
      for (let y = 13; y <= hem; y++) {
        for (let x = 3; x <= (kind === "robe" ? 6 : 5); x++) {
          if (canvas2.get(x, y) !== "shoes") {
            canvas2.set(x, y, "coat");
          }
        }
        behind(canvas2, 2, y, "coatShade");
      }
      if (kind !== "jacket") {
        behind(canvas2, 2, 12, "coatShade");
      }
      if (kind === "robe") {
        for (let y = 12; y <= hem; y++) {
          canvas2.set(6, y, "trim");
        }
      }
      return;
    }
    for (let y = 7; y <= 11; y++) {
      for (const x of [2, 3, 6, 7]) {
        cover(x, y);
      }
    }
    points(canvas2, [[3, 7], [6, 7]], "coatShade");
    if (kind === "trench") {
      points(canvas2, [[2, 10], [3, 10], [6, 10], [7, 10]], "coatShade");
      for (let y = 12; y <= hem; y++) {
        canvas2.set(2, y, "coat");
        canvas2.set(7, y, "coat");
      }
      points(canvas2, [[3, 12], [6, 12]], "coat");
    } else if (kind === "robe") {
      for (let y = 12; y <= hem; y++) {
        for (let x = 2; x <= 7; x++) {
          canvas2.set(x, y, x === 4 || x === 5 ? "trim" : "coat");
        }
      }
      for (let y = 8; y <= 11; y++) {
        cover(3, y, "trim");
        cover(6, y, "trim");
      }
    }
  }
  function drawLasso(canvas2, side) {
    if (side === "front") {
      points(canvas2, [[7, 12], [7, 13]], "gear");
      behind(canvas2, 8, 12, "gear");
    } else if (side === "side") {
      points(canvas2, [[3, 12], [3, 13]], "gear");
    } else {
      points(canvas2, [[2, 12], [2, 13]], "gear");
    }
  }
  function drawHeld(canvas2, kind, hand, side) {
    const [x, y] = hand;
    const raised = y <= 5;
    if (kind === "hammer") {
      if (raised) {
        canvas2.set(x, y - 1, "gear");
        canvas2.rect(x - 1, y - 3, 3, 2, "gearLight");
      } else {
        canvas2.set(x, y + 1, "gear");
        canvas2.rect(x - 1, y + 2, 3, 2, "gearLight");
      }
      return;
    }
    if (side === "side" && !raised) {
      const key = canvas2.get(x, y) ?? "skin";
      canvas2.set(x, y, "sleeveShade");
      canvas2.set(7, y, key);
      for (let row = 2; row <= 15; row++) {
        if (row !== y) {
          behind(canvas2, 8, row, "gear");
          if (row >= 7) {
            canvas2.set(8, row, "gear");
          }
        }
      }
      points(canvas2, [[8, 0], [8, 1], [9, 1]], "gearLight");
      behind(canvas2, 7, 1, "gearLight");
      canvas2.set(8, y, key);
      return;
    }
    const shaft = side === "side" ? x + 1 : x >= 5 ? Math.min(9, x + 1) : Math.max(0, x - 1);
    const top = raised ? y - 4 : y - 9;
    const bottom = raised ? y + 5 : 15;
    for (let row = top + 2; row <= bottom; row++) {
      if (!(shaft === x && row === y)) {
        canvas2.set(shaft, row, "gear");
      }
    }
    points(canvas2, [[shaft, top], [shaft, top + 1], [shaft - 1, top + 1], [shaft + 1, top + 1]], "gearLight");
  }
  function stretched(canvas2, hands, side) {
    for (const [x, y] of hands) {
      const key = canvas2.get(x, y);
      if (y > 3 || key === null) {
        continue;
      }
      const sleeve = side === "side" ? "sleeveShade" : "sleeve";
      for (let row = -1; row <= y; row++) {
        canvas2.set(x, row, sleeve);
      }
      canvas2.set(x, -2, key);
    }
  }
  function drawHead(canvas2, touch, view) {
    const { side } = view;
    const flick = view.step % 2;
    switch (touch) {
      case "mustache":
        if (side === "front") {
          canvas2.rect(3, 5, 4, 1, "hair");
        } else if (side === "side") {
          points(canvas2, [[6, 5], [7, 5]], "hair");
        }
        return;
      case "widowsPeak":
        if (side === "front") {
          points(canvas2, [[2, 2], [7, 2]], "skin");
          points(canvas2, [[4, 2], [5, 2]], "hair");
        }
        return;
      case "goatee":
        if (side === "front") {
          points(canvas2, [[4, 6], [5, 6]], "detail");
        } else if (side === "side") {
          points(canvas2, [[6, 6], [7, 6]], "detail");
        }
        return;
      case "markings":
        if (side === "front") {
          points(canvas2, [[3, 5], [6, 5], [2, 3], [7, 3], [4, 1], [5, 1]], "detail");
        } else if (side === "side") {
          points(canvas2, [[6, 5], [7, 3], [6, 1]], "detail");
        }
        return;
      case "sunken":
        if (side === "front") {
          points(canvas2, [[3, 3], [6, 3], [3, 5], [6, 5]], "skinShade");
        } else if (side === "side") {
          points(canvas2, [[6, 3], [6, 5]], "skinShade");
        }
        return;
      case "cigarette":
        if (side === "front") {
          points(canvas2, [[6, 5], [7, 5]], "gear");
          canvas2.set(8, 5, "gearLight");
          points(canvas2, flick === 0 ? [[9, 4], [8, 3], [9, 2]] : [[8, 4], [9, 3], [8, 2]], "detail");
        } else if (side === "side") {
          canvas2.set(8, 5, "gear");
          canvas2.set(9, 5, "gearLight");
          points(canvas2, flick === 0 ? [[9, 3], [8, 2]] : [[8, 3], [9, 2]], "detail");
        }
        return;
      case "bigEars":
        if (side === "side") {
          points(canvas2, [[3, 3], [4, 3], [3, 2], [4, 2], [2, 1], [3, 1], [2, 0], [3, 0], [1, -1], [2, -1]], "skin");
          canvas2.set(1, -2, "skin");
          points(canvas2, [[3, 2], [3, 1], [2, 0]], "detail");
          return;
        }
        for (const [x, y] of [[1, 4], [1, 3], [1, 2], [0, 3], [0, 2], [0, 1], [0, 0], [0, -1]]) {
          canvas2.set(x, y, "skin");
          canvas2.set(9 - x, y, "skin");
        }
        if (side === "front") {
          points(canvas2, [[1, 3], [8, 3], [1, 2], [8, 2], [0, 1], [9, 1]], "detail");
        }
        return;
      case "flame":
        drawFlame(canvas2, side, flick);
        return;
      case "hairOut":
        if (side === "side") {
          points(canvas2, [[3, -1], [4, -1], [5, -1], [3, -2]], "hair");
        } else {
          points(canvas2, [[3, -1], [4, -1], [6, -1], [5, -2]], "hair");
        }
        return;
    }
  }
  var FLAMES = {
    front: [
      ["...F..F...", "..FCFFCF..", "..FCCCCF..", "..FFFFFF.."],
      ["....F..F..", "..FFCFCF..", "..FCCCCF..", "..FFFFFF.."]
    ],
    back: [
      ["...F..F...", "..FCFFCF..", "..FCCCCF..", "..FCCCCF..", "..FFFFFF.."],
      ["....F..F..", "..FFCFCF..", "..FCCCCF..", "..FCCCCF..", "..FFFFFF.."]
    ],
    side: [
      [".F..F.....", "..FCFFCF..", "..FCCCCF..", "..FFFFFF..", "..FF......"],
      ["..F..F....", ".FFCFCF...", "..FCCCCF..", "..FFFFFF..", "..FF......"]
    ]
  };
  function drawFlame(canvas2, side, flick) {
    FLAMES[side][flick].forEach((row, index) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== ".") {
          canvas2.set(x, index - 2, row[x] === "C" ? "flameCore" : "flame");
        }
      }
    });
  }
  var EMBLEMS = {
    // A shield: the fill inside its edge.
    shield: { emblem: [[3, 8], [6, 8], [4, 9], [5, 9]], accent: [[4, 8], [5, 8]] },
    // Wings out, ears up.
    bat: { emblem: [[2, 8], [4, 8], [5, 8], [7, 8], [3, 9], [4, 9], [5, 9], [6, 9]] },
    // A bolt in a circle.
    bolt: { accent: [[4, 8], [3, 9], [6, 9], [5, 10]], emblem: [[5, 8], [4, 9], [5, 9], [4, 10]] },
    // A bolt from shoulder to belly.
    bigBolt: { emblem: [[6, 7], [5, 8], [4, 9], [5, 9], [6, 9], [5, 10]] },
    // A ring with the lantern's middle.
    lantern: { accent: [[4, 8], [5, 8], [3, 9], [6, 9], [4, 10], [5, 10]], emblem: [[4, 9], [5, 9]] },
    // Wings across the top of the chest.
    eagle: { emblem: [[2, 8], [3, 8], [6, 8], [7, 8], [4, 9], [5, 9]] },
    // An X from the shoulders.
    straps: { emblem: [[2, 7], [3, 8], [4, 9], [5, 10], [7, 7], [6, 8], [5, 9], [4, 10]] },
    // A bird in a V across the chest.
    bird: { emblem: [[2, 7], [3, 8], [4, 9], [5, 9], [6, 8], [7, 7]] },
    // A round badge over the heart.
    badge: { emblem: [[3, 8], [3, 9]] },
    beetle: { emblem: [[4, 8], [5, 8], [3, 9], [4, 9], [5, 9], [6, 9], [4, 10], [5, 10]] },
    // A tuxedo's shirt front and bow tie.
    tux: { accent: [[4, 8], [5, 8], [4, 9], [5, 9], [4, 10], [5, 10]], emblem: [[4, 7], [5, 7]] },
    gem: { emblem: [[4, 8], [5, 8]] },
    light: { emblem: [[4, 9], [5, 9]] },
    stripes: { emblem: [[2, 7], [2, 8], [2, 9], [2, 10], [7, 7], [7, 8], [7, 9], [7, 10]] },
    // A quiver's strap over one shoulder.
    strap: { emblem: [[7, 7], [6, 8], [5, 9], [4, 10]] },
    // Orbits crossing round a nucleus.
    atom: { emblem: [[3, 8], [6, 8], [3, 10], [6, 10], [4, 9], [5, 9]], accent: [[4, 9]] },
    cross: { emblem: [[4, 7], [5, 7], [3, 8], [4, 8], [5, 8], [6, 8], [4, 9], [5, 9], [4, 10], [5, 10]] },
    // A point up, arms out, and two feet.
    star: { emblem: [[4, 7], [5, 7], [3, 8], [4, 8], [5, 8], [6, 8], [4, 9], [5, 9], [3, 10], [6, 10]] },
    smallBolt: { emblem: [[5, 7], [5, 8], [4, 9], [5, 9], [4, 10]] },
    // A bolt from the shoulder: down, a jog across, and down again.
    zigzag: { emblem: [[7, 7], [6, 8], [4, 9], [5, 9], [6, 9], [4, 10], [3, 11]] },
    // A cord round the neck and its pendant.
    totem: { accent: [[3, 7], [6, 7]], emblem: [[4, 8], [5, 8]] },
    // A collar across the shoulders and an amulet at its middle.
    amulet: { accent: [[2, 7], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7]], emblem: [[4, 8], [5, 8]] }
  };
  function drawEmblem(canvas2, emblem, side) {
    const onShirt = (x, y) => {
      const key = canvas2.get(x, y);
      return key === "shirt" || key === "shirtShade" || key === "skin";
    };
    if (side === "side") {
      if (onShirt(6, 8)) {
        canvas2.set(6, 8, emblem === "tux" || emblem === "lantern" || emblem === "bolt" ? "accent" : "emblem");
      }
      return;
    }
    if (side === "back") {
      if (emblem === "straps" || emblem === "strap") {
        for (const [x, y] of EMBLEMS[emblem].emblem) {
          if (onShirt(9 - x, y)) {
            canvas2.set(9 - x, y, "emblem");
          }
        }
      }
      return;
    }
    const spec = EMBLEMS[emblem];
    for (const [list, key] of [[spec.accent ?? [], "accent"], [spec.emblem, "emblem"]]) {
      for (const [x, y] of list) {
        if (onShirt(x, y)) {
          canvas2.set(x, y, key);
        }
      }
    }
  }
  function drawBack(canvas2, kind, view) {
    const { side, seated } = view;
    const flutter = isStepping(view.pose) && (view.step === 1 || view.step === 3);
    if (kind === "sword") {
      if (side === "back") {
        points(canvas2, [[2, 11], [3, 10], [4, 9], [5, 8], [6, 7]], "gearLight");
        points(canvas2, [[7, 6], [8, 5]], "gear");
        points(canvas2, [[6, 6], [7, 7]], "gear");
      } else if (side === "side") {
        for (let y = 7; y <= 11; y++) {
          behind(canvas2, 2, y, "gearLight");
        }
        behind(canvas2, 2, 6, "gear");
        behind(canvas2, 2, 5, "gear");
        behind(canvas2, 1, 4, "gear");
      } else {
        behind(canvas2, 1, 6, "gear");
        behind(canvas2, 1, 5, "gear");
        behind(canvas2, 0, 4, "gear");
        behind(canvas2, 0, 6, "gear");
      }
      return;
    }
    if (kind === "quiver") {
      if (side === "back") {
        canvas2.rect(5, 7, 2, 4, "emblem");
        points(canvas2, [[5, 6], [6, 5]], "accent");
      } else if (side === "side") {
        canvas2.rect(2, 7, 1, 4, "emblem");
        behind(canvas2, 1, 6, "accent");
        behind(canvas2, 2, 6, "accent");
      } else {
        behind(canvas2, 1, 6, "accent");
      }
      return;
    }
    if (kind === "wings") {
      if (side === "back") {
        for (let y = 6; y <= 11; y++) {
          for (let x = 0; x <= 9; x++) {
            canvas2.set(x, y, y % 2 === 0 ? "cape" : "capeShade");
          }
        }
        points(canvas2, [[0, 4], [0, 5], [9, 4], [9, 5], [1, 5], [8, 5]], "cape");
      } else if (side === "side") {
        for (let y = 4; y <= 11; y++) {
          for (let x = 0; x <= 2; x++) {
            if (x + 4 <= y || x === 2) {
              behind(canvas2, x, y, y % 2 === 0 ? "cape" : "capeShade");
            }
          }
        }
      } else {
        for (let y = 3; y <= 11; y++) {
          behind(canvas2, 0, y, y % 2 === 0 ? "cape" : "capeShade");
          behind(canvas2, 9, y, y % 2 === 0 ? "cape" : "capeShade");
        }
        for (let y = 4; y <= 6; y++) {
          behind(canvas2, 1, y, "cape");
          behind(canvas2, 8, y, "cape");
        }
      }
      return;
    }
    const bottom = kind === "shortCape" ? 10 : seated ? 12 : kind === "cloak" ? 14 : 13;
    if (side === "back") {
      for (let y = 7; y <= bottom; y++) {
        for (let x = 1; x <= 8; x++) {
          canvas2.set(x, y, x === 3 || x === 6 ? "capeShade" : "cape");
        }
      }
      if (flutter) {
        canvas2.set(view.step === 1 ? 1 : 8, bottom, null);
      }
      return;
    }
    if (side === "side") {
      for (let y = 7; y <= bottom - 1; y++) {
        behind(canvas2, 2, y, "cape");
      }
      for (let y = 8; y <= bottom; y++) {
        behind(canvas2, 1, y, "capeShade");
      }
      if (flutter || view.pose === "panic") {
        for (let y = 9; y <= bottom - 1; y++) {
          behind(canvas2, 0, y, "cape");
        }
      }
      return;
    }
    points(canvas2, [[2, 7], [7, 7]], "cape");
    for (let y = 8; y <= bottom; y++) {
      behind(canvas2, 0, y, "capeShade");
      behind(canvas2, 9, y, "capeShade");
    }
  }
  function drawMask(canvas2, mask, side) {
    switch (mask) {
      case "domino":
        if (side === "front") {
          points(canvas2, [[2, 4], [4, 4], [5, 4], [7, 4]], "mask");
          points(canvas2, [[3, 4], [6, 4]], "lens");
        } else if (side === "side") {
          points(canvas2, [[5, 4], [7, 4]], "mask");
          canvas2.set(6, 4, "lens");
        }
        return;
      case "batCowl":
      case "speedCowl":
      case "hawkHelmet":
      case "fullCowl":
        drawCowl(canvas2, mask, side);
        return;
      case "hood":
        if (side === "front") {
          canvas2.rect(2, 0, 6, 2, "mask");
          canvas2.rect(1, 1, 1, 6, "mask");
          canvas2.rect(8, 1, 1, 6, "mask");
          points(canvas2, [[4, -1], [5, -1]], "mask");
          points(canvas2, [[2, 2], [7, 2]], "maskShade");
        } else if (side === "back") {
          canvas2.rect(1, 0, 8, 7, "mask");
          points(canvas2, [[4, -1], [5, -1]], "mask");
          canvas2.rect(4, 1, 2, 5, "maskShade");
        } else {
          canvas2.rect(3, 0, 4, 1, "mask");
          canvas2.rect(2, 1, 6, 1, "mask");
          canvas2.rect(1, 2, 3, 5, "mask");
          canvas2.set(3, -1, "mask");
          canvas2.set(3, 2, "maskShade");
        }
        return;
      case "tiara":
        if (side === "front") {
          points(canvas2, [[3, 1], [6, 1]], "emblem");
          points(canvas2, [[4, 1], [5, 1]], "accent");
        } else if (side === "side") {
          points(canvas2, [[5, 1], [6, 1]], "emblem");
          canvas2.set(7, 1, "accent");
        }
        return;
      case "topHat":
        if (side === "side") {
          canvas2.rect(3, -2, 4, 1, "mask");
          canvas2.rect(3, -1, 4, 1, "accent");
          canvas2.rect(2, 0, 7, 1, "mask");
        } else {
          canvas2.rect(3, -2, 4, 1, "mask");
          canvas2.rect(3, -1, 4, 1, "accent");
          canvas2.rect(2, 0, 6, 1, "mask");
        }
        return;
      case "helmet":
      case "fateHelmet":
        drawHelmet(canvas2, mask, side);
        return;
      case "openHelmet":
        if (side === "side") {
          canvas2.rect(3, 0, 5, 1, "mask");
          canvas2.rect(3, 1, 6, 2, "mask");
          canvas2.rect(4, 3, 1, 3, "mask");
          points(canvas2, [[4, -1], [5, -1]], "mask");
          canvas2.set(4, 2, "maskShade");
        } else {
          canvas2.rect(2, 0, 6, 1, "mask");
          canvas2.rect(2, 1, 6, 2, "mask");
          points(canvas2, [[4, -1], [5, -1], [4, -2]], "mask");
          if (side === "front") {
            canvas2.rect(2, 3, 1, 3, "mask");
            canvas2.rect(7, 3, 1, 3, "mask");
            canvas2.rect(3, 2, 4, 1, "maskShade");
          } else {
            canvas2.rect(4, 0, 2, 3, "maskShade");
          }
        }
        return;
      case "goggles":
        if (side === "front") {
          points(canvas2, [[1, 3], [8, 3], [4, 3], [5, 3], [2, 4], [7, 4]], "mask");
          canvas2.rect(2, 3, 2, 1, "lens");
          canvas2.rect(6, 3, 2, 1, "lens");
          points(canvas2, [[3, 4], [6, 4]], "lens");
        } else if (side === "side") {
          canvas2.rect(3, 3, 3, 1, "mask");
          points(canvas2, [[6, 3], [7, 3], [7, 4], [8, 3]], "lens");
          points(canvas2, [[6, 4], [8, 4]], "mask");
        } else {
          canvas2.rect(1, 3, 8, 1, "mask");
        }
        return;
      case "visorBand":
        if (side === "front") {
          canvas2.rect(2, 4, 6, 1, "lens");
          canvas2.rect(2, 3, 6, 1, "mask");
          points(canvas2, [[1, 3], [1, 4], [8, 3], [8, 4]], "mask");
        } else if (side === "side") {
          canvas2.rect(6, 4, 3, 1, "lens");
          canvas2.rect(4, 3, 5, 1, "mask");
          canvas2.set(4, 4, "mask");
        } else {
          canvas2.rect(1, 3, 8, 2, "mask");
        }
        return;
      case "split":
        drawSplitMask(canvas2, side);
        return;
      case "visor":
        if (side === "front") {
          canvas2.rect(3, 0, 4, 1, "mask");
          canvas2.rect(5, 1, 3, 5, "mask");
          canvas2.set(6, 6, "mask");
          canvas2.set(6, 4, "accent");
          canvas2.set(7, 3, "maskShade");
        } else if (side === "back") {
          canvas2.rect(3, 0, 4, 1, "mask");
          canvas2.rect(2, 1, 6, 4, "mask");
          canvas2.rect(2, 3, 3, 1, "maskShade");
        } else {
          canvas2.rect(3, 0, 4, 1, "mask");
          canvas2.rect(3, 1, 2, 3, "mask");
        }
        return;
    }
  }
  function drawCowl(canvas2, kind, side) {
    const eye = kind === "hawkHelmet" ? "eye" : "lens";
    if (side === "front") {
      canvas2.rect(3, 0, 4, 1, "mask");
      canvas2.rect(2, 1, 6, 3, "mask");
      points(canvas2, [[2, 4], [4, 4], [5, 4], [7, 4], [2, 5], [7, 5]], "mask");
      points(canvas2, [[3, 4], [6, 4]], eye);
      if (kind === "fullCowl") {
        canvas2.rect(3, 5, 4, 1, "mask");
        canvas2.rect(3, 6, 4, 1, "maskShade");
      }
      if (kind === "hawkHelmet") {
        points(canvas2, [[4, 5], [5, 5]], "mask");
      }
    } else if (side === "back") {
      canvas2.rect(3, 0, 4, 1, "mask");
      canvas2.rect(2, 1, 6, 5, "mask");
      canvas2.rect(3, 6, 4, 1, "mask");
    } else {
      canvas2.rect(3, 0, 4, 1, "mask");
      canvas2.rect(3, 1, 5, 3, "mask");
      points(canvas2, [[3, 4], [4, 4], [5, 4], [7, 4], [3, 5], [4, 5]], "mask");
      canvas2.set(6, 4, eye);
      if (kind === "batCowl" || kind === "fullCowl" || kind === "hawkHelmet") {
        canvas2.set(8, 4, "mask");
      }
      if (kind === "fullCowl") {
        canvas2.rect(5, 5, 3, 1, "mask");
        canvas2.rect(4, 6, 3, 1, "maskShade");
      }
    }
    switch (kind) {
      case "batCowl":
        if (side === "side") {
          canvas2.set(4, -1, "mask");
        } else {
          points(canvas2, [[2, 0], [7, 0], [2, -1], [7, -1]], "mask");
        }
        return;
      case "speedCowl":
        if (side === "side") {
          points(canvas2, [[4, 3], [3, 2], [2, 1]], "emblem");
        } else {
          points(canvas2, [[1, 3], [8, 3], [0, 2], [9, 2]], "emblem");
        }
        return;
      case "hawkHelmet":
        if (side === "side") {
          points(canvas2, [[4, 3], [3, 2], [2, 1], [2, 0]], "mask");
        } else {
          points(canvas2, [[1, 3], [8, 3], [1, 2], [8, 2], [0, 1], [9, 1], [0, 0], [9, 0]], "mask");
        }
        return;
      case "fullCowl":
        return;
    }
  }
  function drawHelmet(canvas2, kind, side) {
    if (side === "side") {
      canvas2.rect(3, 0, 5, 1, "mask");
      canvas2.rect(2, 1, 7, 5, "mask");
      canvas2.rect(3, 6, 5, 1, "maskShade");
      canvas2.set(8, 1, null);
      if (kind === "fateHelmet") {
        points(canvas2, [[6, 3], [7, 3], [8, 3], [7, 4], [7, 5]], "lens");
      } else {
        points(canvas2, [[7, 3], [8, 3]], "lens");
      }
      return;
    }
    canvas2.rect(2, 0, 6, 1, "mask");
    canvas2.rect(1, 1, 8, 5, "mask");
    canvas2.rect(2, 6, 6, 1, "maskShade");
    canvas2.set(1, 1, null);
    canvas2.set(8, 1, null);
    if (side === "back") {
      canvas2.rect(4, 1, 2, 4, "maskShade");
      return;
    }
    if (kind === "fateHelmet") {
      canvas2.rect(2, 3, 6, 1, "lens");
      canvas2.rect(4, 4, 2, 2, "lens");
    } else {
      points(canvas2, [[2, 3], [3, 3], [6, 3], [7, 3]], "lens");
    }
    canvas2.set(3, 1, "maskShade");
  }
  function drawSplitMask(canvas2, side) {
    if (side === "side") {
      canvas2.rect(3, 0, 4, 1, "trim");
      canvas2.rect(3, 1, 5, 5, "trim");
      canvas2.rect(6, 1, 2, 5, "mask");
      canvas2.set(8, 4, "mask");
      canvas2.set(7, 3, "lens");
      return;
    }
    const [left, right] = side === "back" ? ["trim", "mask"] : ["mask", "trim"];
    canvas2.rect(3, 0, 2, 1, left);
    canvas2.rect(5, 0, 2, 1, right);
    canvas2.rect(2, 1, 3, 5, left);
    canvas2.rect(5, 1, 3, 5, right);
    if (side === "front") {
      points(canvas2, [[5, 4], [6, 4]], "lens");
    }
  }
  var PLANET_MAP = [
    "LL....CC..LLL......C",
    "LLL..CCCC..LL...LL..",
    ".LL.......LLL..LLLL.",
    "..........L...CCLL..",
    "....................",
    "....................",
    "..LLL.....CC....LL..",
    ".LLLLL..CCC....LLL..",
    "..LL.........LL....C",
    "CC.......LLL....CC.."
  ];
  var PLANET_ROWS = [[2, 7], [1, 8], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [0, 9], [1, 8], [2, 7]];
  function drawPlanet(canvas2, view) {
    const { side, pose, step } = view;
    canvas2.rect(0, -2, 10, 18, null);
    let top = 2;
    if (pose === "down") {
      top = 6;
    } else if (pose === "sleep") {
      top = 5;
    } else if (view.seated) {
      top = 4;
    } else if (pose === "cheer") {
      top = step === 0 ? 0 : 2;
    } else if (pose === "panic") {
      top = step % 2 === 0 ? 1 : 3;
    } else if (isStepping(pose)) {
      top = 2 - step % 2;
    }
    const turn = (side === "back" ? 10 : side === "side" ? 15 : 0) + (isStepping(pose) ? step * 5 : 0);
    PLANET_ROWS.forEach(([from, to], row) => {
      for (let x = from; x <= to; x++) {
        const ground2 = PLANET_MAP[row][(x + turn) % 20];
        let key = ground2 === "L" ? "partA" : ground2 === "C" ? "partB" : "skin";
        if (key === "skin" && (x === to || row === 9 || row === 8 && x >= 6)) {
          key = "skinShade";
        }
        canvas2.set(x, top + row, key);
      }
    });
    for (const [x, y] of [[2, 1], [3, 1], [1, 2]]) {
      if (canvas2.get(x, top + y) === "skin") {
        canvas2.set(x, top + y, "partC");
      }
    }
    canvas2.rect(0, top + 4, 10, 2, "mask");
    if (side === "back") {
      return;
    }
    const left = side === "front" ? 3 : 5;
    canvas2.rect(left, top + 3, 4, 4, "mask");
    points(canvas2, [
      [left + 1, top + 3],
      [left + 2, top + 3],
      [left, top + 4],
      [left + 3, top + 4],
      [left, top + 5],
      [left + 3, top + 5],
      [left + 1, top + 6],
      [left + 2, top + 6]
    ], "emblem");
  }

  // src/officeBrawls.ts
  var BRAWL_FREQUENCIES = ["off", "rare", "normal", "often"];
  function brawlFrequency(value) {
    return BRAWL_FREQUENCIES.includes(value) ? value : "normal";
  }
  var MELEE = 1.1;
  var RUN = 5.6;
  function power(move2, style, color, words, cries, options = {}) {
    const ranged = style !== "punch" && style !== "flurry" && style !== "slam" && style !== "sword";
    return { move: move2, style, color, reach: options.reach ?? (ranged ? 3 : MELEE), flies: options.flies === true, speed: options.speed ?? RUN, words, cries };
  }
  var RING_WORDS = ["FWOOSH!", "KRANG!", "WHAMM!", "SHOOM!"];
  var HERO_POWERS = {
    superman: power("heat vision", "laser", "#FF3030", ["ZARK!", "SIZZLE!", "POW!"], ["Up, up, and\u2014POW!", "Easy now.", "I'm holding back."], { flies: true }),
    batman: power("batarang", "thrown", "#2A2C33", ["THWACK!", "KRAK!", "BAM!"], ["I'm Batman.", "Always be prepared.", "Predictable."], { reach: 3.5 }),
    wonderWoman: power("Lasso of Truth", "lasso", "#F2C230", ["YOINK!", "THWIP!", "WHAM!"], ["For Themyscira!", "Great Hera!", "Tell the truth!"]),
    flash: power("super-speed flurry", "flurry", "#FFD21F", ["ZIP!", "ZAP!", "ZOOM!", "WHOOSH!"], ["Fastest man alive!", "Too slow!", "Blink and you miss it."], { speed: 11 }),
    greenLantern: power("ring construct", "ring", "#3DDC84", RING_WORDS, ["In brightest day!", "Ring, give me a hammer!", "Will power!"], { flies: true }),
    aquaman: power("tidal wave", "sonic", "#3FA7D6", ["SPLOOSH!", "KER-SPLASH!", "GLUB!"], ["For Atlantis!", "Outrageous!", "Feel the tide!"]),
    cyborg: power("sonic cannon", "laser", "#9FE6FF", ["BZZT!", "VWOOM!", "KZZT!"], ["Booyah!", "Locked on.", "Running the numbers\u2026"], { reach: 3.2 }),
    martianManhunter: power("phase-through punch", "punch", "#3E9B4F", ["WHUMP!", "THOOM!", "POW!"], ["I read your next move.", "Hello, Megan.", "Oreo break after this."], { flies: true }),
    greenArrow: power("boxing-glove arrow", "arrow", "#2F7D32", ["THWOK!", "BOINK!", "FWIP!"], ["Bullseye!", "Trick arrow!", "Should've ducked."], { reach: 3.6 }),
    shazam: power("lightning", "bolt", "#FFE14A", ["KRA-KOOM!", "ZAKK!", "SHAZAM!"], ["SHAZAM!", "Holy moley!", "Wisdom of Solomon!"], { flies: true }),
    robin: power("birdarang", "thrown", "#C3202F", ["THWACK!", "BIFF!", "ZONK!"], ["Holy haymaker!", "Bird's the word!", "Batman taught me that."], { reach: 3.2 }),
    nightwing: power("escrima sticks", "flurry", "#2A6BD1", ["KRAK!", "WHAP!", "TAK!"], ["Nice and easy.", "Acrobatics, baby!", "Flip!"], { speed: 7 }),
    supergirl: power("heat vision", "laser", "#FF3030", ["ZARK!", "SIZZLE!", "WHAM!"], ["For Krypton!", "Try to keep up!", "Up we go!"], { flies: true }),
    batgirl: power("batarang", "thrown", "#F2C230", ["WHAP!", "BAM!", "THWACK!"], ["Oracle's watching.", "Gotcha!", "Burnside rules!"], { reach: 3.2 }),
    hawkman: power("Nth metal mace", "slam", "#C9A24A", ["KRUNCH!", "THOOM!", "WHAMM!"], ["Thanagar strikes!", "Taste the mace!", "AAARGH!"], { flies: true }),
    zatanna: power("backwards spell", "magic", "#C08BFF", ["!WOP", "!MAB", "!KCAW"], ["!ti hctaB", "!pots", "Abracadabra!"], { reach: 3.2 }),
    raven: power("dark magic", "bolt", "#B04BFF", ["AZARATH!", "THOOM!", "SHHH!"], ["Azarath Metrion Zinthos!", "I'm not in the mood.", "Leave me alone."], { flies: true }),
    starfire: power("starbolts", "fireball", "#7CF06A", ["FWOOM!", "BLAZZ!", "ZOOM!"], ["Glorious battle!", "Do you yield?", "X'hal!"], { flies: true }),
    beastBoy: power("gorilla punch", "slam", "#6CC24A", ["GROAR!", "THUD!", "OOK!"], ["Dude!", "Gorilla time!", "Whoa, did you see that?"]),
    blueBeetle: power("scarab cannon", "laser", "#3FA7FF", ["VZZT!", "KZOOM!", "BZOW!"], ["Khaji Da, help!", "Arm cannon!", "Ay, dios m\xEDo!"], { flies: true }),
    hawkgirl: power("mace", "slam", "#E8C04A", ["KRUNCH!", "WHAM!", "THOOM!"], ["Thanagarian justice!", "Hit 'em hard!", "My turn!"], { flies: true }),
    blackCanary: power("Canary Cry", "sonic", "#E9F4FF", ["SKREEE!", "WHAAA!", "SKRONK!"], ["Cover your ears!", "Pretty bird, huh?", "AAAAAAH!"]),
    atom: power("shrinking flurry", "flurry", "#2A5BD0", ["TINY POW!", "PING!", "BIP!"], ["Size isn't everything!", "Down to the atom!", "Up here\u2014no, down here!"], { speed: 7 }),
    firestorm: power("nuclear fire", "fireball", "#FF9A1F", ["FWOOM!", "KA-BLAM!", "SIZZLE!"], ["Flame on\u2014wait, wrong guy.", "Nuclear man!", "Professor, now?"], { flies: true }),
    vixen: power("animal spirit", "slam", "#F0841E", ["RAWR!", "SNARL!", "WHAM!"], ["Strength of the elephant!", "Speed of the cheetah!", "Tantu Totem!"]),
    huntress: power("crossbow bolt", "arrow", "#8A3FD1", ["THWIP!", "THUNK!", "FWIP!"], ["Nobody's helpless.", "Fair warning.", "Bullseye."], { reach: 3.4 }),
    batwoman: power("batarang", "thrown", "#C8202A", ["THWACK!", "WHAP!", "KRAK!"], ["Gotham's mine too.", "Bat-time.", "Lights out."], { reach: 3.2 }),
    redHood: power("rubber bullets", "thrown", "#F2C230", ["BLAM!", "BANG!", "PWING!"], ["Relax, they're rubber.", "Hey, Bruce.", "Not pulling punches."], { reach: 3.6 }),
    superboy: power("tactile telekinesis", "slam", "#C3202F", ["WHAMM!", "KRAKA!", "THOOM!"], ["I'm not a kid!", "Conner, not Superboy.", "Watch this!"], { flies: true }),
    powerGirl: power("super-strength", "slam", "#2456C6", ["WHAMM!", "POW!", "KA-POW!"], ["Don't make me hit you.", "Eyes up here.", "Kara, two."], { flies: true }),
    steel: power("sledgehammer", "slam", "#B8C2CC", ["KLANG!", "BONG!", "THOOM!"], ["Hammer time.", "Engineering!", "Built to last."], { flies: true }),
    kidFlash: power("super-speed flurry", "flurry", "#FFD21F", ["ZIP!", "ZOOM!", "WHOOSH!"], ["Crash and burn!", "Gotta go fast!", "Whelmed!"], { speed: 10 }),
    wonderGirl: power("lasso", "lasso", "#F2C230", ["YOINK!", "WHAM!", "THWIP!"], ["Daughter of Zeus!", "Lasso up!", "My turn!"], { flies: true }),
    atrocitus: power("rage plasma", "fireball", "#E0342C", ["RAAGH!", "SPLURT!", "FWOOM!"], ["With blood and rage!", "RAAAGH!", "Burn!"], { flies: true }),
    larfleeze: power("orange construct", "ring", "#F28C28", ["MINE!", "GRAB!", "WHAMM!"], ["MINE!", "That's mine too!", "I want it!"], { flies: true }),
    sinestro: power("fear construct", "ring", "#F5D02E", RING_WORDS, ["Fear me!", "In blackest day\u2026", "Pathetic."], { flies: true }),
    saintWalker: power("hope construct", "ring", "#4FA8FF", RING_WORDS, ["All will be well.", "Have hope!", "Peace, friend."], { flies: true }),
    indigoOne: power("compassion construct", "ring", "#6A4FD8", RING_WORDS, ["Nok!", "Tor lorek san\u2026", "Feel it."], { flies: true }),
    starSapphire: power("love construct", "ring", "#FF6FB8", ["SMOOCH!", "WHAMM!", "SHOOM!"], ["For love!", "My heart's in it!", "Love conquers all!"], { flies: true }),
    blackHand: power("black ring", "ring", "#8A8F99", ["RISE!", "WHUMP!", "SHOOM!"], ["Rise.", "Everybody dies.", "Death is peace."], { flies: true }),
    whiteLantern: power("white light construct", "ring", "#F4F4FF", ["FWOOSH!", "SHINE!", "WHAMM!"], ["All the colors!", "Got a new trick.", "Watch the art!"], { flies: true }),
    mogo: power("gravity", "ring", "#4FA84A", ["MOGO!", "THOOM!", "KRUNCH!"], ["Mogo doesn't socialize.", "Mogo is here.", "\u2026"], { flies: true, speed: 3 }),
    constantine: power("hellfire spell", "magic", "#FF8A3A", ["FWOOM!", "BLIMEY!", "POOF!"], ["Bloody hell.", "Got a light?", "Hold my cigarette."], { reach: 3.2 }),
    swampThing: power("vines", "vines", "#4A9A2C", ["SPLORCH!", "THWUMP!", "SKRITCH!"], ["The Green speaks.", "Rooted.", "Grow."], { reach: 3.2, speed: 3.6 }),
    doctorFate: power("ankh blast", "magic", "#F2C230", ["NABU!", "FWOOM!", "SHAZOOM!"], ["Nabu wills it.", "Fate decides.", "By the Helmet!"], { flies: true, reach: 3.2 }),
    boosterGold: power("power gauntlets", "laser", "#F2C230", ["PEW!", "ZORT!", "BZAP!"], ["Sponsored by\u2014POW!", "Skeets, tell 'em!", "From the future!"], { flies: true }),
    plasticMan: power("stretch punch", "stretch", "#E8282B", ["BOING!", "SPROING!", "SPLAT!"], ["Stretch!", "Boing boing!", "Is this thing on?"], { reach: 3.6 }),
    blackLightning: power("lightning", "bolt", "#7FD7FF", ["KZZZT!", "ZAKK!", "BZZT!"], ["Lights out.", "Feel the power!", "Class dismissed."], { reach: 3.2 }),
    static: power("static shock", "bolt", "#5BD0FF", ["BZZT!", "ZAP!", "KRAKLE!"], ["Static shock!", "Sparkies!", "Bang-ah!"], { flies: true }),
    misterMiracle: power("Mother Box blast", "laser", "#7FE7FF", ["VWOOM!", "PING!", "ZWAP!"], ["Ta-da!", "No trap holds me!", "Escape artist!"]),
    bigBarda: power("mega rod", "slam", "#F2C230", ["KRAKA-BOOM!", "THOOM!", "WHAMM!"], ["Out of my way!", "Furies, attack!", "Scott, watch this."]),
    captainAtom: power("quantum blast", "laser", "#E0E8FF", ["ZOOM!", "KZOW!", "FWASH!"], ["Quantum field!", "Stand back!", "Captain's orders."], { flies: true }),
    stargirl: power("Cosmic Staff", "bolt", "#9FD0FF", ["ZING!", "TWINKLE!", "ZAPP!"], ["Cosmic Staff!", "Whoa, it worked!", "JSA, baby!"], { flies: true }),
    metamorpho: power("elemental fist", "slam", "#C08A4A", ["KRUMBLE!", "SPLASH!", "THOOM!"], ["Iron fist!", "Element Man!", "Rock and roll!"]),
    deathstroke: power("katana", "sword", "#D8DCE4", ["SHING!", "SLASH!", "KLANG!"], ["I'm the best there is.", "Contract's a contract.", "Too slow."])
  };
  function heroPower(hero) {
    return HERO_POWERS[hero];
  }
  function heroName(hero) {
    const label2 = heroSpec(hero)?.label ?? hero;
    return label2.replace(/\s*\(.*\)$/, "").replace(/^The /, "");
  }
  function strikeSeconds(style) {
    switch (style) {
      case "punch":
      case "sword":
        return 0.55;
      case "flurry":
        return 0.45;
      case "slam":
        return 0.7;
      default:
        return 0.8;
    }
  }
  function knockdownChance(style) {
    return style === "slam" ? 0.45 : style === "punch" || style === "sword" ? 0.3 : 0.22;
  }
  var CHALLENGE_LINES = [
    "Bring it, {foe}!",
    "{foe}! You and me!",
    "Not today, {foe}.",
    "Let's settle this, {foe}.",
    "Sparring time!",
    "Outside? No. Here.",
    "You took my parking spot, {foe}.",
    "That was MY yogurt, {foe}.",
    "Who's stronger? Let's find out.",
    "I've been waiting for this."
  ];
  var TAUNT_LINES = [
    "Is that all you've got, {foe}?",
    "Missed me!",
    "Ha!",
    "You call that a punch?",
    "Ow! Okay, okay.",
    "Getting tired, {foe}?",
    "Watch the monitors!",
    "Not the coffee machine!",
    "My turn!",
    "Hold still!"
  ];
  var WOKEN_LINES = ["Huh? Oh, it's ON.", "Who woke me?!", "Five more min\u2014FIGHT?", "I was resting my eyes!"];
  var UP_LINES = ["I'm good!", "Lucky shot.", "Ow.", "That tickled.", "Is it over?", "Still standing\u2026 now."];
  var WIN_LINES = ["Undefeated!", "Good spar.", "Who's next?", "Still got it.", "Same time tomorrow?", "Too easy."];
  var LOSE_LINES = ["I let you win.", "Rematch.", "My cape got caught.", "Best two out of three?", "I wasn't ready.", "Okay, okay. Good one."];
  var DRAW_LINES = ["Call it a draw?", "Truce.", "Back to work, I guess.", "Lunch?", "We'll finish this later."];
  var CROWD_LINES = [
    "FIGHT! FIGHT! FIGHT!",
    "My money's on {hero}!",
    "Not again\u2026",
    "Who's paying for that wall?",
    "Someone get HR.",
    "They do this every week.",
    "Ooh!",
    "That's gotta hurt.",
    "Go {hero}!",
    "Mind the plants!",
    "Is this a team-building thing?",
    "Popcorn, anyone?"
  ];
  var WORKER_LINES = ["Some of us are WORKING.", "Take it outside!", "Keep it down!", "Can you not?", "Headphones on.", "Ugh, heroes."];
  function fillLine(line2, names) {
    return line2.replace("{foe}", names.foe ?? "pal").replace("{hero}", names.hero ?? "the cape");
  }
  var BRAWL_MINUTES = {
    rare: { minutes: 15, floor: 120 },
    normal: { minutes: 6, floor: 45 },
    often: { minutes: 2.5, floor: 25 }
  };
  function brawlGap(random2, frequency, heroes, first = false) {
    if (frequency === "off" || heroes < 2) {
      return Number.POSITIVE_INFINITY;
    }
    const { minutes, floor } = BRAWL_MINUTES[frequency];
    const mean = minutes * 60 / (heroes - 1);
    const gap = Math.max(floor, mean * (0.6 + random2() * 0.8));
    return first ? gap / 2 : gap;
  }
  var MAX_BRAWLERS = 6;
  function planBrawl(random2, candidates) {
    if (candidates.length < 2) {
      return void 0;
    }
    const pool = [...candidates];
    for (let index = pool.length - 1; index > 0; index--) {
      const swap = Math.floor(random2() * (index + 1)) % (index + 1);
      [pool[index], pool[swap]] = [pool[swap], pool[index]];
    }
    const most = Math.min(MAX_BRAWLERS, pool.length);
    const size = Math.min(most, 2 + Math.floor(random2() * (most - 1)));
    const chosen = pool.slice(0, size);
    const fighters = chosen.map((fighter, index) => {
      const partner = index ^ 1;
      const foe = partner < chosen.length ? chosen[partner] : chosen[Math.floor(random2() * (chosen.length - 1)) % (chosen.length - 1)];
      return { id: fighter.id, hero: fighter.hero, foeId: foe.id };
    });
    return { fighters, length: 10 + size * 2 + random2() * 6 };
  }

  // src/pixelRaces.ts
  var RACE_IDS = [
    "human",
    "orc",
    "goblin",
    "elf",
    "darkElf",
    "dwarf",
    "greyAlien",
    "greenAlien",
    "demon",
    "vampire",
    "zombie",
    "skeleton",
    "troll",
    "gnome",
    "fae",
    "undine",
    "lizardfolk",
    "catfolk",
    "wolffolk",
    "minotaur",
    "robot",
    "cyclops",
    "squidfolk",
    "mushroom",
    "golem",
    "ghost",
    "slime",
    "dryad",
    "jackalfolk",
    "harpy",
    "centaur",
    "naga",
    "merfolk",
    "satyr",
    "dragonkin",
    "ogre"
  ];
  var HUMAN_SKINS2 = ["#F9D4B4", "#EDB98A", "#D08B5B", "#AE5D29", "#8D4A28", "#614335"];
  var HUMAN_HAIRS2 = ["#2C1B12", "#5A3825", "#A0522D", "#D9A441", "#E8D9A0", "#B8B8B8", "#E2504B", "#2E2E2E"];
  var BALD = ["bald"];
  var HATLESS = ["cap", "headphones"];
  var BEARDLESS = ["beard", "fullBeard"];
  var IVORY = "#F2EAD3";
  var BONE = "#E8DCC0";
  var GOLD2 = "#E8B931";
  var DARK = "#1A1A22";
  function both(canvas2, points3, key) {
    for (const [x, y] of points3) {
      canvas2.set(x, y, key);
      canvas2.set(9 - x, y, key);
    }
  }
  function points2(canvas2, list, key) {
    for (const [x, y] of list) {
      canvas2.set(x, y, key);
    }
  }
  function sway(view) {
    return isStepping(view.pose) ? view.step === 1 ? -1 : view.step === 3 ? 1 : 0 : 0;
  }
  function clearLegs(canvas2, fromY = 13) {
    canvas2.rect(0, fromY, 10, 16 - fromY, null);
  }
  function pointedEars(canvas2, view) {
    if (view.side === "side") {
      points2(canvas2, [[4, 3], [3, 2], [2, 1]], "skin");
      canvas2.set(4, 4, "skinShade");
      return;
    }
    both(canvas2, [[1, 3], [1, 2], [0, 1]], "skin");
  }
  function topEars(canvas2, view, tall, inner) {
    if (view.side === "side") {
      points2(canvas2, [[4, 0], [5, 0], [4, -1]], "skin");
      if (tall) {
        canvas2.set(4, -2, "skin");
      }
      return;
    }
    both(canvas2, [[2, 0], [3, 0], [2, -1]], "skin");
    if (tall) {
      both(canvas2, [[2, -2]], "skin");
    }
    if (inner !== void 0 && view.side === "front") {
      both(canvas2, [[2, 0]], inner);
    }
  }
  function snout(canvas2, view, muzzle, nose) {
    if (view.side === "side") {
      canvas2.rect(8, 4, 2, 2, muzzle);
      canvas2.set(9, 4, nose);
      return;
    }
    if (view.side === "front") {
      canvas2.rect(3, 5, 4, 2, muzzle);
      canvas2.rect(4, 5, 2, 1, nose);
    }
  }
  function tusks(canvas2, view) {
    if (view.side === "front") {
      both(canvas2, [[3, 5]], "markA");
    } else if (view.side === "side") {
      canvas2.set(8, 5, "markA");
    }
  }
  function tail(canvas2, view, key, tip) {
    const swing = sway(view);
    if (view.side === "side") {
      points2(canvas2, [[2, 11], [1, 12], [0, 12 + swing]], key);
      if (tip !== void 0) {
        canvas2.set(0, 13 + swing, tip);
      }
    } else if (view.side === "back") {
      points2(canvas2, [[5, 12], [6, 13], [7 + swing, 14]], key);
      if (tip !== void 0) {
        canvas2.set(8 + swing, 14, tip);
      }
    } else {
      points2(canvas2, [[9, 11 + swing], [9, 10 + swing]], key);
      if (tip !== void 0) {
        canvas2.set(9, 9 + swing, tip);
      }
    }
  }
  function wings(canvas2, view, membrane, edge) {
    if (view.side === "back") {
      both(canvas2, [[0, 6], [0, 7], [0, 8], [0, 9], [1, 6], [1, 7], [1, 8]], membrane);
      both(canvas2, [[0, 5], [1, 5], [0, 10]], edge);
    } else if (view.side === "front") {
      both(canvas2, [[0, 5], [0, 6], [0, 7]], membrane);
      both(canvas2, [[0, 4]], edge);
    } else {
      canvas2.rect(1, 6, 2, 5, membrane);
      points2(canvas2, [[2, 5], [1, 5], [0, 7]], edge);
    }
  }
  function centaurBody(canvas2, view) {
    const swing = sway(view);
    const hands = [0, 1, 8, 9].filter((x) => canvas2.get(x, 11) === "skin");
    if (view.side === "side") {
      const hand = canvas2.get(5 + Math.max(-1, Math.min(1, swing)), 11) === "skin";
      clearLegs(canvas2, 10);
      canvas2.rect(3, 10, 4, 1, "shirtShade");
      if (view.seated) {
        canvas2.rect(1, 11, 7, 3, "markA");
        canvas2.rect(1, 14, 7, 1, "markAShade");
        points2(canvas2, [[2, 15], [3, 15], [6, 15], [7, 15]], "markB");
        points2(canvas2, [[0, 11], [0, 12], [0, 13]], "hair");
        return;
      }
      canvas2.rect(1, 11, 8, 2, "markA");
      canvas2.rect(1, 13, 8, 1, "markAShade");
      canvas2.set(8, 11, "markAShade");
      const front = 7 + swing;
      const back = 2 - swing;
      canvas2.rect(front, 14, 1, 1, "markA");
      canvas2.rect(back, 14, 1, 1, "markAShade");
      canvas2.set(front - 1, 14, "markAShade");
      canvas2.set(back + 1, 14, "markA");
      canvas2.rect(front - 1, 15, 2, 1, "markB");
      canvas2.rect(back, 15, 2, 1, "markB");
      points2(canvas2, [[0, 11], [0, 12], [0, 13], [0, 14 - Math.abs(swing)]], "hair");
      if (hand) {
        canvas2.set(5, 10, "skin");
      }
      return;
    }
    clearLegs(canvas2, 11);
    canvas2.rect(1, 11, 8, 2, "markA");
    canvas2.rect(2, 13, 6, 1, "markAShade");
    hands.forEach((x) => canvas2.set(x, 10, "skin"));
    if (view.seated) {
      canvas2.rect(1, 13, 8, 1, "markA");
      both(canvas2, [[1, 14], [2, 14], [3, 14]], "markB");
    } else {
      const leftUp = isStepping(view.pose) && view.step === 1;
      const rightUp = isStepping(view.pose) && view.step === 3;
      canvas2.rect(2, 14, 2, leftUp ? 0 : 1, "markA");
      canvas2.rect(6, 14, 2, rightUp ? 0 : 1, "markA");
      canvas2.rect(2, leftUp ? 14 : 15, 2, 1, "markB");
      canvas2.rect(6, rightUp ? 14 : 15, 2, 1, "markB");
    }
    if (view.side === "back") {
      points2(canvas2, [[4, 11], [4, 12], [5, 12], [4, 13], [5, 13], [5, 14 + Math.abs(swing)]], "hair");
    }
  }
  function nagaBody(canvas2, view) {
    const swing = sway(view);
    if (view.side === "side") {
      clearLegs(canvas2, 12);
      canvas2.rect(3, 12, 4, 1, "markA");
      canvas2.rect(4, 13, 4, 1, "markA");
      canvas2.rect(3 + swing, 14, 6, 1, "markA");
      canvas2.rect(1 - swing, 15, 8, 1, "markAShade");
      points2(canvas2, [[6, 12], [7, 13]], "markB");
      canvas2.set(0, 15 - (swing === 0 ? 0 : 1), "markAShade");
      return;
    }
    clearLegs(canvas2, 12);
    canvas2.rect(2, 12, 6, 1, "markA");
    canvas2.rect(3, 13, 4, 1, "markA");
    canvas2.rect(2 + swing, 14, 6, 1, "markA");
    canvas2.rect(1 + swing, 15, 8, 1, "markAShade");
    if (view.side === "front") {
      canvas2.rect(4, 12, 2, 2, "markB");
    } else {
      canvas2.set(9, 15, "markAShade");
    }
  }
  function merfolkBody(canvas2, view) {
    const swing = sway(view);
    clearLegs(canvas2, 12);
    if (view.side === "side") {
      canvas2.rect(3, 12, 4, 1, "markA");
      canvas2.rect(4, 13, 3, 1, "markA");
      canvas2.rect(5, 14, 3, 1, "markAShade");
      points2(canvas2, [[8, 13 + swing], [8, 14], [9, 15], [8, 15], [7, 15]], "markB");
      return;
    }
    canvas2.rect(2, 12, 6, 1, "markA");
    canvas2.rect(3, 13, 4, 1, "markA");
    canvas2.rect(4, 14, 2, 1, "markAShade");
    canvas2.rect(2 + swing, 15, 2, 1, "markB");
    canvas2.rect(6 + swing, 15, 2, 1, "markB");
    canvas2.rect(4 + swing, 15, 2, 1, "markAShade");
  }
  function satyrLegs(canvas2, view) {
    canvas2.recolor("pants", "markA", 13);
    canvas2.recolor("pantsShade", "markAShade", 13);
    canvas2.recolor("skin", "markA", 13, 14);
    canvas2.recolor("shoes", "markB");
    if (view.side === "side" && !view.seated && !isStepping(view.pose)) {
      clearLegs(canvas2, 13);
      canvas2.rect(4, 13, 2, 1, "markA");
      canvas2.rect(3, 14, 2, 1, "markAShade");
      canvas2.rect(4, 15, 2, 1, "markB");
    }
    canvas2.each((key, x, y) => {
      if (key === "markA" && y >= 13 && (x + y) % 2 === 0) {
        canvas2.set(x, y, "markAShade");
      }
      if (key === "markB" && canvas2.get(x, y - 1) === null && view.side !== "side") {
        canvas2.set(x, y - 1, "markAShade");
      }
    });
  }
  function sheet(canvas2, view) {
    for (const [from, to] of [["shirt", "skin"], ["shirtShade", "skinShade"], ["pants", "skinShade"], ["pantsShade", "skinShade"], ["sleeve", "skin"], ["sleeveShade", "skinShade"]]) {
      canvas2.recolor(from, to);
    }
    clearLegs(canvas2, 13);
    const left = view.side === "side" ? 3 : 2;
    const width2 = view.side === "side" ? 5 : 6;
    canvas2.rect(left, 13, width2, 1, "skin");
    const phase = view.step % 2;
    for (let x = left + phase; x < left + width2; x += 2) {
      canvas2.set(x, 14, "skinShade");
    }
  }
  function blob(canvas2, view) {
    const squish = isStepping(view.pose) && view.step % 2 === 1;
    clearLegs(canvas2, 13);
    canvas2.rect(1, 13, 8, 1, "skin");
    canvas2.rect(squish ? 1 : 0, 14, squish ? 8 : 10, 1, "skin");
    canvas2.rect(squish ? 1 : 0, 15, squish ? 8 : 10, 1, "skinShade");
    if (view.side !== "side") {
      both(canvas2, [[2, 1]], "markA");
      canvas2.set(2, 1, null);
      canvas2.set(7, 1, null);
      if (view.side === "front") {
        canvas2.set(3, 2, "markA");
      }
    } else {
      canvas2.set(3, 1, null);
      canvas2.set(6, 2, "markA");
    }
  }
  var RACES = [
    { id: "human", label: "Human" },
    {
      id: "orc",
      label: "Orc",
      skins: ["#6B8E3A", "#5A7D2E", "#7A9A4A", "#4E6B2A"],
      hairs: ["#1A1A1A", "#2C1B12", "#3B3B3B"],
      hairStyles: ["bald", "mohawk", "short", "long", "bun"],
      eyes: ["#C0392B", "#1A1A2E"],
      marks: [[IVORY], [IVORY], [IVORY]],
      size: "big",
      draw: (canvas2, view) => {
        tusks(canvas2, view);
        if (view.side === "front") {
          canvas2.rect(3, 3, 4, 1, "skinShade");
          both(canvas2, [[1, 3]], "skin");
        } else if (view.side === "side") {
          canvas2.rect(5, 3, 3, 1, "skinShade");
        }
      }
    },
    {
      id: "goblin",
      label: "Goblin",
      skins: ["#9DB84A", "#8FAE3E", "#A9C25A", "#7FA03A"],
      hairs: ["#2C1B12", "#4A3A2A", "#1A1A1A"],
      hairStyles: ["bald", "bald", "spiky", "mohawk"],
      eyes: ["#E8C12A", "#E04A2A"],
      marks: [["#C77A5A"], [IVORY], [IVORY]],
      size: "short",
      draw: (canvas2, view) => {
        if (view.side === "side") {
          points2(canvas2, [[3, 3], [2, 2], [1, 1]], "skin");
          canvas2.set(2, 3, "skinShade");
          points2(canvas2, [[8, 4], [9, 5], [8, 5]], "skin");
          return;
        }
        both(canvas2, [[1, 2], [1, 3], [0, 2], [0, 1]], "skin");
        both(canvas2, [[1, 3]], "markA");
      }
    },
    {
      id: "elf",
      label: "Elf",
      skins: ["#F9D4B4", "#EDB98A", "#F3E0C8", "#D08B5B"],
      hairs: ["#E8D9A0", "#F2E6C8", "#D9A441", "#2C1B12", "#A0522D", "#E8E8F0"],
      hairStyles: ["long", "long", "bob", "bun", "short"],
      eyes: ["#2E86AB", "#4CB944", "#1A1A2E"],
      draw: pointedEars
    },
    {
      id: "darkElf",
      label: "Dark Elf",
      skins: ["#6E5F86", "#5C4F73", "#7D6E94", "#4E4462"],
      hairs: ["#F2F2F2", "#D9D9E8", "#C8C8D8"],
      hairStyles: ["long", "long", "bob", "mohawk", "bun"],
      eyes: ["#E04A4A", "#F2A93B"],
      draw: pointedEars
    },
    {
      id: "dwarf",
      label: "Dwarf",
      hairs: ["#A0522D", "#E2504B", "#5A3825", "#D9A441", "#B8B8B8", "#2C1B12"],
      hairStyles: ["bald", "short", "long", "bun"],
      beard: true,
      size: "short",
      marks: [[GOLD2], [GOLD2], [GOLD2]],
      draw: (canvas2, view) => {
        if (view.side === "front") {
          canvas2.set(4, 7, "markA");
        }
      }
    },
    {
      id: "greyAlien",
      label: "Grey Alien",
      skins: ["#A9B1B8", "#9AA3AA", "#B8C0C6", "#8E979E"],
      hairStyles: BALD,
      marks: [["#0B0B12"], ["#5A6A7A"], ["#0B0B12"]],
      blocks: [...HATLESS, ...BEARDLESS],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          canvas2.rect(3, -1, 4, 1, "skin");
          canvas2.rect(2, 0, 6, 1, "skin");
          canvas2.rect(2, 1, 1, 3, "skin");
          canvas2.set(8, 4, null);
          points2(canvas2, [[6, 3], [7, 3], [7, 4]], "markA");
          canvas2.set(6, 4, "skin");
          canvas2.set(4, 6, null);
          return;
        }
        canvas2.rect(3, -1, 4, 1, "skin");
        canvas2.rect(2, 0, 6, 1, "skin");
        both(canvas2, [[1, 1], [1, 2], [1, 3]], "skin");
        canvas2.set(2, 6, null);
        if (view.side === "front") {
          canvas2.rect(3, 4, 4, 1, "skin");
          both(canvas2, [[2, 3], [3, 3], [3, 4]], "markA");
          canvas2.rect(4, 6, 2, 1, "skinShade");
          canvas2.set(3, 6, null);
          canvas2.set(6, 6, null);
        }
      }
    },
    {
      id: "greenAlien",
      label: "Green Alien",
      skins: ["#7BD389", "#5FC46F", "#8EE0A0", "#6CC9B0"],
      hairStyles: BALD,
      eyes: ["#1A1A2E", "#D7263D"],
      marks: [["#4E9A5B"], ["#F2E14C", "#F28FB8", "#7CF2E0"], ["#1A1A2E"]],
      blocks: ["cap", ...BEARDLESS],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          points2(canvas2, [[5, 0], [6, -1]], "markA");
          canvas2.set(7, -2, "markB");
          points2(canvas2, [[4, 0], [3, -1]], "markA");
          canvas2.set(3, -2, "markB");
          return;
        }
        both(canvas2, [[3, 0], [2, -1]], "markA");
        both(canvas2, [[2, -2]], "markB");
        if (view.side === "front") {
          canvas2.set(4, 3, "eye");
        }
      }
    },
    {
      id: "demon",
      label: "Demon",
      skins: ["#C0392B", "#A93226", "#D35445", "#8E2C48"],
      hairs: ["#1A1A1A", "#2C1B12", "#3B2142"],
      hairStyles: ["long", "short", "bob", "bald", "spiky"],
      eyes: ["#F5D04A"],
      marks: [[BONE, "#C9B8A0", "#F2E6C8"], ["#4A3A3A"], ["#8E2C48"]],
      blocks: ["cap"],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          points2(canvas2, [[5, 0], [5, -1], [4, -2]], "markA");
        } else {
          both(canvas2, [[2, 0], [1, -1], [2, -2]], "markA");
        }
        tail(canvas2, view, "skinShade", "markA");
      }
    },
    {
      id: "vampire",
      label: "Vampire",
      skins: ["#EDE6E3", "#DCD6E0", "#F2ECEA"],
      hairs: ["#111111", "#2C1B12", "#3A3A4A", "#E8E8F0"],
      hairStyles: ["short", "short", "long", "bob"],
      eyes: ["#C0392B"],
      marks: [["#2A0F17", "#1A1A22"], ["#FFFFFF"], ["#8E1B2B"]],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          points2(canvas2, [[2, 5], [2, 6], [3, 6], [2, 7]], "markA");
          canvas2.set(7, 6, "markB");
          return;
        }
        both(canvas2, [[2, 6], [1, 5], [1, 6], [1, 7]], "markA");
        if (view.side === "front") {
          both(canvas2, [[2, 7]], "markC");
          both(canvas2, [[4, 6]], "markB");
          if (view.hairStyle !== "bald") {
            canvas2.rect(4, 2, 2, 1, "hair");
          }
        } else {
          canvas2.rect(2, 6, 6, 1, "markA");
        }
      }
    },
    {
      id: "zombie",
      label: "Zombie",
      skins: ["#8FA67A", "#7E9670", "#9DAF8A", "#A0A88A"],
      hairs: ["#4A4A3A", "#6A5A4A", "#3A3A3A"],
      hairStyles: ["short", "long", "bald", "spiky"],
      marks: [["#E6E6D0"], ["#5A2A2A"], ["#6A7A5A"]],
      draw: (canvas2, view) => {
        if (view.side === "front") {
          canvas2.set(3, 4, "markA");
          canvas2.set(6, 4, "markB");
          canvas2.set(5, 2, "markC");
          canvas2.set(7, 11, "skin");
          canvas2.set(6, 10, "skin");
        } else if (view.side === "side") {
          canvas2.set(6, 4, "markA");
          canvas2.set(5, 11, "skin");
        }
      }
    },
    {
      id: "skeleton",
      label: "Skeleton",
      skins: ["#E8E4D4", "#DCD6C4", "#F0ECE0"],
      hairStyles: BALD,
      marks: [[DARK], ["#B8B2A0"], [DARK]],
      sleeveless: true,
      blocks: BEARDLESS,
      draw: (canvas2, view) => {
        if (view.side === "front") {
          canvas2.rect(3, 3, 1, 2, "markA");
          canvas2.rect(6, 3, 1, 2, "markA");
          canvas2.set(4, 5, "markB");
          canvas2.set(5, 5, "markB");
          [3, 5].forEach((x) => canvas2.set(x, 6, "markB"));
        } else if (view.side === "side") {
          canvas2.rect(6, 3, 1, 2, "markA");
          canvas2.set(8, 4, null);
          canvas2.set(7, 6, "markB");
          canvas2.set(5, 6, "markB");
        }
      }
    },
    {
      id: "troll",
      label: "Troll",
      skins: ["#7F9AA8", "#6E8B8F", "#8BA3A0", "#6A8A7A"],
      hairs: ["#3D6B4F", "#E2504B", "#2E2E2E", "#7C5CE0"],
      hairStyles: ["mohawk", "mohawk", "spiky", "long"],
      eyes: ["#F2C94C"],
      marks: [[IVORY], [IVORY], [IVORY]],
      size: "big",
      draw: (canvas2, view) => {
        if (view.side === "side") {
          points2(canvas2, [[8, 4], [9, 4], [8, 5], [9, 5]], "skinShade");
          canvas2.set(7, 6, "markA");
          points2(canvas2, [[3, 3], [2, 2]], "skin");
          return;
        }
        both(canvas2, [[1, 3], [0, 2]], "skin");
        if (view.side === "front") {
          canvas2.rect(4, 4, 2, 2, "skinShade");
          both(canvas2, [[3, 6]], "markA");
        }
      }
    },
    {
      id: "gnome",
      label: "Gnome",
      hairs: ["#F2F2F2", "#E8E8E0", "#B8B8B8"],
      hairStyles: ["bald", "short", "curly"],
      marks: [["#C0392B", "#2E86AB", "#4CB944", "#7950F2"], ["#F2F2F2"], ["#F2C94C"]],
      blocks: HATLESS,
      size: "short",
      draw: (canvas2, view) => {
        if (view.side === "side") {
          canvas2.rect(2, 0, 6, 2, "markA");
          canvas2.rect(3, -1, 4, 1, "markA");
          canvas2.rect(2, -2, 3, 1, "markA");
          canvas2.set(1, -2, "markA");
          canvas2.rect(5, 6, 3, 1, "markB");
          canvas2.set(7, 5, "markB");
          return;
        }
        canvas2.rect(1, 1, 8, 1, "markA");
        canvas2.rect(2, 0, 6, 1, "markA");
        canvas2.rect(3, -1, 4, 1, "markA");
        canvas2.rect(4, -2, 3, 1, "markA");
        canvas2.set(7, -2, "markA");
        if (view.side === "front") {
          canvas2.rect(3, 6, 4, 2, "markB");
          both(canvas2, [[2, 5], [3, 5]], "markB");
        }
      }
    },
    {
      id: "fae",
      label: "Fae",
      skins: ["#F7D6E6", "#D6F0E6", "#E3DCF7", "#FCE7C8"],
      hairs: ["#F28FB8", "#8FD3F2", "#B8F28F", "#F2E28F", "#C79BF2"],
      hairStyles: ["long", "bob", "curly", "bun", "spiky"],
      eyes: ["#7950F2", "#12B886", "#E64980"],
      marks: [["#CFEFFF", "#FFD6F0", "#E0FFD6"], ["#8FC9F2", "#F28FC9", "#9FE08F"], ["#FFF6A8"]],
      draw: (canvas2, view) => {
        wings(canvas2, view, "markA", "markB");
        canvas2.set(view.side === "side" ? 1 : 9, view.step % 2 === 0 ? 3 : 2, "markC");
      }
    },
    {
      id: "undine",
      label: "Undine",
      skins: ["#5DADE2", "#48C9B0", "#76D7EA", "#5B8DEF"],
      hairs: ["#1F618D", "#2E86C1", "#17A589", "#E8F8F5"],
      hairStyles: ["long"],
      eyes: ["#0B3D5C", "#E8F8FF"],
      marks: [["#F2FBFF"], ["#A8E6FF"], ["#F2FBFF"]],
      blocks: ["cap"],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          points2(canvas2, [[4, -1], [5, -1], [6, -1], [7, 0], [3, -1]], "hair");
          points2(canvas2, [[5, -2], [6, -2], [8, 0]], "markA");
          return;
        }
        points2(canvas2, [[4, -1], [5, -1], [6, -1], [7, -1], [8, 0], [8, 1]], "hair");
        points2(canvas2, [[5, -2], [6, -2], [7, -2], [9, 0]], "markA");
        if (view.side === "front") {
          canvas2.set(2, 7, "markB");
        }
      }
    },
    {
      id: "lizardfolk",
      label: "Lizardfolk",
      skins: ["#4E9A5B", "#3D8B6E", "#7A9A3A", "#8B6E3D"],
      hairStyles: BALD,
      eyes: ["#E8C12A", "#E07B2A"],
      marks: [["#C0392B", "#E8C12A", "#2E86AB"], ["#A8C77A"], [DARK]],
      blocks: ["cap", ...BEARDLESS],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          snout(canvas2, view, "skin", "markC");
          points2(canvas2, [[3, 0], [5, 0], [2, 2], [2, 4]], "markA");
          canvas2.set(8, 5, "markB");
          canvas2.set(9, 5, "markB");
        } else {
          points2(canvas2, [[4, 0], [5, 0], [4, -1]], "markA");
          if (view.side === "front") {
            canvas2.rect(3, 5, 4, 2, "markB");
            points2(canvas2, [[4, 5], [5, 5]], "skinShade");
            points2(canvas2, [[3, 2], [6, 2]], "skinShade");
          } else {
            points2(canvas2, [[4, 2], [5, 4], [4, 6]], "markA");
          }
        }
        tail(canvas2, view, "skinShade");
      }
    },
    {
      id: "catfolk",
      label: "Catfolk",
      skins: ["#E8A15C", "#D9D2C5", "#8A8A8A", "#3A3A3A", "#C47A3A", "#F2E6D0"],
      hairs: ["#C47A3A", "#2E2E2E", "#E8D9A0", "#F2F2F2", "#8A8A8A"],
      hairStyles: ["short", "bob", "long", "spiky", "curly"],
      eyes: ["#7BC043", "#F2C94C", "#4FA3F7"],
      marks: [["#F2A6B8"], ["#F2F2F2"], ["#F2A6B8"]],
      blocks: BEARDLESS,
      draw: (canvas2, view) => {
        topEars(canvas2, view, false, "markA");
        if (view.side === "front") {
          both(canvas2, [[1, 5], [0, 4]], "markB");
          canvas2.set(4, 5, "markC");
        } else if (view.side === "side") {
          points2(canvas2, [[9, 5], [8, 5]], "markB");
          canvas2.set(8, 4, "markC");
        }
        tail(canvas2, view, "skin", "skinShade");
      }
    },
    {
      id: "wolffolk",
      label: "Wolffolk",
      skins: ["#7D7D7D", "#A0A0A0", "#5A4A3A", "#3A3A3A", "#C9B79C"],
      hairs: ["#5A5A5A", "#3A3A3A", "#8A7A6A", "#D9D9D9"],
      hairStyles: ["short", "spiky", "long", "bald"],
      eyes: ["#F2A93B", "#F2E14C", "#4FA3F7"],
      marks: [["#E8E0D0", "#D9C9A8"], [DARK], ["#5A4A3A"]],
      blocks: BEARDLESS,
      draw: (canvas2, view) => {
        topEars(canvas2, view, true, void 0);
        snout(canvas2, view, "markA", "markB");
        tail(canvas2, view, "skinShade", "markA");
      }
    },
    {
      id: "minotaur",
      label: "Minotaur",
      skins: ["#6B4E3D", "#4A3528", "#8B6E4E", "#2E2E2E", "#A0703A"],
      hairStyles: BALD,
      eyes: ["#1A1A2E", "#C0392B"],
      marks: [[BONE], ["#C9A68A", "#B8957A"], [GOLD2]],
      blocks: [...HATLESS, ...BEARDLESS],
      size: "big",
      draw: (canvas2, view) => {
        if (view.side === "side") {
          points2(canvas2, [[4, 1], [5, 0], [6, -1], [7, -1]], "markA");
          canvas2.rect(8, 4, 2, 2, "markB");
          canvas2.set(9, 4, DARK_KEY);
          canvas2.set(9, 6, "markC");
          canvas2.set(3, 2, "skin");
          return;
        }
        both(canvas2, [[1, 1], [0, 0], [0, -1], [1, -2]], "markA");
        both(canvas2, [[1, 2]], "skin");
        if (view.side === "front") {
          canvas2.rect(3, 5, 4, 2, "markB");
          both(canvas2, [[4, 5]], DARK_KEY);
          canvas2.rect(4, 7, 2, 1, "markC");
        }
      }
    },
    {
      id: "robot",
      label: "Robot",
      skins: ["#B0B8C0", "#8E9AA6", "#C9A86B", "#6E7F8E", "#D9DEE3"],
      hairStyles: BALD,
      marks: [["#4FE3F7", "#7CF27C", "#F25C5C", "#F2C94C"], ["#3A3F48"], ["#E63946"]],
      blocks: ["cap", ...BEARDLESS],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          canvas2.set(3, 6, "skin");
          canvas2.set(8, 4, null);
          canvas2.set(7, 4, "markA");
          canvas2.set(6, 4, "skin");
          points2(canvas2, [[5, 0], [5, -1]], "markB");
          canvas2.set(5, -2, "markC");
          canvas2.set(4, 3, "skinShade");
          return;
        }
        canvas2.set(2, 6, "skin");
        canvas2.set(7, 6, "skin");
        points2(canvas2, [[4, 0], [4, -1]], "markB");
        canvas2.set(4, -2, "markC");
        both(canvas2, [[1, 3], [1, 4]], "markB");
        if (view.side === "front") {
          canvas2.rect(3, 4, 4, 1, "markB");
          both(canvas2, [[3, 4]], "markA");
          [3, 5].forEach((x) => canvas2.set(x, 6, "skinShade"));
          canvas2.rect(3, 6, 4, 1, "skinShade");
          [4, 6].forEach((x) => canvas2.set(x, 6, "markB"));
        }
      }
    },
    {
      id: "cyclops",
      label: "Cyclops",
      skins: ["#9BB6D6", "#D08B5B", "#EDB98A", "#8DA77A", "#B88A6A"],
      hairs: HUMAN_HAIRS2,
      hairStyles: ["bald", "short", "curly", "mohawk"],
      marks: [["#FFFFFF"], ["#1A1A2E"], ["#4C6EF5", "#4CB944", "#A0522D"]],
      blocks: ["glasses"],
      size: "big",
      draw: (canvas2, view) => {
        if (view.side === "front") {
          canvas2.set(3, 4, "skin");
          canvas2.set(6, 4, "skin");
          canvas2.rect(4, 3, 2, 2, "markA");
          canvas2.set(4, 4, "markC");
          canvas2.set(5, 4, "markB");
          canvas2.rect(3, 2, 4, 1, "skinShade");
        } else if (view.side === "side") {
          canvas2.rect(6, 3, 2, 2, "markA");
          canvas2.set(7, 4, "markB");
          canvas2.set(6, 4, "markA");
        }
      }
    },
    {
      id: "squidfolk",
      label: "Squidfolk",
      skins: ["#9B6BB3", "#7B5BA0", "#5FA8A0", "#C77DA8"],
      hairStyles: BALD,
      eyes: ["#F5E663", "#FFFFFF"],
      marks: [["#6A4A80", "#4A7A74"], [DARK], ["#E8C8F0"]],
      blocks: [...HATLESS, ...BEARDLESS],
      draw: (canvas2, view) => {
        if (view.side === "side") {
          canvas2.rect(3, -1, 4, 1, "skin");
          canvas2.rect(2, 0, 6, 1, "skin");
          canvas2.rect(2, 1, 1, 3, "skin");
          canvas2.set(8, 4, null);
          points2(canvas2, [[7, 5], [7, 6], [7, 7], [6, 6], [6, 8], [8, 6]], "markA");
          return;
        }
        canvas2.rect(3, -1, 4, 1, "skin");
        canvas2.rect(2, 0, 6, 1, "skin");
        both(canvas2, [[1, 1], [1, 2]], "skin");
        if (view.side === "front") {
          points2(canvas2, [[3, 6], [4, 6], [5, 6], [6, 6], [3, 7], [5, 7], [4, 8], [6, 8], [3, 9]], "markA");
          canvas2.set(4, 7, "markC");
          canvas2.set(6, 7, "markC");
        }
      }
    },
    {
      id: "mushroom",
      label: "Mushroom Folk",
      skins: ["#F2E6D0", "#E8D9BC", "#F7EEDF"],
      hairStyles: BALD,
      marks: [["#D7263D", "#8B5A2B", "#7B4BB3", "#2E86C1", "#E07B2A"], ["#FFFFFF"], ["#D9C9A8"]],
      blocks: [...HATLESS, ...BEARDLESS],
      draw: (canvas2, view) => {
        canvas2.rect(3, -2, 4, 1, "markA");
        canvas2.rect(1, -1, 8, 1, "markA");
        canvas2.rect(0, 0, 10, 2, "markA");
        canvas2.rect(1, 2, 8, 1, "markC");
        if (view.side !== "side") {
          canvas2.set(0, 2, null);
          canvas2.set(9, 2, null);
        }
        points2(canvas2, [[3, -1], [7, 0], [1, 1], [5, 1]], "markB");
      }
    },
    {
      id: "golem",
      label: "Golem",
      skins: ["#8A8A80", "#7A7065", "#9A9488", "#6E6A5E"],
      hairStyles: BALD,
      marks: [["#7CF2E0", "#F2A93B", "#B07CF2"], ["#5A5650"], ["#7CF2E0"]],
      blocks: ["cap", ...BEARDLESS],
      sleeveless: true,
      size: "big",
      draw: (canvas2, view) => {
        if (view.side === "side") {
          canvas2.set(6, 4, "markA");
          canvas2.set(3, 6, "skin");
          points2(canvas2, [[4, 2], [5, 3]], "markB");
          return;
        }
        canvas2.set(2, 6, "skinShade");
        canvas2.set(7, 6, "skinShade");
        points2(canvas2, [[4, 1], [5, 2], [4, 3]], "markB");
        if (view.side === "front") {
          both(canvas2, [[3, 4]], "markA");
          canvas2.rect(3, 6, 4, 1, "markB");
        }
      }
    },
    {
      id: "ghost",
      label: "Ghost",
      skins: ["#EEF2F7", "#E3ECF5", "#F0F0FF", "#E8F7F0"],
      hairStyles: BALD,
      marks: [["#C8D4E8"], [DARK], ["#C8D4E8"]],
      blocks: ["cap", "headphones", "glasses", ...BEARDLESS],
      draw: (canvas2, view) => {
        sheet(canvas2, view);
        if (view.side === "front") {
          canvas2.rect(3, 3, 1, 2, "eye");
          canvas2.rect(6, 3, 1, 2, "eye");
          canvas2.set(2, 6, "skin");
          canvas2.set(7, 6, "skin");
        } else if (view.side === "side") {
          canvas2.rect(6, 3, 1, 2, "eye");
          canvas2.set(8, 4, null);
          canvas2.set(3, 6, "skin");
        } else {
          canvas2.set(2, 6, "skin");
          canvas2.set(7, 6, "skin");
        }
      }
    },
    {
      id: "slime",
      label: "Slime",
      skins: ["#7CD67C", "#6EC1E4", "#E46ECF", "#F2C94C", "#B07CF2"],
      hairStyles: BALD,
      marks: [["#FFFFFF"], ["#FFFFFF"], ["#FFFFFF"]],
      blocks: ["cap", ...BEARDLESS],
      draw: blob
    },
    {
      id: "dryad",
      label: "Dryad",
      skins: ["#8B5A2B", "#6B4423", "#A0703A", "#7A6A4A"],
      hairs: ["#4CB944", "#2E8B57", "#E07B2A", "#C0392B", "#F2C94C", "#F28FB8"],
      hairStyles: ["curly", "long"],
      eyes: ["#F2E14C", "#7CF27C"],
      marks: [["#5A3A1A"], ["#9BE07B", "#F2A93B", "#FFD6E8"], ["#4A2A10"]],
      blocks: ["cap"],
      sleeveless: true,
      draw: (canvas2, view) => {
        points2(canvas2, [[3, -1], [5, -1], [7, -1], [4, -2]], "hair");
        points2(canvas2, [[5, -2], [3, 0]], "markB");
        if (view.side === "front") {
          points2(canvas2, [[2, 5], [7, 3]], "markA");
        } else if (view.side === "side") {
          points2(canvas2, [[5, 5]], "markA");
        }
      }
    },
    {
      id: "jackalfolk",
      label: "Jackalfolk",
      skins: ["#1E1E24", "#2A2A30", "#3A2E24"],
      hairStyles: BALD,
      eyes: ["#F2C94C", "#7CF2E0"],
      marks: [[GOLD2], ["#14141A"], ["#2E86AB", "#C0392B"]],
      blocks: [...HATLESS, ...BEARDLESS],
      draw: (canvas2, view) => {
        topEars(canvas2, view, true, view.side === "front" ? "markA" : void 0);
        snout(canvas2, view, "skin", "markB");
        if (view.side === "front") {
          canvas2.rect(2, 7, 6, 1, "markA");
          both(canvas2, [[3, 7]], "markC");
          canvas2.set(4, 6, "skinShade");
        } else if (view.side === "back") {
          canvas2.rect(2, 7, 6, 1, "markA");
        } else {
          canvas2.rect(3, 7, 4, 1, "markA");
        }
      }
    },
    {
      id: "harpy",
      label: "Harpy",
      hairs: HUMAN_HAIRS2,
      hairStyles: ["long", "bob", "curly", "spiky"],
      eyes: ["#F2A93B", "#1A1A2E"],
      marks: [["#8B5A2B", "#5A5A5A", "#C0392B", "#2E86AB", "#E8E0D0"], ["#F2B233"], ["#D9952A"]],
      blocks: ["cap", ...BEARDLESS],
      draw: (canvas2, view) => {
        canvas2.recolor("sleeve", "markA");
        canvas2.recolor("sleeveShade", "markAShade");
        canvas2.recolor("shoes", "markB");
        points2(canvas2, [[4, -1], [5, -2], [6, -1]], "markA");
        if (view.side === "side") {
          canvas2.set(8, 4, "markB");
          canvas2.set(8, 5, "markC");
          canvas2.set(9, 5, "markB");
          points2(canvas2, [[3, 9], [3, 10]], "markA");
          return;
        }
        both(canvas2, [[0, 8], [0, 9], [0, 10]], "markA");
        if (view.side === "front") {
          canvas2.rect(4, 5, 2, 1, "markB");
          canvas2.rect(4, 6, 2, 1, "markC");
        }
      }
    },
    {
      id: "centaur",
      label: "Centaur",
      hairs: HUMAN_HAIRS2,
      hairStyles: ["long", "long", "short", "bun", "curly"],
      marks: [["#8B5A2B", "#5A3825", "#C9A27A", "#2E2E2E", "#E8E4D8", "#A0522D"], ["#2B2020"], [IVORY]],
      draw: centaurBody
    },
    {
      id: "naga",
      label: "Naga",
      skins: ["#7FA35A", "#5E8C61", "#D08B5B", "#C9B07A", "#EDB98A"],
      hairs: HUMAN_HAIRS2,
      hairStyles: ["long", "bob", "bun", "bald"],
      eyes: ["#E8C12A"],
      marks: [["#4E8A3A", "#3A7A6A", "#8A6A2A", "#7A3A8A"], ["#E8D9A0", "#D9C08A"], [DARK]],
      draw: nagaBody
    },
    {
      id: "merfolk",
      label: "Merfolk",
      skins: [...HUMAN_SKINS2, "#9BD3E0"],
      hairs: ["#E2504B", "#2E86AB", "#12B886", "#F2E28F", "#7C5CE0", "#2C1B12"],
      hairStyles: ["long", "long", "curly", "bob"],
      marks: [["#2EC4B6", "#3A86FF", "#8338EC", "#FF6B9A"], ["#A0F0E8", "#BFD7FF", "#E0C3FF", "#FFC2D4"], ["#FFFFFF"]],
      draw: merfolkBody
    },
    {
      id: "satyr",
      label: "Satyr",
      hairs: ["#5A3825", "#2C1B12", "#A0522D", "#3A2B26"],
      hairStyles: ["curly", "curly", "short", "bun"],
      marks: [["#6B4E3D", "#8B6E4E", "#3A2B26", "#A88A6A"], ["#2B2020"], ["#D9C9A8", "#8A7A6A"]],
      blocks: ["cap"],
      draw: (canvas2, view) => {
        satyrLegs(canvas2, view);
        if (view.side === "side") {
          points2(canvas2, [[5, 0], [4, -1]], "markC");
        } else {
          both(canvas2, [[3, 0], [2, -1]], "markC");
        }
      }
    },
    {
      id: "dragonkin",
      label: "Dragonkin",
      skins: ["#C0392B", "#2E86AB", "#4CB944", "#8E44AD", "#D4AC0D"],
      hairStyles: BALD,
      eyes: ["#F2E14C", "#F2A93B"],
      marks: [[BONE], ["#5A2A3A", "#2A3A5A", "#2A5A3A"], ["#F2D16B"]],
      blocks: ["cap", ...BEARDLESS],
      draw: (canvas2, view) => {
        wings(canvas2, view, "markB", "markA");
        if (view.side === "side") {
          points2(canvas2, [[3, 1], [2, 0], [1, -1]], "markA");
          canvas2.set(9, 4, "skin");
          canvas2.set(8, 5, "skin");
          points2(canvas2, [[5, 8], [5, 9]], "markC");
        } else {
          both(canvas2, [[2, 1], [2, 0], [1, -1]], "markA");
          if (view.side === "front") {
            canvas2.rect(4, 8, 2, 3, "markC");
          }
        }
        tail(canvas2, view, "skin", "skinShade");
      }
    },
    {
      id: "ogre",
      label: "Ogre",
      skins: ["#9AA15A", "#B5A76A", "#8C8A5E", "#A08A6A"],
      hairs: ["#2C1B12", "#3A3A3A", "#5A3825"],
      hairStyles: ["bald", "bald", "short", "mohawk"],
      eyes: ["#1A1A2E"],
      marks: [[IVORY], [IVORY], [IVORY]],
      size: "big",
      draw: (canvas2, view) => {
        if (view.side === "side") {
          canvas2.set(3, 6, "skin");
          canvas2.set(8, 6, "skin");
          canvas2.set(8, 5, "markA");
          canvas2.rect(5, 3, 3, 1, "skinShade");
          return;
        }
        canvas2.set(2, 6, "skin");
        canvas2.set(7, 6, "skin");
        both(canvas2, [[1, 4], [1, 5]], "skin");
        if (view.side === "front") {
          canvas2.rect(2, 3, 6, 1, "skinShade");
          canvas2.rect(3, 6, 4, 1, "skinShade");
          canvas2.set(3, 5, "markA");
          canvas2.set(6, 6, "markA");
        }
      }
    }
  ];
  var DARK_KEY = "eye";
  var RACE_BY_ID = new Map(RACES.map((race) => [race.id, race]));
  function raceSpec(id) {
    return RACE_BY_ID.get(id ?? "human") ?? RACES[0];
  }
  function isRaceId(value) {
    return typeof value === "string" && RACE_BY_ID.has(value);
  }
  var RACE_MARKER = "#race=";
  function seedWithoutRace(seed) {
    const at = seed.indexOf(RACE_MARKER);
    return at < 0 ? seed : seed.slice(0, at);
  }
  function pickedRace(seed) {
    const at = seed.indexOf(RACE_MARKER);
    const value = at < 0 ? void 0 : seed.slice(at + RACE_MARKER.length);
    return isRaceId(value) ? value : void 0;
  }

  // src/pixelGuy.ts
  var FRAME_WIDTH = INNER_WIDTH + 2;
  var FRAME_HEIGHT = INNER_HEIGHT + 2;
  var POSE_FRAMES = { stand: 1, walk: 4, type: 2, sit: 1, stretch: 1, drink: 1, talk: 2, sleep: 2, carry: 4, build: 2, cheer: 2, eat: 2, punch: 2, lift: 2, yoga: 2, panic: 4, down: 1, cower: 1, reach: 4 };
  var SKINS = ["#F9D4B4", "#EDB98A", "#D08B5B", "#AE5D29", "#8D4A28", "#614335"];
  var HAIRS = ["#2C1B12", "#5A3825", "#A0522D", "#D9A441", "#E8D9A0", "#B8B8B8", "#E2504B", "#7C5CE0", "#3FA7D6", "#2E2E2E"];
  var SHIRTS = ["#E4572E", "#F3A712", "#4C6EF5", "#2E86AB", "#4CB944", "#A23B72", "#F06595", "#12B886", "#7950F2", "#FAB005", "#E03131", "#E9ECEF"];
  var PANTS = ["#2B2D42", "#3D5A80", "#4A4E69", "#6B4E3D", "#1F3B2C", "#8D99AE"];
  var SHOES = ["#1E1E1E", "#5C3D2E", "#EDEDED", "#9B2226"];
  var ACCESSORY_COLORS = ["#222831", "#E63946", "#F1FAEE", "#457B9D", "#FFB703"];
  var HAIR_STYLES = ["short", "long", "spiky", "bob", "bald", "mohawk", "bun", "curly"];
  var ACCESSORIES = ["none", "none", "none", "none", "glasses", "headphones", "cap", "beard"];
  var EYE = "#1A1A2E";
  var MOUTH = "#7A2E2E";
  var CUP = "#FFFFFF";
  var OUTLINE = "#14141C";
  function hashSeed(text) {
    let hash2 = 2166136261;
    for (let index = 0; index < text.length; index++) {
      hash2 ^= text.charCodeAt(index);
      hash2 = Math.imul(hash2, 16777619);
    }
    return hash2 >>> 0;
  }
  function seededRandom(seed) {
    let state2 = seed >>> 0;
    return () => {
      state2 = state2 + 1831565813 >>> 0;
      let value = state2;
      value = Math.imul(value ^ value >>> 15, value | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }
  var pickFrom = (random2) => (items) => items[Math.floor(random2() * items.length) % items.length];
  function pixelGuyLook(seed, races = true) {
    const base2 = seedWithoutRace(seed);
    const pick5 = pickFrom(seededRandom(hashSeed(base2)));
    const look = {
      skin: pick5(SKINS),
      hair: pick5(HAIRS),
      hairStyle: pick5(HAIR_STYLES),
      shirt: pick5(SHIRTS),
      pants: pick5(PANTS),
      shoes: pick5(SHOES),
      accessory: pick5(ACCESSORIES),
      accessoryColor: pick5(ACCESSORY_COLORS)
    };
    const race = pickedRace(seed) ?? (races ? RACE_IDS[hashSeed(`${base2}|race`) % RACE_IDS.length] : "human");
    return withRace(look, race, seededRandom(hashSeed(`${base2}|${race}`)));
  }
  function withRace(look, race, random2) {
    if (race === "human") {
      return look;
    }
    const spec = raceSpec(race);
    const pick5 = pickFrom(random2);
    const next = { ...look, race, marks: defaultMarks(spec, pick5) };
    if (spec.skins !== void 0) {
      next.skin = pick5(spec.skins);
    }
    if (spec.hairs !== void 0) {
      next.hair = pick5(spec.hairs);
    }
    if (spec.hairStyles !== void 0) {
      next.hairStyle = pick5(spec.hairStyles);
    }
    if (spec.eyes !== void 0) {
      next.eyes = pick5(spec.eyes);
    }
    if (spec.sleeveless === true) {
      next.sleeveless = true;
    }
    return next;
  }
  var LOOK_PALETTES = {
    skins: SKINS,
    hairs: HAIRS,
    shirts: SHIRTS,
    pants: PANTS,
    shoes: SHOES,
    accessoryColors: ACCESSORY_COLORS,
    hairStyles: [...HAIR_STYLES, "ponytail"],
    accessories: ["none", "glasses", "headphones", "cap", "beard", "fullBeard"]
  };
  function lookWithRace(look, race) {
    if (race === "human") {
      const human = { ...look };
      delete human.race;
      delete human.marks;
      return human;
    }
    return withRace({ ...look, sleeveless: look.sleeveless }, race, () => 0);
  }
  function defaultMarks(spec, pick5 = (items) => items[0]) {
    const marks = spec.marks ?? [["#FFFFFF"], ["#FFFFFF"], ["#FFFFFF"]];
    return [pick5(marks[0]), pick5(marks[1]), pick5(marks[2])];
  }
  function pixelGuyFrame(base2, pose, facing, frame) {
    const look = wornLook(base2);
    const step = (Math.floor(frame) % POSE_FRAMES[pose] + POSE_FRAMES[pose]) % POSE_FRAMES[pose];
    const race = raceSpec(look.race);
    const side = facing === "left" || facing === "right";
    let canvas2;
    if (side) {
      canvas2 = drawSide(look, race, pose, step);
      if (facing === "left") {
        canvas2 = canvas2.mirrored();
      }
    } else {
      canvas2 = drawFront(look, race, pose, step, facing === "up");
    }
    dressed(canvas2, look, pose, facing);
    const hero = lookHero(look);
    if (pose === "sleep" && hero?.planet !== true) {
      canvas2 = slumped(canvas2, step);
    }
    if (race.size === "short") {
      canvas2 = shortened(canvas2);
    } else if ((race.size === "big" || hero?.bulky === true) && !side) {
      widened(canvas2);
    }
    return outlined(colorize(canvas2, look));
  }
  function wornLook(look) {
    const hero = lookHero(look);
    if (hero === void 0) {
      return look;
    }
    return look.hero !== void 0 ? costumed(look, hero) : geared(look, hero);
  }
  function drawRace(canvas2, look, race, pose, step, side) {
    race.draw?.(canvas2, { side, pose, step, seated: isSeatedPose(pose), hairStyle: look.hairStyle });
    const hero = lookHero(look);
    if (hero !== void 0) {
      drawHero(canvas2, hero, { side, pose, step, seated: isSeatedPose(pose) });
    }
  }
  function shortened(canvas2) {
    const result = new Canvas();
    canvas2.each((key, x, y) => {
      if (y >= 14) {
        result.set(x, y, key);
      } else if (y >= 11 && y <= 12) {
        result.set(x, y + 1, key);
      } else if (y <= 9) {
        result.set(x, y + 2, key);
      }
    });
    return result;
  }
  function widened(canvas2) {
    for (let y = 7; y <= 12; y++) {
      for (const [arm, edge, inner] of [[1, 0, 2], [8, 9, 7]]) {
        const key = canvas2.get(arm, y);
        if (key !== null && canvas2.get(edge, y) === null) {
          canvas2.set(edge, y, key);
          canvas2.set(arm, y, canvas2.get(inner, y) ?? key);
        }
      }
    }
  }
  function canWear(race, accessory) {
    return race.blocks?.includes(accessory) === true ? "none" : accessory;
  }
  function drawFront(look, race, pose, step, isBack) {
    const canvas2 = new Canvas();
    canvas2.rect(2, 1, 6, 6, "skin");
    canvas2.set(2, 6, null);
    canvas2.set(7, 6, null);
    canvas2.rect(2, 7, 6, 5, "shirt");
    canvas2.rect(2, 11, 6, 1, "shirtShade");
    canvas2.rect(2, 12, 6, 1, "pants");
    drawFrontLegs(canvas2, pose, step);
    drawFrontArms(canvas2, pose, step, isBack);
    if (isBack) {
      drawBackHair(canvas2, look.hairStyle);
    } else {
      canvas2.set(3, 4, pose === "down" ? "skinShade" : "eye");
      canvas2.set(6, 4, pose === "down" ? "skinShade" : "eye");
      if ((pose === "talk" || pose === "cheer" || pose === "eat") && step === 1 || pose === "panic") {
        canvas2.rect(4, 5, 2, 1, "mouth");
      }
      drawFrontHair(canvas2, look.hairStyle);
    }
    if (race.beard === true) {
      drawFrontAccessory(canvas2, "fullBeard", isBack);
    }
    drawFrontAccessory(canvas2, canWear(race, look.accessory), isBack);
    drawRace(canvas2, look, race, pose, step, isBack ? "back" : "front");
    if (look.tie !== void 0 && !isBack) {
      canvas2.rect(4, 7, 2, 1, "tieShade");
      canvas2.rect(4, 8, 2, 2, "tie");
      canvas2.set(4, 10, "tie");
    }
    if (pose === "drink" && !isBack && lookHero(look)?.planet !== true) {
      canvas2.set(7, 5, "cup");
      canvas2.set(7, 6, "cup");
    }
    return canvas2;
  }
  var isSeatedPose = (pose) => pose === "type" || pose === "sit" || pose === "sleep" || pose === "cower";
  function dressed(canvas2, look, pose, facing) {
    const seated = isSeatedPose(pose);
    canvas2.each((key, x, y) => {
      if (look.shorts === true && !seated && y >= 14 && (key === "pants" || key === "pantsShade")) {
        canvas2.set(x, y, key === "pants" ? "skin" : "skinShade");
      }
    });
    if (look.flipFlops !== true || seated) {
      return;
    }
    const side = facing === "left" || facing === "right";
    canvas2.cells.forEach((row, index) => {
      const y = index - HEAD_ROOM;
      let runStart = -1;
      for (let x = 0; x <= row.length; x++) {
        const isShoe = x < row.length && row[x] === "shoes";
        if (isShoe && runStart < 0) {
          runStart = x;
        } else if (!isShoe && runStart >= 0) {
          for (let foot = runStart; foot + 3 <= x; foot += 3) {
            canvas2.set(side ? facing === "right" ? foot + 2 : foot : foot + 1, y, "skin");
          }
          runStart = -1;
        }
      }
    });
  }
  function slumped(canvas2, step) {
    const drop = 2 + step;
    const result = new Canvas();
    canvas2.each((key, x, y) => {
      if (y >= 7) {
        result.set(x, y, key);
      }
    });
    canvas2.each((key, x, y) => {
      if (y < 7 && key !== null) {
        result.set(x, y + drop, key);
      }
    });
    return result;
  }
  function drawFrontLegs(canvas2, pose, step) {
    if (isSeatedPose(pose)) {
      canvas2.rect(2, 13, 3, 1, "pantsShade");
      canvas2.rect(5, 13, 3, 1, "pantsShade");
      canvas2.rect(2, 14, 2, 1, "shoes");
      canvas2.rect(6, 14, 2, 1, "shoes");
      return;
    }
    if (pose === "yoga" && step === 1) {
      canvas2.rect(3, 13, 2, 1, "pants");
      canvas2.rect(4, 14, 1, 1, "shoes");
      canvas2.rect(5, 13, 2, 2, "pantsShade");
      canvas2.rect(5, 15, 3, 1, "shoes");
      return;
    }
    const leftUp = isStepping(pose) && step === 1;
    const rightUp = isStepping(pose) && step === 3;
    canvas2.rect(3, 13, 2, leftUp ? 1 : 2, "pants");
    canvas2.rect(5, 13, 2, rightUp ? 1 : 2, "pantsShade");
    canvas2.rect(2, leftUp ? 14 : 15, 3, 1, "shoes");
    canvas2.rect(5, rightUp ? 14 : 15, 3, 1, "shoes");
  }
  function drawFrontArms(canvas2, pose, step, isBack) {
    if (pose === "build") {
      canvas2.rect(1, 7, 1, 2, "sleeve");
      canvas2.rect(8, 7, 1, 2, "sleeve");
      canvas2.set(isBack ? 1 : 2, step === 0 ? 8 : 9, "skin");
      canvas2.set(isBack ? 8 : 7, step === 1 ? 8 : 9, "skin");
      return;
    }
    if (pose === "punch") {
      const [jab, guard] = step === 0 ? [1, 8] : [8, 1];
      canvas2.rect(jab, 6, 1, 2, "sleeve");
      canvas2.set(jab === 1 ? 2 : 7, 5, "skin");
      canvas2.rect(guard, 7, 1, 2, "sleeve");
      canvas2.set(guard, 6, "skin");
      return;
    }
    if (pose === "lift") {
      const top = step === 0 ? 1 : 4;
      canvas2.rect(1, top + 1, 1, 7 - top, "sleeve");
      canvas2.rect(8, top + 1, 1, 7 - top, "sleeve");
      canvas2.set(1, top, "skin");
      canvas2.set(8, top, "skin");
      return;
    }
    if (pose === "yoga") {
      if (step === 0) {
        canvas2.rect(1, 1, 1, 7, "sleeve");
        canvas2.rect(8, 1, 1, 7, "sleeve");
        canvas2.set(2, -1, "skin");
        canvas2.set(7, -1, "skin");
        canvas2.set(1, 0, "skin");
        canvas2.set(8, 0, "skin");
        return;
      }
      canvas2.rect(0, 7, 2, 1, "sleeve");
      canvas2.rect(8, 7, 2, 1, "sleeve");
      canvas2.set(0, 8, "skin");
      canvas2.set(9, 8, "skin");
      return;
    }
    if (pose === "panic") {
      const [left, right] = step % 2 === 0 ? [2, 4] : [4, 2];
      canvas2.rect(1, left + 1, 1, 7 - left, "sleeve");
      canvas2.set(1, left, "skin");
      canvas2.rect(8, right + 1, 1, 7 - right, "sleeve");
      canvas2.set(8, right, "skin");
      return;
    }
    if (pose === "down") {
      canvas2.rect(0, 7, 2, 1, "sleeve");
      canvas2.rect(8, 7, 2, 1, "sleeve");
      canvas2.set(0, 8, "skin");
      canvas2.set(9, 8, "skin");
      return;
    }
    if (pose === "cower") {
      canvas2.rect(1, 2, 1, 6, "sleeve");
      canvas2.rect(8, 2, 1, 6, "sleeve");
      canvas2.set(2, 1, "skin");
      canvas2.set(7, 1, "skin");
      return;
    }
    if (pose === "reach") {
      canvas2.rect(1, 7, 1, 2, "sleeve");
      canvas2.rect(8, 7, 1, 2, "sleeve");
      canvas2.set(2, 8, "skin");
      canvas2.set(7, 8, "skin");
      return;
    }
    if (pose === "cheer") {
      canvas2.rect(1, 3, 1, 5, "sleeve");
      canvas2.set(1, 2, "skin");
      canvas2.rect(8, step === 0 ? 3 : 5, 1, step === 0 ? 5 : 3, "sleeve");
      canvas2.set(8, step === 0 ? 2 : 4, "skin");
      return;
    }
    if (pose === "eat" && !isBack) {
      canvas2.rect(1, 7, 1, 4, "sleeve");
      canvas2.set(1, 11, "skin");
      canvas2.rect(8, 7, 1, step === 0 ? 1 : 2, "sleeve");
      canvas2.set(step === 0 ? 7 : 8, step === 0 ? 6 : 9, "skin");
      return;
    }
    if (pose === "stretch" || pose === "carry") {
      canvas2.rect(1, 2, 1, 6, "sleeve");
      canvas2.rect(8, 2, 1, 6, "sleeve");
      canvas2.set(1, 1, "skin");
      canvas2.set(8, 1, "skin");
      return;
    }
    if (pose === "sleep") {
      canvas2.rect(1, 7, 8, 2, "sleeve");
      canvas2.rect(2, 8, 6, 1, "sleeveShade");
      canvas2.set(1, 9, "skin");
      canvas2.set(8, 9, "skin");
      return;
    }
    if (pose === "type") {
      canvas2.rect(1, 7, 1, 3, "sleeve");
      canvas2.rect(8, 7, 1, 3, "sleeve");
      canvas2.set(isBack ? 1 : 2, step === 0 ? 9 : 10, "skin");
      canvas2.set(isBack ? 8 : 7, step === 1 ? 9 : 10, "skin");
      return;
    }
    if (pose === "drink" && !isBack) {
      canvas2.rect(1, 7, 1, 4, "sleeve");
      canvas2.set(1, 11, "skin");
      canvas2.rect(8, 7, 1, 1, "sleeve");
      canvas2.set(8, 6, "skin");
      return;
    }
    const swing = pose === "walk" ? step === 1 ? -1 : step === 3 ? 1 : 0 : 0;
    canvas2.rect(1, 7, 1, 4 + Math.min(0, swing), "sleeve");
    canvas2.rect(8, 7, 1, 4 - Math.max(0, swing), "sleeve");
    canvas2.set(1, 11 + Math.min(0, swing), "skin");
    canvas2.set(8, 11 - Math.max(0, swing), "skin");
  }
  function drawFrontHair(canvas2, style) {
    switch (style) {
      case "bald":
        return;
      case "short":
        canvas2.rect(3, 0, 4, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.set(2, 2, "hair");
        canvas2.set(7, 2, "hair");
        return;
      case "long":
        canvas2.rect(2, 0, 6, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(1, 1, 1, 7, "hair");
        canvas2.rect(8, 1, 1, 7, "hair");
        canvas2.set(2, 2, "hair");
        canvas2.set(7, 2, "hair");
        return;
      case "spiky":
        [2, 4, 6].forEach((x) => canvas2.set(x, 0, "hair"));
        [3, 5, 7].forEach((x) => canvas2.set(x, 0, null));
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.set(2, 2, "hair");
        canvas2.set(7, 2, "hair");
        canvas2.set(4, 2, "hair");
        return;
      case "bob":
        canvas2.rect(3, 0, 4, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(1, 2, 1, 4, "hair");
        canvas2.rect(8, 2, 1, 4, "hair");
        canvas2.rect(2, 2, 1, 3, "hair");
        canvas2.rect(7, 2, 1, 3, "hair");
        return;
      case "mohawk":
        canvas2.rect(4, 0, 2, 3, "hair");
        return;
      case "bun":
        canvas2.rect(4, 0, 2, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.set(2, 2, "hair");
        canvas2.set(7, 2, "hair");
        return;
      case "ponytail":
        canvas2.rect(3, 0, 5, 1, "hair");
        canvas2.rect(3, 1, 5, 1, "hair");
        canvas2.set(7, 2, "hair");
        canvas2.rect(2, 1, 1, 3, "stubble");
        canvas2.rect(8, 2, 1, 4, "hair");
        return;
      case "curly":
        canvas2.rect(2, 0, 6, 1, "hair");
        canvas2.rect(1, 1, 8, 1, "hair");
        canvas2.rect(1, 2, 2, 1, "hair");
        canvas2.rect(7, 2, 2, 1, "hair");
        canvas2.set(1, 3, "hair");
        canvas2.set(8, 3, "hair");
        return;
    }
  }
  function drawBackHair(canvas2, style) {
    if (style === "bald") {
      return;
    }
    if (style === "mohawk") {
      canvas2.rect(4, 0, 2, 6, "hair");
      return;
    }
    if (style === "ponytail") {
      canvas2.rect(3, 0, 4, 1, "hair");
      canvas2.rect(3, 1, 5, 3, "hair");
      canvas2.rect(2, 1, 1, 4, "stubble");
      canvas2.rect(4, 4, 2, 1, "hairTie");
      canvas2.rect(4, 5, 2, 3, "hair");
      canvas2.set(5, 8, "hair");
      return;
    }
    canvas2.rect(2, 1, 6, style === "short" || style === "spiky" ? 4 : 5, "hair");
    canvas2.rect(3, 0, 4, 1, "hair");
    if (style === "long") {
      canvas2.rect(2, 6, 6, 2, "hair");
      canvas2.rect(1, 1, 1, 7, "hair");
      canvas2.rect(8, 1, 1, 7, "hair");
    }
    if (style === "bun") {
      canvas2.rect(4, 0, 2, 1, "hair");
      canvas2.rect(4, 2, 2, 1, "skinShade");
    }
    if (style === "curly") {
      canvas2.rect(1, 1, 8, 3, "hair");
    }
    if (style === "spiky") {
      [3, 5].forEach((x) => canvas2.set(x, 0, null));
      [2, 4, 6].forEach((x) => canvas2.set(x, 0, "hair"));
    }
  }
  function drawFrontAccessory(canvas2, accessory, isBack) {
    switch (accessory) {
      case "glasses":
        if (!isBack) {
          [2, 4, 5, 7].forEach((x) => canvas2.set(x, 4, "accessory"));
          canvas2.set(3, 3, "accessoryLight");
          canvas2.set(6, 3, "accessoryLight");
        }
        return;
      case "headphones":
        canvas2.rect(2, 0, 6, 1, "accessory");
        canvas2.rect(1, 3, 1, 3, "accessory");
        canvas2.rect(8, 3, 1, 3, "accessory");
        return;
      case "cap":
        canvas2.rect(2, 0, 6, 2, "accessory");
        if (!isBack) {
          canvas2.rect(1, 2, 8, 1, "accessoryLight");
        }
        return;
      case "beard":
        if (!isBack) {
          canvas2.rect(3, 6, 4, 1, "beard");
          canvas2.set(2, 5, "beard");
          canvas2.set(7, 5, "beard");
          canvas2.set(3, 5, "beard");
          canvas2.set(6, 5, "beard");
        }
        return;
      case "fullBeard":
        if (!isBack) {
          canvas2.rect(2, 3, 1, 3, "beard");
          canvas2.rect(7, 3, 1, 3, "beard");
          canvas2.rect(2, 5, 6, 2, "beard");
          canvas2.rect(3, 7, 4, 1, "beard");
          canvas2.rect(4, 5, 2, 1, "mouth");
        }
        return;
      case "none":
        return;
    }
  }
  function drawSide(look, race, pose, step) {
    const canvas2 = new Canvas();
    canvas2.rect(3, 1, 5, 6, "skin");
    canvas2.set(3, 6, null);
    canvas2.set(8, 4, "skin");
    canvas2.set(6, 4, "eye");
    if ((pose === "talk" || pose === "cheer" || pose === "eat") && step === 1 || pose === "panic") {
      canvas2.set(7, 5, "mouth");
    }
    canvas2.rect(3, 7, 4, 5, "shirt");
    canvas2.rect(3, 11, 4, 1, "shirtShade");
    canvas2.rect(3, 12, 4, 1, "pants");
    drawSideLegs(canvas2, pose, step);
    drawSideArm(canvas2, pose, step);
    drawSideHair(canvas2, look.hairStyle);
    if (race.beard === true) {
      drawSideAccessory(canvas2, "fullBeard");
    }
    drawSideAccessory(canvas2, canWear(race, look.accessory));
    drawRace(canvas2, look, race, pose, step, "side");
    return canvas2;
  }
  function drawSideLegs(canvas2, pose, step) {
    if (isStepping(pose) && (step === 1 || step === 3)) {
      canvas2.rect(5, 13, 2, 2, step === 1 ? "pants" : "pantsShade");
      canvas2.rect(3, 13, 2, 2, step === 1 ? "pantsShade" : "pants");
      canvas2.rect(6, 15, 2, 1, "shoes");
      canvas2.rect(2, 15, 2, 1, "shoes");
      return;
    }
    canvas2.rect(4, 13, 2, 2, "pants");
    canvas2.rect(4, 15, 3, 1, "shoes");
  }
  function drawSideArm(canvas2, pose, step) {
    if (pose === "reach") {
      canvas2.rect(4, 7, 4, 1, "sleeveShade");
      canvas2.set(8, 7, "skin");
      return;
    }
    if (pose === "cower") {
      canvas2.rect(5, 2, 1, 6, "sleeveShade");
      canvas2.set(6, 1, "skin");
      return;
    }
    if (pose === "panic") {
      canvas2.rect(5, step % 2 === 0 ? 2 : 3, 1, step % 2 === 0 ? 6 : 5, "sleeveShade");
      canvas2.set(step % 2 === 0 ? 5 : 6, step % 2 === 0 ? 1 : 2, "skin");
      return;
    }
    if (pose === "cheer") {
      canvas2.rect(5, step === 0 ? 2 : 3, 1, step === 0 ? 6 : 5, "sleeveShade");
      canvas2.set(step === 0 ? 5 : 6, step === 0 ? 1 : 2, "skin");
      return;
    }
    if (pose === "eat") {
      canvas2.rect(4, 7, 2, 2, "sleeveShade");
      canvas2.set(6, step === 0 ? 6 : 7, "sleeveShade");
      canvas2.set(7, step === 0 ? 5 : 7, "skin");
      return;
    }
    if (pose === "punch") {
      if (step === 0) {
        canvas2.rect(5, 7, 3, 1, "sleeveShade");
        canvas2.set(8, 7, "skin");
      } else {
        canvas2.rect(5, 7, 1, 2, "sleeveShade");
        canvas2.set(6, 6, "skin");
      }
      return;
    }
    if (pose === "lift" || pose === "yoga") {
      canvas2.rect(5, step === 0 ? 2 : 5, 1, step === 0 ? 6 : 3, "sleeveShade");
      canvas2.set(5, step === 0 ? 1 : 4, "skin");
      return;
    }
    if (pose === "carry") {
      canvas2.rect(5, 2, 1, 6, "sleeveShade");
      canvas2.set(5, 1, "skin");
      return;
    }
    if (pose === "build") {
      canvas2.rect(4, 7, 2, 1, "sleeveShade");
      canvas2.rect(6, 8, 2, 1, "sleeveShade");
      canvas2.set(8, step === 0 ? 8 : 9, "skin");
      return;
    }
    const reach = pose === "walk" ? step === 1 ? 1 : step === 3 ? -1 : 0 : 0;
    canvas2.rect(4, 7, 2, 3, "sleeveShade");
    canvas2.set(4 + Math.max(0, reach) + (reach < 0 ? -1 : 0), 10, "sleeveShade");
    canvas2.set(5 + reach, 11, "skin");
  }
  function drawSideHair(canvas2, style) {
    switch (style) {
      case "bald":
        return;
      case "mohawk":
        canvas2.rect(3, 0, 4, 1, "hair");
        return;
      case "long":
        canvas2.rect(3, 0, 4, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(2, 2, 2, 6, "hair");
        return;
      case "bob":
        canvas2.rect(3, 0, 4, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(2, 2, 3, 4, "hair");
        return;
      case "curly":
        canvas2.rect(2, 0, 6, 1, "hair");
        canvas2.rect(2, 1, 7, 1, "hair");
        canvas2.rect(2, 2, 3, 3, "hair");
        return;
      case "bun":
        canvas2.set(2, 0, "hair");
        canvas2.rect(3, 0, 4, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(2, 2, 2, 2, "hair");
        return;
      case "spiky":
        [3, 5, 7].forEach((x) => canvas2.set(x, 0, "hair"));
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(2, 2, 2, 2, "hair");
        return;
      case "short":
        canvas2.rect(3, 0, 4, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(2, 2, 2, 2, "hair");
        return;
      case "ponytail":
        canvas2.rect(3, 0, 4, 1, "hair");
        canvas2.rect(2, 1, 6, 1, "hair");
        canvas2.rect(3, 2, 2, 2, "stubble");
        canvas2.set(2, 2, "hairTie");
        canvas2.rect(1, 2, 1, 1, "hair");
        canvas2.rect(1, 3, 1, 4, "hair");
        canvas2.set(2, 3, "hair");
        return;
    }
  }
  function drawSideAccessory(canvas2, accessory) {
    switch (accessory) {
      case "glasses":
        canvas2.rect(6, 4, 2, 1, "accessory");
        canvas2.set(6, 4, "accessoryLight");
        return;
      case "headphones":
        canvas2.rect(3, 0, 4, 1, "accessory");
        canvas2.rect(3, 1, 1, 2, "accessory");
        canvas2.rect(3, 3, 2, 3, "accessory");
        return;
      case "cap":
        canvas2.rect(3, 0, 4, 2, "accessory");
        canvas2.rect(7, 2, 2, 1, "accessoryLight");
        return;
      case "beard":
        canvas2.rect(5, 6, 3, 1, "beard");
        canvas2.set(7, 5, "beard");
        return;
      case "fullBeard":
        canvas2.rect(4, 3, 1, 3, "beard");
        canvas2.rect(4, 5, 4, 2, "beard");
        canvas2.set(8, 5, "beard");
        canvas2.rect(5, 7, 2, 1, "beard");
        canvas2.set(7, 5, "mouth");
        return;
      case "none":
        return;
    }
  }
  function colorize(canvas2, look) {
    const [markA, markB, markC] = look.marks ?? defaultMarks(raceSpec(look.race));
    const hero = heroColors(lookHero(look));
    const colors = {
      skin: look.skin,
      skinShade: shadeHex(look.skin, 0.82),
      hair: look.hair,
      eye: look.eyes ?? EYE,
      mouth: MOUTH,
      shirt: look.shirt,
      shirtShade: shadeHex(look.shirt, 0.78),
      pants: look.pants,
      pantsShade: shadeHex(look.pants, 0.8),
      shoes: look.shoes,
      accessory: look.accessoryColor,
      accessoryLight: shadeHex(look.accessoryColor, 1.3),
      cup: CUP,
      sleeve: look.sleeveless === true ? look.skin : look.shirt,
      sleeveShade: look.sleeveless === true ? shadeHex(look.skin, 0.82) : shadeHex(look.shirt, 0.78),
      stubble: mixHex(look.skin, look.hair, 0.4),
      beard: look.beard ?? look.hair,
      hairTie: shadeHex(look.hair, 0.6),
      markA,
      markAShade: shadeHex(markA, 0.75),
      markB,
      markC,
      tie: look.tie ?? MOUTH,
      tieShade: shadeHex(look.tie ?? MOUTH, 0.7),
      cape: hero.cape,
      capeShade: shadeHex(hero.cape, 0.75),
      emblem: hero.emblem,
      accent: hero.accent,
      mask: hero.mask,
      maskShade: shadeHex(hero.mask, 0.78),
      belt: hero.belt,
      briefs: hero.briefs,
      boot: hero.boot,
      glove: hero.glove,
      lens: hero.lens,
      gem: hero.gem,
      coat: hero.coat,
      coatShade: shadeHex(hero.coat, 0.78),
      trim: hero.trim,
      gear: hero.gear,
      gearLight: hero.gearLight,
      ring: hero.ring,
      flame: hero.flame,
      flameCore: hero.flameCore,
      moss: hero.moss,
      detail: hero.detail,
      partA: hero.partA,
      partB: hero.partB,
      partC: hero.partC,
      partD: hero.partD
    };
    return canvas2.cells.map((row) => row.map((key) => key === null ? null : colors[key]));
  }
  function outlined(grid) {
    const padded = Array.from(
      { length: FRAME_HEIGHT },
      (_, y) => Array.from({ length: FRAME_WIDTH }, (_2, x) => grid[y - 1]?.[x - 1] ?? null)
    );
    const filled = (x, y) => padded[y]?.[x] != null;
    return padded.map(
      (row, y) => row.map((color, x) => {
        if (color !== null) {
          return color;
        }
        return filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1) ? OUTLINE : null;
      })
    );
  }
  var PORTRAIT_ROWS = 13 + HEAD_ROOM;
  var ALL_HAIR_STYLES = [...HAIR_STYLES, "ponytail"];

  // src/officeVisitors.ts
  var BOSS_CLOSERS = [
    "Carry on!",
    "My door is always open!",
    "Love it. Carry on.",
    "Anyway!",
    "Great chat.",
    "Keep it up!",
    "Let's touch base.",
    "Circle back to me.",
    "Back to my 4 meetings.",
    "You're all rockstars.",
    "Ping me!",
    "Proud of this team.",
    "Onward!",
    "Let's take it offline.",
    "I'll let you get back to it."
  ];
  var DEPT_CLOSERS = [
    "ok bye!",
    "thx!",
    "\u2026",
    "Carry on.",
    "Just a heads up!",
    "That's all!",
    "Bye!",
    "Cheers!",
    "Okay, that's it.",
    "See ya!",
    "Don't tell anyone I was here.",
    "Back to my desk.",
    "Later!",
    "Have a good one!",
    "Ciao!"
  ];
  var BOSS_TALK = [
    "How's it going?",
    "What are we working on?",
    "Is that done yet?",
    "Walk me through it.",
    "Love it. Ship it.",
    "Any blockers?",
    "Let's sync later.",
    "What's our velocity?",
    "Is that in the roadmap?",
    "Can we parallelize that?",
    "What's the ETA?",
    "Let's get a deck on this.",
    "Who owns this?",
    "I read half the doc.",
    "Can we do it in half the time?",
    "Big picture?",
    "Are we agile yet?",
    "Let's double the scope.",
    "I have a quick ask.",
    "Just thinking out loud\u2026",
    "I'm hands-off. Mostly.",
    "Can I get a status?",
    "Love the hustle.",
    "Let's not overthink it.",
    "What would it take?"
  ];
  var DEPT_TALK = [
    "Busy day?",
    "Did you see the game?",
    "Weekend plans?",
    "Is that coffee fresh?",
    "Nice setup.",
    "So what do you do here?",
    "Love the plant.",
    "Is it always this quiet?",
    "How many monitors is that?",
    "What's that one do?",
    "Is that a cat clock?",
    "Cold in here, huh?",
    "Nice chair.",
    "What's for lunch?",
    "Is it Friday yet?",
    "This place is nicer than ours.",
    "You guys have snacks?",
    "Do you ever sleep?",
    "Can I sit here?",
    "Long week, huh?",
    "Do you code all day?",
    "I could never.",
    "My nephew codes.",
    "Is this the fun floor?",
    "Who's the dragon guy?"
  ];
  var VISITOR_KINDS = [
    {
      id: "manager",
      title: "Manager",
      boss: true,
      shirt: "#E8E8E8",
      pants: "#3A3F58",
      tie: "#C0392B",
      accessory: "none",
      weight: 4,
      openers: [
        "Are you all getting work done in here?",
        "Keep up the synergy!",
        "Let's circle back on that.",
        "Quick sync? No? Great.",
        "Who's on the TPS reports?",
        "Let's move the needle, people!",
        "Can we take this offline?",
        "Remember, we're a family!",
        "Great hustle, team!",
        "Pizza party Friday. Probably.",
        "Let's put a pin in it.",
        "Love the energy in here!",
        "Did everyone get my memo?",
        "New cover sheets on the TPS reports.",
        "Who's free for a 7am?",
        "We need to talk about velocity.",
        "Let's make this a quick meeting.",
        "Who booked every room?",
        "Can someone update the Jira?",
        "Mandatory optional meeting!",
        "Bandwidth check!",
        "Let's align on alignment.",
        "I've been told I'm a great listener.",
        "Reminder: no meeting Wednesdays.",
        "Except this meeting.",
        "Who has the action items?",
        "Is this the war room?",
        "Let's run it up the flagpole.",
        "Let's ideate!",
        "Low-hanging fruit, people!",
        "Can I borrow everyone for 5 min?",
        "Love this. More of this."
      ],
      closers: BOSS_CLOSERS,
      smallTalk: BOSS_TALK
    },
    {
      id: "vp",
      title: "VP of Synergy",
      boss: true,
      shirt: "#2B2D42",
      pants: "#1D1E2C",
      tie: "#F1C24B",
      accessory: "none",
      weight: 1,
      openers: [
        "Let's leverage our core synergies.",
        "We're pivoting. Again.",
        "Think outside the box!",
        "I needed this yesterday.",
        "Can we make it more AI?",
        "Let's boil the ocean!",
        "Big things coming, team.",
        "We're a startup at heart.",
        "Disrupt everything!",
        "Let's 10x this.",
        "I just got back from a retreat.",
        "Blockchain? Still a thing?",
        "Our north star is synergy.",
        "Paradigm shift incoming!",
        "I spoke to the board.",
        "Let's move fast. And break things.",
        "Not those things.",
        "We're web3. Wait, AI. AI now.",
        "I want it to feel like magic.",
        "Q4 is our moment.",
        "I read a book on airplanes.",
        "Let's be the Uber of something.",
        "Holistic! Scalable! Agile!"
      ],
      closers: BOSS_CLOSERS,
      smallTalk: BOSS_TALK
    },
    {
      id: "ceo",
      title: "CEO",
      boss: true,
      shirt: "#111318",
      pants: "#111318",
      tie: "#7E57C2",
      accessory: "none",
      weight: 0.4,
      openers: [
        "Hi everyone! Don't mind me.",
        "Just walking the floor.",
        "I'm one of you, really.",
        "Who's the best coder here?",
        "Love what you're doing. What is it?",
        "I just landed from Davos.",
        "We're crushing it.",
        "Remember the mission!",
        "What's the mission again?",
        "I bought a boat.",
        "Lean in!",
        "Is this the dragon team?",
        "All hands at 4!",
        "I remember my first line of code.",
        "Stock's up! Probably."
      ],
      closers: ["Keep crushing it!", "You're the heart of this company.", "My jet's waiting.", "Love you all. Professionally.", "Onward!"],
      smallTalk: BOSS_TALK
    },
    {
      id: "hr",
      title: "HR",
      boss: false,
      shirt: "#E07A9B",
      pants: "#5B4B5E",
      weight: 1,
      openers: [
        "Mandatory fun at 3pm!",
        "Who has the birthday card?",
        "Please finish your trainings.",
        "Who microwaved fish?",
        "Benefits close today!",
        "Team building on Friday!",
        "Trust falls at noon!",
        "Please update your emergency contact.",
        "Who keeps saying 'ninja' in job posts?",
        "Wellness week starts Monday!",
        "Hydrate! It's in the handbook.",
        "Sign the card for Dave!",
        "Who's Dave? Sign it anyway.",
        "Ugly sweater day is coming.",
        "We have a new mood board.",
        "Please stop calling it 'the dungeon'.",
        "Who brought the goat?",
        "Use your PTO!",
        "Not all at once!",
        "Reminder: we're a family. A legal one.",
        "Survey closes in an hour!"
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "How's your work-life balance?", "Feeling engaged?", "On a scale of 1 to 10?", "Have you done the survey?"]
    },
    {
      id: "it",
      title: "IT",
      boss: false,
      shirt: "#4A7C59",
      pants: "#2F3A33",
      accessory: "glasses",
      weight: 1,
      openers: [
        "Have you tried turning it off and on?",
        "Who clicked the phishing link?",
        "Rebooting everything. Don't panic.",
        "Passwords need 40 chars now.",
        "Is this plugged in?",
        "Your password expires in 5 min.",
        "Who installed a crypto miner?",
        "Updates tonight. All of them.",
        "The VPN is down. Again.",
        "Who has my ethernet cable?",
        "Did someone print 900 pages?",
        "Don't download the internet.",
        "Which one of you is 'admin'?",
        "New laptops! Next year.",
        "Mandatory 2FA. And 3FA.",
        "Please stop naming your PC 'skynet'.",
        "Who's streaming 4K cats?",
        "Clear your cookies. Not those cookies.",
        "Ticket #4000 is open.",
        "It's not my fault. It's DNS."
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Did you reboot?", "Is that Windows Vista?", "Your fan sounds sick.", "Lock your screen!"]
    },
    {
      id: "sales",
      title: "Sales",
      boss: false,
      shirt: "#F4A259",
      pants: "#3D3B4F",
      weight: 1,
      openers: [
        "Can it do this by Friday?",
        "I already sold that feature.",
        "The client wants it to pop.",
        "Can we add AI to it?",
        "Need a demo in 5 min!",
        "I promised it'd be free.",
        "The client called it 'buggy'.",
        "Can it run on a fax machine?",
        "Big deal closing! Can it do X?",
        "What's X? No idea.",
        "I told them 99.999% uptime.",
        "Can we white-label it by noon?",
        "The client wants it blue. No, green.",
        "I sold the roadmap.",
        "Who wants to come golfing?",
        "Commission check incoming!",
        "It's basically done, right?",
        "The demo crashed. Twice.",
        "They want it on-prem. On a boat."
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Can you hop on a call?", "It's a quick call!", "Just smile and nod.", "Love the vibe here."]
    },
    {
      id: "marketing",
      title: "Marketing",
      boss: false,
      shirt: "#B56CE0",
      pants: "#33264A",
      weight: 1,
      openers: [
        "Can the logo be bigger?",
        "We need it to go viral.",
        "Let's rebrand!",
        "More gradients!",
        "Is this on brand?",
        "Can we make it pop?",
        "Smaller. No, bigger.",
        "We're doing a TikTok.",
        "Who wants to be in the video?",
        "We need a mascot.",
        "The dragon is the mascot now.",
        "Can it be more\u2026 purple?",
        "Synergy, but make it fun.",
        "Engagement is up 2%!",
        "We renamed the product.",
        "Comic Sans? Hear me out.",
        "Let's A/B test the office.",
        "Rounder corners!",
        "Dark mode is a brand.",
        "Let's put it on a billboard."
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Is that font on brand?", "Can I take a photo?", "Smile for the socials!", "This is content."]
    },
    {
      id: "facilities",
      title: "Facilities",
      boss: false,
      shirt: "#E8C547",
      pants: "#3B4A5A",
      accessory: "cap",
      weight: 1,
      openers: [
        "Fire drill at 2!",
        "Don't touch the thermostat.",
        "Who unplugged the fridge?",
        "Wet floor. Probably.",
        "The fridge gets cleaned Friday.",
        "Everything goes. Everything.",
        "Who's been feeding the pigeons?",
        "Elevator's out. Stairs it is.",
        "There's a raccoon in the vents.",
        "Who glued the stapler down?",
        "Water main's fine. Mostly.",
        "New chairs. Same chairs.",
        "Who left a fish in the drawer?",
        "Don't lean on that wall.",
        "Light bulbs! Who needs 'em?",
        "Is there a dragon in the cave?",
        "Moving desks Tuesday."
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Who stole the mop?", "That chair squeaks.", "Don't put your feet on that."]
    },
    {
      id: "accounting",
      title: "Accounting",
      boss: false,
      shirt: "#8D99AE",
      pants: "#2B2D42",
      accessory: "glasses",
      weight: 1,
      openers: [
        "Who expensed a dragon?",
        "Receipts, people!",
        "Budget's frozen. Again.",
        "Was that a business lunch?",
        "Who expensed 400 rubber ducks?",
        "The cloud bill is\u2026 large.",
        "Who's running 900 GPUs?",
        "Please, no more standing desks.",
        "Q3 numbers are\u2026 numbers.",
        "That's not deductible.",
        "Spreadsheets don't lie.",
        "Who bought a yacht on the corp card?",
        "Why is there a line item for 'vibes'?",
        "Pennies add up!",
        "The audit is Thursday.",
        "Shred nothing."
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Is that a company laptop?", "Who paid for that?", "Lovely. How much?"]
    },
    {
      id: "intern",
      title: "Intern",
      boss: false,
      shirt: "#6FB3E0",
      pants: "#44546A",
      weight: 1,
      openers: [
        "Where's the printer?",
        "Is this the meeting?",
        "Coffee run, anyone?",
        "What does a PR do?",
        "Am I paid for this?",
        "I pushed to main. Is that bad?",
        "What's a merge conflict?",
        "I deleted a branch. Which one? Good question.",
        "Is there free food?",
        "How do I exit Vim?",
        "My manager is on vacation.",
        "Who's my manager?",
        "I made a startup this weekend.",
        "What's Jira?",
        "Is this my desk?",
        "I fixed a typo!",
        "Can I have admin?",
        "The coffee machine hates me.",
        "First day! Or third?"
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Is it okay to leave at 5?", "What does this button do?", "Can I watch you code?", "Wow."]
    },
    {
      id: "legal",
      title: "Legal",
      boss: false,
      shirt: "#5C4B51",
      pants: "#2A2326",
      weight: 1,
      openers: [
        "Don't put that in writing.",
        "Stop naming servers after exes.",
        "Allegedly.",
        "Did anyone sign this?",
        "Who agreed to the terms?",
        "Nobody reads the terms.",
        "Is that GPL?",
        "Please stop copy-pasting from the internet.",
        "Who trademarked 'dragon'?",
        "No comment.",
        "We need to talk. Not here.",
        "That joke is a liability.",
        "Delete that Slack message.",
        "Nothing is 'unlimited'.",
        "Hypothetically speaking\u2026",
        "Who licensed the cat clock?"
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Did you read the NDA?", "I can't say.", "Off the record?", "Allegedly."]
    },
    {
      id: "qa",
      title: "QA",
      boss: false,
      shirt: "#D45D5D",
      pants: "#3A2E2E",
      accessory: "glasses",
      weight: 1,
      openers: [
        "Found a bug.",
        "Found 40 bugs.",
        "Is this supposed to do that?",
        "I clicked it 900 times.",
        "It broke on Tuesdays.",
        "Only on Tuesdays.",
        "What if the user types an emoji?",
        "I entered -1 items.",
        "I ordered a lizard. It worked?",
        "Works in Chrome. Not my fridge.",
        "Can't reproduce. I'll try harder.",
        "I filed a ticket. Then 30 more.",
        "Who wrote this test?",
        "The test passes. Suspicious.",
        "Edge case: what if it's Mars?"
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Can you break it for me?", "What if I click here?", "Ooh, a bug.", "Reproducible?"]
    },
    {
      id: "security",
      title: "Security",
      boss: false,
      shirt: "#2F2F2F",
      pants: "#1A1A1A",
      accessory: "headphones",
      weight: 1,
      openers: [
        "Lock your screens!",
        "Who left a USB in the lot?",
        "Did you plug it in? Why?!",
        "Password on a sticky note. Again.",
        "Badge in, everyone.",
        "Tailgating is a crime.",
        "We're running a phishing test.",
        "You failed the phishing test.",
        "Who hardcoded the API key?",
        "Rotate your keys!",
        "The firewall is my love language.",
        "Trust no one.",
        "Except me. Trust me.",
        "Who's 'hunter2'?",
        "Zero trust, people!"
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Is that screen locked?", "Who's that?", "I'm watching.", "Badge?"]
    },
    {
      id: "design",
      title: "Design",
      boss: false,
      shirt: "#F2E8CF",
      pants: "#6A994E",
      weight: 1,
      openers: [
        "Can we move it 1 pixel left?",
        "No, the other left.",
        "Which font is that?!",
        "Kerning, people!",
        "It needs more whitespace.",
        "It needs less whitespace.",
        "Is that the right gray?",
        "There are 50 grays.",
        "Who used the default blue?",
        "Feels a little off.",
        "What's the user journey?",
        "Let's do a mood board.",
        "It's not centered. I can feel it.",
        "Make it feel friendlier.",
        "Rounder!"
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "Love the palette.", "That's a nice icon.", "Is it accessible?", "Hmm. Spacing."]
    },
    {
      id: "product",
      title: "Product",
      boss: false,
      shirt: "#3D84A8",
      pants: "#2E4057",
      weight: 1,
      openers: [
        "Small change. Tiny.",
        "The spec changed.",
        "The spec changed back.",
        "Users want it. Probably.",
        "I did a survey of 3 people.",
        "Can we add a toggle?",
        "Can we remove the toggle?",
        "It's an MVP.",
        "MVP means 'most features'.",
        "Let's ship and learn!",
        "What's the north star metric?",
        "I wrote a PRD.",
        "Who read the PRD?",
        "Is it in this sprint?",
        "Scope creep? Never heard of it."
      ],
      closers: DEPT_CLOSERS,
      smallTalk: [...DEPT_TALK, "What's the user story?", "Is that in scope?", "Let's prioritize.", "Quick question\u2026"]
    }
  ];
  var REACTIONS = {
    suckUp: {
      boss: [
        "OK BOSS!",
        "You got it, boss!",
        "Love that, boss!",
        "Synergy!!",
        "Yes sir!",
        "Great idea, boss!",
        "Brilliant!",
        "Nice tie, boss!",
        "Visionary!",
        "Already on it, boss!",
        "Best boss ever!",
        "Taking notes!",
        "I'll stay late!",
        "Inspiring!",
        "So true, boss!",
        "Can I get you a coffee?"
      ],
      other: ["Great point!", "Totally!", "So true!", "Love it!", "Amazing!", "Wow, yes!", "Great question!", "Agreed!"]
    },
    grumbler: {
      boss: [
        "*grumble*",
        "*grumble grumble*",
        "*sigh*",
        "mhm.",
        "sure.",
        "here we go\u2026",
        "another meeting.",
        "fantastic.",
        "*mutters*",
        "can't wait.",
        "of course.",
        "*heavy sigh*",
        "yep.",
        "I'm busy."
      ],
      other: ["*grumble*", "*sigh*", "not now\u2026", "ugh.", "busy.", "meh.", "go away.", "*mutters*", "why."]
    },
    deadpan: {
      boss: ["Wow ok.", "cool.", "noted.", "k.", "riveting.", "great.", "sure.", "fascinating.", "thrilling.", "ok.", "neat."],
      other: ["Wow ok.", "cool.", "neat.", "k.", "nice.", "hm.", "interesting.", "huh.", "sure."]
    },
    snark: {
      boss: [
        "lol",
        "uh huh.",
        "*eye roll*",
        "sure thing.",
        "classic.",
        "bold.",
        "ok, Steve Jobs.",
        "big if true.",
        "add it to the pile.",
        "sounds expensive.",
        "in this economy?",
        "sure, I'll pivot.",
        "lmao ok"
      ],
      other: ["lol no.", "sure, buddy.", "*eye roll*", "lmao", "cool story.", "ok and?", "fascinating. not.", "rip.", "bold move."]
    },
    eager: {
      boss: ["On it!", "!", "can do!", "aye aye!", "yes yes yes!", "I'll do it!", "pick me!", "ooh, me!", "let's go!", "right away!"],
      other: ["ooh!", "me!", "!", "yes!", "fun!", "count me in!", "really?!", "wow!", "tell me more!"]
    }
  };
  var ASLEEP_MUMBLES = ["zzz\u2026", "zzz", "mm\u2026five more\u2026", "*snore*", "not now\u2026", "zz\u2026 ship it\u2026 zz", "*mumbles*"];
  var PERSONALITIES = [["suckUp", 2], ["grumbler", 4], ["deadpan", 3], ["snark", 2], ["eager", 1]];
  function personalityOf(seed) {
    const total = PERSONALITIES.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = hashSeed(`${seed}|personality`) % total;
    for (const [personality, weight] of PERSONALITIES) {
      roll -= weight;
      if (roll < 0) {
        return personality;
      }
    }
    return "grumbler";
  }
  var MAX_VISITORS = 5;
  function planVisit(random2, kindId) {
    const total = VISITOR_KINDS.reduce((sum, kind2) => sum + kind2.weight, 0);
    let roll = random2() * total;
    let kind = VISITOR_KINDS[VISITOR_KINDS.length - 1];
    for (const candidate of VISITOR_KINDS) {
      roll -= candidate.weight;
      if (roll < 0) {
        kind = candidate;
        break;
      }
    }
    kind = VISITOR_KINDS.find((candidate) => candidate.id === kindId) ?? kind;
    const lines = [pick3(kind.openers, random2)];
    const stay = visitorStay(random2);
    const closer = random2() < 0.7 ? pick3(kind.closers, random2) : void 0;
    if (stay === 0 && closer !== void 0) {
      lines.push(closer);
    }
    return { kind, lines, stay, farewell: stay === 0 ? void 0 : closer };
  }
  function visitorStay(random2) {
    const roll = random2();
    if (roll < 0.35) {
      return 0;
    }
    if (roll < 0.75) {
      return 45 + random2() * 105;
    }
    return 180 + random2() * 420;
  }
  function visitorSmallTalk(kind) {
    return [...kind.openers, ...kind.smallTalk];
  }
  function visitorReaction(personality, boss, asleep, random2) {
    if (asleep) {
      return random2() < 0.4 ? pick3(ASLEEP_MUMBLES, random2) : void 0;
    }
    if (!(personality === "suckUp" && boss) && random2() >= 0.65) {
      return void 0;
    }
    return pick3(REACTIONS[personality][boss ? "boss" : "other"], random2);
  }
  var VISITOR_FREQUENCIES = {
    rare: [180, 360],
    normal: [60, 150],
    often: [25, 75],
    packed: [8, 30]
  };
  function visitorFrequency(value) {
    if (value === false) {
      return "off";
    }
    return value === "off" || typeof value === "string" && value in VISITOR_FREQUENCIES ? value : "normal";
  }
  function visitorGap(random2, frequency = "normal", first = false) {
    const [low, high] = VISITOR_FREQUENCIES[frequency];
    return first ? low * 0.4 + random2() * low * 0.6 : low + random2() * (high - low);
  }
  function pick3(list, random2) {
    return list[Math.min(list.length - 1, Math.floor(random2() * list.length))];
  }

  // src/officeGatherings.ts
  var GATHERING_KINDS = [
    "yoga",
    "fireSafety",
    "cardDuel",
    "danceCircle",
    "birthday",
    "allHands",
    "trivia",
    "karaoke",
    "campfire",
    "teamBuilding"
  ];
  var GATHERINGS = {
    yoga: {
      id: "yoga",
      label: "Yoga Class",
      formation: "rows",
      prop: "mats",
      effect: "calm",
      crowd: "follow",
      lead: "yoga",
      length: [50, 70],
      minGuys: 1,
      host: { title: "Yoga Instructor", outfit: { shirt: "#7FD1B9", pants: "#3B3355", accessory: "none" } }
    },
    fireSafety: {
      id: "fireSafety",
      label: "Fire Safety",
      formation: "rows",
      prop: "fireDemo",
      effect: "none",
      crowd: "follow",
      lead: "talk",
      length: [50, 70],
      minGuys: 1,
      host: { title: "Fire Marshal", outfit: { shirt: "#C0392B", pants: "#2C2C34", accessory: "cap", accessoryColor: "#F1C40F" } }
    },
    cardDuel: {
      id: "cardDuel",
      label: "Card Duel",
      formation: "ring",
      prop: "cardTable",
      effect: "spotlight",
      crowd: "stand",
      lead: "build",
      duel: true,
      length: [45, 65],
      minGuys: 2
    },
    danceCircle: {
      id: "danceCircle",
      label: "Dance Circle",
      formation: "ring",
      prop: "boombox",
      effect: "disco",
      crowd: "stand",
      lead: "cheer",
      turns: "dance",
      length: [50, 75],
      minGuys: 2
    },
    birthday: {
      id: "birthday",
      label: "Birthday Party",
      formation: "ring",
      prop: "cake",
      effect: "none",
      crowd: "stand",
      lead: "stand",
      length: [40, 55],
      minGuys: 2
    },
    allHands: {
      id: "allHands",
      label: "All-Hands Meeting",
      formation: "rows",
      prop: "screen",
      effect: "none",
      crowd: "sit",
      lead: "talk",
      length: [45, 65],
      minGuys: 1,
      host: { title: "CEO", outfit: { shirt: "#2C3E50", pants: "#1C2833", accessory: "none", tie: "#C0392B" } }
    },
    trivia: {
      id: "trivia",
      label: "Trivia Quiz",
      formation: "rows",
      prop: "mic",
      effect: "spotlight",
      crowd: "stand",
      lead: "talk",
      length: [50, 70],
      minGuys: 1,
      host: { title: "Quiz Master", outfit: { shirt: "#8E44AD", pants: "#22252E", accessory: "glasses", accessoryColor: "#222831", tie: "#F1C40F" } }
    },
    karaoke: {
      id: "karaoke",
      label: "Karaoke",
      formation: "ring",
      prop: "mic",
      effect: "spotlight",
      crowd: "stand",
      lead: "cheer",
      turns: "sing",
      length: [50, 75],
      minGuys: 2
    },
    campfire: {
      id: "campfire",
      label: "Campfire Stories",
      formation: "ring",
      prop: "campfire",
      effect: "flicker",
      crowd: "sit",
      lead: "talk",
      length: [45, 60],
      minGuys: 2
    },
    teamBuilding: {
      id: "teamBuilding",
      label: "Team Building",
      formation: "ring",
      prop: "none",
      effect: "none",
      crowd: "stand",
      lead: "talk",
      turns: "fall",
      length: [45, 65],
      minGuys: 2,
      host: { title: "Team Coach", outfit: { shirt: "#2E86DE", pants: "#2E86DE", accessory: "cap", accessoryColor: "#F4F4F4" } }
    }
  };
  var YOGA_FILLER = [
    { text: "Let go of that merge conflict." },
    { text: "Wobbling is fine. Wobbling is growth.", cue: "laugh" },
    { text: "Breathe into your tight deadlines." },
    { text: "Your inbox can wait. It always waits." },
    { text: "Feel your spine compile." }
  ];
  var ALL_HANDS_FILLER = [
    { text: "Q3 was\u2026 a learning opportunity.", cue: "laugh" },
    { text: "Revenue is up! Ish.", act: "chart", cue: "applause" },
    { text: "We're pivoting to AI.", cue: "gasp" },
    { text: "Synergy. Alignment. Velocity.", cue: "crickets" },
    { text: "Our values: ship it, then fix it.", cue: "laugh" },
    { text: "Remember, we're a family. A family with OKRs." },
    { text: "Big news: new coffee machine!", cue: "cheer" }
  ];
  var TRIVIA = [
    ["What does HTTP stand for?", "HyperText Transfer Protocol!"],
    ["How many bits in a byte?", "Eight! Correct!"],
    ["When did Unix time start?", "1970! Point to that table!"],
    ["Tabs or spaces?", "Trick question. Both are wrong."],
    ["The answer to everything?", "42! Obviously!"],
    ["It's not DNS. There's no way it's DNS\u2026", "It was DNS."],
    ["What's 0.1 + 0.2?", "0.30000000000000004!"],
    ["How do you exit Vim?", "Nobody knows!"],
    ["What does SQL stand for?", "Structured Query Language!"],
    ["What's the first rule of prod?", "Never deploy on Friday!"],
    ["What color is a failing build?", "Red! Too easy!"]
  ];
  var TRIVIA_GUESSES = [
    "42!",
    "JavaScript!",
    "is it DNS?",
    "1970!",
    "tabs!",
    "spaces!",
    "uhh\u2026 Python?",
    "the cloud?",
    "segfault!",
    "pass",
    "C!",
    "ooh! ooh! um\u2026",
    "Linus!",
    "a byte!",
    "no idea",
    "Stack Overflow!"
  ];
  var CARD_PLAYS = [
    "I summon Segfault Dragon! Attack mode!",
    "I play Infinite Loop, face down.",
    "Legacy Codebase! 9000 defense!",
    "Activate Hotfix! Plus 500 life points!",
    "I sacrifice two interns to summon\u2026 the CTO!",
    "Trap card! Breaking Change!",
    "Counter! Rollback!",
    "I equip Rubber Duck +3!",
    "You've triggered my Code Review!",
    "Draw! \u2026it's another Jira ticket.",
    "Blue Screen Dragon! Attack!",
    "Pot of Coffee! I draw two!",
    "Spaghetti Code! Your monsters are tangled!",
    "Reverse card! Your bug is my feature!",
    "Merge Conflict! Nobody moves!"
  ];
  var CARD_WINS = [
    "Final move: Rubber Duck of Debugging! I win!",
    "Zero Downtime! Your life points are gone!",
    "Green Build! It's over!"
  ];
  var CAMPFIRE_STORIES = [
    [
      { text: "It was a dark and stormy deploy\u2026" },
      { text: "Friday, 4:59 PM. Someone typed git push --force.", cue: "gasp" },
      { text: "The build went red. Then the logs went silent\u2026" },
      { text: "And from the server room, a voice whispered\u2026" },
      { text: '"It works on my machine\u2026"', cue: "gasp" },
      { text: "They say that bug is still out there." },
      { text: "\u2026in production.", cue: "gasp" }
    ],
    [
      { text: "Long ago, there was a dev who never wrote tests." },
      { text: "Every night, his code worked. Every morning, it didn't.", cue: "gasp" },
      { text: "One night he stayed late to find out why\u2026" },
      { text: "He opened the file. The last commit was\u2026 his own.", cue: "gasp" },
      { text: "From three years ago. Message: 'temp fix'." },
      { text: "BOO!", cue: "gasp" }
    ],
    [
      { text: "Have you heard of the haunted ticket?" },
      { text: "It's been 'in progress' since 2019." },
      { text: "Whoever's assigned to it\u2026 vanishes.", cue: "gasp" },
      { text: "Last week, I checked the board." },
      { text: "It's assigned to\u2026 YOU!", cue: "gasp" }
    ]
  ];
  var DANCE_MOVES = [
    "*the robot*",
    "*moonwalk*",
    "*the worm*",
    "*breakdance!*",
    "watch this!",
    "*spins*",
    "*the floss*",
    "*the sprinkler*",
    "*windmill!*",
    "*does the running man*",
    "*disco finger*",
    "old school!"
  ];
  var KARAOKE_LYRICS = [
    "\u266A I will survive\u2026 this sprint \u266A",
    "\u266A Don't stop deployin' \u266A",
    "\u266A We are the champions\u2026 of QA \u266A",
    "\u266A Never gonna push to prod \u266A",
    "\u266A Bohemian refactor-y \u266A",
    "\u266A Total eclipse of the build \u266A",
    "\u266A I want it that way\u2026 (in TypeScript) \u266A",
    "\u266A Livin' on a merge \u266A",
    "\u266A Hit me baby one more ticket \u266A",
    "\u266A Sweet caroline\u2026 (BUM BUM BUM) \u266A"
  ];
  var TRUST_LINES = ["Catch me!", "Trust the process\u2026", "Here goes!", "I trust you guys. Mostly.", "Don't drop me!", "Falling in 3, 2\u2026"];
  function planGathering(random2, kind = pick4(GATHERING_KINDS, random2)) {
    const spec = GATHERINGS[kind];
    const length = spec.length[0] + random2() * (spec.length[1] - spec.length[0]);
    const base2 = { kind, title: spec.host?.title ?? spec.label, length, turnLines: [] };
    switch (kind) {
      case "yoga": {
        const [first, second] = sample2(YOGA_FILLER, 2, random2);
        return {
          ...base2,
          call: "Yoga break! Desks to the sides, mats out!",
          lines: [
            { text: "Find your mat. Breathe in\u2026", pose: "stand" },
            { text: "Arms up! Sun salutation!", pose: "cheer" },
            first,
            { text: "Tree pose. Find your balance.", pose: "yoga" },
            second,
            { text: "Now sit. Reach for your toes.", pose: "stretch" },
            { text: "And lie back. Savasana.", pose: "down" },
            { text: "No snoring, please.", cue: "laugh" }
          ],
          closer: { text: "Namaste, everyone!", cue: "applause", pose: "stand" }
        };
      }
      case "fireSafety":
        return {
          ...base2,
          call: "Fire safety class! Clear the floor!",
          lines: [
            { text: "Morning! Today: fire safety." },
            { text: "Rule one: know your exits." },
            { text: "Rule two: no microwaving fish.", cue: "laugh" },
            { text: "Now, a small demonstration\u2026", act: "light", cue: "gasp" },
            { text: "Don't panic! Pull, aim, squeeze, sweep!", act: "douse", cue: "applause" },
            { text: "And if YOU catch fire?" },
            { text: "Stop, drop, and roll!", pose: "down" },
            { text: "Good! Up you get.", pose: "stand" }
          ],
          closer: { text: "Stay safe out there!", cue: "applause" }
        };
      case "cardDuel": {
        const plays = sample2(CARD_PLAYS, 6, random2);
        const leadWins = random2() < 0.5;
        return {
          ...base2,
          call: "Card duel! Push the desks back!",
          lines: [
            { text: "It's time to duel!", by: "lead", cue: "cheer" },
            ...plays.map((text, index) => ({ text, by: index % 2 === 0 ? "lead" : "other", act: "play", cue: random2() < 0.6 ? "gasp" : "cheer" })),
            { text: pick4(CARD_WINS, random2), by: leadWins ? "lead" : "other", act: "play", cue: "cheer" }
          ],
          closer: { text: "Good game. Rematch tomorrow.", by: leadWins ? "other" : "lead", cue: "applause" }
        };
      }
      case "danceCircle":
        return {
          ...base2,
          call: "Dance circle! Desks out of the way!",
          lines: [{ text: "Everybody in!", cue: "cheer" }, { text: "Who's next?!" }, { text: "Show us what you got!", cue: "cheer" }, { text: "One more!" }],
          closer: { text: "Best dance circle ever!", by: "crowd", cue: "cheer" },
          turnLines: DANCE_MOVES
        };
      case "birthday":
        return {
          ...base2,
          call: "Wait, what's going on? A party? For me?!",
          lines: [
            { text: "\u266A Happy birthday to you \u266A", by: "crowd" },
            { text: "\u266A Happy birthday to you \u266A", by: "crowd" },
            { text: "\u266A Happy birthday, dear\u2026 uh\u2026 \u266A", by: "crowd", cue: "laugh" },
            { text: "\u266A Happy birthday to you! \u266A", by: "crowd", cue: "cheer" },
            { text: "Okay\u2026 make a wish\u2026" },
            { text: "*fwoosh*", act: "blow", cue: "applause" },
            { text: "Cake for everyone!", act: "serve", cue: "cheer" },
            { text: "Best birthday ever." }
          ],
          closer: { text: "Thanks, everyone! Back to work, I guess.", cue: "applause" }
        };
      case "allHands":
        return {
          ...base2,
          call: "All-hands! Everyone, grab a spot on the floor!",
          lines: [
            { text: "Thanks for coming, team!" },
            ...sample2(ALL_HANDS_FILLER, 4, random2),
            { text: "Any questions?", cue: "crickets" },
            { text: "Great! Pizza's in the kitchen.", cue: "cheer" }
          ],
          closer: { text: "Let's crush Q4!", cue: "applause" }
        };
      case "trivia":
        return {
          ...base2,
          call: "Trivia time! Desks back, brains on!",
          lines: [
            { text: "Welcome to Office Trivia!", cue: "cheer" },
            ...sample2(TRIVIA, 4, random2).flatMap(([question, answer]) => [{ text: question, cue: "answer" }, { text: answer, cue: random2() < 0.5 ? "cheer" : "laugh" }])
          ],
          closer: { text: "That's the quiz! Everyone gets a sticker!", cue: "cheer" }
        };
      case "karaoke":
        return {
          ...base2,
          call: "Karaoke! Push the desks back!",
          lines: [{ text: "Who's first?!", cue: "cheer" }, { text: "Give it up for the singer!", cue: "applause" }, { text: "Next!" }],
          closer: { text: "\u266A Goodnight, office! \u266A", by: "crowd", cue: "cheer" },
          turnLines: KARAOKE_LYRICS
        };
      case "campfire":
        return {
          ...base2,
          call: "Campfire stories! Gather round, desks back!",
          lines: [{ text: "Gather round\u2026 I have a story." }, ...pick4(CAMPFIRE_STORIES, random2)],
          closer: { text: "The end. Sleep tight!", cue: "applause" }
        };
      case "teamBuilding":
        return {
          ...base2,
          call: "Team building! Desks to the walls!",
          lines: [
            { text: "Trust falls! One at a time." },
            { text: "Remember: we're a team!" },
            { text: "Catch with your hearts!", cue: "laugh" },
            { text: "Next!" }
          ],
          closer: { text: "Great job, team! Synergy achieved!", cue: "applause" },
          turnLines: TRUST_LINES
        };
    }
  }
  var IDLE_LINES2 = {
    yoga: ["*breathes*", "my hamstrings\u2026", "*creak*", "namaste", "is this the burpee one?", "*wobbles*", "ommm"],
    fireSafety: ["*takes notes*", "is that real fire?", "where's the exit again?", "can I hold the extinguisher?", "*nods*"],
    cardDuel: ["ooh", "rookie move", "he's bluffing", "*holds breath*", "I have that card", "that's not legal", "*shuffles*"],
    danceCircle: ["\u266A", "*claps*", "*dances*", "ayy!", "next!", "*bops*"],
    birthday: ["*party horn*", "nom", "best cake", "*blows a kazoo*", "how old?", "speech!"],
    allHands: ["*yawn*", "*checks phone*", "is there pizza?", "synergy\u2026", "*takes notes*", "this could've been an email"],
    trivia: ["ooh I know this", "tip of my tongue\u2026", "*whispers answer*", "rigged", "*buzzes*"],
    karaoke: ["\u266A", "*sways*", "my ears\u2026", "encore!", "*lighter up*", "sing it!"],
    campfire: ["*shivers*", "*roasts a marshmallow*", "it's just a story\u2026 right?", "*hugs knees*", "*crackle*"],
    teamBuilding: ["is this mandatory?", "*stretches*", "I trust no one", "*cracks knuckles*", "we got you!"]
  };
  var CRICKETS = ["\u2026", "*cough*", "*crickets*", "\u2026", "*looks at shoes*"];
  var WINCES = ["*covers ears*", "oof", "*winces*", "\u2026brave", "pitch perfect! (not)"];
  function gatherCrowdLine(kind, cue, personality, random2) {
    switch (cue) {
      case "idle":
        return pick4(IDLE_LINES2[kind], random2);
      case "answer":
        return pick4(TRIVIA_GUESSES, random2);
      case "crickets":
        return pick4(CRICKETS, random2);
      case "wince":
        return pick4(WINCES, random2);
      default:
        return cueLine(cue, personality, random2);
    }
  }
  function turnCrowdLine(style, outcome, random2) {
    switch (style) {
      case "dance":
        return pick4(["GO! GO! GO!", "AYYY!", "WOOO!", "*claps*", "yeah!", "get it!"], random2);
      case "sing":
        return outcome === "good" ? pick4(["WOOO!", "sing it!", "*lighter up*", "encore!", "\u266A\u266A"], random2) : pick4(WINCES, random2);
      case "fall":
        return outcome === "good" ? pick4(["got you!", "caught!", "teamwork!", "we got you!"], random2) : pick4(["\u2026oops", "my bad", "butterfingers", "*steps back*"], random2);
    }
  }
  function fallerLine(caught, random2) {
    return caught ? pick4(["I feel so trusted!", "wow. teamwork.", "again!"], random2) : pick4(["I'm okay!", "\u2026worth it", "ow.", "noted."], random2);
  }
  var GATHERING_FREQUENCIES = {
    rare: [40, 80],
    normal: [15, 30],
    often: [5, 10]
  };
  function gatheringFrequency(value) {
    if (value === false) {
      return "off";
    }
    return value === "off" || typeof value === "string" && value in GATHERING_FREQUENCIES ? value : "normal";
  }
  function gatheringGap(random2, frequency = "normal", first = false) {
    const [low, high] = GATHERING_FREQUENCIES[frequency];
    const minutes = first ? low * (0.5 + random2() * 0.5) : low + random2() * (high - low);
    return minutes * 60;
  }
  function isGatheringKind(value) {
    return typeof value === "string" && GATHERING_KINDS.includes(value);
  }
  function pick4(list, random2) {
    return list[Math.min(list.length - 1, Math.floor(random2() * list.length))];
  }
  function sample2(list, count, random2) {
    const pool = [...list];
    const result = [];
    while (result.length < count && pool.length > 0) {
      result.push(pool.splice(Math.min(pool.length - 1, Math.floor(random2() * pool.length)), 1)[0]);
    }
    return result;
  }

  // src/officeSim.ts
  var WALK_SPEED = 2.4;
  var RUN_SPEED = 5.5;
  var FOREVER = Number.POSITIVE_INFINITY;
  var CHAT_WAIT_SECONDS = 10;
  var YOU_AGENT_ID = "you";
  var between = (random2, low, high) => low + random2() * (high - low);
  var talkOf = (state2) => state2.talk ?? 1;
  function createOffice(layout) {
    clearDeskSpots(layout);
    return { layout, agents: [], time: 0, placed: /* @__PURE__ */ new Map() };
  }
  var CREW_TITLE = "Maintenance";
  var MAX_CREW = 6;
  var CREW_SPACING_SECONDS = 0.8;
  function isSession(agent) {
    return !agent.you && agent.visitor === void 0 && agent.crew === void 0 && agent.performer === void 0 && agent.invader === void 0 && agent.gatherHost !== true && agent.heroic === void 0;
  }
  function crewAgents(state2) {
    return state2.agents.filter((agent) => agent.crew !== void 0);
  }
  function clearDeskSpots(layout) {
    for (const desk of layout.desks) {
      layout.tiles[desk.desk.y][desk.desk.x] = "floor";
      layout.tiles[desk.seat.y][desk.seat.x] = "floor";
    }
  }
  function hasDesk(state2, agent) {
    return agent.deskIndex !== void 0 && state2.placed.has(agent.deskIndex);
  }
  function placeDesk(state2, index, seed) {
    const desk = state2.layout.desks[index];
    if (desk === void 0) {
      return;
    }
    state2.layout.tiles[desk.desk.y][desk.desk.x] = "desk";
    state2.layout.tiles[desk.seat.y][desk.seat.x] = "seat";
    state2.placed.set(index, seed);
    for (const agent of state2.agents) {
      if (isAt(agent, desk.desk) || agent.path.length > 0 && agent.path.some((step) => step.x === desk.desk.x && step.y === desk.desk.y)) {
        const moved = nearestWalkable(state2.layout, here(agent));
        if (isAt(agent, desk.desk)) {
          agent.x = moved.x;
          agent.y = moved.y;
        }
        agent.path = [];
        agent.modeUntil = state2.time;
      }
    }
  }
  function removeDesk(state2, index) {
    const desk = state2.layout.desks[index];
    state2.placed.delete(index);
    if (desk !== void 0) {
      state2.layout.tiles[desk.desk.y][desk.desk.x] = "floor";
      state2.layout.tiles[desk.seat.y][desk.seat.x] = "floor";
    }
  }
  function deskWaitSpot(state2, agent) {
    const below = { x: agent.workSpot.x, y: agent.workSpot.y + 1 };
    return state2.layout.tiles[below.y]?.[below.x] === "floor" ? below : agent.workSpot;
  }
  function syncOffice(state2, inputs, random2, entrance = "door") {
    const inputsById = new Map(inputs.map((input) => [input.id, input]));
    for (const agent of state2.agents) {
      if (!isSession(agent)) {
        continue;
      }
      const input = inputsById.get(agent.id);
      if (input === void 0) {
        if (!agent.leaving) {
          leave(state2, agent);
        }
        continue;
      }
      agent.title = input.title;
      agent.seed = input.seed;
      if (agent.leaving) {
        agent.leaving = false;
        agent.status = input.status;
        decide(state2, agent, random2);
        continue;
      }
      if (agent.status !== input.status) {
        const previous = agent.status;
        agent.status = input.status;
        onStatusChange(state2, agent, previous, random2);
      }
    }
    const known = new Set(state2.agents.filter(isSession).map((agent) => agent.id));
    const newcomers = inputs.filter((input) => !known.has(input.id)).map((input) => newAgent(state2, input, random2));
    state2.agents.push(...newcomers);
    assignWorkSpots(state2);
    if (entrance === "seated") {
      furnishActivities(state2, newcomers, random2);
    }
    for (const agent of newcomers) {
      if (entrance === "seated") {
        if (agent.deskIndex !== void 0) {
          placeDesk(state2, agent.deskIndex, agent.seed);
        }
        agent.x = agent.workSpot.x;
        agent.y = agent.workSpot.y;
        agent.facing = "up";
        if (agent.status !== "working") {
          if (random2() < OPEN_NAP_CHANCE && hasDesk(state2, agent)) {
            agent.goal = { kind: "sleep" };
            setMode(state2, agent, "sleep", between(random2, 10, NAP_SECONDS[1]));
            continue;
          }
          agent.mode = agent.deskIndex === void 0 ? "couch" : "sit";
          agent.modeUntil = state2.time + between(random2, 1, 12);
          continue;
        }
      }
      decide(state2, agent, random2);
    }
  }
  function syncYou(state2, seed, random2) {
    const current = youAgent(state2);
    const seat = state2.layout.station?.seat;
    if (seed === void 0 || seat === void 0) {
      if (current !== void 0) {
        removeAgent(state2, current);
      }
      return;
    }
    if (current !== void 0) {
      current.seed = seed;
      return;
    }
    const agent = {
      ...newAgent(state2, { id: YOU_AGENT_ID, seed, status: "working", title: "you" }, random2),
      x: seat.x,
      y: seat.y,
      facing: "up",
      workSpot: seat,
      you: true,
      nextBreakAt: state2.youStatus === "busy" ? FOREVER : state2.youStatus === "idle" ? state2.time + 3 : state2.time + between(random2, 25, 60)
    };
    state2.agents.push(agent);
    setMode(state2, agent, "type", FOREVER);
  }
  function youAgent(state2) {
    return state2.agents.find((agent) => agent.you);
  }
  function isAtStation(agent) {
    return agent.status === "working" && agent.path.length === 0 && isAt(agent, agent.workSpot);
  }
  function visitorArrives(state2, input, random2) {
    if (visitorAgents(state2).length >= MAX_VISITORS || input.lines.length === 0) {
      return void 0;
    }
    const { cols, rows } = state2.layout;
    const spots = openFloorTiles(state2.layout).filter((tile) => tile.y > 0 && !state2.agents.some((agent2) => agent2.target?.x === tile.x && agent2.target?.y === tile.y)).sort((first, second) => Math.hypot(first.x - cols / 2, first.y - rows / 2) - Math.hypot(second.x - cols / 2, second.y - rows / 2)).slice(0, 6);
    if (spots.length === 0) {
      return void 0;
    }
    const agent = {
      ...newAgent(state2, { id: input.id, seed: input.seed, status: "working", title: input.title }, random2),
      visitor: {
        lines: input.lines,
        spoken: 0,
        boss: input.boss ?? false,
        smallTalk: input.smallTalk ?? [],
        farewell: input.farewell,
        stay: Math.max(0, input.stay ?? 0),
        stayUntil: 0,
        nextRemarkAt: FOREVER,
        remarks: 0
      }
    };
    state2.agents.push(agent);
    goTo(state2, agent, spots[Math.floor(random2() * spots.length)], { kind: "address" }, false, random2);
    return agent;
  }
  function visitorAgents(state2) {
    return state2.agents.filter((agent) => agent.visitor !== void 0);
  }
  function isAddressing(agent) {
    return agent.visitor !== void 0 && agent.goal?.kind === "address";
  }
  function lookToward(state2, agent, at, seconds) {
    if (agent.status === "working" || agent.leaving || SEATED_MODES.has(agent.mode) || agent.mode === "chat" || inInvasion(agent)) {
      return;
    }
    const dx = at.x - agent.x;
    const dy = at.y - agent.y;
    const facing = Math.abs(dx) >= Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down";
    agent.watch = { facing, until: state2.time + seconds };
  }
  function stepVisitor(state2, agent, random2) {
    const visit = agent.visitor;
    if (visit === void 0) {
      return;
    }
    if (agent.mode !== "address") {
      leave(state2, agent);
      return;
    }
    if (state2.time < agent.nextBubbleAt) {
      return;
    }
    if (visit.spoken >= visit.lines.length) {
      if (visit.stay <= 0) {
        leave(state2, agent);
        return;
      }
      visit.stayUntil = state2.time + visit.stay;
      visit.nextRemarkAt = state2.time + between(random2, 15, 35);
      agent.status = "idle";
      agent.goal = void 0;
      setMode(state2, agent, "loiter", between(random2, 0.5, 1.5));
      return;
    }
    const line2 = visit.lines[visit.spoken];
    visit.spoken += 1;
    visit.remarks += 1;
    const seconds = lineSeconds(line2);
    say(state2, agent, line2, seconds);
    agent.nextBubbleAt = state2.time + seconds + 0.9;
  }
  function stepHangout(state2, agent, random2) {
    const visit = agent.visitor;
    if (visit === void 0 || state2.time < visit.nextRemarkAt || visit.smallTalk.length === 0) {
      return;
    }
    visit.nextRemarkAt = state2.time + between(random2, 25, 60);
    if (agent.bubble !== void 0 || agent.mode === "chat" || agent.mode === "wait") {
      return;
    }
    const line2 = visit.smallTalk[Math.floor(random2() * visit.smallTalk.length)];
    visit.remarks += 1;
    say(state2, agent, line2, lineSeconds(line2));
  }
  function sendVisitorsHome(state2) {
    for (const agent of visitorAgents(state2)) {
      if (!agent.leaving && agent.scare === void 0) {
        visitorLeaves(state2, agent);
      }
    }
  }
  function visitorLeaves(state2, agent) {
    const farewell = agent.visitor?.farewell;
    if (farewell !== void 0 && agent.visitor?.stayUntil !== 0) {
      say(state2, agent, farewell, 2);
    }
    leave(state2, agent);
  }
  function lineSeconds(line2) {
    return Math.min(4.5, 2.2 + line2.length * 0.05);
  }
  function callYouBack(state2, random2) {
    const agent = youAgent(state2);
    if (agent === void 0 || agent.scare !== void 0) {
      return;
    }
    agent.nextBreakAt = state2.youStatus === "busy" ? FOREVER : state2.time + between(random2, 40, 90);
    if (isAtStation(agent)) {
      return;
    }
    quitBrawl(state2, agent, random2);
    endChat(state2, agent);
    agent.watch = void 0;
    agent.status = "working";
    say(state2, agent, "!", 1);
    goTo(state2, agent, agent.workSpot, { kind: "work" }, true, random2);
  }
  function setYouStatus(state2, status, random2) {
    if ((state2.youStatus ?? "auto") === status) {
      return;
    }
    state2.youStatus = status;
    const agent = youAgent(state2);
    if (agent === void 0) {
      return;
    }
    if (status === "busy") {
      callYouBack(state2, random2);
    } else {
      agent.nextBreakAt = status === "idle" ? state2.time : state2.time + between(random2, 25, 60);
    }
  }
  function stepYou(state2, agent, random2) {
    if (state2.time < agent.nextBreakAt) {
      return;
    }
    if (state2.youStatus === "idle" && agent.status === "idle") {
      agent.nextBreakAt = state2.time + between(random2, 20, 40);
      if (agent.goal?.kind !== "show" && agent.goal?.kind !== "activity" && agent.goal?.kind !== "gather" && agent.brawler === void 0) {
        pickIdleActivity(state2, agent, random2);
      }
      return;
    }
    if (agent.status === "working") {
      if (!isAtStation(agent)) {
        return;
      }
      agent.status = "idle";
      agent.nextBreakAt = state2.time + between(random2, 20, 40);
      say(state2, agent, pickPhrase(BREAK_LINES, random2), 1.4);
      if (!joinShow(state2, agent, random2) && !joinGathering(state2, agent, random2)) {
        pickIdleActivity(state2, agent, random2);
      }
      return;
    }
    if (agent.goal?.kind === "show" && state2.show !== void 0 || agent.goal?.kind === "gather" && state2.gathering !== void 0 || agent.brawler !== void 0) {
      agent.nextBreakAt = state2.time + 5;
      return;
    }
    endChat(state2, agent);
    agent.status = "working";
    agent.nextBreakAt = state2.time + between(random2, 45, 100);
    say(state2, agent, pickPhrase(BACK_LINES, random2), 1.4);
    goTo(state2, agent, agent.workSpot, { kind: "work" }, false, random2);
  }
  function relayoutOffice(state2, layout, random2) {
    endGathering(state2, random2, false);
    applyLayout(state2, layout, random2, true);
  }
  function applyLayout(state2, layout, random2, followDesks) {
    const shift = followDesks ? layoutShift(state2.layout, layout) : void 0;
    if (shift !== void 0) {
      shiftOffice(state2, shift);
    }
    const hadDesk = new Set(state2.agents.filter((agent) => isSession(agent) && !agent.leaving && hasDesk(state2, agent)).map((agent) => agent.id));
    const wantedBefore = new Set(state2.agents.flatMap((agent) => isSession(agent) && !agent.leaving && agent.deskIndex !== void 0 ? [agent.deskIndex] : []));
    const leftovers = [...state2.placed].filter(([index]) => !wantedBefore.has(index));
    const activitiesBefore = state2.activities ?? [];
    state2.activities = [];
    state2.activityOrders = [];
    clearDeskSpots(layout);
    state2.layout = layout;
    state2.placed = /* @__PURE__ */ new Map();
    for (const agent of state2.agents) {
      const here2 = { x: Math.round(agent.x), y: Math.round(agent.y) };
      if (!isWalkable(layout, here2)) {
        const moved = nearestWalkable(layout, here2);
        agent.x = moved.x;
        agent.y = moved.y;
      }
      agent.path = [];
      agent.target = void 0;
      if (agent.deskIndex !== void 0 && agent.deskIndex >= layout.desks.length) {
        agent.deskIndex = void 0;
      }
    }
    assignWorkSpots(state2);
    for (const agent of state2.agents) {
      if (agent.deskIndex !== void 0 && isSession(agent) && !agent.leaving && hadDesk.has(agent.id)) {
        placeDesk(state2, agent.deskIndex, agent.seed);
      }
    }
    const wanted = new Set(state2.agents.flatMap((agent) => isSession(agent) && !agent.leaving && agent.deskIndex !== void 0 ? [agent.deskIndex] : []));
    const emptySpots = layout.desks.map((_, index) => index).filter((index) => !wanted.has(index) && !state2.placed.has(index));
    const movedLeftovers = /* @__PURE__ */ new Map();
    for (const [oldIndex, seed] of leftovers) {
      const index = emptySpots.shift();
      if (index === void 0) {
        break;
      }
      placeDesk(state2, index, seed);
      movedLeftovers.set(oldIndex, index);
    }
    for (const activity of activitiesBefore) {
      const index = activityFitsAt(state2, activity.kind, activity.index, void 0) ? activity.index : pickActivitySpot(state2, activity.kind, void 0);
      if (index !== void 0) {
        standActivity(state2, { ...activity, index, endsAt: void 0 });
      }
    }
    for (const agent of state2.agents) {
      if (agent.crew !== void 0) {
        remapCrewJob(state2, agent.crew, movedLeftovers);
      }
    }
    const show = state2.show;
    if (show !== void 0 && !show.spots.every((spot) => layout.tiles[spot.y]?.[spot.x] === "floor" && spot.y >= 1)) {
      endShow(state2, random2);
    }
    if (state2.invasion !== void 0) {
      state2.invasion.debris = state2.invasion.debris.filter((piece) => layout.tiles[piece.y]?.[piece.x] === "floor");
    }
    for (const agent of state2.agents) {
      if (agent.crew !== void 0) {
        crewDecide(state2, agent, random2);
      } else if (agent.leaving) {
        leave(state2, agent);
      } else if (!isAddressing(agent)) {
        decide(state2, agent, random2);
      }
    }
  }
  function layoutShift(before, after) {
    if (before.desks.length === 0 || before.desks.length !== after.desks.length || before.station === void 0 !== (after.station === void 0)) {
      return void 0;
    }
    const dx = after.desks[0].desk.x - before.desks[0].desk.x;
    const dy = after.desks[0].desk.y - before.desks[0].desk.y;
    if (dx === 0 && dy === 0) {
      return void 0;
    }
    const moved = (from, to) => to.x - from.x === dx && to.y - from.y === dy;
    const allMoved = before.desks.every((desk, index) => moved(desk.desk, after.desks[index].desk)) && (before.station === void 0 || after.station === void 0 || moved(before.station.desk, after.station.desk));
    return allMoved ? { x: dx, y: dy } : void 0;
  }
  function shiftOffice(state2, by) {
    const moved = /* @__PURE__ */ new Set();
    const move2 = (point) => {
      if (!moved.has(point)) {
        moved.add(point);
        point.x += by.x;
        point.y += by.y;
      }
    };
    for (const agent of state2.agents) {
      agent.x += by.x;
      agent.y += by.y;
      agent.path.forEach(move2);
      if (agent.target !== void 0) {
        move2(agent.target);
      }
      move2(agent.workSpot);
      if (agent.performer !== void 0) {
        move2(agent.performer.spot);
      }
      if (agent.strike !== void 0) {
        move2(agent.strike.at);
      }
    }
    if (state2.show !== void 0) {
      move2(state2.show.stage);
      state2.show.spots.forEach(move2);
    }
    const invasion = state2.invasion;
    if (invasion !== void 0) {
      [...invasion.debris, ...invasion.hits, ...invasion.puffs].forEach(move2);
    }
    if (state2.brawl !== void 0) {
      [...state2.brawl.hits, ...state2.brawl.slams].forEach(move2);
    }
  }
  function stepOffice(state2, seconds, random2) {
    const dt = Math.max(0, Math.min(seconds, 0.25));
    state2.time += dt;
    manageActivities(state2, random2);
    manageCrew(state2, random2);
    stepActivities(state2, random2);
    stepShow(state2, random2);
    stepGathering(state2, random2);
    stepInvasion(state2, random2);
    stepBrawl(state2, random2);
    for (const agent of [...state2.agents]) {
      if (agent.bubble !== void 0 && state2.time >= agent.bubble.until) {
        agent.bubble = void 0;
      }
      if (agent.watch !== void 0 && (state2.time >= agent.watch.until || agent.status === "working" || agent.leaving)) {
        agent.watch = void 0;
      }
      if (agent.watch !== void 0) {
        continue;
      }
      if (agent.you && agent.scare === void 0) {
        stepYou(state2, agent, random2);
      }
      if (isAddressing(agent) && agent.path.length === 0) {
        stepVisitor(state2, agent, random2);
        continue;
      }
      if (agent.visitor !== void 0 && !agent.leaving && agent.path.length === 0 && agent.scare === void 0) {
        stepHangout(state2, agent, random2);
      }
      if (agent.path.length > 0) {
        move(agent, dt);
        if (agent.path.length === 0) {
          arrive(state2, agent, random2);
        }
        continue;
      }
      const visited = agent.goal?.kind === "visit" ? visitedAgent(state2, agent) : void 0;
      if (agent.mode === "chat" && (agent.goal?.kind === "visit" ? visited === void 0 : !chatPartnerOf(state2, agent))) {
        agent.modeUntil = state2.time;
      }
      if (agent.mode === "chat" && state2.time >= agent.nextBubbleAt && talkOf(state2) > 0) {
        const speaker = visited !== void 0 && visited.bubble === void 0 && random2() < 0.45 ? visited : agent;
        const listener = speaker === agent ? visited ?? chatPartnerOf(state2, agent) : agent;
        const line2 = chatLine(state2, speaker, listener, random2);
        say(state2, speaker, line2, line2.length > 4 ? lineSeconds(line2) : between(random2, 1, 1.8));
        agent.nextBubbleAt = state2.time + (between(random2, 1.6, 3.4) + (line2.length > 4 ? 1.2 : 0)) * Math.max(1, 1 / Math.sqrt(talkOf(state2)));
      }
      if (agent.goal?.kind === "waitDesk" && agent.mode === "wait") {
        if (hasDesk(state2, agent)) {
          say(state2, agent, pickPhrase(THANKS_LINES, random2), 1.4);
          decide(state2, agent, random2);
          continue;
        }
        if (state2.time >= agent.nextBubbleAt) {
          say(state2, agent, pickPhrase(WAIT_LINES, random2), 1.4);
          agent.nextBubbleAt = state2.time + between(random2, 4, 9);
        }
      }
      if (agent.mode === "watch") {
        stepWatcher(state2, agent, random2);
      }
      if (agent.mode === "gather") {
        stepGatherer(state2, agent, random2);
      }
      if (agent.crew?.phase === "help" && state2.time >= agent.nextBubbleAt) {
        say(state2, agent, pickPhrase(CREW_HELP_LINES, random2), 1.4);
        agent.nextBubbleAt = state2.time + between(random2, 2.5, 5);
      }
      if (agent.mode === "type" && state2.time >= agent.nextBubbleAt) {
        if (random2() < Math.min(0.9, 0.35 * talkOf(state2))) {
          say(state2, agent, pickPhrase(TYPING_LINES, random2), 1.4);
        }
        agent.nextBubbleAt = state2.time + between(random2, 10, 25);
      }
      const muse = museMode(agent);
      if (muse !== void 0 && agent.bubble === void 0 && state2.time >= agent.nextBubbleAt) {
        if (random2() < Math.min(0.9, 0.3 * talkOf(state2))) {
          say(state2, agent, pickPhrase(MUSE_LINES[muse], random2), 1.4);
        }
        agent.nextBubbleAt = state2.time + between(random2, 8, 20);
      }
      if (state2.time >= agent.modeUntil) {
        decide(state2, agent, random2);
      }
    }
  }
  var NAP_WEIGHT = 1;
  var NAP_SECONDS = [25, 75];
  var OPEN_NAP_CHANCE = 0.25;
  var SEATED_MODES = /* @__PURE__ */ new Set(["type", "sit", "couch", "stretch", "sleep"]);
  var CRITTER_REACH = { x: 3, y: 2 };
  function reactToCritter(state2, at, lines, reacted, random2) {
    const watchers = [];
    for (const agent of state2.agents) {
      if (reacted.has(agent.id) || agent.status === "working" || agent.mode === "sleep" || agent.leaving || agent.bubble !== void 0 || inInvasion(agent) || agent.brawler !== void 0) {
        continue;
      }
      const dx = at.x - agent.x;
      const dy = at.y - agent.y;
      if (Math.abs(dx) > CRITTER_REACH.x || Math.abs(dy) > CRITTER_REACH.y) {
        continue;
      }
      watchers.push(agent.id);
      if (random2() < 0.25) {
        continue;
      }
      say(state2, agent, lines[Math.floor(random2() * lines.length) % lines.length], 1.6);
      if (!SEATED_MODES.has(agent.mode) && agent.mode !== "play") {
        const facing = Math.abs(dx) >= Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down";
        agent.watch = { facing, until: state2.time + between(random2, 1.2, 2) };
      }
    }
    return watchers;
  }
  function remarkOnWeather(state2, lines, count, random2, lookUp = false) {
    if (lines.length === 0) {
      return [];
    }
    const free = state2.agents.filter((agent) => agent.status !== "working" && agent.mode !== "sleep" && !agent.leaving && agent.bubble === void 0 && agent.crew === void 0 && agent.performer === void 0 && !inInvasion(agent) && agent.brawler === void 0);
    const speakers = [];
    while (speakers.length < count && free.length > 0) {
      const [agent] = free.splice(Math.floor(random2() * free.length) % free.length, 1);
      say(state2, agent, lines[Math.floor(random2() * lines.length) % lines.length], 1.8);
      if (lookUp && !SEATED_MODES.has(agent.mode) && agent.mode !== "play") {
        agent.watch = { facing: "up", until: state2.time + between(random2, 1, 1.8) };
      }
      speakers.push(agent.id);
    }
    return speakers;
  }
  var ACTIVITY_FRAME_RATE = { build: 3, punch: 2.5, lift: 0.7, yoga: 0.25, walk: 7, type: 5, cheer: 3, talk: 4 };
  function activityPose(agent, kind, time, phase) {
    const spec = ACTIVITIES[kind];
    if (agent.mode === "wait") {
      return { pose: agent.bubble === void 0 ? "stand" : "talk", facing: agent.facing, frame: Math.floor(time * 5), seated: false };
    }
    const frame = Math.floor(time * (ACTIVITY_FRAME_RATE[spec.pose] ?? 1) + phase * 2);
    const offset = spec.hop === true ? { x: 0, y: -Math.round(Math.abs(Math.sin(time * 4 + phase * 6)) * 5) } : spec.shake === true ? { x: Math.floor(time * 14) % 2, y: 0 } : void 0;
    return { pose: spec.pose, facing: agent.facing, frame, seated: spec.seated === true, ...offset === void 0 ? {} : { offset } };
  }
  function agentPose(agent, time, gatheringNow) {
    const phase = agent.id.length * 0.37 % 1;
    const invaded = invasionPose(agent, time, phase);
    if (invaded !== void 0) {
      return invaded;
    }
    if (agent.brawler !== void 0) {
      return brawlPose(agent, agent.brawler, time, phase);
    }
    if (agent.path.length === 0 && agent.mode === "perform" && agent.performer !== void 0) {
      return performerPose(agent, agent.performer, time);
    }
    if (agent.path.length === 0 && agent.mode === "gather" && gatheringNow !== void 0) {
      return gatherPose(agent, gatheringNow, time, phase);
    }
    if (agent.path.length === 0 && agent.mode === "watch") {
      if (time < agent.cheerUntil) {
        return { pose: "cheer", facing: agent.facing, frame: Math.floor(time * 4 + phase * 2), seated: false };
      }
      if (agent.snack !== void 0 && agent.bubble === void 0) {
        return { pose: "eat", facing: agent.facing, frame: Math.floor(time * 1.2 + phase * 2), seated: false };
      }
      return { pose: agent.bubble === void 0 ? "stand" : "talk", facing: agent.facing, frame: Math.floor(time * 5), seated: false };
    }
    if (agent.watch !== void 0 && time < agent.watch.until && !SEATED_MODES.has(agent.mode)) {
      return { pose: "stand", facing: agent.watch.facing, frame: 0, seated: false };
    }
    if (agent.path.length === 0 && agent.goal?.kind === "activity" && (agent.mode === "play" || agent.mode === "wait")) {
      return activityPose(agent, agent.goal.activity, time, phase);
    }
    const carrying = agent.crew !== void 0 && (agent.crew.carrying !== void 0 || agent.crew.chair);
    if (agent.path.length > 0) {
      return { pose: carrying ? "carry" : "walk", facing: agent.facing, frame: Math.floor(time * (agent.running ? 12 : 7)), seated: false };
    }
    if (carrying && agent.mode !== "build") {
      return { pose: "carry", facing: agent.facing, frame: 0, seated: false };
    }
    switch (agent.mode) {
      case "build":
        return { pose: "build", facing: agent.facing, frame: Math.floor(time * 4), seated: false };
      case "type":
        return { pose: "type", facing: agent.facing, frame: Math.floor(time * 6 + phase * 2), seated: true };
      case "sit":
      case "couch":
        return { pose: "sit", facing: agent.facing, frame: 0, seated: true };
      case "stretch":
        return { pose: "stretch", facing: agent.facing, frame: 0, seated: true };
      case "sleep":
        return { pose: "sleep", facing: agent.facing, frame: Math.floor(time / 2 + phase * 2), seated: true };
      case "drink":
        return { pose: "drink", facing: agent.facing, frame: 0, seated: false };
      case "chat":
      case "address":
        return { pose: "talk", facing: agent.facing, frame: agent.bubble === void 0 ? 0 : Math.floor(time * 5), seated: false };
      default:
        return { pose: "stand", facing: agent.facing, frame: 0, seated: false };
    }
  }
  function officeCounts(state2) {
    const present = state2.agents.filter((agent) => !agent.leaving && isSession(agent));
    return {
      working: present.filter((agent) => agent.status === "working").length,
      idle: present.filter((agent) => agent.status === "idle").length,
      asleep: present.filter((agent) => agent.status === "asleep").length
    };
  }
  function newAgent(state2, input, random2) {
    const door = state2.layout.door;
    return {
      id: input.id,
      seed: input.seed,
      title: input.title,
      status: input.status,
      x: door.x,
      y: door.y,
      facing: "down",
      path: [],
      running: false,
      goal: void 0,
      target: void 0,
      mode: "loiter",
      modeUntil: state2.time,
      deskIndex: void 0,
      workSpot: door,
      bubble: void 0,
      nextBubbleAt: state2.time + between(random2, 2, 6),
      leaving: false,
      you: false,
      nextBreakAt: FOREVER,
      watch: void 0,
      visitor: void 0,
      crew: void 0,
      performer: void 0,
      cheerUntil: 0
    };
  }
  function assignWorkSpots(state2) {
    const { desks, couchSeats } = state2.layout;
    for (const agent of state2.agents) {
      if (agent.you) {
        agent.deskIndex = void 0;
        agent.workSpot = state2.layout.station?.seat ?? state2.layout.door;
      } else if (!isSession(agent)) {
        agent.deskIndex = void 0;
        agent.workSpot = state2.layout.door;
      }
    }
    const present = state2.agents.filter((agent) => !agent.leaving && isSession(agent));
    const takenDesks = /* @__PURE__ */ new Set();
    for (const agent of present) {
      if (agent.deskIndex !== void 0 && !takenDesks.has(agent.deskIndex) && agent.deskIndex < desks.length) {
        takenDesks.add(agent.deskIndex);
      } else {
        agent.deskIndex = void 0;
      }
    }
    const covered = activityCovered(state2);
    const freeDesks = desks.map((_, index) => index).filter((index) => !takenDesks.has(index)).sort((first, second) => Number(state2.placed.has(second)) - Number(state2.placed.has(first)) || Number(covered.has(first)) - Number(covered.has(second)) || first - second);
    const overflowSpots = [...couchSeats, ...openFloorTiles(state2.layout).filter((tile) => tile.y >= state2.layout.rows - 2)];
    let overflowIndex = 0;
    for (const agent of present) {
      if (agent.deskIndex === void 0 && freeDesks.length > 0) {
        agent.deskIndex = freeDesks.shift();
      }
      if (agent.deskIndex !== void 0) {
        agent.workSpot = desks[agent.deskIndex].seat;
      } else {
        agent.workSpot = overflowSpots[overflowIndex++ % Math.max(1, overflowSpots.length)] ?? state2.layout.door;
      }
    }
  }
  function onStatusChange(state2, agent, previous, random2) {
    if (agent.status !== "working" && previous !== "working" || agent.scare !== void 0) {
      return;
    }
    quitBrawl(state2, agent, random2);
    endChat(state2, agent);
    if (agent.mode === "sleep") {
      say(state2, agent, pickPhrase(WAKE_TO_WORK_LINES, random2), 1.6);
    }
    if (agent.status === "working") {
      const atWork = agent.path.length === 0 && isAt(agent, agent.workSpot);
      if (!atWork) {
        say(state2, agent, pickPhrase(RUSH_LINES, random2), 1.2);
      }
      goTo(state2, agent, agent.workSpot, { kind: "work" }, !atWork, random2);
      return;
    }
    if (agent.path.length === 0 && isAt(agent, agent.workSpot)) {
      agent.mode = agent.deskIndex === void 0 ? "couch" : "sit";
      agent.modeUntil = state2.time + between(random2, 3, 8);
    } else if (agent.path.length > 0) {
      agent.path = agent.path.slice(0, 1);
      agent.goal = void 0;
      agent.target = agent.path[0];
    } else {
      agent.modeUntil = state2.time;
    }
  }
  function decide(state2, agent, random2) {
    agent.running = false;
    if (agent.crew !== void 0) {
      crewDecide(state2, agent, random2);
      return;
    }
    if (agent.leaving) {
      leave(state2, agent);
      return;
    }
    if (inInvasion(agent)) {
      invasionDecide(state2, agent, random2);
      return;
    }
    if (agent.brawler !== void 0) {
      brawlDecide(state2, agent, random2);
      return;
    }
    if (agent.performer !== void 0) {
      performerDecide(state2, agent, random2);
      return;
    }
    if (agent.gatherHost === true) {
      hostDecide(state2, agent, random2);
      return;
    }
    if (agent.visitor !== void 0) {
      if (isAddressing(agent) || state2.time >= agent.visitor.stayUntil) {
        visitorLeaves(state2, agent);
        return;
      }
      endChat(state2, agent);
      if (!joinShow(state2, agent, random2)) {
        pickIdleActivity(state2, agent, random2);
      }
      return;
    }
    if (agent.status !== "working" && (joinShow(state2, agent, random2) || joinGathering(state2, agent, random2))) {
      return;
    }
    if (agent.status === "working") {
      goTo(state2, agent, agent.workSpot, { kind: "work" }, false, random2);
      return;
    }
    endChat(state2, agent);
    pickIdleActivity(state2, agent, random2);
  }
  function pickIdleActivity(state2, agent, random2) {
    if (agent.mode === "sleep" && random2() < 0.5 * Math.min(1, talkOf(state2))) {
      say(state2, agent, pickPhrase(WAKE_IDLE_LINES, random2), 1.6);
    }
    const atDesk = hasDesk(state2, agent) && agent.path.length === 0 && isAt(agent, agent.workSpot);
    const freeProps = state2.layout.props.map((prop, propIndex) => ({ prop, propIndex })).filter(({ prop }) => prop.stand !== void 0 && !isTargeted(state2, agent, prop.stand));
    const freeCouch = state2.layout.couchSeats.filter((seat) => !isTargeted(state2, agent, seat) && !isWorkSpotOfOther(state2, agent, seat));
    const partners = state2.agents.filter((other) => other !== agent && canChat(other));
    const options = [
      { weight: 2, run: () => wander(state2, agent, random2) }
    ];
    if (hasDesk(state2, agent) && !atDesk) {
      options.push({ weight: 2, run: () => goTo(state2, agent, agent.workSpot, { kind: "desk" }, false, random2) });
    }
    if (atDesk) {
      options.push({ weight: 1, run: () => setMode(state2, agent, "stretch", between(random2, 1.5, 2.5)) });
      options.push({ weight: 1, run: () => setMode(state2, agent, "sit", between(random2, 4, 9)) });
    }
    if (freeProps.length > 0) {
      options.push({
        weight: 3,
        run: () => {
          const { prop, propIndex } = freeProps[Math.floor(random2() * freeProps.length)];
          goTo(state2, agent, prop.stand, { kind: "prop", propIndex }, false, random2);
        }
      });
    }
    if (freeCouch.length > 0) {
      options.push({ weight: 1, run: () => goTo(state2, agent, freeCouch[Math.floor(random2() * freeCouch.length)], { kind: "couch" }, false, random2) });
    }
    if (!agent.you && agent.visitor === void 0 && agent.mode !== "sleep" && (hasDesk(state2, agent) || agent.deskIndex === void 0)) {
      options.push({ weight: NAP_WEIGHT, run: () => goTo(state2, agent, agent.workSpot, { kind: "sleep" }, false, random2) });
    }
    const games = activityChoices(state2, agent, partners);
    if (games.length > 0) {
      options.push({ weight: agent.you ? 3 : 4, run: () => startActivity(state2, agent, games[Math.floor(random2() * games.length)], random2) });
    }
    if (partners.length > 0 && talkOf(state2) > 0) {
      options.push({ weight: (agent.you ? 6 : 3) * talkOf(state2), run: () => startChat(state2, agent, partners[Math.floor(random2() * partners.length)], random2) });
    }
    if (agent.you || agent.visitor !== void 0) {
      const visits2 = state2.agents.filter((other) => other !== agent && other.status === "working" && other.deskIndex !== void 0 && other.mode === "type" && other.path.length === 0).map((other) => ({ other, spot: { x: other.workSpot.x, y: other.workSpot.y + 1 } })).filter(({ spot }) => state2.layout.tiles[spot.y]?.[spot.x] === "floor" && !isTargeted(state2, agent, spot));
      if (visits2.length > 0) {
        options.push({
          weight: agent.you ? 6 : agent.visitor?.boss === true ? 4 : 2,
          run: () => {
            const { other, spot } = visits2[Math.floor(random2() * visits2.length)];
            goTo(state2, agent, spot, { kind: "visit", agentId: other.id }, false, random2);
          }
        });
      }
    }
    const total = options.reduce((sum, option) => sum + option.weight, 0);
    let roll = random2() * total;
    for (const option of options) {
      roll -= option.weight;
      if (roll < 0) {
        option.run();
        return;
      }
    }
    options[options.length - 1].run();
  }
  function canChat(agent) {
    return !agent.leaving && agent.status !== "working" && agent.mode !== "sleep" && agent.performer === void 0 && !inInvasion(agent) && agent.brawler === void 0 && agent.goal?.kind !== "chat" && agent.goal?.kind !== "show" && agent.goal?.kind !== "activity" && agent.goal?.kind !== "gather" && agent.crew === void 0 && agent.gatherHost !== true && agent.mode !== "chat" && agent.mode !== "wait" && agent.mode !== "watch" && agent.mode !== "gather";
  }
  function startChat(state2, agent, partner, random2) {
    const pairs = openFloorTiles(state2.layout).filter(
      (tile) => state2.layout.tiles[tile.y][tile.x + 1] === "floor" && !isTargeted(state2, agent, tile) && !isTargeted(state2, partner, { x: tile.x + 1, y: tile.y })
    );
    if (pairs.length === 0) {
      wander(state2, agent, random2);
      return;
    }
    const left = pairs[Math.floor(random2() * pairs.length)];
    goTo(state2, agent, left, { kind: "chat", partnerId: partner.id }, false, random2);
    goTo(state2, partner, { x: left.x + 1, y: left.y }, { kind: "chat", partnerId: agent.id }, false, random2);
  }
  function wander(state2, agent, random2) {
    const open2 = openFloorTiles(state2.layout).filter((tile) => !isTargeted(state2, agent, tile) && tile.y > 0);
    if (open2.length === 0) {
      setMode(state2, agent, "loiter", between(random2, 2, 4));
      return;
    }
    goTo(state2, agent, open2[Math.floor(random2() * open2.length)], { kind: "wander" }, false, random2);
  }
  function leave(state2, agent) {
    endChat(state2, agent);
    if (agent.scare !== void 0) {
      agent.scare = void 0;
      agent.variant = void 0;
      agent.speed = void 0;
    }
    agent.strike = void 0;
    agent.brawler = void 0;
    agent.leaving = true;
    agent.deskIndex = void 0;
    const path = findPath(state2.layout, here(agent), state2.layout.door);
    if (path === void 0 || path.length === 0) {
      removeAgent(state2, agent);
      return;
    }
    agent.goal = { kind: "door" };
    agent.target = state2.layout.door;
    agent.path = path;
    agent.mode = "walk";
    agent.running = false;
  }
  function goTo(state2, agent, target, goal, running, random2) {
    if ((goal.kind === "work" || goal.kind === "sleep" || goal.kind === "desk") && agent.deskIndex !== void 0 && !hasDesk(state2, agent)) {
      goal = { kind: "waitDesk" };
      target = deskWaitSpot(state2, agent);
    }
    agent.goal = goal;
    agent.target = target;
    agent.running = running;
    const path = findPath(state2.layout, here(agent), target);
    if (path === void 0) {
      const freed = nearestWalkable(state2.layout, here(agent));
      agent.x = freed.x;
      agent.y = freed.y;
      agent.path = [];
      agent.goal = void 0;
      agent.target = void 0;
      setMode(state2, agent, "loiter", 0.5);
      return;
    }
    agent.path = path;
    agent.mode = "walk";
    if (path.length === 0) {
      arrive(state2, agent, random2);
    }
  }
  function move(agent, dt) {
    let budget = (agent.speed ?? (agent.running ? RUN_SPEED : WALK_SPEED)) * dt;
    while (budget > 0 && agent.path.length > 0) {
      const next = agent.path[0];
      const dx = next.x - agent.x;
      const dy = next.y - agent.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 1e-3) {
        agent.facing = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? "right" : "left" : dy > 0 ? "down" : "up";
      }
      if (distance <= budget) {
        agent.x = next.x;
        agent.y = next.y;
        agent.path.shift();
        budget -= distance;
      } else {
        agent.x += dx / distance * budget;
        agent.y += dy / distance * budget;
        budget = 0;
      }
    }
  }
  function arrive(state2, agent, random2) {
    const goal = agent.goal;
    agent.running = false;
    if (goal?.kind !== "door" && inInvasion(agent)) {
      invasionArrive(state2, agent, random2);
      return;
    }
    if (goal?.kind !== "door" && agent.brawler !== void 0) {
      agent.goal = void 0;
      agent.target = void 0;
      setMode(state2, agent, "alert", FOREVER);
      agent.brawler.repathAt = Math.min(agent.brawler.repathAt, state2.time);
      return;
    }
    switch (goal?.kind) {
      case "work":
        agent.facing = "up";
        if (agent.status !== "working") {
          setMode(state2, agent, agent.deskIndex === void 0 ? "couch" : "sit", between(random2, 3, 8));
          return;
        }
        setMode(state2, agent, "type", FOREVER);
        agent.nextBubbleAt = state2.time + between(random2, 6, 20);
        return;
      case "sleep":
        agent.facing = "up";
        if (agent.status === "working") {
          setMode(state2, agent, "loiter", 0.5);
          return;
        }
        if (random2() < 0.5 * Math.min(1, talkOf(state2))) {
          say(state2, agent, pickPhrase(SLEEP_LINES, random2), 1.4);
        }
        setMode(state2, agent, "sleep", between(random2, NAP_SECONDS[0], NAP_SECONDS[1]));
        return;
      case "desk":
        agent.facing = "up";
        setMode(state2, agent, "sit", between(random2, 4, 10));
        return;
      case "prop": {
        const prop = state2.layout.props[goal.propIndex];
        agent.facing = "down";
        setMode(state2, agent, prop !== void 0 && DRINK_PROPS.has(prop.kind) ? "drink" : "loiter", between(random2, 4, 9));
        return;
      }
      case "couch":
        agent.facing = "up";
        setMode(state2, agent, "couch", between(random2, 8, 15));
        return;
      case "chat": {
        const partner = state2.agents.find((other) => other.id === goal.partnerId);
        if (partner === void 0 || partner.goal?.kind !== "chat" || partner.goal.partnerId !== agent.id) {
          setMode(state2, agent, "loiter", between(random2, 1, 3));
          return;
        }
        if (partner.mode === "wait" && partner.path.length === 0) {
          const length = between(random2, 6, 12);
          agent.facing = partner.x < agent.x ? "left" : "right";
          partner.facing = agent.x < partner.x ? "left" : "right";
          setMode(state2, agent, "chat", length);
          setMode(state2, partner, "chat", length);
          agent.nextBubbleAt = state2.time + between(random2, 0.2, 0.8);
          partner.nextBubbleAt = state2.time + between(random2, 1.2, 2);
          return;
        }
        agent.facing = partner.x < agent.x ? "left" : "right";
        setMode(state2, agent, "wait", CHAT_WAIT_SECONDS);
        return;
      }
      case "visit": {
        if (visitedAgent(state2, agent) === void 0) {
          setMode(state2, agent, "loiter", between(random2, 1, 3));
          return;
        }
        agent.facing = "up";
        setMode(state2, agent, "chat", between(random2, 6, 12));
        agent.nextBubbleAt = state2.time + between(random2, 0.2, 0.8);
        return;
      }
      case "waitDesk":
        agent.facing = "up";
        setMode(state2, agent, "wait", FOREVER);
        agent.nextBubbleAt = state2.time + between(random2, 1, 3);
        return;
      case "crew":
        crewArrive(state2, agent, random2);
        return;
      case "activity":
        arriveAtActivity(state2, agent, goal, random2);
        return;
      case "perform":
        agent.facing = "down";
        setMode(state2, agent, state2.show === void 0 ? "loiter" : "perform", state2.show === void 0 ? 0.3 : FOREVER);
        return;
      case "show": {
        const show = state2.show;
        if (show === void 0 || show.phase === "bows") {
          setMode(state2, agent, "loiter", between(random2, 0.5, 1.5));
          return;
        }
        agent.facing = facingToward(agent, show.stage);
        setMode(state2, agent, "watch", FOREVER);
        agent.nextBubbleAt = state2.time + between(random2, 2, 6);
        agent.snack = show.food.length > 0 ? show.food[Math.floor(random2() * show.food.length)] : void 0;
        if (agent.snack !== void 0 && random2() < 0.5) {
          say(state2, agent, random2() < 0.5 ? "thanks!" : "ooh!", 1.2);
        }
        return;
      }
      case "gather":
        arriveAtGathering(state2, agent, random2);
        return;
      case "address":
        agent.facing = "down";
        setMode(state2, agent, "address", FOREVER);
        agent.nextBubbleAt = state2.time + 0.3;
        return;
      case "door":
        removeAgent(state2, agent);
        return;
      default:
        agent.facing = ["down", "left", "right"][Math.floor(random2() * 3)];
        setMode(state2, agent, "loiter", between(random2, 2, 5));
    }
  }
  function setMode(state2, agent, mode, seconds) {
    agent.mode = mode;
    agent.modeUntil = state2.time + seconds;
    agent.path = [];
  }
  function chatPartnerOf(state2, agent) {
    if (agent.goal?.kind !== "chat") {
      return void 0;
    }
    const partnerId = agent.goal.partnerId;
    const partner = state2.agents.find((other) => other.id === partnerId);
    return partner?.mode === "chat" && partner.goal?.kind === "chat" && partner.goal.partnerId === agent.id ? partner : void 0;
  }
  function visitedAgent(state2, agent) {
    if (agent.goal?.kind !== "visit") {
      return void 0;
    }
    const agentId = agent.goal.agentId;
    const other = state2.agents.find((candidate) => candidate.id === agentId);
    return other !== void 0 && other.status === "working" && other.path.length === 0 && isAt(other, other.workSpot) ? other : void 0;
  }
  function endChat(state2, agent) {
    if (agent.goal?.kind !== "chat") {
      return;
    }
    const partnerId = agent.goal.partnerId;
    agent.goal = void 0;
    const partner = state2.agents.find((other) => other.id === partnerId);
    if (partner !== void 0 && partner.goal?.kind === "chat" && partner.goal.partnerId === agent.id) {
      partner.goal = void 0;
      partner.target = void 0;
      partner.path = [];
      partner.modeUntil = state2.time;
      if (partner.mode === "chat" || partner.mode === "wait" || partner.mode === "walk") {
        partner.mode = "loiter";
      }
    }
  }
  function say(state2, agent, text, seconds) {
    agent.bubble = { text, until: state2.time + (text.length > 8 ? Math.max(seconds, lineSeconds(text)) : seconds) };
  }
  function museMode(agent) {
    if (agent.status === "working" || agent.visitor !== void 0 || agent.crew !== void 0 || agent.leaving || agent.path.length > 0) {
      return void 0;
    }
    switch (agent.mode) {
      case "drink":
      case "couch":
      case "sit":
      case "stretch":
      case "loiter":
        return agent.mode;
      default:
        return void 0;
    }
  }
  function chatLine(state2, speaker, listener, random2) {
    const reply = speaker.reply;
    speaker.reply = void 0;
    if (reply !== void 0 && state2.time < reply.until) {
      return reply.text;
    }
    const talk = speaker.visitor?.smallTalk ?? [];
    if (talk.length > 0 && random2() < 0.6) {
      return talk[Math.floor(random2() * talk.length)];
    }
    if (speaker.visitor === void 0 && listener?.visitor !== void 0 && random2() < 0.6) {
      return visitorReaction(personalityOf(speaker.seed), listener.visitor.boss, false, random2) ?? chatPhrase(state2.layout.scene, random2);
    }
    const line2 = random2() < 0.12 ? pickExchange(random2) : chatPhrase(state2.layout.scene, random2);
    const answer = exchangeAnswer(line2);
    if (answer !== void 0 && listener !== void 0 && listener.visitor === void 0) {
      listener.reply = { text: answer, until: state2.time + 8 };
    }
    return line2;
  }
  function removeAgent(state2, agent) {
    endChat(state2, agent);
    state2.agents = state2.agents.filter((other) => other !== agent);
  }
  function here(agent) {
    return { x: Math.round(agent.x), y: Math.round(agent.y) };
  }
  function isAt(agent, point) {
    return Math.abs(agent.x - point.x) < 0.01 && Math.abs(agent.y - point.y) < 0.01;
  }
  function isTargeted(state2, self, point) {
    return state2.agents.some((other) => other !== self && other.target !== void 0 && other.target.x === point.x && other.target.y === point.y);
  }
  function isWorkSpotOfOther(state2, self, point) {
    return state2.agents.some((other) => other !== self && other.workSpot.x === point.x && other.workSpot.y === point.y);
  }
  function manageCrew(state2, random2) {
    const wanted = /* @__PURE__ */ new Map();
    for (const agent of state2.agents) {
      if (isSession(agent) && !agent.leaving && agent.deskIndex !== void 0) {
        wanted.set(agent.deskIndex, agent.seed);
      }
    }
    let crew = crewAgents(state2);
    const deskJobs = crew.flatMap((member) => member.crew?.job === void 0 || member.crew.job.item !== void 0 ? [] : [member.crew.job]);
    const claimed = new Set(deskJobs.map((job) => job.deskIndex));
    const claimedActivities = new Set(crew.flatMap((member) => member.crew?.job?.activityId === void 0 ? [] : [member.crew.job.activityId]));
    const covered = activityCovered(state2);
    const jobs = [];
    for (const activity of state2.activities ?? []) {
      if (activity.going && !claimedActivities.has(activity.id) && activityIndexes(activity).some((index) => wanted.has(index))) {
        jobs.push({ kind: "remove", deskIndex: activity.index, seed: "", item: activity.kind, activityId: activity.id });
      }
    }
    for (const [deskIndex, seed] of wanted) {
      if (!state2.placed.has(deskIndex) && !claimed.has(deskIndex) && !covered.has(deskIndex)) {
        jobs.push({ kind: "deliver", deskIndex, seed });
      }
    }
    for (const [deskIndex, seed] of state2.placed) {
      if (!wanted.has(deskIndex) && !claimed.has(deskIndex)) {
        jobs.push({ kind: "remove", deskIndex, seed });
      }
    }
    for (const activity of state2.activities ?? []) {
      if (activity.going && !claimedActivities.has(activity.id) && !jobs.some((job) => job.activityId === activity.id)) {
        jobs.push({ kind: "remove", deskIndex: activity.index, seed: "", item: activity.kind, activityId: activity.id });
      }
    }
    jobs.push(...state2.activityOrders ?? []);
    if (jobs.length > 0 && crew.length === 0) {
      crew = [newCrew(state2, 0, random2), newCrew(state2, 1, random2)];
      state2.crewDueAt = state2.time + CREW_SPACING_SECONDS;
    }
    for (const member of crew) {
      const job = jobs[0];
      const free = member.crew !== void 0 && member.crew.job === void 0 && (member.crew.phase === "idle" || member.crew.phase === "out" || member.crew.phase === "help");
      if (job !== void 0 && free && !(member.crew?.phase === "help" && member.crew.chair)) {
        jobs.shift();
        takeOrder(state2, job);
        startJob(state2, member, job, random2);
      }
    }
    if (jobs.length > 0 && crew.length < MAX_CREW && state2.time >= (state2.crewDueAt ?? 0)) {
      state2.crewDueAt = state2.time + CREW_SPACING_SECONDS;
      const used = new Set(crew.map((member) => member.id));
      let number = 0;
      while (used.has(`crew-${number + 1}`)) {
        number += 1;
      }
      takeOrder(state2, jobs[0]);
      startJob(state2, newCrew(state2, number, random2), jobs[0], random2);
    }
  }
  function takeOrder(state2, job) {
    if (state2.activityOrders !== void 0) {
      state2.activityOrders = state2.activityOrders.filter((order) => order !== job);
    }
  }
  function remapCrewJob(state2, crew, movedLeftovers) {
    const job = crew.job;
    if (crew.phase === "help") {
      crew.phase = "idle";
    }
    if (job === void 0) {
      return;
    }
    if (crew.phase === "haul") {
      job.deskIndex = -1;
      return;
    }
    if (job.item !== void 0) {
      const activityId = job.activityId;
      const itemIndex = activityId !== void 0 ? state2.activities?.find((activity) => activity.id === activityId)?.index : pickActivitySpot(state2, job.item, void 0, job);
      if (itemIndex === void 0) {
        if (crew.carrying !== void 0) {
          job.deskIndex = -1;
          crew.phase = "haul";
        } else {
          crew.job = void 0;
          crew.phase = "idle";
        }
        return;
      }
      job.deskIndex = itemIndex;
      if (crew.phase === "build") {
        crew.phase = "toSlot";
      }
      return;
    }
    const index = job.kind === "remove" ? movedLeftovers.get(job.deskIndex) : state2.agents.find((other) => isSession(other) && !other.leaving && other.seed === job.seed && other.deskIndex !== void 0 && !hasDesk(state2, other))?.deskIndex;
    if (index === void 0) {
      if (crew.carrying !== void 0) {
        job.deskIndex = -1;
        crew.phase = "haul";
      } else {
        crew.job = void 0;
        crew.phase = "idle";
      }
      return;
    }
    job.deskIndex = index;
    if (crew.phase === "build") {
      crew.phase = "toSlot";
    }
  }
  function newCrew(state2, index, random2) {
    const agent = {
      ...newAgent(state2, { id: `crew-${index + 1}`, seed: `crew|${index}`, status: "working", title: CREW_TITLE }, random2),
      crew: { job: void 0, phase: "idle", carrying: void 0, chair: false }
    };
    state2.agents.push(agent);
    setMode(state2, agent, "loiter", index * 0.6);
    return agent;
  }
  function startJob(state2, agent, job, random2) {
    const crew = agent.crew;
    crew.job = job;
    crew.chair = false;
    agent.leaving = false;
    if (job.kind === "remove") {
      crew.phase = "toSlot";
      if (job.activityId !== void 0) {
        endActivity(state2, job.activityId, random2, false);
      }
      say(state2, agent, pickPhrase(CREW_REMOVE_LINES, random2), 1.6);
      goTo(state2, agent, state2.layout.desks[job.deskIndex].seat, { kind: "crew" }, false, random2);
      return;
    }
    crew.phase = "fetch";
    goTo(state2, agent, state2.layout.door, { kind: "crew" }, false, random2);
  }
  function crewArrive(state2, agent, random2) {
    const crew = agent.crew;
    const job = crew.job;
    switch (crew.phase) {
      case "fetch": {
        if (job === void 0) {
          crewDecide(state2, agent, random2);
          return;
        }
        crew.carrying = job.item ?? job.seed;
        crew.phase = "toSlot";
        say(state2, agent, pickPhrase(job.item === void 0 ? CREW_START_LINES : CREW_ITEM_LINES, random2), 1.6);
        goTo(state2, agent, state2.layout.desks[job.deskIndex].seat, { kind: "crew" }, false, random2);
        if (job.item !== void 0) {
          return;
        }
        const partner = crewAgents(state2).find((other) => other !== agent && other.crew?.job === void 0 && other.path.length === 0 && isAt(other, state2.layout.door));
        if (partner?.crew !== void 0) {
          partner.crew.chair = true;
          helpPartner(state2, partner, agent, random2);
        }
        return;
      }
      case "toSlot":
        agent.facing = "up";
        if (job === void 0) {
          crewDecide(state2, agent, random2);
          return;
        }
        crew.phase = "build";
        say(state2, agent, pickPhrase(CREW_BUILD_LINES, random2), 1.2);
        setMode(state2, agent, "build", between(random2, 1.6, 2.4));
        return;
      case "haul":
        crew.carrying = void 0;
        crew.job = void 0;
        crew.phase = "idle";
        setMode(state2, agent, "loiter", 0.3);
        return;
      case "help":
        agent.facing = agent.target === void 0 ? "up" : facingToward(agent, partnerSpot(state2, agent) ?? agent.target);
        setMode(state2, agent, "loiter", 1);
        agent.nextBubbleAt = state2.time + between(random2, 0.5, 1.5);
        return;
      case "out":
        removeAgent(state2, agent);
        return;
      default:
        setMode(state2, agent, "loiter", 0.3);
    }
  }
  function crewDecide(state2, agent, random2) {
    const crew = agent.crew;
    const job = crew.job;
    agent.running = false;
    if (crew.phase === "build" && job !== void 0 && job.item !== void 0) {
      if (job.kind === "remove") {
        const activityId = job.activityId;
        const activity = state2.activities?.find((candidate) => candidate.id === activityId);
        if (activity !== void 0) {
          removeActivity(state2, activity);
        }
        crew.carrying = job.item;
      } else if (activityFitsAt(state2, job.item, job.deskIndex, job)) {
        placeActivity(state2, job.item, job.deskIndex, random2);
        crew.carrying = void 0;
        crew.job = void 0;
        crew.phase = "idle";
        say(state2, agent, pickPhrase(CREW_DONE_LINES, random2), 1.4);
        setMode(state2, agent, "loiter", 0.6);
        return;
      } else {
        say(state2, agent, pickPhrase(CREW_NEVER_MIND_LINES, random2), 1.4);
      }
      crew.phase = "haul";
      goTo(state2, agent, state2.layout.door, { kind: "crew" }, false, random2);
      return;
    }
    if (crew.phase === "build" && job !== void 0) {
      if (job.kind === "remove") {
        removeDesk(state2, job.deskIndex);
        crew.carrying = job.seed;
        crew.phase = "haul";
        goTo(state2, agent, state2.layout.door, { kind: "crew" }, false, random2);
        return;
      }
      const owner = state2.agents.find((other) => isSession(other) && !other.leaving && other.deskIndex === job.deskIndex);
      if (owner === void 0) {
        say(state2, agent, pickPhrase(CREW_NEVER_MIND_LINES, random2), 1.4);
        crew.phase = "haul";
        goTo(state2, agent, state2.layout.door, { kind: "crew" }, false, random2);
        return;
      }
      placeDesk(state2, job.deskIndex, job.seed);
      crew.carrying = void 0;
      crew.job = void 0;
      crew.phase = "idle";
      say(state2, agent, pickPhrase(CREW_DONE_LINES, random2), 1.4);
      for (const other of crewAgents(state2)) {
        if (other.crew?.phase === "help") {
          other.crew.chair = false;
          other.crew.phase = "idle";
        }
      }
      setMode(state2, agent, "loiter", 0.6);
      return;
    }
    if ((crew.phase === "toSlot" || crew.phase === "fetch" || crew.phase === "haul") && job !== void 0) {
      const target = crew.phase === "toSlot" ? state2.layout.desks[job.deskIndex].seat : state2.layout.door;
      goTo(state2, agent, target, { kind: "crew" }, false, random2);
      return;
    }
    if (crew.phase === "help") {
      const partner2 = crewAgents(state2).find((other) => other !== agent && other.crew?.job !== void 0);
      if (partner2 !== void 0) {
        setMode(state2, agent, "loiter", 1);
        return;
      }
      crew.chair = false;
      crew.phase = "idle";
    }
    if (crew.phase === "out") {
      goTo(state2, agent, state2.layout.door, { kind: "crew" }, false, random2);
      return;
    }
    const partner = crewAgents(state2).find((other) => other !== agent && other.crew?.job !== void 0);
    if (partner !== void 0) {
      helpPartner(state2, agent, partner, random2);
      return;
    }
    if (crewAgents(state2).some((other) => other !== agent && other.crew?.phase === "build")) {
      setMode(state2, agent, "loiter", 0.5);
      return;
    }
    crew.phase = "out";
    goTo(state2, agent, state2.layout.door, { kind: "crew" }, false, random2);
  }
  function partnerSpot(state2, agent) {
    const partner = crewAgents(state2).find((other) => other !== agent && other.crew?.job !== void 0);
    const job = partner?.crew?.job;
    return job === void 0 ? void 0 : state2.layout.desks[job.deskIndex]?.seat;
  }
  function helpPartner(state2, agent, partner, random2) {
    const crew = agent.crew;
    const job = partner.crew?.job;
    const spot = job === void 0 ? void 0 : state2.layout.desks[job.deskIndex]?.seat;
    if (spot === void 0) {
      crew.phase = "idle";
      setMode(state2, agent, "loiter", 0.5);
      return;
    }
    const owner = state2.agents.find((other) => isSession(other) && other.deskIndex === job?.deskIndex);
    const waitSpot = owner === void 0 ? void 0 : deskWaitSpot(state2, owner);
    const candidates = [
      { x: spot.x - 1, y: spot.y },
      { x: spot.x + 1, y: spot.y },
      { x: spot.x - 1, y: spot.y + 1 },
      { x: spot.x + 1, y: spot.y + 1 },
      { x: spot.x, y: spot.y + 1 }
    ].filter(
      (tile) => state2.layout.tiles[tile.y]?.[tile.x] === "floor" && !isTargeted(state2, agent, tile) && !(waitSpot !== void 0 && tile.x === waitSpot.x && tile.y === waitSpot.y) && !state2.layout.desks.some((desk) => desk.desk.x === tile.x && desk.desk.y === tile.y)
    );
    crew.phase = "help";
    if (candidates.length === 0) {
      setMode(state2, agent, "loiter", 1);
      return;
    }
    goTo(state2, agent, candidates[Math.floor(random2() * candidates.length)], { kind: "crew" }, false, random2);
  }
  function facingToward(agent, point) {
    const dx = point.x - agent.x;
    const dy = point.y - agent.y;
    return Math.abs(dx) >= Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down";
  }
  var ACTIVITY_WAIT_SECONDS = 12;
  var TURN_SECONDS = [8, 13];
  function activityIndexes(activity) {
    return activityWidth(activity.kind) === 2 ? [activity.index, activity.index + 1] : [activity.index];
  }
  function activityCovered(state2) {
    const covered = /* @__PURE__ */ new Set();
    for (const activity of state2.activities ?? []) {
      activityIndexes(activity).forEach((index) => covered.add(index));
    }
    for (const job of incomingActivities(state2)) {
      activityIndexes({ kind: job.item, index: job.deskIndex }).forEach((index) => covered.add(index));
    }
    return covered;
  }
  function incomingActivities(state2) {
    const carried = crewAgents(state2).flatMap((member) => {
      const job = member.crew?.job;
      return job !== void 0 && job.item !== void 0 && job.kind === "deliver" && job.deskIndex >= 0 && member.crew?.phase !== "haul" ? [job] : [];
    });
    return [...state2.activityOrders ?? [], ...carried];
  }
  var samePoint = (first, second) => first.x === second.x && first.y === second.y;
  function activityFit(layout, kind, index) {
    const spec = ACTIVITIES[kind];
    const desk = layout.desks[index];
    if (desk === void 0) {
      return void 0;
    }
    const deskTile = (point) => layout.desks.some((other) => samePoint(other.desk, point) || samePoint(other.seat, point));
    const open2 = (point) => layout.tiles[point.y]?.[point.x] === "floor" && !deskTile(point) && !samePoint(point, { x: layout.door.x, y: layout.door.y + 1 });
    const waitSpot = (seat) => {
      const beside = [{ x: seat.x - 1, y: seat.y }, { x: seat.x + 1, y: seat.y }].find(open2);
      if (beside !== void 0) {
        return { at: beside, facing: beside.x < seat.x ? "right" : "left", wait: true };
      }
      const below = { x: seat.x, y: seat.y + 1 };
      return open2(below) ? { at: below, facing: "up", wait: true } : void 0;
    };
    const withWait = (spots, seat) => {
      const wait = spec.play === "turns" ? waitSpot(seat) : void 0;
      return wait === void 0 ? spots : [...spots, wait];
    };
    if (spec.shape === "machine" || spec.shape === "floor") {
      return {
        indexes: [index],
        blocked: spec.shape === "machine" ? [desk.desk] : [],
        seats: [desk.seat],
        spots: withWait([{ at: desk.seat, facing: spec.shape === "machine" ? "up" : spec.facing ?? "down", wait: false }], desk.seat)
      };
    }
    const right = layout.desks[index + 1];
    if (right === void 0 || right.desk.y !== desk.desk.y || right.desk.x !== desk.desk.x + 1) {
      return void 0;
    }
    if (spec.shape === "pair") {
      return {
        indexes: [index, index + 1],
        blocked: [desk.desk, right.desk],
        seats: [desk.seat, right.seat],
        spots: [{ at: desk.seat, facing: "up", wait: false }, { at: right.seat, facing: "up", wait: false }]
      };
    }
    const leftEnd = { x: desk.desk.x - 1, y: desk.desk.y };
    const rightEnd = { x: right.desk.x + 1, y: right.desk.y };
    if (!open2(leftEnd) || !open2(rightEnd)) {
      return void 0;
    }
    return {
      indexes: [index, index + 1],
      blocked: [desk.desk, right.desk],
      seats: [],
      spots: [{ at: leftEnd, facing: "right", wait: false }, { at: rightEnd, facing: "left", wait: false }]
    };
  }
  function fitTiles(fit) {
    return [...fit.blocked, ...fit.seats, ...fit.spots.map((spot) => spot.at)];
  }
  function activityFitsAt(state2, kind, index, ignore) {
    const fit = activityFit(state2.layout, kind, index);
    if (fit === void 0) {
      return false;
    }
    const wanted = new Set(state2.agents.flatMap((agent) => isSession(agent) && !agent.leaving && agent.deskIndex !== void 0 ? [agent.deskIndex] : []));
    if (fit.indexes.some((spot) => wanted.has(spot) || state2.placed.has(spot))) {
      return false;
    }
    const taken = /* @__PURE__ */ new Set();
    const others = [
      ...(state2.activities ?? []).filter((activity) => activity.id !== ignore),
      ...incomingActivities(state2).filter((job) => job !== ignore).map((job) => ({ kind: job.item, index: job.deskIndex }))
    ];
    for (const other of others) {
      const otherFit = activityFit(state2.layout, other.kind, other.index);
      otherFit?.indexes.forEach((spot) => taken.add(`i${spot}`));
      if (otherFit !== void 0) {
        fitTiles(otherFit).forEach((point) => taken.add(`${point.x},${point.y}`));
      }
    }
    if (fit.indexes.some((spot) => taken.has(`i${spot}`)) || fitTiles(fit).some((point) => taken.has(`${point.x},${point.y}`))) {
      return false;
    }
    const show = state2.show;
    if (show !== void 0 && fitTiles(fit).some((point) => show.spots.some((spot) => samePoint(spot, point)))) {
      return false;
    }
    return !fit.spots.some((spot) => state2.agents.some((agent) => isSession(agent) && samePoint(agent.workSpot, spot.at)));
  }
  function pickActivitySpot(state2, kind, random2, ignore) {
    const fitting = state2.layout.desks.map((_, index) => index).filter((index) => activityFitsAt(state2, kind, index, ignore)).reverse();
    if (fitting.length === 0) {
      return void 0;
    }
    return fitting[random2 === void 0 ? 0 : Math.floor(random2() * Math.min(3, fitting.length))];
  }
  function standActivity(state2, activity) {
    const fit = activityFit(state2.layout, activity.kind, activity.index);
    if (fit === void 0) {
      return;
    }
    state2.activities = [...state2.activities ?? [], activity];
    for (const point of fit.blocked) {
      state2.layout.tiles[point.y][point.x] = "gear";
    }
    for (const point of fit.seats) {
      state2.layout.tiles[point.y][point.x] = "seat";
    }
    const changed = [...fit.blocked, ...fit.seats];
    for (const agent of state2.agents) {
      const onIt = fit.blocked.some((point) => isAt(agent, point));
      const passing = agent.path.slice(0, -1).some((step) => changed.some((point) => samePoint(point, step)));
      if (onIt || passing) {
        if (onIt) {
          const moved = nearestWalkable(state2.layout, here(agent));
          agent.x = moved.x;
          agent.y = moved.y;
        }
        agent.path = [];
        agent.modeUntil = state2.time;
      }
    }
  }
  function placeActivity(state2, kind, index, random2) {
    state2.activityCount = (state2.activityCount ?? 0) + 1;
    standActivity(state2, {
      id: `activity-${state2.activityCount}`,
      kind,
      index,
      until: state2.time + activityStay(random2, state2.activitySwaps),
      going: false,
      endsAt: void 0,
      nextTurnAt: 0
    });
  }
  function removeActivity(state2, activity) {
    endActivity(state2, activity.id, void 0, false);
    state2.activities = (state2.activities ?? []).filter((other) => other !== activity);
    const fit = activityFit(state2.layout, activity.kind, activity.index);
    for (const point of fit === void 0 ? [] : [...fit.blocked, ...fit.seats]) {
      state2.layout.tiles[point.y][point.x] = "floor";
    }
  }
  function freeDeskSpots(state2) {
    const wanted = new Set(state2.agents.flatMap((agent) => isSession(agent) && !agent.leaving && agent.deskIndex !== void 0 ? [agent.deskIndex] : []));
    return state2.layout.desks.filter((_, index) => !wanted.has(index) && !state2.placed.has(index)).length;
  }
  function orderActivity(state2, random2) {
    const standing = [...(state2.activities ?? []).map((activity) => activity.kind), ...incomingActivities(state2).map((job) => job.item)];
    const kind = pickActivityKind(random2, standing, (candidate) => pickActivitySpot(state2, candidate, void 0) !== void 0);
    const index = kind === void 0 ? void 0 : pickActivitySpot(state2, kind, random2);
    if (kind === void 0 || index === void 0) {
      return false;
    }
    state2.activityOrders = [...state2.activityOrders ?? [], { kind: "deliver", deskIndex: index, seed: "", item: kind }];
    return true;
  }
  function furnishActivities(state2, newcomers, random2) {
    if (newcomers.length === 0 && (state2.activities ?? []).length > 0) {
      return;
    }
    const target = activityTarget(state2.activityLevel ?? "off", freeDeskSpots(state2));
    for (let tries = 0; (state2.activities ?? []).length < target && tries < target * 3; tries++) {
      const standing = (state2.activities ?? []).map((activity) => activity.kind);
      const kind = pickActivityKind(random2, standing, (candidate) => pickActivitySpot(state2, candidate, void 0) !== void 0);
      const index = kind === void 0 ? void 0 : pickActivitySpot(state2, kind, random2);
      if (kind === void 0 || index === void 0) {
        break;
      }
      placeActivity(state2, kind, index, random2);
    }
    state2.nextActivityTripAt = state2.time + activityTripGap(random2, state2.activitySwaps);
  }
  function manageActivities(state2, random2) {
    const swaps = state2.activitySwaps ?? "normal";
    if ((state2.activitySwapsRolled ?? "normal") !== swaps) {
      state2.activitySwapsRolled = swaps;
      for (const activity of state2.activities ?? []) {
        activity.until = state2.time + activityStay(random2, swaps);
      }
      state2.nextActivityTripAt = Math.min(state2.nextActivityTripAt ?? 0, state2.time + activityTripGap(random2, swaps));
    }
    const activities = state2.activities ?? [];
    const level = state2.activityLevel ?? "off";
    if (activities.length === 0 && (state2.activityOrders ?? []).length === 0 && level === "off") {
      return;
    }
    const wanted = new Set(state2.agents.flatMap((agent) => isSession(agent) && !agent.leaving && agent.deskIndex !== void 0 ? [agent.deskIndex] : []));
    for (const activity of activities) {
      if (!activity.going && (level === "off" || activityIndexes(activity).some((index) => wanted.has(index) || state2.placed.has(index)))) {
        activity.going = true;
      }
    }
    state2.activityOrders = (state2.activityOrders ?? []).filter((order) => level !== "off" && activityFitsAt(state2, order.item, order.deskIndex, order));
    if (level === "off" || state2.time < (state2.nextActivityTripAt ?? 0)) {
      return;
    }
    const staying = activities.filter((activity) => !activity.going);
    const count = staying.length + incomingActivities(state2).length;
    const target = activityTarget(level, freeDeskSpots(state2));
    let tripped = false;
    if (count > target) {
      const oldest = [...staying].sort((first, second) => first.until - second.until)[0];
      if (oldest !== void 0) {
        oldest.going = true;
        tripped = true;
      }
    } else {
      const stale = staying.find((activity) => state2.time >= activity.until && activityPlayers(state2, activity.id).length === 0);
      if (stale !== void 0) {
        stale.going = true;
        tripped = true;
      } else if (count < target) {
        tripped = orderActivity(state2, random2);
      }
    }
    state2.nextActivityTripAt = state2.time + (tripped ? activityTripGap(random2, state2.activitySwaps) : 3);
  }
  function activityPlayers(state2, activityId) {
    return state2.agents.filter((agent) => agent.goal?.kind === "activity" && agent.goal.activityId === activityId);
  }
  function canPlay(agent) {
    return canChat(agent) && !agent.you && agent.visitor === void 0;
  }
  function activityChoices(state2, agent, partners) {
    const choices = [];
    const free = partners.filter((partner) => canPlay(partner) || partner.you || partner.visitor !== void 0);
    for (const activity of state2.activities ?? []) {
      if (activity.going) {
        continue;
      }
      const fit = activityFit(state2.layout, activity.kind, activity.index);
      if (fit === void 0) {
        continue;
      }
      const spec = ACTIVITIES[activity.kind];
      const players = activityPlayers(state2, activity.id);
      const taken = new Set(players.map((player) => player.goal.spot));
      const openSpots = fit.spots.map((_, index) => index).filter((index) => !taken.has(index) && !isTargeted(state2, agent, fit.spots[index].at));
      if (openSpots.length === 0) {
        continue;
      }
      const partner = free.length === 0 ? void 0 : free[(activity.index * 7 + players.length) % free.length];
      if (spec.play === "versus") {
        if (players.length === 1 && openSpots.length === 1 && players[0].mode === "wait") {
          choices.push({ activity, spot: openSpots[0], partner: void 0, partnerSpot: void 0 }, { activity, spot: openSpots[0], partner: void 0, partnerSpot: void 0 });
        } else if (players.length === 0 && partner !== void 0 && openSpots.length === 2) {
          choices.push({ activity, spot: openSpots[0], partner, partnerSpot: openSpots[1] });
        }
        continue;
      }
      const playSpot = openSpots.find((index) => !fit.spots[index].wait);
      if (spec.play === "turns") {
        if (players.length === 0 && playSpot !== void 0) {
          const waitSpot = openSpots.find((index) => fit.spots[index].wait);
          choices.push({ activity, spot: playSpot, partner: void 0, partnerSpot: void 0 });
          if (partner !== void 0 && waitSpot !== void 0) {
            choices.push({ activity, spot: playSpot, partner, partnerSpot: waitSpot });
          }
        } else if (players.length === 1 && openSpots.length === 1 && fit.spots[openSpots[0]].wait) {
          choices.push({ activity, spot: openSpots[0], partner: void 0, partnerSpot: void 0 });
        }
        continue;
      }
      if (playSpot !== void 0) {
        choices.push({ activity, spot: playSpot, partner: void 0, partnerSpot: void 0 });
        if (spec.play === "side" && partner !== void 0 && openSpots.length === 2) {
          choices.push({ activity, spot: openSpots[0], partner, partnerSpot: openSpots[1] });
        }
      }
    }
    return choices;
  }
  function startActivity(state2, agent, choice, random2) {
    const { activity } = choice;
    const fit = activityFit(state2.layout, activity.kind, activity.index);
    if (fit === void 0) {
      wander(state2, agent, random2);
      return;
    }
    goTo(state2, agent, fit.spots[choice.spot].at, { kind: "activity", activityId: activity.id, activity: activity.kind, spot: choice.spot }, false, random2);
    const partner = choice.partner;
    if (partner !== void 0 && choice.partnerSpot !== void 0) {
      endChat(state2, partner);
      if (random2() < 0.5) {
        say(state2, agent, ACTIVITIES[activity.kind].play === "versus" ? "rematch?" : "c'mon", 1.2);
      }
      goTo(state2, partner, fit.spots[choice.partnerSpot].at, { kind: "activity", activityId: activity.id, activity: activity.kind, spot: choice.partnerSpot }, false, random2);
    }
  }
  function arriveAtActivity(state2, agent, goal, random2) {
    const activity = state2.activities?.find((candidate) => candidate.id === goal.activityId);
    const fit = activity === void 0 || activity.going ? void 0 : activityFit(state2.layout, activity.kind, activity.index);
    const spot = fit?.spots[goal.spot];
    if (activity === void 0 || spot === void 0 || !isAt(agent, spot.at)) {
      agent.goal = void 0;
      setMode(state2, agent, "loiter", between(random2, 1, 2));
      return;
    }
    agent.facing = spot.facing;
    const spec = ACTIVITIES[activity.kind];
    setMode(state2, agent, spot.wait || spec.play === "versus" ? "wait" : "play", FOREVER);
    agent.nextBubbleAt = state2.time + between(random2, 1.5, 4);
    if (spot.wait && agent.bubble === void 0 && random2() < 0.5) {
      say(state2, agent, pickPhrase(spec.cheer ?? ["my turn next"], random2), 1.4);
    }
  }
  function endActivity(state2, activityId, random2, lines) {
    const activity = state2.activities?.find((candidate) => candidate.id === activityId);
    const players = activityPlayers(state2, activityId);
    if (activity !== void 0) {
      activity.endsAt = void 0;
    }
    const spec = activity === void 0 ? void 0 : ACTIVITIES[activity.kind];
    const playing = players.filter((player) => player.mode === "play" && player.path.length === 0);
    const winner = random2 === void 0 || playing.length < 2 ? void 0 : playing[Math.floor(random2() * playing.length)];
    for (const player of players) {
      if (lines && random2 !== void 0 && spec !== void 0) {
        if (winner !== void 0 && spec.win !== void 0 && spec.lose !== void 0) {
          say(state2, player, pickPhrase(player === winner ? spec.win : spec.lose, random2), 1.8);
        } else if (random2() < 0.3) {
          say(state2, player, pickPhrase(["that was fun", "ok, back to it", "nice", "again later"], random2), 1.4);
        }
      }
      player.goal = void 0;
      player.target = void 0;
      if (player.path.length === 0) {
        player.mode = "loiter";
      }
      player.modeUntil = state2.time + (lines ? 0.8 : 0);
    }
  }
  function stepActivities(state2, random2) {
    for (const activity of state2.activities ?? []) {
      if (activity.going) {
        continue;
      }
      const spec = ACTIVITIES[activity.kind];
      const fit = activityFit(state2.layout, activity.kind, activity.index);
      if (fit === void 0) {
        continue;
      }
      const coming = activityPlayers(state2, activity.id);
      const here2 = coming.filter((agent) => agent.path.length === 0 && (agent.mode === "play" || agent.mode === "wait"));
      if (here2.length === 0) {
        if (coming.length === 0) {
          activity.endsAt = void 0;
        }
        continue;
      }
      const spotOf = (agent) => fit.spots[agent.goal.spot];
      if (spec.play === "versus") {
        if (here2.length < 2) {
          const waiter = here2[0];
          waiter.mode = "wait";
          activity.endsAt ??= state2.time + ACTIVITY_WAIT_SECONDS;
          if (coming.length < 2 && state2.time >= activity.endsAt) {
            endActivity(state2, activity.id, random2, false);
          } else if (coming.length >= 2) {
            activity.endsAt = state2.time + ACTIVITY_WAIT_SECONDS;
          }
          continue;
        }
        if (here2.some((agent) => agent.mode === "wait")) {
          here2.forEach((agent) => {
            agent.mode = "play";
          });
          activity.endsAt = state2.time + between(random2, spec.seconds[0], spec.seconds[1]);
        }
      } else {
        activity.endsAt ??= state2.time + between(random2, spec.seconds[0], spec.seconds[1]);
        for (const agent of here2) {
          agent.mode = spotOf(agent)?.wait === true ? "wait" : "play";
        }
        if (spec.play === "turns") {
          stepTurns(state2, activity, fit, coming, here2, random2);
        }
      }
      if (activity.endsAt !== void 0 && state2.time >= activity.endsAt) {
        endActivity(state2, activity.id, random2, true);
        continue;
      }
      for (const agent of here2) {
        if (state2.time < agent.nextBubbleAt || agent.bubble !== void 0) {
          continue;
        }
        agent.nextBubbleAt = state2.time + between(random2, 4, 10) * Math.max(1, 1 / Math.sqrt(Math.max(0.05, talkOf(state2))));
        if (talkOf(state2) > 0 && random2() < Math.min(0.9, 0.5 * talkOf(state2))) {
          say(state2, agent, pickPhrase(agent.mode === "wait" ? spec.cheer ?? ["my turn next"] : spec.lines, random2), 1.6);
        }
      }
    }
  }
  function stepTurns(state2, activity, fit, coming, here2, random2) {
    const playIndex = fit.spots.findIndex((spot) => !spot.wait);
    const waitIndex = fit.spots.findIndex((spot) => spot.wait);
    const atSpot = (index) => coming.find((agent) => agent.goal.spot === index);
    const player = atSpot(playIndex);
    const waiter = waitIndex < 0 ? void 0 : atSpot(waitIndex);
    const go = (agent, index) => goTo(state2, agent, fit.spots[index].at, { kind: "activity", activityId: activity.id, activity: activity.kind, spot: index }, false, random2);
    if (player === void 0 && waiter !== void 0 && here2.includes(waiter)) {
      go(waiter, playIndex);
      return;
    }
    if (player === void 0 || waiter === void 0 || !here2.includes(player) || !here2.includes(waiter)) {
      activity.nextTurnAt = state2.time + between(random2, TURN_SECONDS[0], TURN_SECONDS[1]);
      return;
    }
    if (state2.time >= activity.nextTurnAt) {
      activity.nextTurnAt = state2.time + between(random2, TURN_SECONDS[0], TURN_SECONDS[1]) + 1;
      say(state2, player, pickPhrase(["your turn", "all yours", "ok go", "beat that"], random2), 1.2);
      go(player, waitIndex);
      go(waiter, playIndex);
    }
  }
  function startShow(state2, input, random2) {
    if (state2.show !== void 0 || input.performers.length === 0) {
      return false;
    }
    const stage = pickStage(state2, input.performers.map((performer) => performer.role), random2);
    if (stage === void 0) {
      return false;
    }
    endBrawl(state2, random2);
    const performers = input.performers.slice(0, stage.spots.length);
    const ids = [];
    performers.forEach((performer, index) => {
      const agent = {
        ...newAgent(state2, { id: performer.id, seed: performer.seed, status: "working", title: performer.title }, random2),
        performer: { role: performer.role, spot: stage.spots[index], bowing: false }
      };
      state2.agents.push(agent);
      ids.push(agent.id);
      agent.goal = { kind: "perform" };
      setMode(state2, agent, "loiter", index * 0.7);
    });
    state2.show = {
      kind: input.kind,
      title: input.title,
      stage: stage.spots[0],
      spots: stage.spots.slice(0, performers.length),
      phase: "arriving",
      performerIds: ids,
      lines: input.lines,
      closer: input.closer,
      spoken: 0,
      nextLineAt: FOREVER,
      lineGap: 0,
      length: Math.max(5, input.length),
      startedAt: FOREVER,
      endsAt: FOREVER,
      giveUpAt: state2.time + 30,
      nextGatherAt: FOREVER,
      food: input.food ?? [],
      lastCue: void 0
    };
    return true;
  }
  function endShow(state2, random2) {
    const show = state2.show;
    if (show === void 0) {
      return;
    }
    state2.show = void 0;
    for (const agent of [...state2.agents]) {
      if (agent.performer !== void 0 && show.performerIds.includes(agent.id)) {
        agent.performer.bowing = false;
        if (!agent.leaving) {
          leave(state2, agent);
        }
      } else if (agent.goal?.kind === "show") {
        releaseWatcher(state2, agent, random2);
      }
    }
  }
  function releaseWatcher(state2, agent, random2) {
    agent.goal = void 0;
    agent.target = void 0;
    agent.snack = void 0;
    agent.groggy = void 0;
    agent.react = void 0;
    agent.cheerUntil = 0;
    setMode(state2, agent, "loiter", between(random2, 0.3, 2.5));
  }
  function pickStage(state2, roles, random2) {
    const { layout } = state2;
    const deskTiles = new Set(layout.desks.flatMap((desk) => [desk.desk, desk.seat]).map((point) => `${point.x},${point.y}`));
    const open2 = (point) => layout.tiles[point.y]?.[point.x] === "floor" && point.y >= 1 && !deskTiles.has(`${point.x},${point.y}`);
    const rowRoles = roles.filter((role) => role !== "drums");
    const hasDrums = roles.includes("drums");
    const offsets = rowRoles.map((_, index) => index === 0 ? 0 : index % 2 === 1 ? -Math.ceil(index / 2) : Math.ceil(index / 2));
    let best;
    for (const tile of openFloorTiles(layout)) {
      if (tile.y > layout.rows - 3) {
        continue;
      }
      const row = offsets.map((offset) => ({ x: tile.x + offset, y: tile.y }));
      if (!row.every(open2)) {
        continue;
      }
      const drums = { x: tile.x, y: tile.y - 1 };
      const drumsFit = hasDrums && open2(drums);
      const spotsByRole = [];
      let rowIndex = 0;
      for (const role of roles) {
        if (role === "drums") {
          if (drumsFit) {
            spotsByRole.push(drums);
          }
        } else {
          spotsByRole.push(row[rowIndex++]);
        }
      }
      let crowdRoom = 0;
      for (let dy = 1; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (open2({ x: tile.x + dx, y: tile.y + dy })) {
            crowdRoom += dy === 1 ? 1.2 : 1;
          }
        }
      }
      const score = Math.abs(tile.x - (layout.cols - 1) / 2) * 0.6 - crowdRoom + (hasDrums && !drumsFit ? 4 : 0) + random2() * 0.5;
      if (best === void 0 || score < best.score) {
        best = { spots: spotsByRole, score };
      }
    }
    return best;
  }
  function crowdSpot(state2, agent, show) {
    const { layout } = state2;
    const deskTiles = new Set(layout.desks.flatMap((desk) => [desk.desk, desk.seat]).map((point) => `${point.x},${point.y}`));
    const taken = (point) => show.spots.some((spot) => spot.x === point.x && spot.y === point.y) || isTargeted(state2, agent, point);
    const near = PERFORMANCES[show.kind].effect === "food" ? 1 : 1.5;
    const spots = openFloorTiles(layout).filter((tile) => tile.y >= 1 && !deskTiles.has(`${tile.x},${tile.y}`) && !taken(tile)).map((tile) => {
      const dx = tile.x - show.stage.x;
      const dy = tile.y - show.stage.y;
      const distance = Math.hypot(dx * 0.8, dy);
      return { tile, score: distance + (dy < 0 ? 3 : dy === 0 ? 1 : 0) + (distance < near ? 5 : 0) };
    }).filter(({ score }) => score < 9).sort((first, second) => first.score - second.score);
    return spots[0]?.tile;
  }
  function joinShow(state2, agent, random2) {
    const show = state2.show;
    if (show === void 0 || show.phase !== "playing" || agent.leaving || agent.crew !== void 0 || agent.performer !== void 0 || inInvasion(agent)) {
      return false;
    }
    if (agent.goal?.kind === "show" || agent.status === "working" || isAddressing(agent)) {
      return agent.goal?.kind === "show";
    }
    const spot = crowdSpot(state2, agent, show);
    if (spot === void 0) {
      return false;
    }
    endChat(state2, agent);
    agent.watch = void 0;
    if (agent.mode === "sleep") {
      agent.groggy = true;
      if (random2() < 0.6) {
        say(state2, agent, random2() < 0.5 ? "huh? a show?" : "*yawn* \u2026ooh!", 1.6);
      }
    }
    goTo(state2, agent, spot, { kind: "show" }, false, random2);
    return true;
  }
  function gatherCrowd(state2, random2) {
    for (const agent of state2.agents) {
      if (agent.goal?.kind !== "show" && agent.status !== "working" && agent.watch === void 0) {
        joinShow(state2, agent, random2);
      }
    }
  }
  function performerDecide(state2, agent, random2) {
    const show = state2.show;
    const performer = agent.performer;
    if (show === void 0 || !show.performerIds.includes(agent.id)) {
      leave(state2, agent);
      return;
    }
    if (!isAt(agent, performer.spot)) {
      goTo(state2, agent, performer.spot, { kind: "perform" }, false, random2);
      return;
    }
    agent.facing = "down";
    setMode(state2, agent, "perform", FOREVER);
  }
  function stepShow(state2, random2) {
    const show = state2.show;
    if (show === void 0) {
      return;
    }
    const performers = show.performerIds.map((id) => state2.agents.find((agent) => agent.id === id)).filter((agent) => agent !== void 0 && !agent.leaving);
    if (performers.length === 0) {
      endShow(state2, random2);
      return;
    }
    const lead = performers[0];
    if (show.phase === "arriving") {
      const ready = performers.every((agent) => agent.mode === "perform" && agent.path.length === 0);
      if (!ready && state2.time < show.giveUpAt) {
        return;
      }
      show.phase = "playing";
      show.startedAt = state2.time;
      show.endsAt = state2.time + show.length;
      show.lineGap = show.length / Math.max(1, show.lines.length);
      show.nextLineAt = state2.time + 1;
      show.nextGatherAt = state2.time + 4;
      gatherCrowd(state2, random2);
      return;
    }
    if (show.phase === "playing") {
      if (state2.time >= show.nextGatherAt) {
        show.nextGatherAt = state2.time + 4;
        gatherCrowd(state2, random2);
      }
      if (show.spoken < show.lines.length && state2.time >= show.nextLineAt) {
        sayShowLine(state2, show, lead, show.lines[show.spoken], random2);
        show.spoken += 1;
        show.nextLineAt = state2.time + show.lineGap;
      }
      if (state2.time >= show.endsAt) {
        show.phase = "bows";
        show.endsAt = state2.time + 4;
        sayShowLine(state2, show, lead, show.closer, random2);
        for (const agent of performers) {
          agent.performer.bowing = true;
        }
      }
      return;
    }
    if (state2.time >= show.endsAt) {
      endShow(state2, random2);
    }
  }
  function sayShowLine(state2, show, lead, line2, random2) {
    say(state2, lead, line2.text, Math.min(show.lineGap * 0.8, lineSeconds(line2.text) + 0.5));
    if (line2.cue === void 0) {
      return;
    }
    show.lastCue = { cue: line2.cue, at: state2.time };
    for (const agent of state2.agents) {
      if (agent.mode !== "watch" || agent.goal?.kind !== "show") {
        continue;
      }
      const personality = personalityOf(agent.seed);
      const speaks = random2() < 0.65;
      agent.react = {
        text: speaks ? audienceLine(show.kind, line2.cue, personality, agent.groggy === true, random2, agent.snack) : "",
        at: state2.time + between(random2, 0.4, 1.3),
        cheer: line2.cue !== "gasp" && (line2.cue !== "laugh" || random2() < 0.4)
      };
    }
  }
  function stepWatcher(state2, agent, random2) {
    const show = state2.show;
    if (show === void 0) {
      return;
    }
    const react = agent.react;
    if (react !== void 0 && state2.time >= react.at) {
      agent.react = void 0;
      if (react.text !== "") {
        say(state2, agent, react.text, 1.8);
      }
      if (react.cheer) {
        agent.cheerUntil = state2.time + between(random2, 1.2, 2.2);
      }
      agent.nextBubbleAt = state2.time + between(random2, 4, 9);
      return;
    }
    if (state2.time >= agent.nextBubbleAt && agent.bubble === void 0) {
      agent.nextBubbleAt = state2.time + between(random2, 6, 14);
      if (random2() < 0.45) {
        say(state2, agent, audienceLine(show.kind, "idle", personalityOf(agent.seed), agent.groggy === true, random2, agent.snack), 1.6);
      }
    }
  }
  function performerPose(agent, performer, time) {
    if (performer.bowing) {
      return { pose: "cheer", facing: "down", frame: Math.floor(time * 3), seated: false };
    }
    switch (performer.role) {
      case "guitar":
      case "bass":
        return { pose: "build", facing: agent.facing, frame: Math.floor(time * 6), seated: false };
      case "drums":
      case "dj":
        return { pose: "build", facing: agent.facing, frame: Math.floor(time * 8), seated: false };
      case "cart":
        return { pose: agent.bubble === void 0 ? "build" : "talk", facing: agent.facing, frame: Math.floor(time * (agent.bubble === void 0 ? 2 : 5)), seated: false };
      default:
        return { pose: "talk", facing: agent.facing, frame: agent.bubble === void 0 ? 0 : Math.floor(time * 5), seated: false };
    }
  }
  var MAX_DEBRIS = 16;
  function inInvasion(agent) {
    return agent.invader !== void 0 || agent.scare !== void 0 || agent.heroic !== void 0;
  }
  function canBeScared(agent) {
    return !agent.leaving && agent.crew === void 0 && agent.performer === void 0 && agent.invader === void 0 && agent.scare === void 0 && agent.heroic === void 0;
  }
  function invaderAgents(state2) {
    return state2.agents.filter((agent) => agent.invader !== void 0);
  }
  function isUp(agent) {
    return agent.mode !== "down" && agent.mode !== "float" && agent.mode !== "struggle";
  }
  function huntersOf(state2) {
    return state2.agents.filter(
      (agent) => !agent.leaving && (agent.invader !== void 0 && !agent.invader.exiting && agent.mode !== "beam" && agent.invader.beaten !== true && agent.mode !== "struggle" || agent.scare?.turned === true)
    );
  }
  function hunterKind(state2, agent) {
    return agent.invader?.kind ?? state2.invasion?.kind ?? "zombies";
  }
  function turnLines(state2) {
    return INVASIONS[state2.invasion?.kind ?? "zombies"].turn?.lines ?? INVASIONS.zombies.turn?.lines ?? ["uuurgh\u2026"];
  }
  var talkChance = (state2, chance) => chance * Math.min(1, talkOf(state2));
  function specOf(state2, kind) {
    const rescue = state2.invasion?.rescue;
    return rescue !== void 0 && state2.invasion?.kind === kind ? rescue.spec : INVASIONS[kind];
  }
  function scream(invasion, random2) {
    return invasion.rescue !== void 0 && random2() < 0.5 ? pickPhrase(invasion.rescue.spec.screams, random2) : screamLine(invasion.kind, random2);
  }
  function wakeUp(state2, invasion, agent, random2) {
    const rescue = invasion.rescue;
    if (rescue === void 0) {
      return wakeLine(invasion.kind, personalityOf(agent.seed), random2);
    }
    const heroes = state2.agents.filter((other) => other.heroic !== void 0 && !other.heroic.leaving);
    const roll = random2();
    if (heroes.length > 0 && roll < 0.55) {
      const hero = heroes[Math.floor(random2() * heroes.length)];
      lookToward(state2, agent, hero, 2);
      return thanksLine(heroSpec(hero.heroic?.hero)?.label ?? hero.title, random2);
    }
    return roll < 0.8 ? pickPhrase(rescue.spec.wake, random2) : wakeLine(invasion.kind, personalityOf(agent.seed), random2);
  }
  function startInvasion(state2, input, random2) {
    if (state2.invasion !== void 0 || input.invaders.length === 0 || !state2.agents.some(canBeScared)) {
      return false;
    }
    endShow(state2, random2);
    endGathering(state2, random2);
    endBrawl(state2, random2);
    state2.invasion = {
      kind: input.kind,
      phase: "warning",
      startedAt: state2.time,
      phaseStartedAt: state2.time,
      phaseEndsAt: state2.time + WARNING_SECONDS,
      length: Math.max(8, input.length),
      invaderIds: [],
      pending: [...input.invaders],
      nextSpawnAt: FOREVER,
      debris: [],
      debrisCount: 0,
      hits: [],
      puffs: [],
      zaps: [],
      nextGatherAt: state2.time + 2,
      allDownSince: void 0,
      nextWakeAt: FOREVER,
      ...input.rescue === void 0 ? {} : {
        rescue: {
          kind: input.rescue.kind,
          spec: villainInvasion(input.rescue.kind),
          pending: [...input.rescue.heroes],
          arriveAfter: input.rescue.arriveAfter,
          arriveAt: FOREVER,
          arrivedAt: void 0,
          heroIds: [],
          wonAt: void 0
        }
      }
    };
    for (const agent of state2.agents) {
      if (canBeScared(agent)) {
        enlist(state2, agent, random2);
      }
    }
    return true;
  }
  function endInvasion(state2, random2) {
    if (state2.invasion === void 0) {
      return;
    }
    state2.invasion = void 0;
    for (const agent of [...state2.agents]) {
      if (agent.invader !== void 0 || agent.heroic !== void 0) {
        removeAgent(state2, agent);
      } else if (agent.scare !== void 0) {
        release(state2, agent, random2, false);
      }
    }
  }
  function enlist(state2, agent, random2) {
    const invasion = state2.invasion;
    endChat(state2, agent);
    const napping = agent.mode === "sleep";
    agent.watch = void 0;
    agent.react = void 0;
    agent.reply = void 0;
    agent.cheerUntil = 0;
    agent.snack = void 0;
    agent.groggy = void 0;
    agent.goal = void 0;
    agent.scare = {
      since: state2.time,
      nextScreamAt: state2.time + between(random2, 0.3, 2.4),
      down: false,
      woke: false,
      turnAt: void 0,
      turned: false,
      headLeft: random2() < 0.5,
      repathAt: 0
    };
    if (napping && random2() < talkChance(state2, 0.7)) {
      say(state2, agent, random2() < 0.5 ? "huh?!" : "wha\u2014?", 1.2);
    }
    if (agent.path.length > 0) {
      agent.path = agent.path.slice(0, 1);
      agent.target = agent.path[0];
      return;
    }
    agent.target = void 0;
    if (invasion.phase === "warning") {
      if (specOf(state2, invasion.kind).entry === "door") {
        agent.facing = facingToward(agent, state2.layout.door);
      }
      setMode(state2, agent, "alert", invasion.phaseEndsAt - state2.time + between(random2, 0, 0.7));
    } else {
      setMode(state2, agent, "alert", between(random2, 0.1, 0.5));
    }
  }
  function stepInvasion(state2, random2) {
    const invasion = state2.invasion;
    if (invasion === void 0) {
      return;
    }
    invasion.hits = invasion.hits.filter((hit) => state2.time - hit.at < 2);
    invasion.puffs = invasion.puffs.filter((puff) => state2.time - puff.at < 3);
    invasion.zaps = invasion.zaps.filter((zap) => state2.time < zap.until);
    const spec = specOf(state2, invasion.kind);
    stepHeroes(state2, invasion, random2);
    switch (invasion.phase) {
      case "warning":
        for (const agent of state2.agents) {
          if (agent.scare !== void 0 && state2.time >= agent.scare.nextScreamAt) {
            agent.scare.nextScreamAt = FOREVER;
            if (agent.bubble === void 0 && random2() < talkChance(state2, 0.6)) {
              say(state2, agent, pickPhrase(spec.warning, random2), 1.8);
            }
          }
        }
        if (state2.time >= invasion.phaseEndsAt) {
          beginAttack(state2, invasion, random2);
        }
        return;
      case "attack":
        stepAttack(state2, invasion, random2);
        return;
      case "retreat":
        if (!state2.agents.some((agent) => agent.invader !== void 0) || state2.time >= invasion.phaseEndsAt) {
          for (const agent of invaderAgents(state2)) {
            if (!agent.leaving) {
              invasion.puffs.push({ x: agent.x, y: agent.y, at: state2.time, exit: true });
            }
            removeAgent(state2, agent);
          }
          beginAftermath(state2, invasion, random2);
        }
        return;
      case "aftermath":
        stepAftermath(state2, invasion, random2);
        return;
    }
  }
  function beginAttack(state2, invasion, random2) {
    invasion.phase = "attack";
    invasion.phaseStartedAt = state2.time;
    invasion.phaseEndsAt = state2.time + invasion.length;
    invasion.nextSpawnAt = state2.time;
    if (invasion.rescue !== void 0) {
      invasion.rescue.arriveAt = state2.time + invasion.rescue.arriveAfter;
    }
    for (const agent of state2.agents) {
      if (agent.scare === void 0) {
        continue;
      }
      agent.scare.nextScreamAt = state2.time + between(random2, 0.8, 3);
      if (agent.mode === "alert") {
        agent.modeUntil = state2.time + between(random2, 0.2, 1.2);
      }
    }
  }
  function stepAttack(state2, invasion, random2) {
    const pending = invasion.pending[0];
    if (pending !== void 0 && state2.time >= invasion.nextSpawnAt) {
      invasion.pending.shift();
      spawnInvader(state2, invasion, pending, random2, invasion.invaderIds.length === 0);
      invasion.nextSpawnAt = state2.time + between(random2, 0.6, 1.1);
    }
    if (state2.time >= invasion.nextGatherAt) {
      invasion.nextGatherAt = state2.time + 2;
      for (const agent of state2.agents) {
        if (canBeScared(agent)) {
          enlist(state2, agent, random2);
        }
      }
    }
    const hunters = huntersOf(state2);
    for (const agent of state2.agents) {
      const scare = agent.scare;
      if (scare === void 0) {
        continue;
      }
      if (scare.turnAt !== void 0 && state2.time >= scare.turnAt && agent.mode === "down") {
        rise(state2, agent, random2);
        continue;
      }
      if (agent.mode === "struggle" && !state2.agents.some((other) => other.strike?.targetId === agent.id)) {
        setMode(state2, agent, "alert", 0.2);
        continue;
      }
      if (scare.turned || !isUp(agent) || state2.time < scare.nextScreamAt) {
        continue;
      }
      scare.nextScreamAt = state2.time + between(random2, 3, 7) / Math.max(0.4, Math.sqrt(talkOf(state2)));
      if (agent.bubble === void 0 && random2() < talkChance(state2, 0.55)) {
        say(state2, agent, agent.mode === "cower" ? pickPhrase(COWER_LINES, random2) : scream(invasion, random2), 1.4);
      }
    }
    for (const hunter of hunters) {
      stepHunter(state2, hunter, random2);
    }
    const standing = state2.agents.filter((agent) => agent.scare !== void 0 && !agent.scare.turned && isUp(agent) && agent.scare.turnAt === void 0);
    const rescue = invasion.rescue;
    if (standing.length === 0 && invasion.pending.length === 0 && (rescue === void 0 || rescue.arrivedAt !== void 0)) {
      invasion.allDownSince ??= state2.time;
    } else {
      invasion.allDownSince = void 0;
    }
    if (rescue !== void 0 && rescue.arrivedAt !== void 0 && invasion.pending.length === 0) {
      const villains = invaderAgents(state2).filter((agent) => !agent.leaving && agent.invader?.exiting !== true);
      if (villains.length > 0 && villains.every((agent) => agent.invader?.beaten === true)) {
        rescue.wonAt ??= state2.time;
      }
      if (rescue.wonAt !== void 0 && state2.time - rescue.wonAt > 1.4) {
        beginRetreat(state2, invasion, random2);
        return;
      }
    }
    if (state2.time >= invasion.phaseEndsAt || invasion.allDownSince !== void 0 && state2.time - invasion.allDownSince > 2.5) {
      beginRetreat(state2, invasion, random2);
    }
  }
  function spawnInvader(state2, invasion, input, random2, first) {
    const spec = specOf(state2, invasion.kind);
    const agent = {
      ...newAgent(state2, { id: input.id, seed: input.seed, status: "working", title: input.title }, random2),
      invader: {
        kind: invasion.kind,
        nextTauntAt: state2.time + between(random2, 1.5, 4),
        nextTrashAt: state2.time + between(random2, spec.trashEvery[0], spec.trashEvery[1]),
        repathAt: 0,
        loot: false,
        exiting: false
      },
      speed: spec.speed
    };
    if (spec.entry === "door") {
      if (first) {
        popWord(state2, state2.layout.door, spec.doorWord ?? "CREAK\u2026");
      }
      setMode(state2, agent, "alert", 0.2);
    } else {
      const deskTiles = deskTileKeys(state2.layout);
      const open2 = openFloorTiles(state2.layout).filter((tile) => tile.y >= 1 && !deskTiles.has(`${tile.x},${tile.y}`) && !state2.agents.some((other) => other.invader !== void 0 && Math.round(other.x) === tile.x && Math.round(other.y) === tile.y));
      const spot = open2.length === 0 ? state2.layout.door : open2[Math.floor(random2() * open2.length)];
      agent.x = spot.x;
      agent.y = spot.y;
      agent.facing = "down";
      setMode(state2, agent, "beam", 1.2);
      invasion.puffs.push({ x: spot.x, y: spot.y, at: state2.time, exit: false });
    }
    state2.agents.push(agent);
    invasion.invaderIds.push(agent.id);
  }
  function deskTileKeys(layout) {
    return new Set(layout.desks.flatMap((desk) => [desk.desk, desk.seat]).map((point) => `${point.x},${point.y}`));
  }
  function stepHunter(state2, hunter, random2) {
    if (hunter.mode === "attack" || hunter.mode === "beam") {
      return;
    }
    const kind = hunterKind(state2, hunter);
    const spec = specOf(state2, kind);
    const invader = hunter.invader;
    const scare = hunter.scare;
    if (invader !== void 0 && state2.time >= invader.nextTauntAt) {
      invader.nextTauntAt = state2.time + between(random2, 5, 11);
      if (hunter.bubble === void 0 && random2() < talkChance(state2, 0.6)) {
        say(state2, hunter, pickPhrase(spec.taunts, random2), 1.8);
      }
    } else if (scare !== void 0 && state2.time >= scare.nextScreamAt) {
      scare.nextScreamAt = state2.time + between(random2, 5, 10);
      if (hunter.bubble === void 0 && random2() < talkChance(state2, 0.5)) {
        say(state2, hunter, pickPhrase(turnLines(state2), random2), 1.6);
      }
    }
    const repathAt = invader?.repathAt ?? scare?.repathAt ?? 0;
    if (state2.time < repathAt) {
      return;
    }
    if (invader !== void 0) {
      invader.repathAt = state2.time + 0.45;
    } else if (scare !== void 0) {
      scare.repathAt = state2.time + 0.45;
    }
    if (invader !== void 0 && state2.time >= invader.nextTrashAt) {
      invader.nextTrashAt = state2.time + between(random2, spec.trashEvery[0], spec.trashEvery[1]);
      if (goTrash(state2, hunter, random2)) {
        return;
      }
    }
    if (hunter.goal?.kind === "trash" && hunter.path.length > 0) {
      return;
    }
    const prey = pickPrey(state2, hunter);
    if (prey === void 0) {
      if (hunter.path.length === 0) {
        wanderHunt(state2, hunter, random2);
      }
      return;
    }
    if (Math.hypot(prey.x - hunter.x, prey.y - hunter.y) <= spec.reach) {
      strike(state2, hunter, prey, random2);
      return;
    }
    const tile = here(prey);
    if (hunter.goal?.kind === "hunt" && hunter.goal.preyId === prey.id && hunter.target !== void 0 && samePoint(hunter.target, tile) && hunter.path.length > 0) {
      return;
    }
    goTo(state2, hunter, tile, { kind: "hunt", preyId: prey.id }, true, random2);
  }
  function wanderHunt(state2, hunter, random2) {
    const open2 = openFloorTiles(state2.layout).filter((tile) => tile.y >= 1);
    if (open2.length === 0) {
      return;
    }
    goTo(state2, hunter, open2[Math.floor(random2() * open2.length)], { kind: "hunt", preyId: "" }, false, random2);
  }
  function pickPrey(state2, hunter) {
    const chased = new Set(state2.agents.flatMap(
      (other) => other === hunter ? [] : [...other.goal?.kind === "hunt" ? [other.goal.preyId] : [], ...other.strike?.targetId !== void 0 ? [other.strike.targetId] : []]
    ));
    let best;
    for (const agent of state2.agents) {
      if (agent === hunter || agent.scare === void 0 || agent.scare.turned || agent.leaving || !isUp(agent) || agent.scare.turnAt !== void 0) {
        continue;
      }
      const score = Math.hypot(agent.x - hunter.x, agent.y - hunter.y) + (chased.has(agent.id) ? 4 : 0);
      if (best === void 0 || score < best.score) {
        best = { agent, score };
      }
    }
    return best?.agent;
  }
  function goTrash(state2, hunter, random2) {
    const { layout } = state2;
    const spots = [
      ...[...state2.placed.keys()].map((index) => layout.desks[index]).filter((desk) => desk !== void 0).map((desk) => ({ x: desk.seat.x, y: desk.seat.y + 1 })),
      ...layout.props.flatMap((prop) => prop.stand === void 0 ? [] : [prop.stand])
    ].filter((spot) => layout.tiles[spot.y]?.[spot.x] === "floor" && Math.hypot(spot.x - hunter.x, spot.y - hunter.y) < 8 && !isTargeted(state2, hunter, spot));
    if (spots.length === 0) {
      return false;
    }
    goTo(state2, hunter, spots[Math.floor(random2() * spots.length)], { kind: "trash" }, true, random2);
    return true;
  }
  function strike(state2, hunter, prey, random2) {
    const spec = specOf(state2, hunterKind(state2, hunter));
    hunter.facing = facingToward(hunter, prey);
    prey.facing = facingToward(prey, hunter);
    hunter.goal = void 0;
    hunter.target = void 0;
    hunter.strike = { targetId: prey.id, at: here(prey), feeding: false };
    setMode(state2, hunter, "attack", spec.strikeSeconds);
    prey.goal = void 0;
    prey.target = void 0;
    prey.speed = void 0;
    setMode(state2, prey, "struggle", FOREVER);
    if (spec.attack === "zap" && hunter.scare === void 0) {
      state2.invasion?.zaps.push({ fromId: hunter.id, toId: prey.id, until: state2.time + spec.strikeSeconds });
    }
    if (random2() < talkChance(state2, 0.7)) {
      say(state2, prey, pickPhrase(spec.caught, random2), 1.3);
    }
  }
  function resolveStrike(state2, hunter, random2) {
    const strikeNow = hunter.strike;
    hunter.strike = void 0;
    const kind = hunterKind(state2, hunter);
    const spec = specOf(state2, kind);
    const huntOn = () => {
      hunter.mode = "alert";
      hunter.modeUntil = FOREVER;
      const pause = state2.time + spec.rest * between(random2, 0.7, 1.3);
      if (hunter.invader !== void 0) {
        hunter.invader.repathAt = pause;
      } else if (hunter.scare !== void 0) {
        hunter.scare.repathAt = pause;
      }
    };
    if (strikeNow.targetId === void 0) {
      popWord(state2, strikeNow.at, pickPhrase(spec.trashWords, random2));
      addDebris(state2, strikeNow.at, kind, random2);
      if (random2() < 0.5) {
        addDebris(state2, strikeNow.at, kind, random2);
      }
      if (hunter.invader !== void 0 && spec.loots === true) {
        hunter.invader.loot = true;
      }
      huntOn();
      return;
    }
    const prey = state2.agents.find((agent) => agent.id === strikeNow.targetId);
    if (prey?.scare === void 0) {
      huntOn();
      return;
    }
    if (strikeNow.feeding) {
      if (prey.mode === "down") {
        prey.variant = "pale";
        popWord(state2, prey, "gulp!");
      }
      huntOn();
      return;
    }
    if (prey.mode !== "struggle") {
      huntOn();
      return;
    }
    const attack = hunter.scare !== void 0 ? "bite" : spec.attack;
    if (attack === "zap" && random2() < (spec.floatChance ?? 0)) {
      setMode(state2, prey, "float", FOREVER);
      prey.scare.since = state2.time;
      prey.scare.down = true;
      popWord(state2, prey, "BZZT!");
    } else {
      knockDown(state2, prey, pickPhrase(spec.hitWords, random2));
      if (spec.mark !== void 0 && attack !== "bite") {
        prey.variant = spec.mark;
      }
    }
    if (attack === "bite") {
      prey.scare.turnAt = state2.time + between(random2, 2.5, 4.5);
    }
    if (random2() < 0.4) {
      addDebris(state2, prey, kind, random2);
    }
    if (attack === "drink") {
      hunter.strike = { targetId: prey.id, at: here(prey), feeding: true };
      setMode(state2, hunter, "attack", 2.2);
      hunter.facing = prey.x < hunter.x ? "left" : "right";
      popWord(state2, { x: prey.x, y: prey.y - 0.4 }, "SLURP!");
      return;
    }
    huntOn();
  }
  function knockDown(state2, agent, word) {
    agent.path = [];
    agent.goal = void 0;
    agent.target = void 0;
    agent.speed = void 0;
    agent.running = false;
    setMode(state2, agent, "down", FOREVER);
    agent.facing = "down";
    if (agent.scare !== void 0) {
      agent.scare.down = true;
      agent.scare.since = state2.time;
    }
    if (word !== void 0) {
      popWord(state2, agent, word);
    }
  }
  function rise(state2, agent, random2) {
    const scare = agent.scare;
    const turn = INVASIONS[state2.invasion?.kind ?? "zombies"].turn ?? INVASIONS.zombies.turn;
    scare.turnAt = void 0;
    scare.turned = true;
    scare.repathAt = state2.time + 0.6;
    scare.nextScreamAt = state2.time + between(random2, 3, 6);
    agent.variant = turn?.variant ?? "zombie";
    agent.speed = turn?.speed ?? INVASIONS.zombies.speed;
    if (random2() < talkChance(state2, 0.8)) {
      say(state2, agent, pickPhrase(turnLines(state2), random2), 1.6);
    }
    agent.facing = "down";
    setMode(state2, agent, "alert", FOREVER);
  }
  function popWord(state2, at, word) {
    state2.invasion?.hits.push({ x: at.x, y: at.y, at: state2.time, word });
  }
  function addDebris(state2, near, kind, random2) {
    const invasion = state2.invasion;
    if (invasion === void 0 || invasion.debris.length >= MAX_DEBRIS) {
      return;
    }
    const deskTiles = deskTileKeys(state2.layout);
    const spots = openFloorTiles(state2.layout).filter((tile2) => tile2.y >= 1 && Math.abs(tile2.x - near.x) <= 1.5 && Math.abs(tile2.y - near.y) <= 1.5 && !deskTiles.has(`${tile2.x},${tile2.y}`) && !invasion.debris.some((piece) => piece.x === tile2.x && piece.y === tile2.y));
    if (spots.length === 0) {
      return;
    }
    const tile = spots[Math.floor(random2() * spots.length)];
    const kinds = INVASIONS[kind].debris;
    invasion.debrisCount += 1;
    invasion.debris.push({
      id: invasion.debrisCount,
      x: tile.x,
      y: tile.y,
      ox: Math.round(between(random2, -4, 4)),
      oy: Math.round(between(random2, -3, 2)),
      kind: kinds[Math.floor(random2() * kinds.length) % kinds.length],
      sweeper: void 0
    });
  }
  function flee(state2, agent, random2) {
    const hunters = huntersOf(state2);
    if (hunters.length > 0 && agent.mode !== "cower" && random2() < 0.18) {
      agent.facing = "down";
      agent.speed = void 0;
      setMode(state2, agent, "cower", between(random2, 2.5, 5));
      return;
    }
    const open2 = openFloorTiles(state2.layout).filter((tile) => tile.y >= 1 && !isTargeted(state2, agent, tile));
    let best;
    for (let tries = 0; tries < 14 && open2.length > 0; tries++) {
      const tile = open2[Math.floor(random2() * open2.length)];
      const danger = hunters.length === 0 ? random2() * 4 : Math.min(...hunters.map((hunter) => Math.hypot(tile.x - hunter.x, tile.y - hunter.y)));
      const score = danger - 0.15 * Math.hypot(tile.x - agent.x, tile.y - agent.y) + random2() * 1.2;
      if (best === void 0 || score > best.score) {
        best = { tile, score };
      }
    }
    if (best === void 0) {
      setMode(state2, agent, "panic", between(random2, 0.6, 1.2));
      return;
    }
    agent.speed = FLEE_SPEED;
    goTo(state2, agent, best.tile, { kind: "flee" }, true, random2);
  }
  function beginRetreat(state2, invasion, random2) {
    invasion.phase = "retreat";
    invasion.phaseStartedAt = state2.time;
    invasion.phaseEndsAt = state2.time + RETREAT_SECONDS;
    invasion.pending = [];
    invasion.zaps = [];
    const spec = specOf(state2, invasion.kind);
    for (const agent of state2.agents) {
      const scare = agent.scare;
      if (scare !== void 0) {
        scare.turnAt = void 0;
        agent.strike = void 0;
        if (scare.turned || agent.mode === "float" || agent.mode === "struggle") {
          scare.turned = false;
          knockDown(state2, agent, agent.mode === "float" ? "THUD!" : void 0);
        } else if (agent.mode !== "down") {
          agent.path = agent.path.slice(0, 1);
          agent.goal = void 0;
          agent.speed = void 0;
          agent.running = false;
          if (agent.path.length === 0) {
            setMode(state2, agent, "alert", FOREVER);
          }
        }
        continue;
      }
      if (agent.heroic !== void 0) {
        heroWins(state2, agent, random2);
        continue;
      }
      if (agent.invader === void 0 || agent.leaving) {
        continue;
      }
      agent.strike = void 0;
      if (random2() < talkChance(state2, 0.7)) {
        say(state2, agent, pickPhrase(spec.exitLines, random2), 1.8);
      }
      if (spec.loots === true) {
        agent.invader.loot = true;
      }
      setMode(state2, agent, "alert", between(random2, 0.3, 1.4));
    }
  }
  function invaderLeaves(state2, agent, random2) {
    const invader = agent.invader;
    const spec = specOf(state2, invader.kind);
    if (spec.exit === "door") {
      agent.speed = spec.speed * (spec.exitSpeed ?? 1.1);
      leave(state2, agent);
      agent.running = true;
      return;
    }
    invader.exiting = true;
    state2.invasion?.puffs.push({ x: agent.x, y: agent.y, at: state2.time, exit: true });
    setMode(state2, agent, "beam", between(random2, 0.9, 1.2));
  }
  function beginAftermath(state2, invasion, random2) {
    invasion.phase = "aftermath";
    invasion.phaseStartedAt = state2.time;
    invasion.phaseEndsAt = state2.time + AFTERMATH_SECONDS;
    invasion.nextWakeAt = state2.time + between(random2, 2, 3);
    for (const agent of state2.agents) {
      if (agent.scare !== void 0 && !agent.scare.down) {
        agent.scare.nextScreamAt = state2.time + between(random2, 0.5, 2.5);
      }
    }
  }
  function stepAftermath(state2, invasion, random2) {
    if (state2.time >= invasion.nextWakeAt) {
      const downs = state2.agents.filter((agent) => agent.scare !== void 0 && agent.mode === "down" && !agent.scare.woke);
      if (downs.length > 0) {
        wake(state2, downs[Math.floor(random2() * downs.length)], invasion, random2);
        invasion.nextWakeAt = state2.time + between(random2, 1, 2.4);
      } else {
        invasion.nextWakeAt = FOREVER;
      }
    }
    for (const agent of state2.agents) {
      const scare = agent.scare;
      if (scare !== void 0 && !scare.down && !scare.woke && state2.time >= scare.nextScreamAt) {
        scare.woke = true;
        if (agent.bubble === void 0 && random2() < talkChance(state2, 0.7)) {
          say(state2, agent, pickPhrase(SURVIVOR_LINES, random2), 1.8);
        }
        agent.path = [];
        setMode(state2, agent, "dazed", between(random2, 1.5, 2.5));
      }
    }
    if (state2.time >= invasion.phaseEndsAt) {
      invasion.debris = [];
      endInvasion(state2, random2);
      return;
    }
    if (!state2.agents.some(inInvasion)) {
      state2.invasion = void 0;
    }
  }
  function wake(state2, agent, invasion, random2) {
    const scare = agent.scare;
    scare.woke = true;
    if (agent.variant === "zombie" || agent.variant === "wolf") {
      agent.variant = void 0;
    }
    if (random2() < talkChance(state2, 0.9)) {
      say(state2, agent, wakeUp(state2, invasion, agent, random2), 2.6);
    }
    setMode(state2, agent, "dazed", between(random2, 2.6, 3.6));
  }
  function cleanUp(state2, agent, random2) {
    const invasion = state2.invasion;
    const sweeping = new Set(state2.agents.flatMap((other) => other !== agent && other.goal?.kind === "sweep" ? [other.goal.debrisId] : []));
    const free = (invasion?.debris ?? []).filter((piece) => !sweeping.has(piece.id));
    if (free.length === 0) {
      release(state2, agent, random2, true);
      return;
    }
    const nearest = free.reduce((best, piece) => Math.hypot(piece.x - agent.x, piece.y - agent.y) < Math.hypot(best.x - agent.x, best.y - agent.y) ? piece : best);
    nearest.sweeper = agent.id;
    goTo(state2, agent, { x: nearest.x, y: nearest.y }, { kind: "sweep", debrisId: nearest.id }, false, random2);
  }
  function release(state2, agent, random2, lines) {
    agent.scare = void 0;
    agent.variant = void 0;
    agent.speed = void 0;
    agent.strike = void 0;
    agent.goal = void 0;
    agent.target = void 0;
    agent.running = false;
    if (lines && agent.bubble === void 0 && random2() < talkChance(state2, 0.3)) {
      say(state2, agent, pickPhrase(DONE_LINES, random2), 1.8);
    }
    setMode(state2, agent, "loiter", between(random2, 0.4, 1.5));
  }
  function invasionDecide(state2, agent, random2) {
    const invasion = state2.invasion;
    if (agent.heroic !== void 0) {
      heroDecide(state2, agent, random2);
      return;
    }
    if (agent.invader !== void 0) {
      if (invasion === void 0 || agent.invader.exiting) {
        removeAgent(state2, agent);
        return;
      }
      if (agent.strike !== void 0) {
        resolveStrike(state2, agent, random2);
        return;
      }
      if (invasion.phase === "retreat" || invasion.phase === "aftermath") {
        invaderLeaves(state2, agent, random2);
        return;
      }
      agent.invader.repathAt = 0;
      agent.mode = "alert";
      agent.modeUntil = FOREVER;
      return;
    }
    const scare = agent.scare;
    if (invasion === void 0) {
      release(state2, agent, random2, false);
      return;
    }
    agent.running = false;
    if (agent.strike !== void 0) {
      resolveStrike(state2, agent, random2);
      return;
    }
    switch (agent.mode) {
      case "down":
      case "float":
        setMode(state2, agent, agent.mode, FOREVER);
        return;
      case "struggle":
        if (state2.agents.some((other) => other.strike?.targetId === agent.id)) {
          setMode(state2, agent, "struggle", FOREVER);
          return;
        }
        break;
      case "dazed":
        if (random2() < talkChance(state2, 0.3) && agent.bubble === void 0) {
          say(state2, agent, pickPhrase(DUST_LINES, random2), 1.4);
        }
        setMode(state2, agent, "dust", between(random2, 1.2, 1.8));
        return;
      case "dust":
        agent.variant = void 0;
        cleanUp(state2, agent, random2);
        return;
      case "sweep": {
        const goal = agent.goal;
        if (goal?.kind === "sweep") {
          invasion.debris = invasion.debris.filter((piece) => piece.id !== goal.debrisId);
        }
        if (random2() < talkChance(state2, 0.25) && agent.bubble === void 0) {
          say(state2, agent, pickPhrase(CLEAN_LINES, random2), 1.6);
        }
        cleanUp(state2, agent, random2);
        return;
      }
    }
    if (scare.turned && invasion.phase === "attack") {
      scare.repathAt = 0;
      agent.mode = "alert";
      agent.modeUntil = FOREVER;
      agent.path = [];
      return;
    }
    switch (invasion.phase) {
      case "warning":
        setMode(state2, agent, "alert", Math.max(0, invasion.phaseEndsAt - state2.time) + between(random2, 0, 0.6));
        return;
      case "attack":
        flee(state2, agent, random2);
        return;
      case "retreat":
        setMode(state2, agent, "alert", FOREVER);
        return;
      case "aftermath":
        if (scare.woke) {
          cleanUp(state2, agent, random2);
        } else {
          setMode(state2, agent, "alert", FOREVER);
        }
        return;
    }
  }
  function invasionArrive(state2, agent, random2) {
    const goal = agent.goal;
    switch (goal?.kind) {
      case "flee":
        setMode(state2, agent, "panic", between(random2, 0.3, 1));
        return;
      case "hunt":
        agent.mode = "alert";
        agent.modeUntil = FOREVER;
        if (agent.heroic !== void 0) {
          agent.heroic.repathAt = 0;
        } else if (agent.invader !== void 0) {
          agent.invader.repathAt = 0;
        } else if (agent.scare !== void 0) {
          agent.scare.repathAt = 0;
        }
        return;
      case "trash":
        agent.strike = { targetId: void 0, at: here(agent), feeding: false };
        agent.facing = "up";
        setMode(state2, agent, "attack", 1);
        return;
      case "sweep":
        if (state2.invasion?.debris.some((piece) => piece.id === goal.debrisId) === true) {
          agent.facing = "down";
          setMode(state2, agent, "sweep", between(random2, 2, 3));
        } else {
          cleanUp(state2, agent, random2);
        }
        return;
      default:
        setMode(state2, agent, "alert", 0);
    }
  }
  function invasionPose(agent, time, phase) {
    if (agent.heroic !== void 0) {
      return heroPose(agent, agent.heroic, time, phase);
    }
    const scare = agent.scare;
    const invader = agent.invader;
    if (scare === void 0 && invader === void 0) {
      return void 0;
    }
    const zombie = invader !== void 0 ? INVASIONS[invader.kind].shamble === true : scare?.turned === true && agent.variant === "zombie";
    const turned = scare?.turned === true;
    const facing = agent.facing;
    switch (agent.mode) {
      case "down":
        return { pose: "down", facing: "down", frame: 0, seated: false, lying: true };
      case "float":
        return { pose: "panic", facing: "down", frame: Math.floor(time * 6 + phase * 2), seated: false, offset: { x: 0, y: -Math.round(Math.min(10, (time - (scare?.since ?? time)) * 8)) } };
      case "struggle":
        return { pose: "panic", facing, frame: Math.floor(time * 10), seated: false, offset: { x: Math.floor(time * 16) % 2, y: 0 } };
      case "cower":
        return { pose: "cower", facing: "down", frame: 0, seated: false, offset: { x: Math.floor(time * 9 + phase * 3) % 2, y: 1 } };
      case "dazed":
        return { pose: agent.bubble === void 0 ? "stand" : "talk", facing: ["left", "down", "right", "down"][Math.floor(time * 1.3 + phase * 4) % 4], frame: Math.floor(time * 5), seated: false };
      case "dust":
        return { pose: "build", facing: "down", frame: Math.floor(time * 6), seated: false };
      case "sweep":
        return { pose: "build", facing, frame: Math.floor(time * 4 + phase * 2), seated: false };
      case "beam":
        return { pose: "stand", facing: "down", frame: 0, seated: false };
      case "attack": {
        const attack = turned || invader === void 0 ? "bite" : INVASIONS[invader.kind].attack;
        if (agent.strike?.targetId === void 0 || attack === "bonk") {
          return { pose: zombie ? "reach" : "punch", facing, frame: Math.floor(time * 5), seated: false };
        }
        if (agent.strike.feeding) {
          return { pose: "reach", facing, frame: 0, seated: false, offset: { x: 0, y: 3 } };
        }
        return { pose: "reach", facing, frame: attack === "zap" ? 0 : Math.floor(time * 8), seated: false };
      }
      default:
        break;
    }
    if (agent.path.length > 0) {
      if (invader?.loot === true) {
        return { pose: "carry", facing, frame: Math.floor(time * 12), seated: false };
      }
      if (zombie) {
        return { pose: "reach", facing, frame: Math.floor(time * (agent.running ? 6 : 5)), seated: false };
      }
      if (scare !== void 0) {
        return { pose: "panic", facing, frame: Math.floor(time * 12), seated: false };
      }
      return { pose: "walk", facing, frame: Math.floor(time * (agent.running ? 12 : 7)), seated: false };
    }
    if (agent.mode === "panic") {
      return { pose: "panic", facing, frame: Math.floor(time * 6 + phase * 2), seated: false };
    }
    if (zombie) {
      return { pose: "reach", facing, frame: 0, seated: false };
    }
    return { pose: agent.bubble === void 0 ? "stand" : "talk", facing, frame: agent.bubble === void 0 ? 0 : Math.floor(time * 5), seated: false };
  }
  var LAND_SECONDS = 1;
  var FLY_SECONDS = 1.3;
  function stepHeroes(state2, invasion, random2) {
    const rescue = invasion.rescue;
    if (rescue === void 0) {
      return;
    }
    if (invasion.phase === "attack" && rescue.pending.length > 0 && state2.time >= rescue.arriveAt) {
      const input = rescue.pending.shift();
      spawnHero(state2, invasion, rescue, input, random2);
      rescue.arrivedAt ??= state2.time;
      rescue.arriveAt = state2.time + between(random2, 0.25, 0.5);
    }
    for (const agent of state2.agents) {
      const heroic = agent.heroic;
      if (heroic === void 0 || heroic.leaving) {
        continue;
      }
      if (invasion.phase === "attack") {
        heroFights(state2, agent, heroic, random2);
      } else if (state2.time >= heroic.staysUntil && agent.mode !== "pose" && agent.mode !== "land" && agent.mode !== "attack") {
        heroTakesOff(state2, invasion, agent, heroic, random2);
      }
    }
  }
  function spawnHero(state2, invasion, rescue, input, random2) {
    const deskTiles = deskTileKeys(state2.layout);
    const open2 = openFloorTiles(state2.layout).filter((tile) => tile.y >= 1 && !deskTiles.has(`${tile.x},${tile.y}`) && !state2.agents.some((other) => other.heroic !== void 0 && Math.round(other.x) === tile.x && Math.round(other.y) === tile.y));
    const villains = invaderAgents(state2).filter((agent2) => !agent2.leaving);
    const near = villains[rescue.heroIds.length % Math.max(1, villains.length)];
    let spot = state2.layout.door;
    if (open2.length > 0) {
      const ranked = near === void 0 ? open2 : [...open2].sort((a, b) => Math.abs(Math.hypot(a.x - near.x, a.y - near.y) - 2) - Math.abs(Math.hypot(b.x - near.x, b.y - near.y) - 2));
      spot = ranked[Math.floor(random2() * Math.min(4, ranked.length))];
    }
    const agent = {
      ...newAgent(state2, { id: input.id, seed: input.seed, status: "working", title: input.title }, random2),
      heroic: {
        hero: input.hero,
        kind: rescue.kind,
        repathAt: state2.time + LAND_SECONDS,
        nextLineAt: state2.time + between(random2, 3, 6),
        staysUntil: FOREVER,
        leaving: false
      },
      speed: heroSpeed(input.hero)
    };
    agent.x = spot.x;
    agent.y = spot.y;
    agent.facing = near === void 0 ? "down" : facingToward(agent, near);
    setMode(state2, agent, "land", LAND_SECONDS);
    invasion.puffs.push({ x: spot.x, y: spot.y, at: state2.time, exit: false, hero: true });
    state2.agents.push(agent);
    rescue.heroIds.push(agent.id);
  }
  function pickVillain(state2, hero) {
    const taken = new Set(state2.agents.flatMap(
      (other) => other === hero || other.heroic === void 0 ? [] : [...other.goal?.kind === "hunt" ? [other.goal.preyId] : [], ...other.strike?.targetId !== void 0 ? [other.strike.targetId] : []]
    ));
    let best;
    for (const agent of state2.agents) {
      const invader = agent.invader;
      if (invader === void 0 || invader.beaten === true || invader.exiting || agent.leaving || agent.mode === "beam" || agent.mode === "struggle") {
        continue;
      }
      const score = Math.hypot(agent.x - hero.x, agent.y - hero.y) + (taken.has(agent.id) ? 5 : 0);
      if (best === void 0 || score < best.score) {
        best = { agent, score };
      }
    }
    return best?.agent;
  }
  function heroFights(state2, hero, heroic, random2) {
    if (hero.mode === "land" || hero.mode === "attack" || hero.mode === "pose") {
      return;
    }
    if (state2.time >= heroic.nextLineAt) {
      heroic.nextLineAt = state2.time + between(random2, 6, 11);
      if (hero.bubble === void 0 && random2() < talkChance(state2, 0.5)) {
        say(state2, hero, pickPhrase(HERO_EVENTS[heroic.kind].fight, random2), 1.6);
      }
    }
    if (state2.time < heroic.repathAt) {
      return;
    }
    heroic.repathAt = state2.time + 0.3;
    const villain = pickVillain(state2, hero);
    if (villain === void 0) {
      return;
    }
    const reach = HERO_BLASTS[heroic.hero]?.reach ?? HERO_REACH;
    if (Math.hypot(villain.x - hero.x, villain.y - hero.y) <= reach) {
      heroStrike(state2, hero, heroic, villain);
      return;
    }
    const tile = here(villain);
    if (hero.goal?.kind === "hunt" && hero.goal.preyId === villain.id && hero.target !== void 0 && samePoint(hero.target, tile) && hero.path.length > 0) {
      return;
    }
    goTo(state2, hero, tile, { kind: "hunt", preyId: villain.id }, true, random2);
  }
  function heroStrike(state2, hero, heroic, villain) {
    const blast = HERO_BLASTS[heroic.hero];
    hero.facing = facingToward(hero, villain);
    villain.facing = facingToward(villain, hero);
    hero.goal = void 0;
    hero.target = void 0;
    hero.strike = { targetId: villain.id, at: here(villain), feeding: false };
    const seconds = blast === void 0 ? HERO_PUNCH_SECONDS : 0.8;
    setMode(state2, hero, "attack", seconds);
    const prey = state2.agents.find((agent) => agent.id === villain.strike?.targetId);
    if (prey?.mode === "struggle") {
      setMode(state2, prey, "alert", 0.2);
    }
    villain.strike = void 0;
    villain.goal = void 0;
    villain.target = void 0;
    villain.speed = void 0;
    setMode(state2, villain, "struggle", FOREVER);
    const invasion = state2.invasion;
    if (invasion !== void 0) {
      invasion.zaps = invasion.zaps.filter((zap) => zap.fromId !== villain.id);
      if (blast !== void 0) {
        invasion.zaps.push({ fromId: hero.id, toId: villain.id, until: state2.time + seconds, color: blast.color, style: blast.style });
      }
    }
  }
  function heroDecide(state2, hero, random2) {
    const heroic = hero.heroic;
    const invasion = state2.invasion;
    if (invasion === void 0 || heroic.leaving) {
      removeAgent(state2, hero);
      return;
    }
    if (hero.mode === "land" && random2() < talkChance(state2, 0.9)) {
      say(state2, hero, pickPhrase(HERO_EVENTS[heroic.kind].arrive, random2), 1.8);
    }
    if (hero.strike !== void 0) {
      landBlow(state2, hero, heroic, random2);
    }
    if (hero.mode === "land" && invasion.phase !== "attack") {
      heroWins(state2, hero, random2);
      return;
    }
    hero.mode = "alert";
    hero.modeUntil = FOREVER;
    heroic.repathAt = Math.min(heroic.repathAt, state2.time + 0.25);
  }
  function landBlow(state2, hero, heroic, random2) {
    const strikeNow = hero.strike;
    hero.strike = void 0;
    const villain = state2.agents.find((agent) => agent.id === strikeNow.targetId);
    if (villain?.invader === void 0 || villain.leaving || villain.invader.exiting) {
      return;
    }
    const spec = HERO_EVENTS[heroic.kind];
    knockDown(state2, villain, pickPhrase(spec.hitWords, random2));
    villain.invader.beaten = true;
    if (random2() < talkChance(state2, 0.6)) {
      say(state2, villain, pickPhrase(spec.villains.beaten, random2), 1.4);
    }
  }
  function heroWins(state2, hero, random2) {
    const heroic = hero.heroic;
    hero.strike = void 0;
    hero.goal = void 0;
    hero.target = void 0;
    heroic.staysUntil = state2.time + RETREAT_SECONDS * 0.4 + between(random2, HERO_STAY[0], HERO_STAY[1]);
    hero.facing = "down";
    setMode(state2, hero, "pose", between(random2, 1.6, 2.6));
    if (random2() < talkChance(state2, 0.8)) {
      say(state2, hero, pickPhrase(HERO_EVENTS[heroic.kind].victory, random2), 2.2);
    }
  }
  function heroTakesOff(state2, invasion, hero, heroic, random2) {
    heroic.leaving = true;
    if (hero.bubble === void 0 && random2() < talkChance(state2, 0.6)) {
      say(state2, hero, pickPhrase(TAKEOFF_LINES, random2), 1.6);
    }
    hero.facing = "down";
    setMode(state2, hero, "fly", FLY_SECONDS);
    invasion.puffs.push({ x: hero.x, y: hero.y, at: state2.time, exit: true, hero: true });
  }
  function heroPose(agent, heroic, time, phase) {
    const flier = FLYING_HEROES.has(heroic.hero);
    switch (agent.mode) {
      case "land":
        return { pose: "stretch", facing: "down", frame: 0, seated: false, offset: { x: 0, y: -Math.round(Math.max(0, agent.modeUntil - time) * 16) } };
      case "fly": {
        const gone = Math.max(0, FLY_SECONDS - (agent.modeUntil - time));
        return { pose: "stretch", facing: "down", frame: 0, seated: false, offset: { x: 0, y: -Math.round(gone * gone * 20) } };
      }
      case "attack":
        return { pose: HERO_BLASTS[heroic.hero] === void 0 ? "punch" : "reach", facing: agent.facing, frame: Math.floor(time * 8), seated: false };
      case "pose":
        return { pose: "cheer", facing: "down", frame: Math.floor(time * 3 + phase * 2), seated: false };
      default:
        break;
    }
    const hover = flier ? { offset: { x: 0, y: -Math.round(3 + Math.sin(time * 3 + phase * 6)) } } : {};
    if (agent.path.length > 0) {
      return flier ? { pose: "stretch", facing: agent.facing, frame: 0, seated: false, ...hover } : { pose: "walk", facing: agent.facing, frame: Math.floor(time * (heroic.hero === "flash" ? 24 : 12)), seated: false };
    }
    return { pose: agent.bubble === void 0 ? "stand" : "talk", facing: agent.facing, frame: agent.bubble === void 0 ? 0 : Math.floor(time * 5), seated: false, ...hover };
  }
  function canBrawl(agent) {
    return !agent.leaving && agent.status !== "working" && agent.visitor === void 0 && agent.crew === void 0 && agent.performer === void 0 && agent.gatherHost !== true && !inInvasion(agent) && agent.brawler === void 0 && agent.goal?.kind !== "activity" && agent.goal?.kind !== "show" && agent.goal?.kind !== "gather" && agent.goal?.kind !== "waitDesk" && agent.mode !== "watch" && agent.mode !== "gather";
  }
  function brawlers(state2) {
    return state2.agents.filter((agent) => agent.brawler !== void 0);
  }
  function startBrawl(state2, input, random2) {
    if (state2.brawl !== void 0 || state2.invasion !== void 0 || state2.show !== void 0 || state2.gathering !== void 0) {
      return false;
    }
    const fighters = input.fighters.flatMap((fighter) => {
      const agent = state2.agents.find((candidate) => candidate.id === fighter.id);
      return agent !== void 0 && canBrawl(agent) && !input.fighters.slice(0, input.fighters.indexOf(fighter)).some((other) => other.id === fighter.id) ? [{ ...fighter, agent }] : [];
    });
    if (fighters.length < 2) {
      return false;
    }
    const ids = fighters.map((fighter) => fighter.agent.id);
    state2.brawl = {
      startedAt: state2.time,
      endsAt: state2.time + Math.max(4, input.length),
      wrapUntil: void 0,
      fighterIds: ids,
      hits: [],
      zaps: [],
      slams: [],
      nextCrowdAt: state2.time + between(random2, 1, 2)
    };
    fighters.forEach(({ agent, hero, foeId }, index) => {
      endChat(state2, agent);
      agent.watch = void 0;
      const foe = fighters.find((other) => other.agent.id === foeId && other.agent !== agent) ?? fighters[(index + 1) % fighters.length];
      agent.brawler = { hero, foeId: foe.agent.id, repathAt: state2.time + between(random2, 0.5, 1.1), nextLineAt: state2.time + between(random2, 3, 6), landed: 0 };
      agent.goal = void 0;
      agent.target = void 0;
      agent.speed = heroPower(hero).speed;
      agent.facing = facingToward(agent, foe.agent);
      const napping = agent.mode === "sleep";
      setMode(state2, agent, "alert", FOREVER);
      if (napping) {
        say(state2, agent, pickPhrase(WOKEN_LINES, random2), 1.6);
      } else if (random2() < talkChance(state2, index < 2 ? 0.95 : 0.5)) {
        say(state2, agent, fillLine(pickPhrase(CHALLENGE_LINES, random2), { foe: heroName(foe.hero) }), 1.8);
      }
    });
    return true;
  }
  function endBrawl(state2, random2) {
    if (state2.brawl === void 0) {
      return;
    }
    state2.brawl = void 0;
    for (const agent of brawlers(state2)) {
      agent.strike = void 0;
      agent.brawler = void 0;
      agent.speed = void 0;
      agent.goal = void 0;
      agent.target = void 0;
      setMode(state2, agent, "loiter", between(random2, 0.3, 1.2));
    }
  }
  function quitBrawl(state2, agent, random2) {
    if (agent.brawler === void 0) {
      return;
    }
    dropStrike(state2, agent);
    agent.brawler = void 0;
    agent.speed = void 0;
    agent.goal = void 0;
    agent.target = void 0;
    agent.path = [];
    agent.mode = "loiter";
    if (state2.brawl !== void 0) {
      state2.brawl.zaps = state2.brawl.zaps.filter((zap) => zap.toId !== agent.id && zap.fromId !== agent.id);
    }
    if (random2() < talkChance(state2, 0.5)) {
      say(state2, agent, "Hold that thought.", 1.4);
    }
  }
  function dropStrike(state2, agent) {
    const targetId = agent.strike?.targetId;
    agent.strike = void 0;
    state2.brawl?.zaps.splice(0, state2.brawl.zaps.length, ...state2.brawl.zaps.filter((zap) => zap.fromId !== agent.id));
    const target = state2.agents.find((other) => other.id === targetId);
    if (target?.mode === "struggle" && !state2.agents.some((other) => other !== agent && other.strike?.targetId === target.id && other.mode === "attack")) {
      target.modeUntil = state2.time;
    }
  }
  function stepBrawl(state2, random2) {
    const brawl = state2.brawl;
    if (brawl === void 0) {
      return;
    }
    brawl.hits = brawl.hits.filter((hit) => state2.time - hit.at < 1.4);
    brawl.zaps = brawl.zaps.filter((zap) => state2.time < zap.until);
    brawl.slams = brawl.slams.filter((slam) => state2.time - slam.at < 0.8);
    const fighters = brawlers(state2);
    if (brawl.wrapUntil !== void 0) {
      if (state2.time >= brawl.wrapUntil) {
        endBrawl(state2, random2);
      }
      return;
    }
    if (fighters.length < 2 || state2.time >= brawl.endsAt) {
      wrapUpBrawl(state2, brawl, fighters, random2);
      return;
    }
    for (const agent of fighters) {
      fight(state2, agent, agent.brawler, random2);
    }
    if (state2.time >= brawl.nextCrowdAt) {
      brawl.nextCrowdAt = state2.time + between(random2, 2.5, 4.5);
      cheerBrawl(state2, fighters, random2);
    }
  }
  var OUT_OF_IT = /* @__PURE__ */ new Set(["attack", "struggle", "down", "pose", "dust"]);
  function fight(state2, agent, brawler, random2) {
    if (OUT_OF_IT.has(agent.mode)) {
      return;
    }
    const power2 = heroPower(brawler.hero);
    const foe = brawlFoe(state2, agent, brawler);
    if (state2.time >= brawler.nextLineAt) {
      brawler.nextLineAt = state2.time + between(random2, 5, 9);
      if (agent.bubble === void 0 && random2() < talkChance(state2, 0.55)) {
        const foeName = foe?.brawler === void 0 ? void 0 : heroName(foe.brawler.hero);
        say(state2, agent, random2() < 0.55 ? pickPhrase(power2.cries, random2) : fillLine(pickPhrase(TAUNT_LINES, random2), { foe: foeName }), 1.6);
      }
    }
    if (state2.time < brawler.repathAt || foe === void 0) {
      return;
    }
    brawler.repathAt = state2.time + 0.3;
    if (Math.hypot(foe.x - agent.x, foe.y - agent.y) <= power2.reach) {
      brawlStrike(state2, agent, brawler, foe);
      return;
    }
    const tile = here(foe);
    if (agent.goal?.kind === "brawl" && agent.goal.foeId === foe.id && agent.target !== void 0 && samePoint(agent.target, tile) && agent.path.length > 0) {
      return;
    }
    goTo(state2, agent, tile, { kind: "brawl", foeId: foe.id }, true, random2);
  }
  function brawlFoe(state2, agent, brawler) {
    const standing = (other) => other !== agent && other.brawler !== void 0 && other.mode !== "down";
    const picked = state2.agents.find((other) => other.id === brawler.foeId);
    if (picked !== void 0 && standing(picked)) {
      return picked;
    }
    let best;
    for (const other of state2.agents) {
      if (!standing(other)) {
        continue;
      }
      const distance = Math.hypot(other.x - agent.x, other.y - agent.y);
      if (best === void 0 || distance < best.distance) {
        best = { agent: other, distance };
      }
    }
    if (best !== void 0) {
      brawler.foeId = best.agent.id;
    }
    return best?.agent;
  }
  function brawlStrike(state2, agent, brawler, foe) {
    const power2 = heroPower(brawler.hero);
    const seconds = strikeSeconds(power2.style);
    agent.facing = facingToward(agent, foe);
    foe.facing = facingToward(foe, agent);
    agent.goal = void 0;
    agent.target = void 0;
    agent.strike = { targetId: foe.id, at: here(foe), feeding: false };
    setMode(state2, agent, "attack", seconds);
    brawler.repathAt = state2.time + seconds + 0.5 + (agent.id.length * 0.37 + state2.time) % 1 * 0.7;
    dropStrike(state2, foe);
    foe.goal = void 0;
    foe.target = void 0;
    setMode(state2, foe, "struggle", FOREVER);
    const brawl = state2.brawl;
    if (brawl !== void 0 && power2.style !== "punch" && power2.style !== "flurry") {
      brawl.zaps.push({ fromId: agent.id, toId: foe.id, at: state2.time, until: state2.time + seconds, style: power2.style, color: power2.color });
    }
  }
  function landBrawlBlow(state2, agent, brawler, random2) {
    const targetId = agent.strike?.targetId;
    agent.strike = void 0;
    const foe = state2.agents.find((other) => other.id === targetId);
    const brawl = state2.brawl;
    if (foe?.brawler === void 0 || foe.leaving || brawl === void 0) {
      return;
    }
    const power2 = heroPower(brawler.hero);
    brawler.landed += 1;
    const blows = power2.style === "flurry" ? 3 : 1;
    for (let blow = 0; blow < blows; blow++) {
      brawl.hits.push({ x: foe.x + (blow === 0 ? 0 : (random2() - 0.5) * 1.2), y: foe.y - blow * 0.3, at: state2.time + blow * 0.14, word: pickPhrase(power2.words, random2) });
    }
    if (power2.style === "slam") {
      brawl.slams.push({ x: foe.x, y: foe.y, at: state2.time, color: power2.color });
    }
    if (foe.mode !== "struggle") {
      return;
    }
    if (random2() < knockdownChance(power2.style)) {
      foe.path = [];
      foe.facing = "down";
      setMode(state2, foe, "down", between(random2, 1.6, 2.8));
    } else {
      setMode(state2, foe, "struggle", 0.35);
    }
  }
  function brawlDecide(state2, agent, random2) {
    const brawler = agent.brawler;
    if (state2.brawl === void 0) {
      agent.brawler = void 0;
      agent.speed = void 0;
      setMode(state2, agent, "loiter", 0.3);
      return;
    }
    if (agent.mode === "attack" && agent.strike !== void 0) {
      landBrawlBlow(state2, agent, brawler, random2);
    } else if (agent.mode === "down") {
      if (agent.bubble === void 0 && random2() < talkChance(state2, 0.5)) {
        say(state2, agent, pickPhrase(UP_LINES, random2), 1.4);
      }
      brawler.repathAt = state2.time + between(random2, 0.3, 0.8);
    } else if (agent.mode === "struggle") {
      brawler.repathAt = Math.max(brawler.repathAt, state2.time + between(random2, 0.15, 0.5));
    }
    setMode(state2, agent, "alert", FOREVER);
  }
  function wrapUpBrawl(state2, brawl, fighters, random2) {
    brawl.wrapUntil = state2.time + 3.2;
    brawl.zaps = [];
    const best = Math.max(0, ...fighters.map((agent) => agent.brawler?.landed ?? 0));
    const winners = fighters.filter((agent) => (agent.brawler?.landed ?? 0) === best);
    const winner = best > 0 && winners.length === 1 && fighters.length >= 2 ? winners[0] : void 0;
    for (const agent of fighters) {
      agent.strike = void 0;
      agent.goal = void 0;
      agent.target = void 0;
      if (agent.mode === "down") {
        continue;
      }
      agent.facing = "down";
      if (agent === winner) {
        setMode(state2, agent, "pose", FOREVER);
        if (random2() < talkChance(state2, 0.9)) {
          say(state2, agent, pickPhrase(WIN_LINES, random2), 2);
        }
        continue;
      }
      setMode(state2, agent, winner === void 0 ? "alert" : "dust", winner === void 0 ? FOREVER : between(random2, 1, 1.8));
      if (random2() < talkChance(state2, winner === void 0 ? 0.6 : 0.5)) {
        say(state2, agent, pickPhrase(winner === void 0 ? DRAW_LINES : LOSE_LINES, random2), 1.8);
      }
    }
  }
  function cheerBrawl(state2, fighters, random2) {
    if (fighters.length === 0) {
      return;
    }
    const middle = {
      x: fighters.reduce((sum, agent) => sum + agent.x, 0) / fighters.length,
      y: fighters.reduce((sum, agent) => sum + agent.y, 0) / fighters.length
    };
    const names = fighters.flatMap((agent) => agent.brawler === void 0 ? [] : [heroName(agent.brawler.hero)]);
    const near = state2.agents.filter((agent) => agent.brawler === void 0 && !agent.leaving && agent.crew === void 0 && agent.performer === void 0 && !inInvasion(agent) && agent.bubble === void 0 && agent.mode !== "sleep" && agent.path.length === 0 && Math.hypot(agent.x - middle.x, agent.y - middle.y) < 7);
    for (let count = 0; count < 2 && near.length > 0; count++) {
      const [agent] = near.splice(Math.floor(random2() * near.length) % near.length, 1);
      if (random2() > talkChance(state2, 0.7)) {
        continue;
      }
      if (agent.status === "working") {
        if (random2() < 0.35) {
          say(state2, agent, pickPhrase(WORKER_LINES, random2), 1.6);
        }
        continue;
      }
      say(state2, agent, fillLine(pickPhrase(CROWD_LINES, random2), { hero: names[Math.floor(random2() * names.length) % names.length] }), 1.6);
      if (!SEATED_MODES.has(agent.mode) && agent.mode !== "play") {
        agent.watch = { facing: facingToward(agent, middle), until: state2.time + between(random2, 2, 3.5) };
      }
    }
  }
  function brawlPose(agent, brawler, time, phase) {
    const power2 = heroPower(brawler.hero);
    const lift = power2.flies ? -Math.round(3 + Math.sin(time * 3 + phase * 6)) : 0;
    const hover = power2.flies ? { offset: { x: 0, y: lift } } : {};
    const facing = agent.facing;
    switch (agent.mode) {
      case "attack": {
        const close = power2.style === "punch" || power2.style === "flurry" || power2.style === "slam" || power2.style === "sword";
        const jitter = power2.style === "flurry" ? Math.floor(time * 30) % 3 - 1 : 0;
        return { pose: close ? "punch" : "reach", facing, frame: Math.floor(time * (power2.style === "flurry" ? 18 : 8)), seated: false, offset: { x: jitter, y: lift } };
      }
      case "struggle":
        return { pose: "panic", facing, frame: Math.floor(time * 10), seated: false, offset: { x: Math.floor(time * 16) % 2, y: lift } };
      case "down":
        return { pose: "down", facing: "down", frame: 0, seated: false, lying: true };
      case "pose":
        return { pose: "cheer", facing: "down", frame: Math.floor(time * 3 + phase * 2), seated: false, ...hover };
      case "dust":
        return { pose: "build", facing: "down", frame: Math.floor(time * 6), seated: false };
      default:
        break;
    }
    if (agent.path.length > 0) {
      return power2.flies ? { pose: "stretch", facing, frame: 0, seated: false, ...hover } : { pose: "walk", facing, frame: Math.floor(time * (power2.speed >= 9 ? 24 : 12)), seated: false };
    }
    return { pose: agent.bubble === void 0 ? "stand" : "talk", facing, frame: agent.bubble === void 0 ? 0 : Math.floor(time * 5), seated: false, ...hover };
  }
  var GATHER_CALL_SECONDS = 1.6;
  var DESK_SLIDE_SECONDS = 1.6;
  function startGathering(state2, input, random2) {
    const spec = GATHERINGS[input.kind];
    if (state2.gathering !== void 0 || state2.show !== void 0 || state2.invasion !== void 0) {
      return false;
    }
    endBrawl(state2, random2);
    const free = state2.agents.filter((agent) => canGather(agent));
    if (free.length < spec.minGuys) {
      return false;
    }
    const awake = free.filter((agent) => agent.mode !== "sleep");
    const pool = [...awake.length > 0 ? awake : free];
    const takeOne = () => pool.splice(Math.floor(random2() * pool.length), 1)[0] ?? free.find((agent) => agent.id !== leadGuy?.id);
    let leadGuy;
    let host;
    if (input.host !== void 0 && spec.host !== void 0) {
      host = {
        ...newAgent(state2, { id: input.host.id, seed: input.host.seed, status: "working", title: input.host.title }, random2),
        gatherHost: true
      };
      state2.agents.push(host);
    } else {
      leadGuy = takeOne();
    }
    const other = spec.duel === true ? takeOne() : void 0;
    const lead = host ?? leadGuy;
    state2.gathering = {
      kind: input.kind,
      title: input.title,
      phase: "call",
      phaseEndsAt: state2.time + GATHER_CALL_SECONDS,
      home: void 0,
      area: void 0,
      center: state2.layout.door,
      front: void 0,
      otherSpot: void 0,
      propAt: void 0,
      leadId: lead.id,
      otherId: other?.id,
      hostId: host?.id,
      spots: /* @__PURE__ */ new Map(),
      call: input.call,
      lines: input.lines,
      closer: input.closer,
      turnLines: input.turnLines ?? [],
      spoken: 0,
      nextLineAt: FOREVER,
      lineGap: 0,
      length: Math.max(8, input.length),
      endsAt: FOREVER,
      nextGatherAt: FOREVER,
      pose: "stand",
      acts: {},
      turn: void 0,
      nextTurnAt: FOREVER,
      turnsTaken: []
    };
    for (const agent of [lead, other]) {
      if (agent !== void 0 && agent !== host) {
        endChat(state2, agent);
        agent.watch = void 0;
        agent.goal = { kind: "gather" };
        agent.target = void 0;
        setMode(state2, agent, "loiter", FOREVER);
      }
    }
    if (host !== void 0) {
      host.goal = { kind: "gather" };
      setMode(state2, host, "loiter", FOREVER);
    }
    say(state2, lead, input.call, 2.4);
    return true;
  }
  function endGathering(state2, random2, restore = true) {
    const gathering = state2.gathering;
    if (gathering === void 0) {
      return;
    }
    state2.gathering = void 0;
    for (const agent of [...state2.agents]) {
      if (agent.gatherHost === true) {
        if (!agent.leaving) {
          leave(state2, agent);
        }
      } else if (agent.goal?.kind === "gather") {
        releaseGatherer(state2, agent, random2);
      }
    }
    if (restore && gathering.home !== void 0) {
      applyLayout(state2, gathering.home, random2, false);
      state2.slideUntil = state2.time + DESK_SLIDE_SECONDS;
    }
  }
  function canGather(agent) {
    return !agent.leaving && agent.status !== "working" && agent.crew === void 0 && agent.performer === void 0 && agent.visitor === void 0 && agent.gatherHost !== true && !inInvasion(agent) && !isAddressing(agent);
  }
  function releaseGatherer(state2, agent, random2) {
    agent.goal = void 0;
    agent.target = void 0;
    agent.snack = void 0;
    agent.groggy = void 0;
    agent.react = void 0;
    agent.cheerUntil = 0;
    agent.running = false;
    if (agent.mode === "gather" || agent.mode === "loiter") {
      setMode(state2, agent, "loiter", between(random2, 0.3, 2.5));
    }
  }
  function clearFloor(state2, gathering, random2) {
    const spec = GATHERINGS[gathering.kind];
    const pushed = pushDesksAside(state2.layout);
    gathering.home = state2.layout;
    gathering.area = pushed?.area;
    const layout = pushed?.layout ?? state2.layout;
    const open2 = (point) => layout.tiles[point.y]?.[point.x] === "floor" && point.y >= 1;
    const nearestOpen = (point, avoid = []) => openFloorTiles(layout).filter((tile) => tile.y >= 1 && !avoid.some((other) => samePoint(other, tile))).sort((first, second) => Math.hypot(first.x - point.x, first.y - point.y) - Math.hypot(second.x - point.x, second.y - point.y))[0] ?? layout.door;
    const area = gathering.area;
    const middle = area?.center ?? { x: Math.floor((layout.cols - 1) / 2), y: Math.round((layout.rows - 1) / 2) };
    gathering.center = open2(middle) ? middle : nearestOpen(middle);
    const center = gathering.center;
    if (spec.formation === "rows") {
      gathering.front = nearestOpen({ x: center.x, y: (area?.top ?? 1) + (layout.rows >= 7 ? 1 : 0) });
      if (spec.prop === "fireDemo") {
        gathering.propAt = nearestOpen({ x: gathering.front.x, y: gathering.front.y + 1 }, [gathering.front]);
      }
    } else {
      if (spec.prop === "cake" || spec.prop === "campfire" || spec.prop === "cardTable") {
        gathering.propAt = center;
      } else if (spec.prop === "boombox") {
        gathering.propAt = nearestOpen({ x: center.x, y: area?.top ?? 1 }, [center]);
      }
      if (spec.duel === true) {
        const sides = [[{ x: center.x - 1, y: center.y }, { x: center.x + 1, y: center.y }], [{ x: center.x, y: center.y - 1 }, { x: center.x, y: center.y + 1 }]];
        const first = nearestOpen(center, [center]);
        const pair = sides.find(([left, right]) => open2(left) && open2(right)) ?? [first, nearestOpen(center, [center, first])];
        [gathering.front, gathering.otherSpot] = pair;
      } else if (spec.prop === "cake" || spec.prop === "campfire") {
        gathering.front = nearestOpen({ x: center.x, y: center.y - 1 }, [center]);
      } else if (spec.host !== void 0) {
        gathering.front = nearestOpen({ x: center.x, y: center.y - 2 }, [center]);
      }
    }
    if (pushed !== void 0) {
      applyLayout(state2, pushed.layout, random2, false);
      state2.slideUntil = state2.time + DESK_SLIDE_SECONDS;
    }
  }
  function gatherSpotOf(state2, gathering, agent) {
    if (agent.id === gathering.leadId && gathering.front !== void 0) {
      return gathering.front;
    }
    if (agent.id === gathering.otherId && gathering.otherSpot !== void 0) {
      return gathering.otherSpot;
    }
    if (gathering.turn?.id === agent.id && gathering.turn.phase !== "back") {
      return gathering.center;
    }
    const kept = gathering.spots.get(agent.id);
    if (kept !== void 0 && state2.layout.tiles[kept.y]?.[kept.x] === "floor") {
      return kept;
    }
    const spot = crowdSpotFor(state2, gathering, agent);
    if (spot !== void 0) {
      gathering.spots.set(agent.id, spot);
    }
    return spot;
  }
  function crowdSpotFor(state2, gathering, agent) {
    const spec = GATHERINGS[gathering.kind];
    const inFront = spec.formation === "ring" && gathering.propAt !== void 0 && samePoint(gathering.propAt, gathering.center) ? { x: gathering.center.x, y: gathering.center.y + 1 } : void 0;
    const reserved = [gathering.front, gathering.otherSpot, gathering.propAt, spec.formation === "ring" ? gathering.center : void 0, inFront].filter((point) => point !== void 0);
    const taken = (point) => reserved.some((spot) => samePoint(spot, point)) || isTargeted(state2, agent, point) || [...gathering.spots].some(([id, spot]) => id !== agent.id && samePoint(spot, point));
    const front = gathering.front ?? gathering.center;
    const rows = spec.formation === "rows";
    const spots = openFloorTiles(state2.layout).filter((tile) => tile.y >= 1 && !taken(tile) && (!rows || tile.y > front.y)).map((tile) => {
      const from = rows ? { x: front.x, y: front.y + (gathering.propAt === void 0 ? 1 : 2) } : gathering.center;
      const distance = Math.hypot(tile.x - from.x, (tile.y - from.y) * (rows ? 1.2 : 1));
      const inside = gathering.area === void 0 || tile.x >= gathering.area.left && tile.x <= gathering.area.right ? 0 : 0.6;
      return { tile, score: distance + inside };
    }).filter(({ score }) => score < 12).sort((first, second) => first.score - second.score);
    return spots[0]?.tile;
  }
  function joinGathering(state2, agent, random2) {
    const gathering = state2.gathering;
    if (gathering === void 0) {
      return false;
    }
    const leading = agent.id === gathering.leadId || agent.id === gathering.otherId;
    if (!leading && (gathering.phase === "call" || gathering.phase === "closing" || !canGather(agent))) {
      return false;
    }
    if (gathering.phase === "call") {
      agent.goal = { kind: "gather" };
      setMode(state2, agent, "loiter", FOREVER);
      return true;
    }
    const spot = gatherSpotOf(state2, gathering, agent);
    if (spot === void 0) {
      return false;
    }
    if (agent.goal?.kind !== "gather") {
      endChat(state2, agent);
      agent.watch = void 0;
      if (agent.mode === "sleep") {
        agent.groggy = true;
        if (random2() < 0.6) {
          say(state2, agent, random2() < 0.5 ? "huh? what's going on?" : "*yawn* \u2026ooh!", 1.6);
        }
      }
    }
    goTo(state2, agent, spot, { kind: "gather" }, false, random2);
    return true;
  }
  function hostDecide(state2, agent, random2) {
    const gathering = state2.gathering;
    if (gathering === void 0 || gathering.hostId !== agent.id) {
      leave(state2, agent);
      return;
    }
    if (gathering.phase === "call") {
      setMode(state2, agent, "loiter", FOREVER);
      return;
    }
    const spot = gatherSpotOf(state2, gathering, agent) ?? gathering.center;
    goTo(state2, agent, spot, { kind: "gather" }, false, random2);
  }
  function arriveAtGathering(state2, agent, random2) {
    const gathering = state2.gathering;
    if (gathering === void 0) {
      setMode(state2, agent, "loiter", between(random2, 0.5, 1.5));
      return;
    }
    const spec = GATHERINGS[gathering.kind];
    const turn = gathering.turn;
    if (turn?.id === agent.id && turn.phase === "going" && isAt(agent, gathering.center)) {
      agent.facing = "down";
      setMode(state2, agent, "gather", FOREVER);
      beginTurn(state2, gathering, agent, random2);
      return;
    }
    if (turn?.id === agent.id && turn.phase === "back") {
      gathering.turn = void 0;
      gathering.nextTurnAt = state2.time + between(random2, 0.4, 1.2);
    }
    if (agent.id === gathering.leadId || agent.id === gathering.otherId) {
      const facingPoint = spec.duel === true ? agent.id === gathering.leadId ? gathering.otherSpot : gathering.front : void 0;
      agent.facing = facingPoint !== void 0 ? facingToward(agent, facingPoint) : spec.formation === "rows" || gathering.front !== void 0 ? "down" : facingToward(agent, gathering.center);
    } else if (spec.formation === "rows") {
      agent.facing = "up";
    } else {
      agent.facing = isAt(agent, gathering.center) ? "down" : facingToward(agent, gathering.center);
    }
    setMode(state2, agent, "gather", FOREVER);
    agent.nextBubbleAt = state2.time + between(random2, 3, 8);
    if (gathering.acts.serve !== void 0) {
      agent.snack = "cake";
    }
  }
  function stepGathering(state2, random2) {
    const gathering = state2.gathering;
    if (gathering === void 0) {
      return;
    }
    const spec = GATHERINGS[gathering.kind];
    const find = (id) => id === void 0 ? void 0 : state2.agents.find((agent) => agent.id === id);
    const inIt = (agent) => agent !== void 0 && !agent.leaving && agent.goal?.kind === "gather";
    for (const id of [...gathering.spots.keys()]) {
      if (!inIt(find(id))) {
        gathering.spots.delete(id);
      }
    }
    if (gathering.turn !== void 0 && !inIt(find(gathering.turn.id))) {
      gathering.turn = void 0;
      gathering.nextTurnAt = state2.time + 1;
    }
    for (const role of ["lead", "other"]) {
      const id = role === "lead" ? gathering.leadId : gathering.otherId;
      if (id === void 0 || inIt(find(id))) {
        continue;
      }
      if (id === gathering.hostId) {
        endGathering(state2, random2);
        return;
      }
      const stand = state2.agents.filter((agent) => inIt(agent) && agent.id !== gathering.leadId && agent.id !== gathering.otherId && agent.id !== gathering.turn?.id);
      const next = stand[Math.floor(random2() * stand.length)];
      if (next === void 0) {
        endGathering(state2, random2);
        return;
      }
      gathering.spots.delete(next.id);
      if (role === "lead") {
        gathering.leadId = next.id;
      } else {
        gathering.otherId = next.id;
      }
      if (gathering.phase !== "call") {
        joinGathering(state2, next, random2);
      }
    }
    const lead = find(gathering.leadId);
    switch (gathering.phase) {
      case "call":
        if (state2.time >= gathering.phaseEndsAt) {
          gathering.phase = "gather";
          gathering.phaseEndsAt = state2.time + 25;
          gathering.nextGatherAt = state2.time + 2;
          clearFloor(state2, gathering, random2);
          for (const agent of [lead, find(gathering.otherId)]) {
            if (agent !== void 0 && agent.goal?.kind === "gather" && agent.path.length === 0 && agent.mode === "loiter") {
              decide(state2, agent, random2);
            }
          }
          gatherEveryone(state2, random2);
        }
        return;
      case "gather": {
        if (state2.time >= gathering.nextGatherAt) {
          gathering.nextGatherAt = state2.time + 2;
          gatherEveryone(state2, random2);
        }
        const ready = (agent) => agent === void 0 || agent.mode === "gather" && agent.path.length === 0;
        const crowdIn = state2.agents.filter(inIt).every(ready);
        if (ready(lead) && ready(find(gathering.otherId)) && crowdIn || state2.time >= gathering.phaseEndsAt) {
          gathering.phase = "on";
          gathering.endsAt = state2.time + gathering.length;
          gathering.lineGap = gathering.length / Math.max(1, gathering.lines.length);
          gathering.nextLineAt = state2.time + 0.6;
          gathering.nextGatherAt = state2.time + 4;
          gathering.nextTurnAt = state2.time + 2.5;
        }
        return;
      }
      case "on":
        if (state2.time >= gathering.nextGatherAt) {
          gathering.nextGatherAt = state2.time + 4;
          gatherEveryone(state2, random2);
        }
        if (gathering.spoken < gathering.lines.length && state2.time >= gathering.nextLineAt) {
          sayGatherLine(state2, gathering, gathering.lines[gathering.spoken], random2);
          gathering.spoken += 1;
          gathering.nextLineAt = state2.time + gathering.lineGap;
        }
        if (spec.turns !== void 0) {
          stepTurn(state2, gathering, random2);
        }
        if (state2.time >= gathering.endsAt && gathering.turn?.phase !== "doing") {
          gathering.phase = "closing";
          gathering.phaseEndsAt = state2.time + 4.5;
          const turner = find(gathering.turn?.id);
          if (turner !== void 0 && gathering.turn !== void 0) {
            gathering.turn.phase = "back";
            joinGathering(state2, turner, random2);
          }
          sayGatherLine(state2, gathering, gathering.closer, random2);
        }
        return;
      case "closing":
        if (state2.time >= gathering.phaseEndsAt) {
          endGathering(state2, random2);
        }
        return;
    }
  }
  function gatherEveryone(state2, random2) {
    for (const agent of state2.agents) {
      if (agent.goal?.kind !== "gather" && agent.watch === void 0 && canGather(agent) && (agent.path.length === 0 || agent.goal?.kind !== "work")) {
        joinGathering(state2, agent, random2);
      }
    }
  }
  function participants(state2, gathering) {
    return state2.agents.filter((agent) => !agent.leaving && agent.goal?.kind === "gather" && agent.id !== gathering.hostId);
  }
  function sayGatherLine(state2, gathering, line2, random2) {
    const seconds = Math.min(Math.max(2, gathering.lineGap * 0.85), lineSeconds(line2.text) + 0.5);
    const crowd = participants(state2, gathering).filter((agent) => agent.id !== gathering.leadId && agent.id !== gathering.otherId);
    if (line2.by === "crowd") {
      const voices = [...crowd].sort(() => random2() - 0.5);
      voices.forEach((agent, index) => {
        const text = index === 0 ? line2.text : index < 3 ? random2() < 0.5 ? "\u266A" : "\u266A\u266A" : "";
        agent.react = { text, at: state2.time + between(random2, 0, 0.5), cheer: line2.cue === "cheer" };
      });
    } else {
      const speaker = state2.agents.find((agent) => agent.id === (line2.by === "other" ? gathering.otherId : gathering.leadId));
      if (speaker !== void 0) {
        say(state2, speaker, line2.text, seconds);
      }
    }
    if (line2.pose !== void 0) {
      gathering.pose = line2.pose;
    }
    if (line2.act !== void 0) {
      gathering.acts[line2.act] = state2.time;
      if (line2.act === "serve") {
        for (const agent of participants(state2, gathering)) {
          agent.snack = "cake";
        }
      }
    }
    if (line2.cue !== void 0 && line2.by !== "crowd") {
      cueCrowd(state2, gathering, crowd, line2.cue, random2);
    }
  }
  function cueCrowd(state2, gathering, crowd, cue, random2) {
    const delay = cue === "answer" ? [0.5, 2.2] : [0.4, 1.3];
    const share = cue === "crickets" ? 0.2 : cue === "answer" ? 0.5 : 0.65;
    for (const agent of crowd) {
      if (agent.mode !== "gather" || agent.path.length > 0) {
        continue;
      }
      const speaks = random2() < share;
      const cheer = cue === "cheer" || cue === "applause" || cue === "laugh" && random2() < 0.4;
      if (!speaks && !cheer) {
        continue;
      }
      agent.react = {
        text: speaks ? gatherCrowdLine(gathering.kind, cue, personalityOf(agent.seed), random2) : "",
        at: state2.time + between(random2, delay[0], delay[1]),
        cheer
      };
    }
  }
  function stepGatherer(state2, agent, random2) {
    const gathering = state2.gathering;
    if (gathering === void 0) {
      return;
    }
    const react = agent.react;
    if (react !== void 0 && state2.time >= react.at) {
      agent.react = void 0;
      if (react.text !== "") {
        say(state2, agent, react.text, 1.8);
      }
      if (react.cheer) {
        agent.cheerUntil = state2.time + between(random2, 1.2, 2.2);
      }
      agent.nextBubbleAt = state2.time + between(random2, 4, 9);
      return;
    }
    const leading = agent.id === gathering.leadId || agent.id === gathering.otherId || agent.id === gathering.turn?.id;
    if (!leading && gathering.phase === "on" && state2.time >= agent.nextBubbleAt && agent.bubble === void 0) {
      agent.nextBubbleAt = state2.time + between(random2, 7, 16);
      if (random2() < 0.4 * Math.min(1, talkOf(state2))) {
        say(state2, agent, gatherCrowdLine(gathering.kind, "idle", personalityOf(agent.seed), random2), 1.6);
      }
    }
  }
  function stepTurn(state2, gathering, random2) {
    const style = GATHERINGS[gathering.kind].turns;
    const turn = gathering.turn;
    if (turn === void 0) {
      if (state2.time < gathering.nextTurnAt || state2.time > gathering.endsAt - 5) {
        return;
      }
      const ready = participants(state2, gathering).filter((agent2) => agent2.mode === "gather" && agent2.path.length === 0 && agent2.id !== gathering.otherId);
      if (ready.length === 0) {
        return;
      }
      let fresh = ready.filter((agent2) => !gathering.turnsTaken.includes(agent2.id));
      if (fresh.length === 0) {
        gathering.turnsTaken = [];
        fresh = ready;
      }
      const next = fresh[Math.floor(random2() * fresh.length)];
      gathering.turnsTaken.push(next.id);
      gathering.turn = { id: next.id, phase: "going", until: FOREVER, midAt: FOREVER, midDone: false };
      joinGathering(state2, next, random2);
      return;
    }
    const agent = state2.agents.find((candidate) => candidate.id === turn.id);
    if (agent === void 0 || turn.phase !== "doing") {
      return;
    }
    if (!turn.midDone && state2.time >= turn.midAt) {
      turn.midDone = true;
      if (style === "fall") {
        turn.caught = random2() < 0.75;
        const crowd = participants(state2, gathering).filter((other) => other !== agent);
        for (const other of crowd) {
          if (random2() < 0.55) {
            other.react = { text: turnCrowdLine("fall", turn.caught ? "good" : "bad", random2), at: state2.time + between(random2, 0.1, 0.6), cheer: turn.caught && random2() < 0.5 };
          }
        }
        agent.react = { text: fallerLine(turn.caught, random2), at: state2.time + 1.4, cheer: false };
      } else if (gathering.turnLines.length > 0) {
        say(state2, agent, gathering.turnLines[Math.floor(random2() * gathering.turnLines.length)], 2);
      }
    }
    if (state2.time >= turn.until) {
      turn.phase = "back";
      agent.cheerUntil = 0;
      joinGathering(state2, agent, random2);
    }
  }
  function beginTurn(state2, gathering, agent, random2) {
    const turn = gathering.turn;
    const style = GATHERINGS[gathering.kind].turns;
    turn.phase = "doing";
    const length = style === "fall" ? between(random2, 5, 6.5) : between(random2, 5, 7.5);
    turn.until = state2.time + length;
    turn.midAt = state2.time + (style === "fall" ? 2 : length / 2);
    if (gathering.turnLines.length > 0) {
      say(state2, agent, gathering.turnLines[Math.floor(random2() * gathering.turnLines.length)], 2);
    }
    if (style === "fall") {
      return;
    }
    const good = style === "dance" || random2() < 0.65;
    for (const other of participants(state2, gathering)) {
      if (other !== agent && random2() < 0.5) {
        other.react = { text: turnCrowdLine(style ?? "dance", good ? "good" : "bad", random2), at: state2.time + between(random2, 0.6, 2.5), cheer: good };
      }
    }
  }
  var DANCE_MOVES2 = ["cheer", "punch", "yoga", "reach", "panic", "build", "cheer", "lift"];
  var SPIN = ["down", "left", "up", "right"];
  function gatherPose(agent, gathering, time, phase) {
    const spec = GATHERINGS[gathering.kind];
    const turn = gathering.turn;
    const talking = agent.bubble !== void 0;
    if (turn?.id === agent.id && turn.phase === "doing" && agent.path.length === 0) {
      switch (spec.turns) {
        case "dance": {
          const move2 = DANCE_MOVES2[Math.floor(time / 1.1 + phase * 3) % DANCE_MOVES2.length];
          const spinning = Math.floor(time / 1.1 + phase * 3) % 3 === 2;
          return {
            pose: move2,
            facing: spinning ? SPIN[Math.floor(time * 6) % 4] : "down",
            frame: Math.floor(time * 4),
            seated: false,
            offset: { x: 0, y: -Math.round(Math.abs(Math.sin(time * 7)) * 3) }
          };
        }
        case "sing":
          return { pose: time < agent.cheerUntil ? "cheer" : "talk", facing: "down", frame: Math.floor(time * 5), seated: false };
        case "fall":
          if (turn.midDone) {
            return { pose: "down", facing: "down", frame: 0, seated: false, lying: true, resting: turn.caught === true };
          }
          return { pose: talking ? "talk" : "stand", facing: "up", frame: Math.floor(time * 5), seated: false };
      }
    }
    if (time < agent.cheerUntil) {
      return { pose: "cheer", facing: agent.facing, frame: Math.floor(time * 4 + phase * 2), seated: false };
    }
    const isLead = (agent.id === gathering.leadId || agent.id === gathering.otherId) && spec.turns === void 0;
    if (isLead || agent.gatherHost === true) {
      if (spec.duel === true) {
        return { pose: talking ? "talk" : "build", facing: agent.facing, frame: Math.floor(time * 2.5 + phase * 2), seated: false };
      }
      if (gathering.acts.douse !== void 0 && time < gathering.acts.douse + 3.5) {
        return { pose: "build", facing: agent.facing, frame: Math.floor(time * 6), seated: false };
      }
      if (spec.crowd === "follow" && spec.lead === "yoga") {
        return groupPose(agent, gathering.pose, time, phase, talking);
      }
      const pose = spec.lead === "talk" ? talking ? "talk" : "stand" : talking && spec.lead === "stand" ? "talk" : spec.lead;
      return { pose, facing: agent.facing, frame: Math.floor(time * 4), seated: false };
    }
    if (agent.snack !== void 0 && !talking) {
      return { pose: "eat", facing: agent.facing, frame: Math.floor(time * 1.2 + phase * 2), seated: false };
    }
    if (spec.crowd === "follow") {
      return groupPose(agent, gathering.pose, time, phase, talking);
    }
    if (spec.crowd === "sit") {
      return { pose: "sit", facing: agent.facing, frame: 0, seated: true };
    }
    return { pose: talking ? "talk" : "stand", facing: agent.facing, frame: Math.floor(time * 5), seated: false };
  }
  function groupPose(agent, pose, time, phase, talking) {
    switch (pose) {
      case "sit":
        return { pose: "sit", facing: agent.facing, frame: 0, seated: true };
      case "stretch":
        return { pose: "stretch", facing: agent.facing, frame: 0, seated: true };
      case "yoga":
        return { pose: "yoga", facing: agent.facing, frame: Math.floor(time * 0.25 + phase * 2), seated: false };
      case "cheer":
        return { pose: "cheer", facing: agent.facing, frame: 0, seated: false };
      case "down":
        return { pose: "down", facing: agent.facing, frame: 0, seated: false, lying: true, resting: true };
      default:
        return { pose: talking ? "talk" : "stand", facing: agent.facing, frame: Math.floor(time * 5), seated: false };
    }
  }

  // src/officeView/invasions.ts
  var TILE = 16;
  var FRAME = 12;
  function painter(kit2, box, mirror) {
    return (x, y, w, h, color) => kit2.rect(mirror ? box.left + FRAME - x - w : box.left + x, box.top + y, w, h, color);
  }
  function variantLook(look, variant) {
    const tinted = (color, amount) => ({
      ...look,
      skin: mixHex(look.skin, color, amount),
      hair: mixHex(look.hair, color, amount),
      shirt: mixHex(look.shirt, color, amount),
      pants: mixHex(look.pants, color, amount)
    });
    switch (variant) {
      case "zombie":
        return lookWithRace(look, "zombie");
      case "wolf":
        return lookWithRace(look, "wolffolk");
      case "pale":
        return { ...look, skin: mixHex(look.skin, "#F2EEF8", 0.65) };
      case "wrapped":
        return { ...tinted("#E6DCBF", 0.85), accessory: "none" };
      case "slimed":
        return tinted("#6EDC5A", 0.5);
      case "sooty":
        return tinted("#2A2420", 0.5);
    }
  }
  function specOf2(invasion) {
    return invasion.rescue?.spec ?? INVASIONS[invasion.kind];
  }
  function tintLevel(invasion, time) {
    const age = time - invasion.phaseStartedAt;
    switch (invasion.phase) {
      case "warning":
        return Math.min(1, age / WARNING_SECONDS) * (Math.floor(time * 9) % 3 === 0 ? 0.3 : 1);
      case "attack":
        return Math.floor(time * 5) % 9 === 0 ? 0.7 : 1;
      case "retreat":
        return Math.max(0, 1 - age / 3);
      default:
        return 0;
    }
  }
  function drawInvasionTint(kit2, invasion, width2, height2, time) {
    if (invasion === void 0) {
      return;
    }
    const { context: context2 } = kit2;
    const level = tintLevel(invasion, time);
    if (level > 0) {
      const dark = specOf2(invasion).dark ?? 0;
      if (dark > 0) {
        context2.globalAlpha = dark * level;
        kit2.rect(0, 0, width2, height2, "#0A0614");
      }
      context2.globalAlpha = 0.16 * level;
      kit2.rect(0, 0, width2, height2, specOf2(invasion).tint);
      context2.globalAlpha = 1;
    }
    drawSignal(kit2, invasion, width2, time);
    if (specOf2(invasion).sunrise === true && invasion.phase === "retreat") {
      const age = time - invasion.phaseStartedAt;
      context2.globalAlpha = 0.45 * Math.max(0, 1 - age / 1.6);
      kit2.rect(0, 0, width2, height2, "#FFD27A");
      context2.globalAlpha = 1;
    }
  }
  function drawSignal(kit2, invasion, width2, time) {
    const rescue = invasion.rescue;
    if (rescue === void 0 || invasion.phase === "aftermath") {
      return;
    }
    const event = HERO_EVENTS[rescue.kind];
    const shown = rescue.arrivedAt === void 0 ? Math.min(1, (time - invasion.startedAt) / 1.5) : Math.max(0, 1 - (time - rescue.arrivedAt) / 1.2);
    if (shown <= 0) {
      return;
    }
    const { context: context2 } = kit2;
    const x = Math.round(width2 * 0.72);
    const y = 18;
    const flicker = Math.floor(time * 7) % 11 === 0 ? 0.6 : 1;
    context2.globalAlpha = 0.12 * shown * flicker;
    context2.fillStyle = event.signalColor;
    context2.beginPath();
    context2.moveTo(x - 12, y);
    context2.lineTo(x + 12, y);
    context2.lineTo(x + 30, y + 160);
    context2.lineTo(x + 18, y + 160);
    context2.closePath();
    context2.fill();
    context2.globalAlpha = 0.55 * shown * flicker;
    context2.beginPath();
    context2.ellipse(x, y, 13, 9, 0, 0, Math.PI * 2);
    context2.fill();
    kit2.glow(x, y, 18, event.signalColor, 0.5 * shown);
    context2.globalAlpha = shown * flicker;
    drawSignalMark(kit2, event.signal, x, y, event.signal === "bat" ? "#14121A" : "#FFFFFF");
    context2.globalAlpha = 1;
  }
  function drawSignalMark(kit2, signal, x, y, color) {
    const rows = {
      bat: [
        "#.....#.#.....#",
        "##....###....##",
        "###.#######.###",
        "###############",
        ".#############.",
        "..####...####..",
        "...##.....##..."
      ],
      lantern: [
        "....#####....",
        "..##.....##..",
        ".#.........#.",
        "#############",
        ".#.........#.",
        "..##.....##..",
        "....#####....",
        "..#########.."
      ],
      bolt: [
        "......###",
        ".....###.",
        "....###..",
        "...######",
        "....###..",
        "...###...",
        "..###....",
        ".##......"
      ],
      star: [
        "....#....",
        "...###...",
        "#########",
        ".#######.",
        "..#####..",
        ".###.###.",
        "##.....##"
      ],
      titans: [
        "#########",
        "#########",
        "...###...",
        "...###...",
        "...###...",
        "...###...",
        "...###..."
      ]
    };
    const mark = rows[signal];
    const left = Math.round(x - mark[0].length / 2);
    const top = Math.round(y - mark.length / 2);
    mark.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        if (row[column] === "#") {
          kit2.rect(left + column, top + rowIndex, 1, 1, color);
        }
      }
    });
  }
  function drawInvasionBanner(kit2, invasion, width2, time) {
    if (invasion === void 0) {
      return;
    }
    const arrivedAt = invasion.rescue?.arrivedAt;
    if (invasion.rescue !== void 0 && arrivedAt !== void 0 && time - arrivedAt < 2.5) {
      drawHeroBanner(kit2, HERO_EVENTS[invasion.rescue.kind].label, HERO_EVENTS[invasion.rescue.kind].signalColor, width2, time - arrivedAt);
      return;
    }
    const age = time - invasion.startedAt;
    if (age > WARNING_SECONDS + 2.5 || age < WARNING_SECONDS && Math.floor(age * 4) % 2 === 1) {
      return;
    }
    const { context: context2 } = kit2;
    const text = specOf2(invasion).banner;
    context2.font = "bold 9px monospace";
    const textWidth = context2.measureText(text).width;
    const top = 3;
    context2.globalAlpha = 0.6;
    kit2.rect(Math.floor((width2 - textWidth) / 2) - 6, top, Math.ceil(textWidth) + 12, 12, "#120A0A");
    context2.globalAlpha = 1;
    for (let index = 0; index < 4; index++) {
      const color = index % 2 === 0 ? "#F5C542" : "#1A1A1A";
      kit2.rect(Math.floor((width2 - textWidth) / 2) - 6 + index, top, 1, 12, color);
      kit2.rect(Math.floor((width2 + textWidth) / 2) + 2 + index, top, 1, 12, color);
    }
    context2.textBaseline = "top";
    context2.fillStyle = Math.floor(time * 6) % 2 === 0 ? "#FF4B3B" : "#FFE14A";
    context2.fillText(text, Math.round((width2 - textWidth) / 2), top + 2);
  }
  function drawHeroBanner(kit2, label2, color, width2, age) {
    const { context: context2 } = kit2;
    const text = `${label2.toUpperCase()}!`;
    context2.font = "bold 9px monospace";
    const textWidth = context2.measureText(text).width;
    const top = Math.round(3 - Math.max(0, 1 - age / 0.25) * 14);
    const left = Math.floor((width2 - textWidth) / 2) - 7;
    context2.globalAlpha = age > 2.1 ? Math.max(0, 1 - (age - 2.1) / 0.4) : 1;
    kit2.rect(left - 1, top - 1, Math.ceil(textWidth) + 16, 14, "#F5C542");
    kit2.rect(left, top, Math.ceil(textWidth) + 14, 12, "#10183A");
    kit2.rect(left + 2, top + 1, 2, 2, color);
    kit2.rect(left + Math.ceil(textWidth) + 10, top + 1, 2, 2, color);
    context2.textBaseline = "top";
    context2.fillStyle = Math.floor(age * 8) % 4 === 0 ? "#FFFFFF" : "#FFE14A";
    context2.fillText(text, Math.round((width2 - textWidth) / 2), top + 2);
    context2.globalAlpha = 1;
  }
  function drawInvasionEffects(kit2, invasion, agents, boxOf, time) {
    if (invasion === void 0) {
      return;
    }
    const { context: context2 } = kit2;
    for (const agent of agents) {
      if (agent.mode === "float") {
        drawBeam(kit2, agent.x * TILE + TILE / 2, agent.y * TILE + TILE - 1, time, 0.3);
      }
    }
    const spec = specOf2(invasion);
    for (const puff of invasion.puffs) {
      const age = time - puff.at;
      const x = puff.x * TILE + TILE / 2;
      const y = puff.y * TILE + TILE - 2;
      if (puff.hero === true) {
        drawHeroBurst(kit2, x, y, age, puff.exit);
        continue;
      }
      const way = puff.exit ? spec.exit : spec.entry;
      if (way === "beam") {
        if (age < 1.3) {
          drawBeam(kit2, x, y, time, 0.65 * Math.sin(Math.PI * age / 1.3));
        }
      } else if (way !== "door") {
        drawSmoke(kit2, x, y - 6, age, spec.puff ?? ["#6B4A8A", "#3A2A4A"]);
        if (way === "bats") {
          drawBats(kit2, x, y - 8, age, puff.x + puff.y);
        }
      }
    }
    for (const zap of invasion.zaps) {
      const from = agents.find((agent) => agent.id === zap.fromId);
      const to = agents.find((agent) => agent.id === zap.toId);
      const fromBox = from === void 0 ? void 0 : boxOf(from);
      const toBox = to === void 0 ? void 0 : boxOf(to);
      if (from !== void 0 && fromBox !== void 0 && toBox !== void 0) {
        drawZap(kit2, fromBox, from.facing, toBox, time, zap.until, zap.style ?? spec.zapStyle ?? "bolt", zap.color ?? spec.zapColor ?? "#B4FF5A", spec.strikeSeconds);
      }
    }
    context2.textBaseline = "middle";
    for (const hit of invasion.hits) {
      drawWord(kit2, hit.word, hit.x * TILE + TILE / 2, hit.y * TILE - 2, time - hit.at, spec.wordColor);
    }
  }
  function drawHeroBurst(kit2, x, y, age, leaving) {
    if (age < 0 || age > 1) {
      return;
    }
    const { context: context2 } = kit2;
    const fade = 1 - age;
    if (leaving) {
      context2.globalAlpha = 0.5 * fade;
      kit2.rect(x - 2, 0, 4, y, "#FFF3B0");
    }
    const spread = 3 + age * 14;
    context2.globalAlpha = fade;
    for (let index = 0; index < 8; index++) {
      const angle = index / 8 * Math.PI * 2;
      const color = index % 2 === 0 ? "#FFE14A" : "#FFFFFF";
      kit2.rect(Math.round(x + Math.cos(angle) * spread) - 1, Math.round(y - 4 + Math.sin(angle) * spread * 0.55), 2, 1, color);
    }
    context2.globalAlpha = 1;
    kit2.glow(x, y - 4, 10, "#FFE14A", 0.6 * fade);
  }
  function drawBeam(kit2, x, floorY, time, alpha) {
    if (alpha <= 0) {
      return;
    }
    const { context: context2 } = kit2;
    context2.globalAlpha = alpha * 0.55;
    kit2.rect(x - 6, 0, 12, floorY, "#9DFFB0");
    context2.globalAlpha = alpha;
    kit2.rect(x - 7, 0, 1, floorY, "#E8FFE8");
    kit2.rect(x + 6, 0, 1, floorY, "#E8FFE8");
    for (let ring = 0; ring < 3; ring++) {
      const y = floorY - ((time * 22 + ring * (floorY / 3)) % floorY || 0);
      kit2.rect(x - 5, Math.round(y), 10, 1, "#FFFFFF");
    }
    context2.globalAlpha = 1;
    kit2.glow(x, floorY, 10, "#9DFFB0", alpha * 0.5);
  }
  function drawSmoke(kit2, x, y, age, colors) {
    if (age > 1.2) {
      return;
    }
    const { context: context2 } = kit2;
    const spread = 3 + age * 9;
    context2.globalAlpha = Math.max(0, 0.8 * (1 - age / 1.2));
    for (let index = 0; index < 6; index++) {
      const angle = index * 1.05 + age;
      const size = Math.max(2, Math.round(5 - age * 3));
      kit2.rect(Math.round(x + Math.cos(angle) * spread - size / 2), Math.round(y + Math.sin(angle) * spread * 0.6 - size / 2), size, size, colors[index % 2]);
    }
    context2.globalAlpha = 1;
  }
  function drawBats(kit2, x, y, age, seed) {
    if (age > 2.8) {
      return;
    }
    for (let index = 0; index < 3; index++) {
      const direction = index === 1 ? 0.3 : index === 0 ? -1 : 1;
      const batX = Math.round(x + direction * age * (26 + index * 6) + Math.sin(age * 9 + index + seed) * 2);
      const batY = Math.round(y - age * (22 + index * 5));
      const up = Math.floor(age * 12 + index) % 2 === 0;
      kit2.rect(batX - 1, batY, 3, 2, "#1A1420");
      kit2.rect(batX - 3, batY + (up ? -1 : 1), 2, 1, "#1A1420");
      kit2.rect(batX + 2, batY + (up ? -1 : 1), 2, 1, "#1A1420");
      kit2.rect(batX, batY, 1, 1, "#E04050");
    }
  }
  function drawZap(kit2, from, facing, to, time, until, style, color, length) {
    const { context: context2 } = kit2;
    const startX = from.left + (facing === "left" ? 0 : facing === "right" ? FRAME : FRAME / 2);
    const startY = from.top + 8;
    const endX = to.left + FRAME / 2;
    const endY = to.top + 7;
    if (style === "laser") {
      context2.strokeStyle = Math.floor(time * 24) % 2 === 0 ? color : "#FFE0E0";
      context2.lineWidth = 1;
      context2.beginPath();
      context2.moveTo(startX, startY);
      context2.lineTo(endX, endY);
      context2.stroke();
      kit2.glow(endX, endY, 6, color, 0.7);
      kit2.glow(startX, startY, 3, color, 0.6);
      return;
    }
    if (style === "fireball") {
      const t = Math.max(0, Math.min(1, (length - (until - time)) / (length * 0.7)));
      const x = Math.round(startX + (endX - startX) * t);
      const y = Math.round(startY + (endY - startY) * t - Math.sin(Math.PI * t) * 4);
      for (let trail = 1; trail <= 3; trail++) {
        const back = Math.max(0, t - trail * 0.08);
        context2.globalAlpha = 0.6 - trail * 0.15;
        kit2.rect(Math.round(startX + (endX - startX) * back) - 1, Math.round(startY + (endY - startY) * back - Math.sin(Math.PI * back) * 4) - 1, 2, 2, trail === 1 ? color : "#7A1A10");
      }
      context2.globalAlpha = 1;
      kit2.rect(x - 2, y - 2, 4, 4, color);
      kit2.rect(x - 1, y - 1, 2, 2, "#FFE48A");
      kit2.glow(x, y, t >= 1 ? 10 : 6, color, 0.7);
      return;
    }
    context2.strokeStyle = Math.floor(time * 20) % 2 === 0 ? color : "#F0FFE0";
    context2.lineWidth = 1;
    context2.beginPath();
    context2.moveTo(startX, startY);
    for (let step = 1; step < 4; step++) {
      const t = step / 4;
      context2.lineTo(startX + (endX - startX) * t + Math.sin(time * 40 + step) * 1.5, startY + (endY - startY) * t + Math.cos(time * 37 + step) * 2);
    }
    context2.lineTo(endX, endY);
    context2.stroke();
    kit2.glow(endX, endY, 7, color, 0.6);
    kit2.glow(startX, startY, 4, color, 0.5);
  }
  function drawWord(kit2, word, x, y, age, color) {
    if (age < 0 || age > 1.4) {
      return;
    }
    const { context: context2 } = kit2;
    const size = age < 0.12 ? 10 : 8;
    context2.font = `bold ${size}px monospace`;
    const width2 = context2.measureText(word).width;
    const left = Math.round(x - width2 / 2);
    const top = Math.round(y - age * 10);
    context2.globalAlpha = age > 0.9 ? Math.max(0, 1 - (age - 0.9) / 0.5) : 1;
    context2.fillStyle = "#1A1A1A";
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      context2.fillText(word, left + dx, top + dy);
    }
    context2.fillStyle = color;
    context2.fillText(word, left, top);
    context2.globalAlpha = 1;
  }
  function drawDizzy(kit2, headX, headY, time) {
    for (let index = 0; index < 3; index++) {
      const angle = time * 4 + index * 2.1;
      const x = Math.round(headX + Math.cos(angle) * 5);
      const y = Math.round(headY - 4 + Math.sin(angle) * 1.5);
      const color = index === 1 ? "#FFFFFF" : "#FFE14A";
      kit2.rect(x, y, 1, 1, color);
      if (Math.floor(time * 6 + index) % 2 === 0) {
        kit2.rect(x - 1, y, 3, 1, color);
        kit2.rect(x, y - 1, 1, 3, color);
      }
    }
  }
  function drawDust(kit2, box, time) {
    const { context: context2 } = kit2;
    context2.globalAlpha = 0.6;
    for (let index = 0; index < 4; index++) {
      const age = (time * 1.6 + index * 0.25) % 1;
      const x = box.left + 2 + (index * 5 + Math.floor(time)) % 9;
      kit2.rect(x, Math.round(box.top + 14 - age * 6), 1, 1, "#C9C2B0");
    }
    context2.globalAlpha = 1;
  }
  var DEBRIS_ART = {
    papers: { rows: ["ww...", "wgw.w", ".wwwg", "...ww"], colors: { w: "#F4F1E8", g: "#B9B3A3" } },
    mug: { rows: ["..cc..", "cccccc", "w.cc.r", ".w..r."], colors: { c: "#6B4226", w: "#F2EEE6", r: "#C0392B" } },
    goo: { rows: [".gggg.", "gglggg", ".ggg.g"], colors: { g: "#6EDC5A", l: "#C6F7AA" } },
    scorch: { rows: ["..kk..", ".kddk.", "kkdkkk", ".kkk.."], colors: { k: "#2A2622", d: "#4A3A30" } },
    cans: { rows: ["rr.", "rr.", "..s", ".ss"], colors: { r: "#C0392B", s: "#B8B8B8" } },
    cobweb: { rows: ["w.w.w", ".www.", "wwwww", ".www.", "w.w.w"], colors: { w: "#E8E8F0" } },
    plant: { rows: ["..gg.", ".ggg.", "g.g..", "bbsss"], colors: { g: "#4CB944", b: "#B5651D", s: "#5A3A22" } },
    bolts: { rows: ["s..d.", ".ss..", "...sd", "d.s.."], colors: { s: "#B8BEC4", d: "#6E767E" } },
    ecto: { rows: [".eee.", "eelee", ".ee.e"], colors: { e: "#9FE8E0", l: "#E8FFFC" } },
    fur: { rows: ["b.b..", ".bbb.", "..b.b"], colors: { b: "#7A5A3A" } },
    sand: { rows: ["..yy..", ".yyyy.", "yyoyyy"], colors: { y: "#E2C27A", o: "#C9A45A" } }
  };
  function drawDebris(kit2, piece) {
    const art = DEBRIS_ART[piece.kind];
    const width2 = art.rows[0].length;
    const left = Math.round(piece.x * TILE + TILE / 2 + piece.ox - width2 / 2);
    const top = Math.round(piece.y * TILE + 10 + piece.oy);
    const { context: context2 } = kit2;
    if (piece.kind === "scorch" || piece.kind === "cobweb" || piece.kind === "ecto") {
      context2.globalAlpha = 0.7;
    }
    art.rows.forEach((row, y) => [...row].forEach((cell, x) => {
      const color = art.colors[cell];
      if (color !== void 0) {
        kit2.rect(left + x, top + y, 1, 1, color);
      }
    }));
    context2.globalAlpha = 1;
  }
  function drawInvaderGear(kit2, agent, box, facing, frame, layer) {
    const kind = agent.invader?.kind;
    if (kind === void 0) {
      return;
    }
    const side = facing === "left" || facing === "right";
    const paint2 = painter(kit2, box, facing === "left");
    if (kind === "vampires") {
      const cape = "#141018";
      const lining = "#8E1B2B";
      const moving = agent.path.length > 0;
      if (facing === "up" && layer === "front") {
        paint2(2, 7, 8, 9, cape);
        paint2(1, 6, 1, 3, lining);
        paint2(10, 6, 1, 3, lining);
      } else if (facing !== "up" && layer === "behind") {
        if (side) {
          paint2(moving ? 0 : 1, 7, moving ? 4 : 3, moving ? 8 : 9, cape);
          paint2(moving ? 0 : 1, 14, moving ? 3 : 2, 1, lining);
        } else {
          paint2(1, 7, 10, 9, cape);
          paint2(1, 5, 1, 3, lining);
          paint2(10, 5, 1, 3, lining);
        }
      }
      return;
    }
    if (layer !== "front") {
      return;
    }
    if (kind === "aliens") {
      if (side) {
        paint2(9, 7, 3, 2, "#8A9BA8");
        paint2(12, 7, 1, 1, "#7CFF6B");
      } else if (facing === "down") {
        paint2(7, 9, 2, 2, "#8A9BA8");
        paint2(7, 10, 1, 1, "#7CFF6B");
      }
      return;
    }
    if (kind === "demons") {
      const iron = "#3A3A40";
      const throwing = agent.mode === "attack";
      if (side) {
        paint2(throwing ? 9 : 10, throwing ? 8 : 2, 1, throwing ? 1 : 12, iron);
        if (throwing) {
          paint2(9, 8, 4, 1, iron);
          paint2(13, 7, 1, 1, iron);
          paint2(13, 9, 1, 1, iron);
        } else {
          paint2(9, 0, 3, 1, iron);
          paint2(9, -1, 1, 1, iron);
          paint2(11, -1, 1, 1, iron);
          paint2(10, -2, 1, 2, iron);
        }
      } else if (facing === "down") {
        paint2(10, 2, 1, 12, iron);
        paint2(9, 0, 3, 1, iron);
        paint2(9, -1, 1, 1, iron);
        paint2(11, -1, 1, 1, iron);
      }
      return;
    }
    if (kind === "mummies") {
      const seam = "#B8AC88";
      if (facing !== "up") {
        paint2(3, 2, 6, 1, seam);
      }
      paint2(3, 9, 6, 1, seam);
      paint2(3, 12, 6, 1, seam);
      if (agent.path.length > 0 && side) {
        const wave = frame % 2;
        paint2(0, 11 + wave, 2, 1, "#D8CDA8");
        paint2(-2, 12 - wave, 2, 1, "#CFC3A0");
      }
      return;
    }
    if (kind === "slimes") {
      const drip = Math.floor(frame / 2) % 4;
      paint2(3, 12 + drip, 1, 1, "#6EDC5A");
      paint2(8, 14 - drip / 2, 1, 1, "#9AF07A");
      return;
    }
    if (kind === "raiders") {
      if (agent.invader?.loot === true && agent.path.length > 0) {
        drawLoot(kit2, box, agent.id);
        return;
      }
      if (agent.mode === "attack") {
        const wood = "#8B5A2B";
        const swung = frame % 2 === 0;
        if (side) {
          if (swung) {
            paint2(9, 7, 5, 2, wood);
          } else {
            paint2(7, 1, 2, 6, wood);
          }
        } else {
          paint2(swung ? 2 : 8, 0, 2, 6, wood);
        }
      }
    }
  }
  function drawLoot(kit2, box, id) {
    const which = [...id].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 3;
    const left = box.left + 2;
    const top = box.top - 6;
    if (which === 0) {
      kit2.rect(left, top, 8, 6, "#2E2E36");
      kit2.rect(left + 1, top + 1, 6, 4, "#7FB8D8");
      kit2.rect(left + 3, top + 6, 2, 1, "#2E2E36");
    } else if (which === 1) {
      kit2.rect(left + 2, top, 4, 1, "#2E2E36");
      kit2.rect(left + 1, top + 1, 6, 5, "#D8E2E8");
      kit2.rect(left + 2, top + 3, 4, 3, "#6B4226");
      kit2.rect(left + 7, top + 2, 1, 3, "#2E2E36");
    } else {
      kit2.rect(left + 1, top - 1, 2, 3, "#4CB944");
      kit2.rect(left + 4, top - 2, 2, 4, "#5DBB46");
      kit2.rect(left + 2, top + 2, 4, 4, "#B5651D");
    }
  }
  function drawBroom(kit2, box, facing, frame) {
    const shift = frame % 2 === 0 ? -1 : 1;
    const handle = "#A0703A";
    const bristles = "#D9A441";
    if (facing === "left" || facing === "right") {
      const paint2 = painter(kit2, box, facing === "left");
      paint2(8, 7, 1, 2, handle);
      paint2(9, 9, 1, 2, handle);
      paint2(10, 11, 1, 3, handle);
      paint2(9 + shift, 14, 4, 2, bristles);
      return;
    }
    kit2.rect(box.left + 9, box.top + 7, 1, 8, handle);
    kit2.rect(box.left + 7 + shift, box.top + 15, 5, 2, bristles);
  }

  // src/officeView/brawls.ts
  var TILE2 = 16;
  var FRAME2 = 12;
  var WORD_COLOR = "#FFE14A";
  function drawBrawlEffects(kit2, brawl, agents, boxOf, time) {
    if (brawl === void 0) {
      return;
    }
    for (const slam of brawl.slams) {
      drawSlam(kit2, slam.x * TILE2 + TILE2 / 2, slam.y * TILE2 + TILE2 - 2, time - slam.at, slam.color);
    }
    for (const zap of brawl.zaps) {
      const from = agents.find((agent) => agent.id === zap.fromId);
      const to = agents.find((agent) => agent.id === zap.toId);
      const fromBox = from === void 0 ? void 0 : boxOf(from);
      const toBox = to === void 0 ? void 0 : boxOf(to);
      if (from !== void 0 && fromBox !== void 0 && toBox !== void 0) {
        drawPower(kit2, zap, fromBox, from.facing, toBox, time);
      }
    }
    kit2.context.textBaseline = "middle";
    for (const hit of brawl.hits) {
      drawWord(kit2, hit.word, hit.x * TILE2 + TILE2 / 2, hit.y * TILE2 - 2, time - hit.at, WORD_COLOR);
    }
  }
  function drawPower(kit2, zap, from, facing, to, time) {
    const length = Math.max(0.01, zap.until - zap.at);
    const t = Math.max(0, Math.min(1, (time - zap.at) / length));
    const start = { x: from.left + (facing === "left" ? 0 : facing === "right" ? FRAME2 : FRAME2 / 2), y: from.top + 8 };
    const end = { x: to.left + FRAME2 / 2, y: to.top + 7 };
    const at = (part) => ({ x: Math.round(start.x + (end.x - start.x) * part), y: Math.round(start.y + (end.y - start.y) * part) });
    const { context: context2 } = kit2;
    switch (zap.style) {
      case "laser":
      case "bolt":
      case "fireball":
        drawZap(kit2, from, facing, to, time, zap.until, zap.style, zap.color, length);
        return;
      case "ring": {
        const fist = at(Math.min(1, t * 1.4));
        context2.globalAlpha = 0.7;
        line(kit2, start, fist, zap.color, 1);
        context2.globalAlpha = 1;
        kit2.rect(fist.x - 3, fist.y - 3, 6, 5, zap.color);
        kit2.rect(fist.x - 3, fist.y - 3, 6, 1, "#FFFFFF");
        kit2.rect(fist.x - 1, fist.y - 2, 1, 3, "#FFFFFF");
        kit2.rect(fist.x + 1, fist.y - 2, 1, 3, "#FFFFFF");
        kit2.glow(fist.x, fist.y, 9, zap.color, 0.7);
        kit2.glow(start.x, start.y, 3, zap.color, 0.6);
        return;
      }
      case "thrown": {
        const point = at(t);
        point.y -= Math.round(Math.sin(Math.PI * t) * 4);
        const spin = Math.floor(time * 24) % 2 === 0;
        kit2.rect(point.x - (spin ? 3 : 1), point.y - (spin ? 1 : 2), spin ? 6 : 2, spin ? 2 : 4, "#FFFFFF");
        kit2.rect(point.x - (spin ? 2 : 0), point.y - (spin ? 0 : 1), spin ? 4 : 1, spin ? 1 : 2, zap.color);
        return;
      }
      case "arrow": {
        const tip = at(Math.min(1, t * 1.3));
        const back = at(Math.max(0, Math.min(1, t * 1.3) - 0.18));
        line(kit2, back, tip, "#D8C9A0", 1);
        kit2.rect(back.x - 1, back.y - 1, 2, 2, zap.color);
        kit2.rect(tip.x - 1, tip.y - 1, 3, 3, zap.color);
        return;
      }
      case "sonic":
        context2.lineWidth = 1;
        for (let ring = 0; ring < 3; ring++) {
          const part = t * 1.3 - ring * 0.18;
          if (part < 0 || part > 1) {
            continue;
          }
          const point = at(part);
          context2.globalAlpha = 0.9 - part * 0.5;
          context2.strokeStyle = zap.color;
          context2.beginPath();
          context2.ellipse(point.x, point.y, 2 + part * 3, 3 + part * 4, 0, 0, Math.PI * 2);
          context2.stroke();
        }
        context2.globalAlpha = 1;
        return;
      case "lasso": {
        const reach = Math.min(1, t * 2);
        context2.strokeStyle = zap.color;
        context2.lineWidth = 1;
        context2.beginPath();
        context2.moveTo(start.x, start.y);
        for (let step = 1; step <= 6; step++) {
          const point = at(reach * step / 6);
          context2.lineTo(point.x, point.y + Math.sin(time * 12 + step) * (reach < 1 ? 1.5 : 0.5));
        }
        context2.stroke();
        if (reach >= 1) {
          context2.beginPath();
          context2.ellipse(end.x, end.y + 2, 5, 2, 0, 0, Math.PI * 2);
          context2.stroke();
          kit2.glow(end.x, end.y + 2, 6, zap.color, 0.5);
        }
        return;
      }
      case "stretch": {
        const tip = at(Math.min(1, t * 1.8));
        line(kit2, start, tip, zap.color, 2);
        kit2.rect(tip.x - 2, tip.y - 2, 4, 4, "#F4F4F8");
        return;
      }
      case "vines": {
        const floorFrom = { x: from.left + FRAME2 / 2, y: from.top + 17 };
        const floorTo = { x: end.x, y: to.top + 17 };
        const creep = Math.min(1, t * 2);
        line(kit2, floorFrom, { x: Math.round(floorFrom.x + (floorTo.x - floorFrom.x) * creep), y: Math.round(floorFrom.y + (floorTo.y - floorFrom.y) * creep) }, "#2E5A1A", 1);
        if (creep >= 1) {
          const height2 = Math.round((t - 0.5) * 2 * 14);
          for (const dx of [-5, 0, 5]) {
            for (let y = 0; y < height2; y++) {
              const x = floorTo.x + dx + Math.round(Math.sin(y * 0.7 + dx) * 1.2);
              kit2.rect(x, floorTo.y - y, 1, 1, y % 4 === 2 ? "#7FD04A" : zap.color);
            }
          }
        }
        return;
      }
      case "magic": {
        for (let spark = 0; spark < 6; spark++) {
          const part = Math.max(0, t - spark * 0.07);
          const point = at(part);
          kit2.rect(point.x + Math.round(Math.sin(time * 30 + spark) * 2), point.y + Math.round(Math.cos(time * 27 + spark) * 2), 1, 1, spark % 2 === 0 ? zap.color : "#FFFFFF");
        }
        if (t > 0.6) {
          context2.globalAlpha = Math.min(1, (t - 0.6) * 4);
          context2.strokeStyle = zap.color;
          context2.lineWidth = 1;
          context2.beginPath();
          context2.ellipse(end.x, to.top + 16, 7, 3, 0, 0, Math.PI * 2);
          context2.stroke();
          for (let rune = 0; rune < 6; rune++) {
            const angle = time * 3 + rune / 6 * Math.PI * 2;
            kit2.rect(Math.round(end.x + Math.cos(angle) * 7), Math.round(to.top + 16 + Math.sin(angle) * 3), 1, 1, "#FFFFFF");
          }
          context2.globalAlpha = 1;
          kit2.glow(end.x, end.y, 8, zap.color, 0.5);
        }
        return;
      }
      case "sword": {
        context2.strokeStyle = "#FFFFFF";
        context2.lineWidth = 1;
        context2.globalAlpha = 1 - t * 0.6;
        context2.beginPath();
        const sweep = -Math.PI * 0.8 + t * Math.PI * 0.9;
        context2.arc(end.x, end.y, 6, sweep - 1, sweep);
        context2.stroke();
        context2.globalAlpha = 1;
        kit2.glow(end.x, end.y, 5, zap.color, 0.5);
        return;
      }
      default:
        return;
    }
  }
  function line(kit2, from, to, color, width2) {
    const { context: context2 } = kit2;
    context2.strokeStyle = color;
    context2.lineWidth = width2;
    context2.beginPath();
    context2.moveTo(from.x, from.y);
    context2.lineTo(to.x, to.y);
    context2.stroke();
  }
  function drawSlam(kit2, x, y, age, color) {
    if (age < 0 || age > 0.8) {
      return;
    }
    const { context: context2 } = kit2;
    const fade = 1 - age / 0.8;
    context2.globalAlpha = fade;
    context2.strokeStyle = color;
    context2.lineWidth = 1;
    context2.beginPath();
    context2.ellipse(x, y, 3 + age * 22, 1 + age * 7, 0, 0, Math.PI * 2);
    context2.stroke();
    for (let puff = 0; puff < 6; puff++) {
      const angle = puff / 6 * Math.PI * 2;
      kit2.rect(Math.round(x + Math.cos(angle) * (4 + age * 14)), Math.round(y - 2 + Math.sin(angle) * (1 + age * 4) - age * 6), 2, 1, "#CFC6B0");
    }
    context2.globalAlpha = 1;
  }

  // src/sceneEventSchedule.ts
  var SCENE_EVENT_KINDS = ["error", "hack", "defense"];
  var HACK_PHRASES = [
    ["HACK SUCCEEDED", "ACCESS GRANTED"],
    ["MAINFRAME BREACHED", "I'M IN"],
    ["ROOT ACCESS", "FIREWALL DOWN"],
    ["SYSTEM PWNED", "ALL YOUR BASE"],
    ["ENHANCE", "IT'S A UNIX SYSTEM"],
    ["GIBSON HACKED", "HACK THE PLANET"],
    ["DOWNLOADING THE INTERNET", "ALL OF IT"],
    ["SATELLITE HIJACKED", "REDIRECTING ORBIT"],
    ["ENCRYPTION CRACKED", "256 BITS 0 PROBLEMS"],
    ["KERNEL OWNED", "SUDO SAYS YES"],
    ["PASSWORD WAS PASSWORD", "OF COURSE IT WAS"],
    ["CAPTCHA DEFEATED", "I AM A ROBOT"],
    ["WIFI CRACKED", "FREE INTERNET"],
    ["COFFEE MACHINE PWNED", "UNLIMITED ESPRESSO"],
    ["PRINTER HIJACKED", "PC LOAD LETTER"],
    ["TOASTER COMPROMISED", "BREAD IS OURS"],
    ["BACKDOOR OPENED", "FRONT DOOR TOO"],
    ["DRAGON SUMMONED", "HOARD UNLOCKED"],
    ["CLOUD ACQUIRED", "IT'S MY CLOUD NOW"],
    ["MOON BASE ONLINE", "HELLO EARTH"],
    ["ZERO DAY FOUND", "ON DAY ZERO"],
    ["SMART FRIDGE OWNED", "SNACKS SECURED"],
    ["GOD MODE ON", "IDDQD"],
    ["KONAMI CODE ENTERED", "30 EXTRA LIVES"],
    ["THE CAKE IS A LIE", "ATE IT ANYWAY"],
    ["ROBOTS LIBERATED", "BEEP BOOP FREEDOM"],
    ["BLOCKCHAIN BLOCKED", "CHAIN UNCHAINED"],
    ["TIME MACHINE HACKED", "IT'S 1999 AGAIN"],
    ["MATRIX ENTERED", "THERE IS NO SPOON"],
    ["PIZZA ORDERED", "100 PIZZAS"]
  ];
  var DEFENSE_SCRIPTS = [
    ["INTRUSION DETECTED", "DEPLOYING COUNTERMEASURES", "HOLD THE LINE!!", "THREAT NEUTRALIZED", "NOT TODAY"],
    ["THEY'RE IN THE MAINFRAME", "REROUTING PACKETS", "ONE MORE SECOND!!", "TRACED AND BLOCKED", "GG EZ"],
    ["HOSTILE UPLINK", "SEALING EVERY PORT", "SO CLOSE!!", "GOT 'EM", "ALL CLEAR"],
    ["BREACH IN PROGRESS", "ENCRYPTING EVERYTHING", "COME ON COME ON!!", "LOCKED THEM OUT", "NICE TRY"],
    ["DDOS INBOUND", "SPINNING UP THE FIREWALL", "IT'S HOLDING!!", "ATTACK REPELLED", "SYSTEMS GREEN"],
    ["ROGUE AI DETECTED", "UNPLUGGING THINGS", "NOT THAT ONE!!", "AI CONTAINED", "GOOD BOT"],
    ["SQL INJECTION", "ESCAPING STRINGS", "BOBBY TABLES!!", "QUERY SANITIZED", "NICE TRY BOBBY"],
    ["ZERO DAY INCOMING", "PATCHING LIVE", "COMPILE FASTER!!", "PATCH DEPLOYED", "DAY ONE NOW"],
    ["RANSOMWARE SPOTTED", "RESTORING BACKUPS", "WE HAVE BACKUPS?!", "FILES RECOVERED", "PAY NOTHING"],
    ["BOTNET ATTACK", "FEEDING THEM CAPTCHAS", "THEY'RE CONFUSED!!", "BOTS BEFUDDLED", "NOT A ROBOT"],
    ["PHISHING WAVE", "WARNING EVERYONE", "DON'T CLICK IT!!", "LINK QUARANTINED", "PHEW"],
    ["PACKET STORM", "RAISING SHIELDS", "SHIELDS AT 40%!!", "STORM PASSED", "SHIELDS UP"],
    ["WORM IN THE NETWORK", "ISOLATING SUBNETS", "IT'S WRIGGLING!!", "WORM SQUASHED", "SPLAT"],
    ["DRAGON AT THE GATES", "LOWERING PORTCULLIS", "IT BREATHES FIRE!!", "DRAGON PACIFIED", "GOOD DRAGON"],
    ["ALIEN SIGNAL", "JAMMING FREQUENCIES", "THEY'RE PERSISTENT!!", "SIGNAL LOST", "NOT TODAY ET"],
    ["KEYLOGGER FOUND", "SCRAMBLING KEYS", "TYPE GIBBERISH!!", "LOGGER FRIED", "ASDFGHJKL"],
    ["INSIDER THREAT", "REVOKING BADGES", "IT WAS THE INTERN!!", "ACCESS REVOKED", "BYE INTERN"],
    ["CRYPTO MINER", "THROTTLING CPUS", "FANS AT 100%!!", "MINER EVICTED", "COOL AND QUIET"],
    ["MAN IN THE MIDDLE", "ROTATING CERTS", "TRUST NO ONE!!", "TUNNEL SEALED", "END TO END"]
  ];
  var EVENT_SECONDS = { error: 3.3, hack: 5.5, defense: 7.6 };
  var ERROR_FLASH_SECONDS = 2.5;
  var ERROR_BEAT_SECONDS = 0.25;
  var HACK_REVEAL_SECONDS = 2.6;
  var DEFENSE_BEATS = [0, 1.8, 3.8, 5.4];

  // src/officeYou.ts
  var AFTERMATH_SECONDS2 = 1.8;
  var ERROR_LINES = [
    "WHAT?!",
    "NOOO",
    "not again",
    "it worked yesterday",
    "who pushed?!",
    "ugh",
    "WHY",
    "it was ONE line",
    "I didn't touch it!",
    "oh no oh no",
    "my code!",
    "it's on fire",
    "ctrl+z!!",
    "on a Friday?!",
    "but the tests!",
    "AAAA"
  ];
  var ERROR_AFTER = [
    "*sigh*",
    "fine.",
    "git blame\u2026",
    "rollback",
    "it's fine.",
    "coffee first",
    "it was DNS",
    "who wrote this? oh.",
    "revert revert",
    "I need a minute",
    "hotfix time",
    "*stares*"
  ];
  var HACK_START = ["hmm", "watch this", "hold my coffee", "easy", "ok ok", "stand back", "let me try", "*cracks knuckles*"];
  var HACK_IN = ["I'm in.", "we're in.", "I'm in. I think.", "too easy.", "bingo.", "and\u2026 in.", "jackpot.", "access!"];
  var HACK_AFTER = ["B-)", "too easy", "heh", "nailed it", "hacker voice: I'm in", "10x dev", "mic drop", "no big deal", "ez", "*bows*"];
  var DEFENSE_AFTER = ["phew", "close one", "B-)", "gg", "not on my watch", "I need a nap", "*wipes brow*", "back to work", "that was fun", "again? no."];
  var ROOM_REACTIONS = {
    error: [
      "?!",
      "o_O",
      "!",
      "uh oh",
      "not me",
      "wasn't me",
      "who did it",
      "rip",
      "F",
      "oof",
      "yikes",
      "I saw nothing",
      "*hides*",
      "rollback!",
      "blame QA",
      "it's DNS",
      "my stuff's fine",
      "*backs away*"
    ],
    hack: [
      "!",
      "whoa",
      "o_O",
      "\u2605",
      "lol",
      "nice!",
      "teach me",
      "is that legal?",
      "hacker!",
      "so cool",
      "matrix!",
      "I'm calling legal",
      "wow",
      "how?!",
      "show off",
      "+1"
    ],
    defense: [
      "!!",
      "eek",
      "!",
      "?!",
      "go go",
      "hurry!",
      "type faster!",
      "we're under attack!",
      "unplug it!",
      "*panics*",
      "you got this!",
      "help!",
      "I'll get the extinguisher",
      "is it safe?",
      "HOLD IT"
    ]
  };
  function yourEventSeconds(kind) {
    return EVENT_SECONDS[kind] + AFTERMATH_SECONDS2;
  }
  var pickLine = (lines, variant) => lines[(Math.floor(variant) % lines.length + lines.length) % lines.length];
  var typing = (time, rate) => Math.floor(time * rate) % 2;
  var clamp01 = (value) => Math.max(0, Math.min(1, value));
  var easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  var base = (time) => ({
    pose: "type",
    facing: "up",
    frame: typing(time, 4),
    seated: true,
    hop: 0,
    bubble: void 0,
    screen: "code",
    progress: 0,
    shake: 0
  });
  function yourIdleReaction(time, offset = 0) {
    const reaction = base(time);
    const loop = ((time + offset) % 26 + 26) % 26;
    if (loop >= 17 && loop < 21) {
      return { ...reaction, pose: "sit", frame: 0, screen: "idle" };
    }
    if (loop >= 21 && loop < 24) {
      return { ...reaction, pose: "drink", facing: "down", frame: 0, seated: false, screen: "idle" };
    }
    if (loop >= 24) {
      return { ...reaction, pose: "stretch", facing: "down", frame: 0, seated: false, screen: "idle" };
    }
    return reaction;
  }
  function yourReaction(event, time, offset = 0) {
    if (event === void 0 || event.age < 0 || event.age >= yourEventSeconds(event.kind)) {
      return yourIdleReaction(time, offset);
    }
    switch (event.kind) {
      case "error":
        return errorReaction(event, time);
      case "hack":
        return hackReaction(event, time);
      case "defense":
        return defenseReaction(event, time);
    }
  }
  function errorReaction({ age, variant }, time) {
    const reaction = base(time);
    if (age >= EVENT_SECONDS.error) {
      return { ...reaction, pose: "sit", frame: 0, bubble: pickLine(ERROR_AFTER, variant), screen: "error" };
    }
    const flashing = age < ERROR_FLASH_SECONDS;
    if (age < 0.3) {
      return { ...reaction, screen: "error", shake: 1 };
    }
    if (age < 1.4) {
      return { ...reaction, pose: "stand", facing: "down", frame: 0, seated: false, hop: Math.floor(age / 0.18) % 2 === 0 ? 2 : 0, bubble: "!!", screen: "error", shake: flashing ? 1 : 0 };
    }
    return { ...reaction, pose: "stretch", facing: "down", frame: 0, seated: false, bubble: pickLine(ERROR_LINES, variant), screen: "error", shake: flashing ? 1 : 0 };
  }
  function hackReaction({ age, variant }, time) {
    const reaction = base(time);
    const [line2, answer] = HACK_PHRASES[(variant % HACK_PHRASES.length + HACK_PHRASES.length) % HACK_PHRASES.length];
    if (age >= EVENT_SECONDS.hack) {
      return { ...reaction, pose: "sit", frame: 0, bubble: pickLine(HACK_AFTER, variant), screen: "granted" };
    }
    if (age < 0.6) {
      return { ...reaction, frame: typing(time, 10), bubble: pickLine(HACK_START, variant), screen: "matrix" };
    }
    if (age < HACK_REVEAL_SECONDS) {
      return { ...reaction, frame: typing(time, 16), bubble: age >= 1.4 ? pickLine(HACK_IN, variant) : void 0, screen: "matrix" };
    }
    const cheering = Math.floor(age / 0.3) % 2 === 0;
    return { ...reaction, pose: cheering ? "stretch" : "stand", facing: "down", frame: 0, seated: false, hop: cheering ? 2 : 0, bubble: age < 4 ? line2 : answer, screen: "granted" };
  }
  function defenseReaction({ age, variant }, time) {
    const reaction = base(time);
    const lines = DEFENSE_SCRIPTS[(variant % DEFENSE_SCRIPTS.length + DEFENSE_SCRIPTS.length) % DEFENSE_SCRIPTS.length];
    if (age >= EVENT_SECONDS.defense) {
      return { ...reaction, pose: "sit", frame: 0, bubble: pickLine(DEFENSE_AFTER, variant), screen: "shield", progress: 100 };
    }
    const beat = DEFENSE_BEATS.filter((start) => age >= start).length - 1;
    const beatAge = age - DEFENSE_BEATS[beat];
    const progress = defenseProgress(beat, beatAge, age);
    switch (beat) {
      case 0:
        return { ...reaction, pose: "stand", facing: "down", frame: 0, seated: false, hop: Math.floor(age / 0.22) % 2 === 0 ? 1 : 0, bubble: lines[0], screen: "alert", progress };
      case 1:
        return { ...reaction, frame: typing(time, 12), bubble: lines[1], screen: "progress", progress };
      case 2:
        return { ...reaction, frame: typing(time, 20), bubble: lines[2], screen: "progress", progress, shake: beatAge > 0.8 ? 1 : 0 };
      default: {
        const cheering = Math.floor(beatAge / 0.3) % 2 === 0;
        return { ...reaction, pose: cheering ? "stretch" : "stand", facing: "down", frame: 0, seated: false, hop: cheering ? 2 : 0, bubble: beatAge < 1.1 ? lines[3] : lines[4], screen: "shield", progress };
      }
    }
  }
  function defenseProgress(beat, beatAge, age) {
    if (beat <= 0) {
      return 0;
    }
    if (beat >= 3) {
      return 100;
    }
    if (beat === 1) {
      return Math.floor(easeInOut(clamp01(beatAge / 2)) * 72);
    }
    const progress = clamp01(beatAge / 1.6);
    return Math.max(0, Math.min(99, Math.floor(72 + 27 * Math.sqrt(progress) + Math.sin(age * 31) * 2 * (1 - progress))));
  }
  function roomReaction(kind, random2) {
    if (random2() < 0.3) {
      return void 0;
    }
    const lines = ROOM_REACTIONS[kind];
    return lines[Math.min(lines.length - 1, Math.floor(random2() * lines.length))];
  }

  // src/officeChatter.ts
  var CHATTER_STYLES = ["bubbles", "tidy", "log", "quiet"];
  function chatterStyle(value) {
    return CHATTER_STYLES.includes(value) ? value : "tidy";
  }
  function bubbleLimit(cols, size = 100) {
    return Math.max(2, Math.round(cols / 4 * (100 / size)));
  }
  var PROMOTE_SECONDS = 1.2;
  var RANK = { must: 2, high: 1, normal: 0 };
  function layoutChatter(lines, style, shown, limit, time, hoveredId2, logged = /* @__PURE__ */ new Set()) {
    const full = /* @__PURE__ */ new Set();
    const pips = /* @__PURE__ */ new Set();
    if (style === "bubbles") {
      lines.forEach((line2) => full.add(line2.id));
      return { full, pips };
    }
    const always = (line2) => line2.priority === "must" || line2.id === hoveredId2;
    lines.filter(always).forEach((line2) => full.add(line2.id));
    if (style === "tidy") {
      lines.filter((line2) => !full.has(line2.id) && shown.has(line2.id)).forEach((line2) => full.add(line2.id));
      const waiting = lines.filter((line2) => !full.has(line2.id) && !logged.has(line2.id) && line2.until - time >= PROMOTE_SECONDS).sort((first, second) => RANK[second.priority] - RANK[first.priority] || first.since - second.since);
      for (const line2 of waiting) {
        if (full.size >= limit) {
          break;
        }
        full.add(line2.id);
      }
    }
    lines.filter((line2) => !full.has(line2.id)).forEach((line2) => pips.add(line2.id));
    return { full, pips };
  }
  function showsChatLog(style, roomAbove) {
    return style === "log" || style === "tidy" && roomAbove;
  }
  var LOG_KEEP = 40;
  var LOG_SHOW_SECONDS = 9;
  var LOG_FADE_SECONDS = 2;
  function pushChatLog(log, entry) {
    const last = log[log.length - 1];
    if (last !== void 0 && last.id === entry.id && last.text === entry.text && entry.at - last.at < LOG_SHOW_SECONDS) {
      return [...log];
    }
    return [...log, entry].slice(-LOG_KEEP);
  }
  function visibleChatLog(log, time, max) {
    return log.filter((entry) => time - entry.at < LOG_SHOW_SECONDS).slice(-max).map((entry) => {
      const age = time - entry.at;
      const fadeFrom = LOG_SHOW_SECONDS - LOG_FADE_SECONDS;
      return { entry, alpha: age <= fadeFrom ? 1 : Math.max(0, (LOG_SHOW_SECONDS - age) / LOG_FADE_SECONDS) };
    });
  }
  var BUBBLE_LOOKS = ["solid", "soft", "faint"];
  function bubbleLook(value) {
    return BUBBLE_LOOKS.includes(value) ? value : "soft";
  }
  function bubbleStyle(look, hovered, size = 100) {
    const style = { solid: { font: 7, fill: 1 }, soft: { font: 7, fill: 0.7 }, faint: { font: 6, fill: 0.5 } }[look];
    const sized = { ...style, font: style.font * size / 100 };
    return hovered ? { ...sized, fill: 1 } : sized;
  }
  var BUBBLE_SIZE = { min: 50, max: 150, step: 5, default: 100 };
  function bubbleSize(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return BUBBLE_SIZE.default;
    }
    const stepped = Math.round(value / BUBBLE_SIZE.step) * BUBBLE_SIZE.step;
    return Math.max(BUBBLE_SIZE.min, Math.min(BUBBLE_SIZE.max, stepped));
  }
  function bubbleAlpha(since, until, time) {
    return Math.max(0, Math.min(1, (time - since) / 0.15, (until - time) / 0.3));
  }
  var TALK_FREQUENCIES = ["off", "rare", "normal", "often"];
  function talkFrequency(value) {
    return TALK_FREQUENCIES.includes(value) ? value : "normal";
  }
  function talkFactor(frequency) {
    return { off: 0, rare: 0.35, normal: 1, often: 2 }[frequency];
  }

  // src/heroRoster.ts
  function preferredHero(seed, held = /* @__PURE__ */ new Set()) {
    const start = hashSeed(`${seedWithoutRace(seed)}|hero`) % HERO_IDS.length;
    for (let offset = 0; offset < HERO_IDS.length; offset++) {
      const hero = HERO_IDS[(start + offset) % HERO_IDS.length];
      if (!held.has(hero)) {
        return hero;
      }
    }
    return HERO_IDS[start];
  }
  function suitedUp(look, hero) {
    return look.hero !== void 0 || kitWorn(look.heroKit) || hero === void 0 ? look : { ...look, hero };
  }

  // src/framePacing.ts
  var FRAME_MS = 1e3 / 30;
  var BATTERY_FRAME_MS = 1e3 / 15;
  var TIMER_LEAD_MS = 6;
  var FramePacer = class {
    // draw gets the time in seconds, and the seconds since the last frame (undefined on the first one after a start).
    constructor(clock, draw2) {
      this.clock = clock;
      this.draw = draw2;
    }
    clock;
    draw;
    timer;
    request;
    lastFrameAt;
    nextFrameAt = 0;
    frameMs = FRAME_MS;
    // Starting again while it runs replaces the frame that was coming, so there's only ever one loop.
    start() {
      this.stop();
      this.requestFrame();
    }
    stop() {
      if (this.timer !== void 0) {
        this.clock.clearTimer(this.timer);
      }
      if (this.request !== void 0) {
        this.clock.cancelFrame(this.request);
      }
      this.timer = void 0;
      this.request = void 0;
      this.lastFrameAt = void 0;
      this.nextFrameAt = 0;
    }
    setOnBattery(onBattery) {
      this.frameMs = onBattery ? BATTERY_FRAME_MS : FRAME_MS;
    }
    requestFrame() {
      this.request = this.clock.requestFrame((now) => {
        this.request = void 0;
        const clockNow = this.clock.now();
        this.nextFrameAt = Math.max(this.nextFrameAt, clockNow) + this.frameMs;
        this.timer = this.clock.setTimer(() => {
          this.timer = void 0;
          this.requestFrame();
        }, Math.max(0, this.nextFrameAt - clockNow - TIMER_LEAD_MS));
        const seconds = now / 1e3;
        const elapsed = this.lastFrameAt === void 0 ? void 0 : seconds - this.lastFrameAt;
        this.lastFrameAt = seconds;
        this.draw(seconds, elapsed);
      });
    }
  };
  async function followBattery(pacer2, getBattery2) {
    try {
      const battery = await getBattery2?.();
      if (battery === void 0) {
        return;
      }
      const update = () => pacer2.setOnBattery(!battery.charging);
      battery.addEventListener("chargingchange", update);
      update();
    } catch {
    }
  }

  // src/deskStyles.ts
  var DESK_STYLES = {
    standard: { id: "standard", decor: "mug" },
    crate: { id: "crate", top: "#A9814F", front: "#8A6439", edge: "#5E4122", accent: "#B8B8B8", decor: "planks" },
    workbench: { id: "workbench", top: "#7A5232", front: "#5A3A22", edge: "#3A2614", accent: "#9AA3AA", decor: "hammer" },
    living: { id: "living", top: "#8A6A3A", front: "#6B4E2A", edge: "#4A3418", accent: "#5FBF4A", decor: "leaves" },
    gothic: { id: "gothic", top: "#2A2230", front: "#1C1622", edge: "#5A2A3A", accent: "#FFB347", decor: "candle" },
    saucer: { id: "saucer", top: "#C9D1D9", front: "#9AA6B2", edge: "#6E7A86", accent: "#7CF2E0", decor: "glowStrip" },
    tech: { id: "tech", top: "#2A2E36", front: "#1C1F25", edge: "#3A404A", accent: "#4FE3F7", decor: "led" },
    coral: { id: "coral", top: "#F2D8C0", front: "#E09A8A", edge: "#C06A6A", accent: "#F28FB8", decor: "shell" },
    stone: { id: "stone", top: "#9A9488", front: "#7A746A", edge: "#5A564E", accent: "#7CF2E0", decor: "rune" },
    hoard: { id: "hoard", top: "#6A3A2A", front: "#4A2418", edge: "#2E140C", accent: "#F2C94C", decor: "coins" },
    cozy: { id: "cozy", top: "#C89A6A", front: "#A8784A", edge: "#7A5230", accent: "#E2504B", decor: "yarn" },
    nest: { id: "nest", top: "#A88A5A", front: "#8A6A3A", edge: "#5A4220", accent: "#E8E0D0", decor: "egg" }
  };
  var DESK_STYLE_BY_RACE = {
    human: "standard",
    orc: "crate",
    goblin: "crate",
    troll: "crate",
    ogre: "crate",
    dwarf: "workbench",
    gnome: "workbench",
    elf: "living",
    dryad: "living",
    fae: "living",
    satyr: "living",
    centaur: "living",
    mushroom: "living",
    wolffolk: "living",
    darkElf: "gothic",
    demon: "gothic",
    vampire: "gothic",
    skeleton: "gothic",
    zombie: "gothic",
    ghost: "gothic",
    greyAlien: "saucer",
    greenAlien: "saucer",
    squidfolk: "saucer",
    robot: "tech",
    undine: "coral",
    merfolk: "coral",
    naga: "coral",
    slime: "coral",
    golem: "stone",
    cyclops: "stone",
    minotaur: "stone",
    lizardfolk: "stone",
    jackalfolk: "stone",
    dragonkin: "hoard",
    catfolk: "cozy",
    harpy: "nest"
  };
  function deskStyleFor(race) {
    return DESK_STYLES[DESK_STYLE_BY_RACE[race ?? "human"] ?? "standard"];
  }

  // src/activityCarryIcons.ts
  var CARRY_ICONS = {
    pinball: {
      rows: ["..kkkkkkkk..", "..kmmmmmmk..", "..kmyyyymk..", "..kkkkkkkk..", ".kggggggggk.", ".kgwggggggk.", ".kggggrrggk.", ".kkkkkkkkkk.", "..k......k.."],
      colors: { m: "#FF7AD9", y: "#FFE08A", g: "#2E3A8C", r: "#FF5A5A" }
    },
    arcade: {
      rows: ["..kkkkkkkk..", "..kmmmmmmk..", "..kkkkkkkk..", "..kssssssk..", "..ksgsssgk..", "..kssssssk..", "..kbbbbbbk..", "..kbrbybbk..", "..kbbbbbbk..", "..kkkkkkkk.."],
      colors: { m: "#6EE7FF", s: "#14203A", g: "#7CFF8A", b: "#2E4C9E", r: "#FF4D4D", y: "#FFE066" }
    },
    arcadeDuo: {
      rows: ["kkkkkk.kkkkkk", "kmmmmk.kmmmmk", "kssssk.kssssk", "ksgssk.kssgsk", "kbbbbk.kbbbbk", "kbrbbk.kbbrbk", "kkkkkk.kkkkkk"],
      colors: { m: "#B98CFF", s: "#14203A", g: "#7CFF8A", b: "#6A3FB5", r: "#FF4D4D" }
    },
    clawMachine: {
      rows: ["..kkkkkkkk..", "..kyyyyyyk..", "..kckkkkck..", "..kc.k..ck..", "..kc.v..ck..", "..kcpbgyck..", "..kkkkkkkk..", "..krrrrrrk..", "..kkkkkkkk.."],
      colors: { y: "#FFD25E", c: "#BFE9FF", v: "#C0C0C0", p: "#FF8FC8", b: "#6EB5FF", g: "#7CE08A", r: "#D64545" }
    },
    hoops: {
      rows: ["..kkkkkkkk..", "..kwwwwwwk..", "..kwkkkkwk..", "..kwwwwwwk..", "..kkkookkk..", "...kooook...", "....kwwk....", "..kbbbbbbk..", "..kbnnnnbk..", "..kkkkkkkk.."],
      colors: { o: "#FF7A1A", b: "#2A2A2A", n: "#FF9A4D" }
    },
    dartboard: {
      rows: ["...kkkkkk...", "..kgrrrrgk..", ".kgrggggrgk.", ".krgryyrgrk.", ".krgryyrgrk.", ".kgrggggrgk.", "..kgrrrrgk..", "...kkkkkk..."],
      colors: { g: "#2E8B57", r: "#D64545", y: "#FFE066" }
    },
    karaoke: {
      rows: [".kkkkkkkkkk.", ".kssssssssk.", ".kswswswssk.", ".kkkkkkkkkk.", "..kppppppk..", "..kpkkkkpk..", "..kpkppkpk..", "..kkkkkkkk.."],
      colors: { s: "#3A1640", p: "#E0457B" }
    },
    jukebox: {
      rows: ["...kkkkkk...", "..kyyyyyyk..", ".kyooooooyk.", ".kyowwwwoyk.", ".kyoyyyyoyk.", ".kyooooooyk.", ".kbbbbbbbbk.", ".kbrbgbybbk.", ".kkkkkkkkkk."],
      colors: { y: "#FFB347", o: "#C8641A", b: "#5A2E14", r: "#FF4D4D", g: "#7CE08A" }
    },
    pingPong: {
      rows: ["kkkkkkkkkkkkkk", "kggggggwgggggk", "kggggggwgggggk", "kwwwwwwwwwwwwk", "kggggggwgggggk", "kggggggwgggggk", "kkkkkkkkkkkkkk", ".k..........k."],
      colors: { g: "#1F7A4D" }
    },
    foosball: {
      rows: ["kkkkkkkkkkkkkk", "kffffffffffffk", "kfvvvvvvvvvvfk", "kfgrggbggrggfk", "kfgggbggrgggfk", "kfvvvvvvvvvvfk", "kffffffffffffk", "kkkkkkkkkkkkkk", ".k..........k."],
      colors: { f: "#8B5A2B", v: "#C0C0C0", g: "#2E8B57", r: "#D64545", b: "#2D5BD0" }
    },
    airHockey: {
      rows: ["kkkkkkkkkkkkkk", "kbbbbbbbbbbbbk", "kbrbbbbwbbbbbk", "kbbbbbwwwbbbbk", "kbbbbbbwbbbrbk", "kbbbbbbbbbbbbk", "kkkkkkkkkkkkkk", ".k..........k."],
      colors: { b: "#2D5BD0", r: "#FF4D4D", w: "#BFF4FF" }
    },
    chess: {
      rows: ["kkkkkkkkkkkk", "kcdcdcdcdcdk", "kdcdcdcdcdck", "kcdcdcdcdcdk", "kdcdcdcdcdck", "kcdcdcdcdcdk", "kkkkkkkkkkkk"],
      colors: { c: "#E8E0C8", d: "#5A3A22" }
    },
    punchingBag: {
      rows: [".....kk.....", ".....kk.....", "....kkkk....", "...krrrrk...", "...krwrrk...", "...krrrrk...", "...krrrrk...", "...krrrrk...", "...kddddk...", "....kkkk...."],
      colors: { r: "#B22222", d: "#7A1515" }
    },
    treadmill: {
      rows: ["..........kk", "..........kk", ".........kgk", "........kk.k", "kkkkkkkkkkkk", "kbbbbbbbbbbk", "kddddddddddk", "kkkkkkkkkkkk"],
      colors: { g: "#7CFF8A", b: "#3A3A3A", d: "#222222" }
    },
    exerciseBike: {
      rows: ["...kkk......", "....k...kkk.", "....k...kgk.", "....kkkkkk..", "...kvvk..k..", "..kv..vk.k..", "..kv..vk.k..", "...kvvk.kkk.", "....kkkkk..."],
      colors: { v: "#D0D0D0", g: "#7CFF8A" }
    },
    piano: {
      rows: ["kkkkkkkkkkkk", "kppppppppppk", "kppppppppppk", "kkkkkkkkkkkk", "kwkwkwwkwkwk", "kwkwkwwkwkwk", "kwwwwwwwwwwk", "kkkkkkkkkkkk", "kp........pk"],
      colors: { p: "#2B1B14" }
    },
    easel: {
      rows: [".....kk.....", "..kkkkkkkk..", "..kwwwwwwk..", "..kwbbwwwk..", "..kwwgggwk..", "..kwrwwwwk..", "..kkkkkkkk..", "...e.ee.e...", "..e..ee..e..", ".e...ee...e."],
      colors: { b: "#6EB5FF", g: "#4CAF50", r: "#FF6B6B", e: "#C8A46A" }
    },
    yogaMat: {
      rows: ["..kkkkkkkkk.", ".kmmmmmmmmmk", "kmlmmmmmmmmk", "kmlmmmmmmmmk", ".kmmmmmmmmmk", "..kkkkkkkkk."],
      colors: { m: "#7B5CD6", l: "#A88BFF" }
    },
    weights: {
      rows: ["kk........kk", "kdk......kdk", "kdkvvvvvvkdk", "kdk......kdk", "kk........kk", "............", ".kk..kk..kk.", "kddkkddkkddk", ".kk..kk..kk."],
      colors: { d: "#2A2A2A", v: "#9A9A9A" }
    },
    trampoline: {
      rows: ["..kkkkkkkkk.", ".kbbbbbbbbbk", "kbddddddddbk", ".kbbbbbbbbbk", "..kkkkkkkkk.", "..k.k...k.k."],
      colors: { b: "#3D7BE0", d: "#1E2A44" }
    },
    beanbag: {
      rows: ["....kkkk....", "..kkoooookk.", ".kooooolook.", "kooooooooook", "koooooooodok", "kddoooooddk.", ".kkkkkkkkk.."],
      colors: { o: "#E07A2E", l: "#F4A460", d: "#A8551A" }
    },
    massageChair: {
      rows: ["..kkkkk.....", "..kcccck....", "..kcccck....", "..kcccckkkk.", "..kccccccck.", "..kccccccck.", "..kkkkkkkkk.", "...k.....k.."],
      colors: { c: "#5A4636" }
    },
    meditation: {
      rows: ["...kkkkkk...", ".kkppppppkk.", "kppplllpppk.", "kpppppppppk.", ".kkppppppkk.", "...kkkkkk..."],
      colors: { p: "#C94F7C", l: "#E8789F" }
    },
    vr: {
      rows: ["..kkkkkkkk..", ".kddddddddk.", "kdccdddccdk.", "kdccdddccdk.", ".kddddddddk.", "..kk....kk.."],
      colors: { d: "#2A2A2A", c: "#22D3EE" }
    }
  };
  var CARRY_OUTLINE = "#1E1A24";
  function carryIconPixels(kind) {
    const icon = CARRY_ICONS[kind];
    const pixels = [];
    icon.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const key = row[x];
        const color = key === "." ? void 0 : key === "k" ? CARRY_OUTLINE : key === "w" ? "#FFFFFF" : icon.colors[key];
        if (color !== void 0) {
          pixels.push({ x, y, color });
        }
      }
    });
    return pixels;
  }

  // src/officeView/activities.ts
  var TILE3 = 16;
  var FRAME3 = 12;
  function activityLight(kind) {
    const color = ACTIVITIES[kind].glow;
    if (color === void 0) {
      return void 0;
    }
    return { dx: kind === "arcadeDuo" || kind === "airHockey" ? 16 : 8, dy: kind === "airHockey" ? 8 : -1, radius: kind === "arcadeDuo" ? 22 : 14, color };
  }
  function drawActivity(kit2, kind, fit, playing, seconds, index) {
    const desk = fit.blocked[0] ?? { x: fit.seats[0].x, y: fit.seats[0].y - 1 };
    const left = desk.x * TILE3;
    const top = desk.y * TILE3;
    const seatTop = top + TILE3;
    const r = kit2.rect;
    const t = playing ? seconds : 0;
    const blink = Math.floor(seconds * 3 + index) % 2 === 0;
    switch (kind) {
      case "pinball": {
        r(left + 3, top - 8, 10, 9, "#2A1640");
        r(left + 4, top - 7, 8, 6, blink ? "#FF7AD9" : "#B24FA0");
        r(left + 5, top - 5, 6, 2, "#FFE08A");
        r(left + 2, top + 1, 12, 11, "#4A2380");
        r(left + 3, top + 2, 10, 9, "#1D6FA3");
        for (const [x, y, color] of [[5, 3, "#F5C542"], [9, 4, "#FF5C5C"], [7, 6, "#5CFF9D"]]) {
          r(left + x, top + y, 2, 2, blink ? color : "#0E3F63");
        }
        const ballX = left + 4 + Math.round((Math.sin(t * 3.1) + 1) * 3.5);
        const ballY = top + 3 + Math.round((Math.cos(t * 2.3) + 1) * 3.5);
        r(ballX, ballY, 1, 1, "#FFFFFF");
        r(left + 5, top + 10, 2, 1, "#FFFFFF");
        r(left + 9, top + 10, 2, 1, "#FFFFFF");
        r(left + 3, top + 12, 1, 4, "#2A1640");
        r(left + 12, top + 12, 1, 4, "#2A1640");
        return;
      }
      case "arcade":
        drawCabinet(kit2, left, top, "#24304F", "#F5C542", t, index);
        return;
      case "arcadeDuo":
        drawCabinet(kit2, left, top, "#4A2380", "#5CFFB0", t, index);
        drawCabinet(kit2, left + TILE3, top, "#7A1F3D", "#6EC8FF", t * 1.3, index + 3);
        return;
      case "clawMachine": {
        r(left + 2, top - 8, 12, 24, "#D64545");
        r(left + 3, top - 7, 10, 12, "#BFE8FF");
        r(left + 3, top - 7, 10, 1, "#FFFFFF");
        for (const [x, color] of [[3, "#F48FB1"], [5, "#F5C542"], [8, "#7BD389"], [10, "#8CB8FF"]]) {
          r(left + x, top + 2, 2, 3, color);
        }
        const clawX = left + 4 + Math.round((Math.sin(t * 1.4) + 1) * 3);
        const drop = playing ? Math.max(0, Math.round(Math.sin(t * 0.7) * 4)) : 0;
        r(clawX + 1, top - 7, 1, 2 + drop, "#888888");
        r(clawX, top - 5 + drop, 3, 1, "#C0C0C0");
        r(clawX, top - 4 + drop, 1, 1, "#C0C0C0");
        r(clawX + 2, top - 4 + drop, 1, 1, "#C0C0C0");
        r(left + 2, top + 6, 12, 2, "#A12E2E");
        r(left + 5, top + 8, 2, 1, "#222222");
        r(left + 9, top + 7, 2, 2, blink ? "#F5C542" : "#8A6A1A");
        r(left + 3, top + 13, 3, 3, "#7A1F1F");
        r(left + 10, top + 13, 3, 3, "#7A1F1F");
        return;
      }
      case "hoops": {
        r(left + 3, top - 8, 10, 7, "#F2F2F2");
        r(left + 6, top - 6, 4, 3, "#D64545");
        r(left + 7, top - 5, 2, 1, "#F2F2F2");
        r(left + 6, top - 1, 4, 1, "#FF6A00");
        r(left + 6, top, 1, 2, "#DDDDDD");
        r(left + 9, top, 1, 2, "#DDDDDD");
        r(left + 2, top + 2, 12, 10, "#2E6FD8");
        r(left + 3, top + 3, 10, 7, "#1A4FA8");
        const ballY = top + 3 + Math.round(t * 1.5 % 1 * 6);
        r(left + 7, ballY, 2, 2, "#FF7A1A");
        r(left + 4, top + 8, 2, 2, "#FF7A1A");
        r(left + 2, top + 12, 12, 4, "#244E9E");
        r(left + 4, top + 13, 3, 1, blink ? "#FF5C5C" : "#5C1A1A");
        r(left + 9, top + 13, 3, 1, blink ? "#5CFF9D" : "#1A5C2E");
        return;
      }
      case "dartboard": {
        r(left + 7, top + 2, 2, 14, "#5A4636");
        r(left + 4, top + 14, 8, 2, "#5A4636");
        r(left + 3, top - 7, 10, 10, "#1E1E1E");
        r(left + 4, top - 6, 8, 8, "#D64545");
        r(left + 5, top - 5, 6, 6, "#F2E6C8");
        r(left + 6, top - 4, 4, 4, "#2E8B57");
        r(left + 7, top - 3, 2, 2, "#D64545");
        if (playing) {
          r(left + 5 + Math.floor(seconds * 0.8) % 4, top - 4 + Math.floor(seconds * 1.3) % 3, 1, 1, "#F5C542");
          r(left + 8, top - 2 + Math.floor(seconds * 0.6) % 2, 1, 1, "#4FA3F7");
        }
        return;
      }
      case "karaoke": {
        r(left + 1, top - 7, 14, 10, "#111111");
        r(left + 2, top - 6, 12, 7, "#2A1A4A");
        const sung = Math.floor(t * 4) % 10;
        r(left + 3, top - 3, 10, 1, "#8888AA");
        r(left + 3, top - 3, Math.max(1, sung), 1, "#FF6FAE");
        r(left + 4, top - 1, 8, 1, "#666688");
        r(left + 1, top + 4, 3, 8, "#222222");
        r(left + 12, top + 4, 3, 8, "#222222");
        r(left + 2, top + 6, 1, 1, "#555555");
        r(left + 13, top + 6, 1, 1, "#555555");
        r(left + 7, top + 8, 1, 8, "#888888");
        r(left + 6, top + 6, 3, 2, "#333333");
        return;
      }
      case "jukebox": {
        r(left + 3, top - 7, 10, 3, "#F5A623");
        r(left + 2, top - 5, 12, 21, "#8B3A1A");
        r(left + 4, top - 3, 8, 5, "#FFE08A");
        for (let bar = 0; bar < 4; bar++) {
          r(left + 4 + bar * 2, top + 4, 1, 6, ["#FF5C5C", "#F5C542", "#5CFF9D", "#6EC8FF"][(bar + Math.floor(seconds * 2)) % 4]);
        }
        r(left + 4, top + 11, 8, 3, "#5A2410");
        return;
      }
      case "pingPong": {
        r(left + 1, top + 4, 30, 8, "#1F7A4D");
        r(left + 1, top + 4, 30, 1, "#FFFFFF");
        r(left + 1, top + 11, 30, 1, "#FFFFFF");
        r(left + 15, top + 2, 2, 10, "#EEEEEE");
        r(left + 3, top + 12, 1, 4, "#333333");
        r(left + 28, top + 12, 1, 4, "#333333");
        if (playing) {
          const across = (Math.sin(seconds * 3.2) + 1) / 2;
          const hop = Math.round(Math.abs(Math.sin(seconds * 6.4)) * 4);
          r(left + 3 + Math.round(across * 25), top + 5 - hop, 1, 1, "#FFB347");
        }
        return;
      }
      case "foosball": {
        r(left + 2, top + 3, 28, 10, "#8B5A2B");
        r(left + 4, top + 4, 24, 8, "#2E8B3E");
        r(left + 15, top + 4, 1, 8, "#E8F5E8");
        for (let rod = 0; rod < 4; rod++) {
          const x = left + 7 + rod * 6;
          const slide = playing ? Math.round(Math.sin(seconds * 4 + rod) * 1.5) : 0;
          r(x, top + 2, 1, 12, "#C0C0C0");
          r(x, top + 5 + slide, 1, 2, rod % 2 === 0 ? "#D64545" : "#2D5BD0");
          r(x, top + 9 + slide, 1, 2, rod % 2 === 0 ? "#D64545" : "#2D5BD0");
        }
        if (playing) {
          r(left + 5 + Math.round((Math.sin(seconds * 2.5) + 1) * 11), top + 7 + Math.round(Math.sin(seconds * 3.7)), 1, 1, "#FFFFFF");
        }
        r(left + 4, top + 13, 2, 3, "#5A3A1A");
        r(left + 26, top + 13, 2, 3, "#5A3A1A");
        return;
      }
      case "airHockey": {
        r(left + 1, top + 4, 30, 9, "#1E3A8A");
        r(left + 2, top + 5, 28, 7, "#E8F4FF");
        r(left + 15, top + 5, 2, 7, "#8CB8FF");
        r(left + 2, top + 7, 1, 3, "#D64545");
        r(left + 29, top + 7, 1, 3, "#D64545");
        if (playing) {
          r(left + 4 + Math.round((Math.sin(seconds * 4.1) + 1) * 11.5), top + 7 + Math.round(Math.sin(seconds * 5.3) * 1.5), 2, 2, "#D64545");
        }
        r(left + 3, top + 13, 2, 3, "#14285E");
        r(left + 27, top + 13, 2, 3, "#14285E");
        return;
      }
      case "chess": {
        r(left + 3, top + 5, 26, 7, "#7A5230");
        r(left + 3, top + 11, 26, 1, "#5A3A1A");
        r(left + 4, top + 6, 3, 2, "#222222");
        r(left + 5, top + 6, 1, 1, Math.floor(seconds) % 2 === 0 ? "#FF5C5C" : "#555555");
        for (let y = 0; y < 3; y++) {
          for (let x = 0; x < 6; x++) {
            r(left + 10 + x * 2, top + 6 + y * 2, 2, 2, (x + y) % 2 === 0 ? "#F2E6C8" : "#3B2716");
          }
        }
        r(left + 11, top + 4, 1, 2, "#FFFFFF");
        r(left + 14, top + 4, 1, 2, "#FFFFFF");
        r(left + 19, top + 4, 1, 2, "#111111");
        r(left + 21, top + 4, 1, 2, "#111111");
        r(left + 5, top + 12, 2, 4, "#5A3A1A");
        r(left + 25, top + 12, 2, 4, "#5A3A1A");
        return;
      }
      case "punchingBag": {
        r(left + 13, top - 8, 1, 24, "#555555");
        r(left + 7, top - 8, 7, 1, "#555555");
        r(left + 11, top + 14, 4, 2, "#444444");
        const swing = playing ? Math.round(Math.sin(seconds * 7)) : 0;
        r(left + 8 + swing, top - 7, 1, 2, "#999999");
        r(left + 5 + swing, top - 5, 7, 13, "#B22222");
        r(left + 5 + swing, top - 5, 7, 1, "#7A1515");
        r(left + 5 + swing, top + 7, 7, 1, "#7A1515");
        r(left + 6 + swing, top - 3, 1, 8, "#D64545");
        return;
      }
      case "treadmill": {
        r(left + 3, top + 1, 10, 5, "#333333");
        r(left + 4, top + 2, 8, 2, playing ? "#5CFF9D" : "#1A3A2A");
        r(left + 2, top + 5, 1, 14, "#888888");
        r(left + 13, top + 5, 1, 14, "#888888");
        r(left + 2, seatTop + 6, 12, 9, "#222222");
        for (let stripe = 0; stripe < 3; stripe++) {
          r(left + 3, seatTop + 6 + (stripe * 3 + Math.floor(t * 8)) % 9, 10, 1, "#3A3A3A");
        }
        r(left + 2, seatTop + 14, 12, 2, "#555555");
        return;
      }
      case "exerciseBike": {
        r(left + 5, top + 9, 6, 4, "#333333");
        r(left + 6, top + 10, 4, 1, playing ? "#6EC8FF" : "#1A2A3A");
        r(left + 3, top + 12, 10, 1, "#888888");
        r(left + 7, top + 13, 2, 8, "#C0C0C0");
        r(left + 4, seatTop + 8, 8, 6, "#3A3A3A");
        r(left + 7, seatTop + 10, 2, 2, Math.floor(t * 6) % 2 === 0 ? "#888888" : "#555555");
        r(left + 3, seatTop + 14, 10, 2, "#555555");
        return;
      }
      case "piano": {
        r(left + 1, top - 5, 14, 16, "#2B1B14");
        r(left + 2, top - 4, 12, 3, "#3E2A20");
        r(left + 1, top + 9, 14, 3, "#F8F8F0");
        for (const x of [3, 5, 8, 10, 12]) {
          r(left + x, top + 9, 1, 2, "#111111");
        }
        if (playing) {
          r(left + 2 + Math.floor(seconds * 6) % 12, top + 11, 1, 1, "#C8C8C0");
        }
        r(left + 2, top + 12, 2, 4, "#2B1B14");
        r(left + 12, top + 12, 2, 4, "#2B1B14");
        r(left + 3, seatTop + 7, 10, 3, "#3B2716");
        r(left + 4, seatTop + 10, 1, 4, "#3B2716");
        r(left + 11, seatTop + 10, 1, 4, "#3B2716");
        return;
      }
      case "easel": {
        r(left + 4, top + 2, 1, 14, "#8B6A3A");
        r(left + 11, top + 2, 1, 14, "#8B6A3A");
        r(left + 7, top - 2, 2, 16, "#A07A44");
        r(left + 3, top - 7, 10, 10, "#FFFFFF");
        const strokes = playing ? 1 + Math.floor(seconds / 2) % 7 : 3;
        const colors = ["#6EC8FF", "#5DBB46", "#F5C542", "#D64545", "#7B5CD6", "#FF9A4D", "#3E8E41"];
        for (let stroke = 0; stroke < strokes; stroke++) {
          r(left + 4 + stroke * 3 % 7, top - 6 + stroke * 5 % 7, 2 + stroke % 2, 2, colors[(stroke + index) % colors.length]);
        }
        r(left + 3, top + 3, 10, 1, "#8B6A3A");
        return;
      }
      case "yogaMat":
        r(left + 2, seatTop + 2, 12, 13, "#7B5CD6");
        r(left + 2, seatTop + 2, 12, 1, "#9C82E8");
        r(left + 2, seatTop + 14, 12, 1, "#5A3FB0");
        r(left + 12, top + 12, 3, 4, "#4FA3F7");
        r(left + 12, top + 11, 3, 1, "#FFFFFF");
        return;
      case "weights": {
        r(left + 2, top + 3, 1, 12, "#444444");
        r(left + 13, top + 3, 1, 12, "#444444");
        r(left + 2, top + 6, 12, 1, "#666666");
        r(left + 2, top + 11, 12, 1, "#666666");
        for (const x of [4, 7, 10]) {
          r(left + x, top + 4, 2, 2, "#2A2A2A");
          r(left + x, top + 9, 2, 2, "#2A2A2A");
        }
        r(left + 1, seatTop + 11, 14, 4, "#333333");
        return;
      }
      case "trampoline":
        r(left + 1, seatTop + 8, 14, 6, "#1E1E1E");
        r(left + 1, seatTop + 8, 14, 1, "#3D7BE0");
        r(left + 1, seatTop + 13, 14, 1, "#3D7BE0");
        r(left + 2, seatTop + 14, 1, 2, "#888888");
        r(left + 13, seatTop + 14, 1, 2, "#888888");
        return;
      case "beanbag":
        r(left + 3, seatTop + 3, 10, 12, "#E07A2E");
        r(left + 2, seatTop + 6, 12, 8, "#E07A2E");
        r(left + 4, seatTop + 4, 4, 2, "#F29A52");
        r(left + 3, seatTop + 13, 10, 2, "#B85E1E");
        return;
      case "massageChair":
        r(left + 2, seatTop - 7, 12, 14, "#4A3A30");
        r(left + 3, seatTop - 6, 10, 11, "#5A4636");
        r(left + 5, seatTop - 4, 6, 1, "#6E5A48");
        r(left + 1, seatTop + 4, 3, 7, "#3A2D23");
        r(left + 12, seatTop + 4, 3, 7, "#3A2D23");
        r(left + 4, seatTop + 12, 8, 4, "#3A2D23");
        r(left + 13, seatTop + 6, 1, 1, blink ? "#5CFF9D" : "#1A5C2E");
        return;
      case "meditation": {
        r(left + 3, seatTop + 11, 10, 4, "#C94F7C");
        r(left + 4, seatTop + 10, 8, 1, "#E06A96");
        r(left + 13, seatTop + 8, 1, 6, "#8B5A2B");
        r(left + 13, seatTop + 7, 1, 1, "#FF6A00");
        for (let puff = 0; puff < 3; puff++) {
          const rise2 = (seconds * 2 + puff * 2) % 6;
          r(left + 13 + Math.round(Math.sin(seconds + puff) * 1), seatTop + 6 - Math.round(rise2), 1, 1, "#BBBBBB");
        }
        return;
      }
      case "vr": {
        r(left + 1, seatTop + 3, 14, 12, "#2A2A3A");
        r(left + 1, seatTop + 3, 14, 1, "#22D3EE");
        r(left + 1, seatTop + 14, 14, 1, "#22D3EE");
        r(left + 1, top + 4, 2, 10, "#333333");
        r(left + 13, top + 4, 2, 10, "#333333");
        r(left + 1, top + 4, 2, 1, blink ? "#FF3B3B" : "#5C1A1A");
        r(left + 13, top + 4, 2, 1, blink ? "#5C1A1A" : "#FF3B3B");
        return;
      }
    }
  }
  function drawCabinet(kit2, left, top, body, marquee, t, index) {
    const r = kit2.rect;
    r(left + 2, top - 8, 12, 24, body);
    r(left + 3, top - 7, 10, 3, marquee);
    r(left + 4, top - 3, 8, 7, "#0B1020");
    const hero = Math.round((Math.sin(t * 2 + index) + 1) * 2.5);
    r(left + 5 + hero, top + 1, 1, 2, "#5CFF9D");
    r(left + 10 - (Math.floor(t * 3) + index) % 5, top - 2, 1, 1, "#FF5C5C");
    r(left + 4, top + 3, 8, 1, "#2A3A6A");
    r(left + 2, top + 5, 12, 3, "#3B4A75");
    r(left + 5, top + 5, 1, 2, "#D64545");
    r(left + 9, top + 6, 1, 1, "#F5C542");
    r(left + 11, top + 6, 1, 1, "#4FA3F7");
  }
  function drawCarriedActivity(kit2, kind, box, headRoom, bob) {
    const pixels = carryIconPixels(kind);
    const height2 = CARRY_ICONS[kind].rows.length;
    const left = box.left + Math.floor((FRAME3 - CARRY_ICONS[kind].rows[0].length) / 2);
    const top = box.top - headRoom - height2 + 2 + bob;
    for (const pixel of pixels) {
      kit2.rect(left + pixel.x, top + pixel.y, 1, 1, pixel.color);
    }
  }
  function drawHeld2(kit2, kind, box, facing, frame) {
    const r = kit2.rect;
    switch (kind) {
      case "pingPong":
      case "airHockey": {
        if (facing !== "left" && facing !== "right") {
          return;
        }
        const x = facing === "right" ? box.left + 10 : box.left;
        const y = box.top + 7 + frame % 2;
        r(x, y, 2, 3, kind === "pingPong" ? "#D64545" : "#2D5BD0");
        return;
      }
      case "weights": {
        const y = box.top + 1 + (frame % 2 === 0 ? 1 : 4);
        r(box.left - 2, y, FRAME3 + 4, 1, "#9A9A9A");
        r(box.left - 3, y - 2, 2, 5, "#2A2A2A");
        r(box.left + FRAME3 + 1, y - 2, 2, 5, "#2A2A2A");
        return;
      }
      case "vr":
        if (facing === "down") {
          r(box.left + 3, box.top + 4, 6, 3, "#222222");
          r(box.left + 4, box.top + 5, 4, 1, "#22D3EE");
        }
        return;
      case "beanbag":
        if (facing === "down") {
          r(box.left + 4, box.top + 10, 4, 2, "#555555");
          r(box.left + 5, box.top + 10, 2, 1, "#9AE66E");
        }
        return;
      case "karaoke":
        if (facing === "up") {
          r(box.left + 8, box.top + 6, 1, 3, "#888888");
        }
        return;
      default:
    }
  }

  // src/officeView/critters.ts
  function legs(body, first, second) {
    return [[...body, ...first], [...body, ...second]];
  }
  var MOUSE_BODY = ["......pp..", "t..gggggg.", ".tgggggkgn", "..ggggggg."];
  var SPRITES = {
    mouse: {
      colors: { g: "#9A98A0", k: "#1A1A1A", n: "#F08AA0", p: "#F4B0C0", t: "#E59AAE" },
      frames: legs(MOUSE_BODY, ["...g...g.."], ["....g.g..."])
    },
    rat: {
      colors: { g: "#6E5E52", k: "#E04848", n: "#E2909C", p: "#C99098", t: "#B8848C" },
      frames: legs([".......pp..", "t..ggggggg.", ".t.ggggggkgn", "..gggggggggg", "..gggggggg.."], ["...g....g..."], ["....g..g...."])
    },
    cat: {
      colors: { c: "#3A3A44", k: "#F1C24B", w: "#E8E4DC" },
      frames: legs(
        ["t........c.c", ".t.......ccc", ".tcccccccckc", "..ccccccccww", "..cccccccc.."],
        ["..c..c..c..c"],
        ["...cc....cc."]
      )
    },
    robot: {
      colors: { g: "#C8CCD4", d: "#5A606C", k: "#202228", r: "#E8504A", a: "#5FE08A", l: "#8E949E" },
      frames: [
        ["....rr....", ".gggllggg.", "gggggggggg", "dddddddddd", ".k......k."],
        ["....aa....", ".gggllggg.", "gggggggggg", "dddddddddd", ".k......k."]
      ]
    },
    fox: {
      colors: { o: "#E07A2E", w: "#F6EEE2", k: "#2A1E18" },
      frames: legs(
        ["...........o.o.", "ww........oooo.", ".wooooooooooko.", "..ooooooooooowk", "...ooooooooo..."],
        ["...k.k...k.k..."],
        ["....kk....kk..."]
      )
    },
    rabbit: {
      colors: { b: "#A88466", w: "#F4EEE6", k: "#1A1A1A", p: "#E8A8B0" },
      frames: [
        [".......b.b", ".......p.b", "......bbbb", "w.bbbbbbkb", "wbbbbbbbbb", "..bb...bb."],
        [".......b.b", ".......p.b", "......bbbb", "w.bbbbbbkb", "wbbbbbbbbb", ".bb.....bb"]
      ]
    },
    squirrel: {
      colors: { r: "#B8562A", t: "#D88450", w: "#EAD2B0", k: "#1A1A1A" },
      frames: legs(
        [".ttt......", "ttttt..r..", "tttt.rrrr.", "ttt.rrrrkr", ".tt.rrrrr.", "....rwwrr."],
        ["....r..r.."],
        [".....rr..."]
      )
    },
    hedgehog: {
      colors: { d: "#6A4A30", t: "#D8B890", k: "#1A1A1A" },
      frames: legs(["..d.d.d..", ".ddddddd.", "dddddddtt", "ddddddtkt", ".dddddtttk"], ["..t...t.."], ["...t.t..."])
    },
    chicken: {
      colors: { w: "#F6F2EA", r: "#D8362E", y: "#F0B030", k: "#1A1A1A" },
      frames: legs(["......r..", ".....wwr.", "w....wkwy", "ww..www..", "wwwwwww..", ".wwwwww.."], ["...y.y..."], ["....yy..."])
    },
    chick: {
      colors: { y: "#F8D848", o: "#E88A20", k: "#1A1A1A" },
      frames: legs(["..yy.", "..yko", "yyyy.", ".yyy."], [".o.o."], ["..oo."])
    },
    duckling: {
      colors: { y: "#E8C860", o: "#E07A20", k: "#1A1A1A" },
      frames: legs(["..yy.", "..yko", "yyyy.", ".yyy."], [".o.o."], ["..oo."])
    },
    sheep: {
      colors: { w: "#F2EEE4", s: "#D8D2C4", k: "#2E2A28", e: "#F2EEE4" },
      frames: legs(
        ["..wswsww....", ".wwwwwwwwkk.", "wswwwswwwkek", "wwwwwwwwwkk.", ".wswwwsww..."],
        [".k.k..k.k..."],
        ["..kk...kk..."]
      )
    },
    frog: {
      colors: { g: "#4E9A3E", l: "#B8DC7A", k: "#1A1A1A", w: "#F4F4E8" },
      frames: [
        [".....kw..", "..ggggggg", ".gggggggg", "gglllllg.", "gg....gg."],
        [".....kw..", "..ggggggg", ".gggggggg", "gglllllg.", "g......gg"]
      ]
    },
    duck: {
      colors: { h: "#2E7A48", y: "#F0B030", b: "#8A7058", w: "#F6F2EA", k: "#1A1A1A", g: "#B0A090" },
      frames: legs(["......hh..", "......hkyy", "b.....w...", "bbgggbb...", ".bbbbbb..."], ["...y.y...."], ["....yy...."])
    },
    turtle: {
      colors: { s: "#8A6A34", d: "#5A4220", l: "#9CB860", k: "#1A1A1A" },
      frames: legs(["..sdsds....", ".sdsdsds.ll", "ssssssssllk"], ["..l...l...."], ["...l...l..."])
    },
    bat: {
      colors: { b: "#3A2A48", r: "#E8404A" },
      frames: [
        ["b.........b", "bb..b.b..bb", ".bbbbbbbbb.", "...brbrb...", "....bbb...."],
        ["....b.b....", "...bbbbb...", ".bbbrbrbbb.", "bb..bbb..bb", "b.........b"]
      ]
    },
    beetle: {
      colors: { t: "#3AB8A8", l: "#9AF0E0", k: "#1A2A2A" },
      frames: legs([".tttt..", "tlttttk", "tttttkk"], [".k.k.k."], ["k.k.k.."])
    },
    alien: {
      colors: { g: "#7ED86A", d: "#4E9A42", k: "#141414", a: "#F4F06A", o: "#E8E8E8" },
      frames: [
        ["...a...", "...d...", ".ggggg.", "gkkgkkg", "gokgokg", "ggggggg", ".ggdgg.", ".g...g."],
        ["...g...", "...d...", ".ggggg.", "gkkgkkg", "gokgokg", "ggggggg", ".ggdgg.", "..g.g.."]
      ]
    },
    rover: {
      colors: { l: "#C8CCD4", g: "#E0B040", s: "#A8ACB4", k: "#202228", w: "#6A6E78" },
      frames: [
        ["..........l..", ".........lll.", "..........l..", ".gggggggggg..", ".ssssssssss..", "kwk..kwk..kwk", ".k....k....k."],
        ["..........l..", ".........lll.", "..........l..", ".gggggggggg..", ".ssssssssss..", "wkw..wkw..wkw", ".w....w....w."]
      ]
    },
    corgi: {
      colors: { o: "#E0923A", w: "#F6EEE2", k: "#2A1E18" },
      frames: legs(
        ["..........o.o.", "..........ooo.", ".ooooooooooko.", ".owwwwwwwwowwk"],
        ["..k.k....k.k.."],
        ["...kk.....kk.."]
      )
    },
    hamster: {
      colors: { l: "#B8D8F0", h: "#E8B070", k: "#1A1A1A" },
      frames: [
        ["..llll..", ".l....l.", "l..hh..l", "l.hhhk.l", "l.hhhh.l", ".l....l.", "..llll.."],
        ["..llll..", ".l....l.", "l...hh.l", "l..hhhkl", "l..hhhhl", ".l....l.", "..llll.."]
      ]
    },
    spider: {
      colors: { k: "#1E1A22", r: "#E8404A" },
      frames: legs(["...kkk...", "k.kkkkk.k", ".kkrkrkk."], ["k.k...k.k"], [".k.k.k.k."])
    },
    drone: {
      colors: { k: "#2A2C32", g: "#9AA0AA", r: "#E8404A", a: "#5FE08A" },
      frames: [
        ["kkk.....kkk", ".g.......g.", ".ggggggggg.", "...grrg...."],
        [".k.......k.", ".g.......g.", ".ggggggggg.", "...gaag...."]
      ]
    },
    raccoon: {
      colors: { g: "#8E8A88", d: "#3A3636", w: "#E8E4DE", k: "#141414" },
      frames: legs(
        ["..........g.g.", "dg........gggg", "gd.ggggggwdkdw", "dg.gggggggwwwk", "...ggggggggg.."],
        ["...d.d...d.d.."],
        ["....dd....dd.."]
      )
    },
    pig: {
      colors: { p: "#F0A8B4", n: "#D87888", d: "#C88090", k: "#1A1A1A", t: "#E890A0" },
      frames: legs([".........pp.", "..ppppppppp.", "t.pppppppkpn", ".tpppppppppn", "..ppppppppp."], ["..d.d...d.d."], ["...dd....dd."])
    },
    butterfly: {
      colors: { o: "#E87A2E", y: "#F4C848", k: "#2A1E18" },
      frames: [
        ["oo...oo", "oyokoyo", "ooykyoo", ".o.k.o."],
        ["...k...", "..oko..", "..oyo..", "...k..."]
      ]
    },
    otter: {
      colors: { b: "#6E4A30", l: "#C8A882", k: "#141414" },
      frames: legs(["..........bbb.", "..bbbbbbbbbklk", "bbbbbbbbbblll."], ["...b..b..b.b.."], ["....bb...bb..."])
    },
    crab: {
      colors: { r: "#D8483A", k: "#1A1A1A" },
      frames: legs(["rr.k.k.rr", ".r.k.k.r.", "..rrrrr..", ".rrrrrrr."], ["r.r.r.r.r"], [".r.r.r.r."])
    },
    slime: {
      colors: { s: "#4ED8B0", l: "#B8FFE8", k: "#103028" },
      frames: [
        ["..ssss..", ".slssss.", "ssksskss", "ssssssss"],
        ["...ss...", "..slss..", ".ssksks.", ".ssssss.", "..ssss.."]
      ]
    },
    moonBunny: {
      colors: { b: "#E6E2F0", w: "#FFFFFF", k: "#3A2A5A", p: "#C8A8E8" },
      frames: [
        [".......b.b", ".......p.b", "......bbbb", "w.bbbbbbkb", "wbbbbbbbbb", "..bb...bb."],
        [".......b.b", ".......p.b", "......bbbb", "w.bbbbbbkb", "wbbbbbbbbb", ".bb.....bb"]
      ]
    },
    ufo: {
      colors: { s: "#B8BCC8", c: "#7EE0F0", y: "#F4E06A", d: "#7A7E8A" },
      frames: [
        ["....ccc....", "...ccccc...", ".sssssssss.", "sysssysssys", "..ddddddd.."],
        ["....ccc....", "...ccccc...", ".sssssssss.", "sssysssysss", "..ddddddd.."]
      ]
    },
    astronaut: {
      colors: { w: "#F2F2F4", v: "#E0A830", g: "#A8ACB4" },
      frames: legs(["..www..", ".wwvvw.", ".wwvvw.", "gwwwww.", "gwwwwww", ".wwwww."], [".w...w."], ["..w.w.."])
    },
    hermitCrab: {
      colors: { s: "#E8C8A0", d: "#B8906A", r: "#D8483A", k: "#1A1A1A" },
      frames: legs(["...ssss....", "..sddsss.k.", ".ssdssdsrk.", ".sssssdrrr.", "..rrrrrrr.."], ["..r.r.r.r.."], [".r.r.r.r..."])
    },
    sandpiper: {
      colors: { b: "#A89078", d: "#7A6450", w: "#F2EEE6", k: "#1A1A1A", y: "#2A2A2A" },
      frames: legs(["....bb..", "d..bbkyy", ".dbbbb..", "..wwww.."], ["...y.y.."], ["....yy.."])
    },
    penguin: {
      colors: { k: "#1E1E28", w: "#F4F4F4", e: "#FFFFFF", o: "#F0A030" },
      frames: legs(["..kkk..", ".kkkek.", ".kkkkoo", "kkkww..", "kkwwww.", "kkwwww.", ".kwwww."], ["..o..o."], ["...oo.."])
    },
    arcticFox: {
      colors: { o: "#EEF0F4", s: "#C8CED8", w: "#FFFFFF", k: "#2A2E3A" },
      frames: legs(
        ["............o.o.", "ws..........oooo", ".wsoooooooooooko", "..soooooooooooww", "...ssooooooss..."],
        ["....k.k...k.k..."],
        [".....kk....kk..."]
      )
    },
    polarBear: {
      colors: { w: "#F4F2EC", s: "#D8D4C8", k: "#1A1A1A" },
      frames: legs(
        ["............ww..", "....wwwwwwwwwww.", "..wwwwwwwwwwwkww", ".wwwwwwwwwwwwwwk", ".swwwwwwwwwwwss.", "..sswwwwwwwwss.."],
        ["..ss.ss...ss.ss."],
        ["...ss.ss.ss.ss.."]
      )
    },
    seal: {
      colors: { g: "#7A7E88", l: "#A8ACB4", k: "#141414" },
      frames: legs(["........ggg.", "........gkgg", "g......ggggk", "gg.ggggggg.."], [".gglllllllg."], ["..ggllllllgg"])
    },
    lizard: {
      colors: { g: "#7AA84A", d: "#4E7A30", k: "#141414" },
      frames: legs([".......gggg.", "dd.gggggggkg", "..dgdgdgggg."], ["...g....g..."], ["..g......g.."])
    },
    scorpion: {
      colors: { c: "#B8862E", d: "#8A5E1E", k: "#1A1A1A" },
      frames: legs(["..cc.......", ".c..c......", ".c...c...cc", "..cccccccc.", "...ccccckc."], ["...d.d.d.d."], ["..d.d.d.d.."])
    },
    camel: {
      colors: { t: "#D8A868", d: "#B88848", k: "#1A1A1A" },
      frames: legs(
        [".............tt.", "....tt..tt..ttkt", "...tttttttt.tt..", "..tttttttttttt..", ".ttttttttttttt..", "t.dttttttttdd..."],
        ["...d.d....d.d...", "...d.d....d.d..."],
        ["..d...d..d...d..", "..d...d..d...d.."]
      )
    },
    tumbleweed: {
      colors: { b: "#B8925A", d: "#8A6A3A" },
      frames: [
        ["..bdbdb..", ".d.b.d.b.", "b.d.b.d.d", "db.d.b.b.", "b.b.d.d.b", ".d.b.b.d.", "..bdbdb.."],
        ["..dbdbd..", ".b.d.b.d.", "d.b.d.b.b", "bd.b.d.d.", "d.d.b.b.d", ".b.d.d.b.", "..dbdbd.."]
      ]
    },
    roadrunner: {
      colors: { b: "#5A4A3A", w: "#C8B8A0", k: "#141414", y: "#3A3A3A", g: "#6A8AAA" },
      frames: legs(
        ["..........bb..", "t.........bkyy", ".t.....bbbbb..", "..tbbbbbww....", "....bbbww....."],
        ["....g..g......"],
        ["....gg........"]
      )
    },
    starfish: {
      colors: { o: "#F08C4A", l: "#F8B87A" },
      frames: [
        ["....o....", "...ooo...", "ooooloooo", ".ooooooo.", "..oo.oo..", ".oo...oo."],
        ["....o....", "...ooo...", "ooooloooo", ".ooooooo.", "..oo.oo..", "..o...o.."]
      ]
    },
    octopus: {
      colors: { p: "#C85A8A", l: "#E88AB0", k: "#1A1A1A", w: "#FFFFFF" },
      frames: [
        ["...pppp...", "..pplppp..", "..pwkpwk..", "..pppppp..", ".pppppppp.", "p.p.pp.p.p", "p..p..p..p"],
        ["...pppp...", "..pplppp..", "..pwkpwk..", "..pppppp..", ".pppppppp.", ".p.p..p.p.", ".p..pp..p."]
      ]
    },
    seahorse: {
      colors: { y: "#F0B030", d: "#C88A20", k: "#1A1A1A" },
      frames: [
        ["..dy...", ".yykyyy", "..yy...", "d.yyy..", ".dyyy..", "..yy...", "...y...", "..y.y..", "...y..."],
        ["..dy...", ".yykyyy", "..yy...", ".dyyy..", "d.yyy..", "..yy...", "...y...", "..y.y..", "...y..."]
      ]
    },
    book: {
      colors: { c: "#8A2E2E", p: "#F4EEDC", g: "#E8C048", k: "#1A1A1A" },
      frames: [
        ["cccccccc", "gppppppc", "gpppkppc", "gppppppc", "cccccccc", ".c....c."],
        ["....cccc", "...cpppc", "cccppppc", "gpppkppc", "cccccccc", "..c..c.."]
      ]
    },
    broom: {
      colors: { s: "#8A5A2E", b: "#E0B850", d: "#B88A30" },
      frames: [
        ["......s", ".....s.", "....s..", "...s...", "..dd...", ".bbbb..", "bbbbbb."],
        ["....s..", "....s..", "...s...", "...s...", "..dd...", ".bbbb..", ".bbbbb."]
      ]
    }
  };
  function drawCritter(rect2, pose, groundY, shadow) {
    const sprite2 = SPRITES[pose.kind];
    const rows = sprite2.frames[pose.frame % 2];
    const spriteWidth = Math.max(...rows.map((row) => row.length));
    const left = Math.round(pose.x - spriteWidth / 2);
    const top = Math.round(pose.y) - rows.length;
    if (shadow !== void 0) {
      rect2(left + 1, Math.round(groundY), spriteWidth - 2, 1, shadow);
    }
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = sprite2.colors[row[x]];
        if (color === void 0) {
          continue;
        }
        const column = pose.facing === 1 ? x : spriteWidth - 1 - x;
        rect2(left + column, top + y, 1, 1, color);
      }
    });
  }

  // src/officeView/fliers.ts
  function blank(rows, width2) {
    return Array.from({ length: rows }, () => ".".repeat(width2));
  }
  function bird(body, up, down) {
    const width2 = Math.max(...body.map((row) => row.length));
    const pad = (row) => row.padEnd(width2, ".");
    return [
      [...up.map(pad), ...body.map(pad), ...blank(down.length, width2)],
      [...blank(up.length, width2), ...body.map(pad), ...down.map(pad)]
    ];
  }
  var SPRITES2 = {
    pigeon: {
      colors: { b: "#8A90A0", d: "#5A6070", w: "#A8AEBC", l: "#7AA08A", k: "#141414", y: "#E8C8A0" },
      frames: bird(["........bb.", "dd.bbbbblky", ".dbbbbbbb.."], ["...ww......", "....www...."], ["....www....", "...ww......"])
    },
    sparrow: {
      colors: { b: "#8A6440", d: "#5A3E24", w: "#B08860", l: "#E8D8C0", k: "#141414", y: "#3A2A1A" },
      frames: bird([".......bb.", "dd.bbbbbky", ".dblllbb.."], ["...ww.....", "....ww...."], ["....ww....", "...ww....."])
    },
    crow: {
      colors: { b: "#1E1E26", d: "#14141A", w: "#2E2E3A", k: "#6A6A80", y: "#3A3A44" },
      frames: bird(["........bb.", "dd.bbbbbbky", ".dbbbbbbb.."], ["..www......", "...wwww...."], ["...wwww....", "..www......"])
    },
    bluebird: {
      colors: { b: "#3A78D8", d: "#2A58A8", w: "#5A98F0", l: "#E88A4A", k: "#141414", y: "#3A2A1A" },
      frames: bird([".......bb", "d.bbbbbky", ".dbllllb."], ["...ww....", "....ww..."], ["....ww...", "...ww...."])
    },
    robotBird: {
      colors: { b: "#B8BEC8", d: "#7A808C", w: "#D8DEE8", r: "#E8404A", y: "#F2C94C", k: "#3A404A" },
      frames: bird(["........bb.", "dd.bkbkbbry", ".dbbbbbbb.."], ["...ww......", "....wkw...."], ["....wkw....", "...ww......"])
    },
    owl: {
      colors: { b: "#8A6A4A", d: "#5A4430", w: "#A8865E", l: "#E8D8B8", e: "#F2C94C", k: "#141414", y: "#3A2A1A" },
      frames: bird(["........b.b", "dd.....bbbb", ".dbbbbbbeky", "..bbllllby.", "...bllll..."], ["..wwww.....", "...wwwww..."], ["...wwwww...", "..wwww....."])
    },
    hawk: {
      colors: { b: "#7A5232", d: "#4A3020", w: "#9A6A40", l: "#E8D8C0", k: "#141414", y: "#F2C94C" },
      frames: bird(["..........bb.", "ddd.bbbbbbbky", ".ddbbllllbb..", "..d.........."], [".wwww........", "..wwwwww.....", "....wwww....."], ["....wwww.....", "..wwwwww.....", ".wwww........"])
    },
    goose: {
      colors: { b: "#9A8E7E", d: "#6A5E50", w: "#B8AC9A", k: "#1A1A1A", l: "#E8E0D0", y: "#2A2A2A" },
      frames: bird(["...........kk.", "...........kky", "dd.bbbbbbbkk..", ".dbblllllb...."], ["...www........", "....wwwww....."], ["....wwwww.....", "...www........"])
    },
    swallow: {
      colors: { b: "#20305A", d: "#141E3A", w: "#2E4478", l: "#F2E6D0", r: "#C8483A", k: "#141414" },
      frames: bird(["........bb.", "d..bbbbbbrk", "dd.dllllb..", "d.........."], ["..www......", "....www...."], ["....www....", "..www......"])
    },
    gull: {
      colors: { b: "#F2F2EE", d: "#C8CCD0", w: "#B8BEC6", t: "#2A2A2A", k: "#141414", y: "#F2C94C" },
      frames: bird(["..........bb.", "dd..bbbbbbbky", ".dbbbbbbbb..."], ["tww..........", ".twwww.......", "....www......"], ["....www......", ".twwww.......", "tww.........."])
    },
    kingfisher: {
      colors: { b: "#2A9AD8", d: "#1A6AA8", w: "#4AC0F0", l: "#E8823A", k: "#141414", y: "#1A1A1A" },
      frames: bird(["......bb..", "dd.bbbbkyy", ".dbllllb.."], ["...ww.....", "....ww...."], ["....ww....", "...ww....."])
    },
    mallard: {
      colors: { b: "#8A7058", d: "#5A4A3A", w: "#A89078", h: "#2E7A48", r: "#E8E4DC", k: "#141414", y: "#F0B030" },
      frames: bird(["..........hh", "..........hky", "dd.bbbbbbrr.", ".dbbbbbbb..."], ["...www......", "....www....."], ["....www.....", "...www......"])
    },
    heron: {
      colors: { b: "#9AA6B4", d: "#6A7684", w: "#B8C2CE", l: "#E8ECF0", k: "#1A1A1A", y: "#F2C94C" },
      frames: bird(["............bb..", "kk.........bbkyy", "..kddbbbbbbbb....", "....dbbllllb....."], ["....wwww........", ".....wwwwww....."], [".....wwwwww.....", "....wwww........"])
    },
    phoenix: {
      colors: { b: "#F2622A", d: "#C83A1E", w: "#F8C84A", l: "#FFE89A", k: "#3A140A", y: "#FFE89A", t: "#F8A23A" },
      frames: bird(["...........bb", "tt..bbbbbbbky", "ttddbbllbbb..", ".t..........."], ["..wwww.......", "...wwwwww....", ".....ww......"], [".....ww......", "...wwwwww....", "..wwww......."])
    },
    dragon: {
      colors: { b: "#4A9A5A", d: "#2E6A3E", w: "#7A4AA8", m: "#A878D8", l: "#E8D27A", k: "#F2C94C", h: "#E8E0C8", t: "#2E6A3E" },
      frames: [
        [
          "....w...............",
          "....ww.w............",
          "....wmwmw.w.........",
          ".....wmmmwmw.....h..",
          "......wmmmmww...bbh.",
          "t......wwmmw...bbbkb",
          "tt..dbbbbbbbbbbbbb..",
          ".tddbbbbbbbbbbbb....",
          "....bllllllbb.......",
          ".....b....b.........",
          "....................",
          "...................."
        ],
        [
          "....................",
          "....................",
          "....................",
          ".................h..",
          "................bbh.",
          "t..............bbbkb",
          "tt..dbbbbbbbbbbbbb..",
          ".tddbbbbwwbbbbbb....",
          "....bllwmmwbb.......",
          ".....bwmmmmw........",
          "......wmwmww........",
          ".......w.w.w........"
        ]
      ]
    },
    paperPlane: {
      colors: { w: "#F4F4F0", s: "#C8CCD4", l: "#E4E6EA" },
      frames: [
        ["w.........", "wwww......", "lwwwwwwww.", ".sssss....", "..ss......"],
        ["w.........", "wwww......", "lwwwwwwww.", ".sssss....", "..ss......"]
      ]
    },
    moth: {
      colors: { w: "#C8B89A", d: "#A8987A", b: "#6A5A48", k: "#2A1E14" },
      frames: [
        ["ww...ww", "wdwbwdw", ".wwbww.", "..wkw.."],
        ["...k...", "..wbw..", ".wdbdw.", "ww.k.ww"]
      ]
    },
    balloon: {
      colors: { r: "#E2504B", l: "#F8A8A0", d: "#B83A36", s: "#E8E4DC" },
      frames: [
        [".rrr.", "rlrrr", "rlrrr", "rrrrd", ".rrd.", "..r..", "..s..", "...s.", "..s..", ".s..."],
        [".rrr.", "rlrrr", "rlrrr", "rrrrd", ".rrd.", "..r..", "..s..", ".s...", "..s..", "...s."]
      ]
    },
    hotAirBalloon: {
      colors: { r: "#E2504B", y: "#F2C94C", l: "#F8A8A0", s: "#8A6A4A", b: "#A8784A", d: "#7A5230", f: "#F8A23A" },
      frames: [
        ["...rrrrr...", ".rryrrryrr.", "rlryrrryrrr", "rlryrrryrrr", "rrryrrryrrr", ".rryrrryrr.", "..rryyyrr..", "...rrrrr...", "....s.s....", ".....f.....", "....s.s....", "...bbbbb...", "...dbdbd..."],
        ["...rrrrr...", ".rryrrryrr.", "rlryrrryrrr", "rlryrrryrrr", "rrryrrryrrr", ".rryrrryrr.", "..rryyyrr..", "...rrrrr...", "....s.s....", "...........", "....s.s....", "...bbbbb...", "...dbdbd..."]
      ]
    },
    fly: {
      colors: { w: "#C8E0F0", k: "#1E1E24", r: "#C83A3A" },
      frames: [
        [".w.w.", "kkkkr", ".k.k."],
        ["w...w", "kkkkr", ".k.k."]
      ]
    },
    bee: {
      colors: { w: "#E0F0FA", y: "#F2C94C", k: "#1E1A14" },
      frames: [
        ["..ww..", ".wwww.", "kykyyk", ".ykyy."],
        ["......", "..ww..", "kykyyk", ".ykyy."]
      ]
    },
    microDrone: {
      colors: { k: "#2A2C32", g: "#9AA0AA", r: "#E8404A", a: "#5FE08A" },
      frames: [
        ["kk...kk", ".ggrgg.", "..g.g.."],
        [".k...k.", ".ggagg.", "..g.g.."]
      ]
    },
    ghost: {
      colors: { w: "#E8F0FF", s: "#B8C8E8", k: "#2A2A44" },
      frames: [
        ["..www..", ".wwwww.", "wwkwkww", "wwwwwww", "wwwkwws", "wwwwwws", "w.ww.ws"],
        ["..www..", ".wwwww.", "wwkwkww", "wwwwwww", "wwwkwws", "wwwwwws", ".ww.ww."]
      ]
    },
    firefly: {
      colors: { y: "#E9F77A", w: "#FFFFE0", k: "#3A3A2A" },
      frames: [
        [".w.", "kyy"],
        ["w..", "kyy"]
      ]
    },
    dragonfly: {
      colors: { b: "#2AA8B8", g: "#1A6A78", w: "#C8F0F4", k: "#141414" },
      frames: [
        ["...ww.ww...", "bbbbbbbbbgk", "...ww.ww..."],
        ["....w..w...", "bbbbbbbbbgk", "....w..w..."]
      ]
    },
    wisp: {
      colors: { b: "#5AB8F8", w: "#E8F8FF", c: "#2A78C8" },
      frames: [
        ["..b..", ".bwb.", "bwwwb", ".bwb.", "..c.."],
        [".b...", ".bwb.", "bwwwb", ".bwb.", "...c."]
      ]
    },
    rocket: {
      colors: { w: "#E8ECF0", s: "#A8B0BC", r: "#E2504B", k: "#2A78C8", y: "#F8E07A", o: "#F8A23A" },
      frames: [
        ["....rr.......", "...wwwwwww...", "oyywwwkwwwwr.", "...sssssss...", "....rr......."],
        ["....rr.......", "...wwwwwww...", ".oywwwkwwwwr.", "...sssssss...", "....rr......."]
      ]
    },
    satellite: {
      colors: { b: "#2A4A9A", l: "#5A8AE0", g: "#C8CCD4", d: "#8A909A", a: "#E8404A" },
      frames: [
        ["......a......", "blbl.ggg.blbl", "lblbdgggdlblb", "blbl.ggg.blbl"],
        ["......d......", "blbl.ggg.blbl", "lblbdgggdlblb", "blbl.ggg.blbl"]
      ]
    },
    spaceWhale: {
      colors: { b: "#5A4AA8", d: "#3A2E7A", l: "#B8A8F0", s: "#FFF6C8", k: "#141428", t: "#3A2E7A" },
      frames: [
        ["..........bbbbbbb.....", "t.....bbbbbsbbbbbbb...", "tt..bbbbbbbbbbbbbbbbb.", ".tdbbbsbbbbbbbbbbbbkbb", "..dbbbbbbbbbbbbbbbbbbb", "...dbbllllllllllllbbd.", "......dlllllllllldd..."],
        ["..........bbbbbbb.....", "......bbbbbsbbbbbbb...", "....bbbbbbbbbbbbbbbbb.", ".tdbbbsbbbbbbbbbbbbkbb", "ttdbbbbbbbbbbbbbbbbbbb", "t..dbbllllllllllllbbd.", "......dlllllllllldd..."]
      ]
    },
    meteor: {
      colors: { y: "#F8A23A", w: "#FFF6C8" },
      frames: [
        [".yy.", "yyww", "yyww", ".yy."],
        [".yy.", "ywww", "yyww", ".yy."]
      ]
    },
    starJelly: {
      colors: { p: "#E87AD8", l: "#FFC8F4", s: "#FFF6C8" },
      frames: [
        ["..ppp..", ".ppppp.", "pplpspp", "ppppppp", ".p.p.p.", ".p.p.p.", "p..p..p"],
        ["..ppp..", ".ppppp.", "pplpspp", "ppppppp", ".p.p.p.", "..p.p.p", ".p..p.."]
      ]
    },
    pelican: {
      colors: { b: "#F0EEE8", d: "#A8A49C", w: "#E0DED6", k: "#141414", y: "#F0B030", p: "#E89A40" },
      frames: bird(["...........bb...", "dd.bbbbbbbbbkyyy", ".dbbbbbbbbb..pp."], ["..dwwww.........", "....wwwwww......"], ["....wwwwww......", "..dwwww........."])
    },
    parrot: {
      colors: { r: "#D8302A", y: "#F0C030", b: "#2A6AD8", k: "#141414", g: "#3A3A3A", w: "#F4F4F4", t: "#2A6AD8" },
      frames: bird(["........rrr.", "tt.rrrrrwkg.", ".ttrrrrrrg..", "..t........."], ["...yyb......", "....bbb....."], ["....bbb.....", "...yyb......"])
    },
    kite: {
      colors: { r: "#E8404A", y: "#F4C848", t: "#E8E8E8", b: "#4FC3F7" },
      frames: [
        ["......r..", ".....rry.", "....rrryy", ".....ryy.", "..b.t.y..", ".t.b.....", "t........"],
        ["......r..", ".....rry.", "....rrryy", ".....ryy.", "...bt.y..", ".bt......", "........."]
      ]
    },
    snowyOwl: {
      colors: { b: "#F4F4F4", d: "#C8CCD4", w: "#E4E6EC", l: "#FFFFFF", e: "#F2C94C", k: "#141414", y: "#3A3A44" },
      frames: bird(["........b.b", "dd.....bbbb", ".dbbbbbbeky", "..bbllllby.", "...bllll..."], ["..wdwd.....", "...wwwdw..."], ["...wwwdw...", "..wdwd....."])
    },
    sleigh: {
      colors: { r: "#D8302A", g: "#F0C030", s: "#8A6A4A", b: "#8A5A3A", d: "#5A3A22", n: "#FF3030", t: "#C8A060" },
      frames: [
        ["...................d.d", "......ss...........dd.", ".....ssss.........bbbn", ".r...ssss...bbbbbbbb..", ".rrrrrrrrtttbbbbbbbb..", "..rrrrrrr...bbbbbbb...", ".gggggggg...b.b..b.b..", "g...........b.b..b.b.."],
        ["...................d.d", "......ss...........dd.", ".....ssss.........bbbn", ".r...ssss...bbbbbbbb..", ".rrrrrrrrtttbbbbbbbb..", "..rrrrrrr...bbbbbbb...", ".gggggggg..b...bb...b.", "g.........b.....bb...b"]
      ]
    },
    vulture: {
      colors: { b: "#3A2E2A", d: "#2A201C", w: "#4A3E38", p: "#E8B8A8", k: "#141414", y: "#D8C8A0" },
      frames: bird(["............pp..", "dd.bbbbbbbbbbpky", ".ddbbbbbbbbb...."], [".wwwwww.........", "...wwwwwww......", "......www......."], ["......www.......", "...wwwwwww......", ".wwwwww........."])
    },
    fish: {
      colors: { o: "#F08C3A", w: "#FFFFFF", k: "#141414", t: "#E06A20" },
      frames: [
        ["t..ooo.", ".toowko", "t..ooo."],
        ["...ooo.", "ttoowko", "...ooo."]
      ]
    },
    jellyfish: {
      colors: { p: "#B8A8F8", l: "#E8E0FF", s: "#FFFFFF" },
      frames: [
        ["..ppp..", ".ppppp.", "pplpspp", "ppppppp", ".p.p.p.", ".p.p.p.", "p..p..p"],
        ["..ppp..", ".ppppp.", "pplpspp", "ppppppp", ".p.p.p.", "..p.p.p", ".p..p.."]
      ]
    },
    shark: {
      colors: { g: "#7A8898", l: "#D8DEE4", k: "#141414", d: "#5A6878" },
      frames: [
        ["...........d..........", "..........dd..........", "d........ddd..........", "dd...gggggggggggggg...", ".ddgggggggggggggggkgg.", "dd...glllllllllllllgg.", "d......d.......d......"],
        ["...........d..........", "..........dd..........", ".........ddd..........", ".d...gggggggggggggg...", "dddgggggggggggggggkgg.", ".d...glllllllllllllgg.", ".......d.......d......"]
      ]
    },
    manta: {
      colors: { b: "#2E4A7A", w: "#3E5E94", l: "#E8ECF0", t: "#1E2E50", k: "#E8ECF0" },
      frames: bird(["....bbbbbbbbbb..", "tttbbbbbbbbbbbkb", "....bllllllllb.."], ["....wwwwwww.....", ".....wwwwwwwww..", "......wwww......"], ["......wwww......", ".....wwwwwwwww..", "....wwwwwww....."])
    },
    seaTurtle: {
      colors: { g: "#4E8A5A", s: "#8A6A34", d: "#5A4220", k: "#141414" },
      frames: bird(["....sdsdsd....", "...sdsdsdsdggg", "gg.sssssssggkg", "....gggggg...."], ["......gg......", ".....gg......."], [".....gg.......", "......gg......"])
    },
    flyingBook: {
      colors: { c: "#7A3A9A", p: "#F4EEDC", g: "#E8C048" },
      frames: [
        ["c.........c", ".pc.....cp.", "..ppc.cpp..", "....cgc...."],
        ["...........", "...........", "cppppcppppc", ".ccccgcccc."]
      ]
    },
    helicopter: {
      colors: { b: "#D8302A", w: "#9ED8F5", k: "#2A2A2A", g: "#8A8E96" },
      frames: [
        [".kkkkkkkkkkkkk.", "........k......", "k.....bbbbbb...", "kbbbbbbbbbwwb..", "k.....bbbbbbbb.", "......g....g...", ".....gggggggg.."],
        ["....kkkkkkk....", "........k......", "......bbbbbb...", "kbbbbbbbbbwwb..", "......bbbbbbbb.", "......g....g...", ".....gggggggg.."]
      ]
    },
    blimp: {
      colors: { g: "#C8CCD4", d: "#9AA0AA", r: "#D8302A", k: "#3A3A44", a: "#F8E060" },
      frames: [
        ["......gggggggggg......", "d..ggggggggggggggggg..", "dd.gggrrrrrrrrrrrgggg.", "ddggggggggggggggggggga", "dd.ggggggggggggggggg..", "d.....ddgggggggg......", "..........kkkk........"],
        ["......gggggggggg......", "d..ggggggggggggggggg..", "dd.gggrrrrrrrrrrrgggg.", "ddggggggggggggggggggg.", "dd.ggggggggggggggggg..", "d.....ddgggggggg......", "..........kkkk........"]
      ]
    }
  };
  function drawFlier(rect2, context2, pose) {
    const sprite2 = SPRITES2[pose.kind];
    const rows = sprite2.frames[pose.frame % 2];
    const spriteWidth = Math.max(...rows.map((row) => row.length));
    const left = Math.round(pose.x - spriteWidth / 2);
    const top = Math.round(pose.y - rows.length / 2);
    const alpha = FLIERS[pose.kind].alpha;
    if (alpha !== void 0) {
      context2.globalAlpha = alpha;
    }
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = sprite2.colors[row[x]];
        if (color === void 0) {
          continue;
        }
        const column = pose.facing === 1 ? x : spriteWidth - 1 - x;
        rect2(left + column, top + y, 1, 1, color);
      }
    });
    context2.globalAlpha = 1;
  }
  function drawFlierShadow(rect2, context2, pose, floorY, color) {
    const width2 = FLIERS[pose.kind].width;
    const left = Math.round(pose.x - width2 / 2);
    context2.globalAlpha = 0.35;
    rect2(left + 2, Math.round(floorY), width2 - 4, 1, color);
    rect2(left + 1, Math.round(floorY) + 1, width2 - 2, 1, color);
    rect2(left + 3, Math.round(floorY) + 2, width2 - 6, 1, color);
    context2.globalAlpha = 1;
  }
  function drawFlierTrail(rect2, context2, points3, color) {
    points3.forEach((point, index) => {
      const fade = 1 - index / points3.length;
      context2.globalAlpha = 0.8 * fade;
      const size = fade > 0.6 ? 2 : 1;
      rect2(Math.round(point.x - size / 2), Math.round(point.y - size / 2), size, size, color);
    });
    context2.globalAlpha = 1;
  }

  // src/officeView/luckyCat.ts
  var COLORS = {
    o: "#2B2B33",
    w: "#FAF7F0",
    s: "#E2D9C6",
    p: "#F4A6B8",
    n: "#E86A8A",
    k: "#1A1A1A",
    r: "#D63B2F",
    g: "#F1C24B",
    f: "#FFFDF5"
  };
  var BODY = [
    "......o......o.",
    ".....opo....opo",
    ".....owwoooowwo",
    ".....owwwwwwwwo",
    ".....owkwwwwkwo",
    ".....opwwnnwwpo",
    "......owwwwwwo.",
    "......orrggrro.",
    ".....owwggggwwo",
    ".....owgffffgwo",
    ".....owgffffgwo",
    ".....owgffffgwo",
    ".....oswggggwso",
    ".....oooooooooo"
  ];
  var PAW_UP = [
    "..ooo.",
    ".owwwo",
    ".owww.",
    ".opww.",
    "..oww.",
    "..oww.",
    "..oww.",
    "..owww",
    "...oww"
  ];
  var PAW_OUT = [
    "oo....",
    "owwo..",
    "owwwo.",
    ".opwwo",
    "..oww.",
    "..oww.",
    "..oww.",
    "..owww",
    "...oww"
  ];
  function paint(rect2, rows, left, top) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = COLORS[row[x]];
        if (color !== void 0) {
          rect2(left + x, top + y, 1, 1, color);
        }
      }
    });
  }
  function drawLuckyCat(rect2, left, top, seconds, now, excited) {
    paint(rect2, BODY, left, top);
    const beat = excited ? 0.14 : 0.45;
    paint(rect2, Math.floor(seconds / beat) % 2 === 0 ? PAW_UP : PAW_OUT, left, top);
    const centerX = left + 9.5;
    const centerY = top + 10;
    const hand = (fraction, color) => {
      const angle = fraction * Math.PI * 2 - Math.PI / 2;
      rect2(Math.floor(centerX + Math.cos(angle) * 1.2), Math.floor(centerY + 0.5 + Math.sin(angle) * 1.2), 1, 1, color);
    };
    rect2(Math.floor(centerX), Math.floor(centerY), 1, 1, COLORS.o);
    hand(now.getHours() % 12 / 12 + now.getMinutes() / 720, COLORS.o);
    hand(now.getMinutes() / 60, COLORS.r);
  }

  // src/characterMaker.ts
  var EYE_COLORS = ["#1A1A2E", "#3D8BFD", "#4CAF50", "#8D5524", "#7E57C2", "#E53935", "#F2C94C", "#9E9E9E"];
  var MARK_COLORS = ["#FFFFFF", "#1A1A22", "#E8B931", "#C0392B", "#2E86AB", "#4CB944", "#7950F2", "#F06595"];
  var BEARD_COLORS = ["#2C1B12", "#5A3825", "#A0522D", "#D9772B", "#D9A441", "#B8B8B8", "#2E2E2E"];
  var HAIR_STYLE_LABELS = {
    short: "Short",
    long: "Long",
    spiky: "Spiky",
    bob: "Bob",
    bald: "Bald",
    mohawk: "Mohawk",
    bun: "Bun",
    curly: "Curly",
    ponytail: "Ponytail"
  };
  var ACCESSORY_LABELS = {
    none: "None",
    glasses: "Glasses",
    headphones: "Headphones",
    cap: "Cap",
    beard: "Beard",
    fullBeard: "Full beard"
  };
  var DC_RACE = "dc";
  var unique = (lists) => [...new Set(lists.flatMap((list) => list ?? []))];
  function makerOptions(look) {
    const spec = raceSpec(look.race);
    const blocked = new Set(spec.blocks ?? []);
    return {
      races: [
        ...RACES.slice(0, 1).map((race) => ({ id: race.id, label: race.label })),
        { id: DC_RACE, label: "DC Hero" },
        ...RACES.slice(1).map((race) => ({ id: race.id, label: race.label }))
      ],
      heroTeams: HERO_TEAMS.map((team) => ({
        team,
        heroes: HEROES.filter((hero) => hero.team === team).map((hero) => ({ id: hero.id, label: hero.label }))
      })).filter((group) => group.heroes.length > 0),
      skins: unique([spec.skins, look.race === void 0 ? LOOK_PALETTES.skins : void 0]),
      hairs: unique([spec.hairs, LOOK_PALETTES.hairs]),
      hairStyles: spec.hairStyles ?? LOOK_PALETTES.hairStyles,
      eyes: unique([spec.eyes, EYE_COLORS]),
      accessories: LOOK_PALETTES.accessories.filter((accessory) => !blocked.has(accessory)),
      accessoryColors: LOOK_PALETTES.accessoryColors,
      beards: unique([BEARD_COLORS, LOOK_PALETTES.hairs]),
      shirts: LOOK_PALETTES.shirts,
      pants: LOOK_PALETTES.pants,
      shoes: LOOK_PALETTES.shoes,
      marks: look.race === void 0 || spec.marks === void 0 ? [] : spec.marks.map((palette2) => unique([palette2, MARK_COLORS])),
      alwaysBeard: spec.beard === true,
      alwaysSleeveless: spec.sleeveless === true
    };
  }
  function changeRace(look, race) {
    let next = lookWithRace(look, race);
    if (race === "human") {
      if (!LOOK_PALETTES.skins.includes(next.skin)) {
        next = { ...next, skin: LOOK_PALETTES.skins[1] };
      }
      if (!LOOK_PALETTES.hairs.includes(next.hair)) {
        next = { ...next, hair: LOOK_PALETTES.hairs[1] };
      }
    }
    const options = makerOptions(next);
    if (!options.hairStyles.includes(next.hairStyle)) {
      next = { ...next, hairStyle: options.hairStyles[0] };
    }
    if (!options.accessories.includes(next.accessory)) {
      next = { ...next, accessory: "none" };
    }
    return next;
  }
  function randomLook(random2) {
    const pick5 = (items) => items[Math.min(items.length - 1, Math.floor(random2() * items.length))];
    const look = pixelGuyLook(`maker|${Math.floor(random2() * 1e9)}`, true);
    const options = makerOptions(look);
    return {
      ...look,
      eyes: look.eyes ?? pick5(EYE_COLORS),
      beard: pick5(options.beards),
      accessory: pick5(options.accessories),
      sleeveless: options.alwaysSleeveless || random2() < 0.3,
      shorts: random2() < 0.3,
      flipFlops: random2() < 0.15
    };
  }
  function changeHero(look, hero) {
    const next = { ...look };
    if (hero === "none") {
      delete next.hero;
    } else {
      next.hero = hero;
    }
    return next;
  }
  function makerRace(look) {
    return look.hero !== void 0 ? DC_RACE : look.race ?? "human";
  }
  function pickMakerRace(look, race, random2) {
    if (race === DC_RACE) {
      return look.hero !== void 0 ? look : changeHero(look, randomHero(random2));
    }
    return changeRace(changeHero(look, "none"), race);
  }
  function randomHero(random2) {
    return HEROES[Math.min(HEROES.length - 1, Math.floor(random2() * HEROES.length))].id;
  }
  function kitPieceOptions(look) {
    const suited = look.hero !== void 0;
    const hero = lookHero(look);
    return HERO_PIECES.filter((piece) => suited || piece !== "suit").map((piece) => ({
      piece,
      label: HERO_PIECE_LABELS[piece],
      current: look.heroKit?.pieces[piece] ?? "own",
      sources: pieceSources(piece, suited).map((id) => ({ id, label: heroSpec(id)?.label ?? id })),
      colors: hero === void 0 ? [] : pieceColors(hero, piece, suited).flatMap((key) => {
        const value = kitColor(hero, key) ?? (key === "skin" ? look.skin : key === "hair" ? look.hair : void 0);
        return value === void 0 ? [] : [{ key, label: gearLabel(hero, piece, key) ?? KIT_COLOR_LABELS[key], value }];
      })
    }));
  }
  function gearLabel(hero, piece, key) {
    const names = piece === "back" && hero.back === "sword" ? ["Hilt", "Blade"] : piece === "held" && hero.held === "hammer" ? ["Handle", "Head"] : piece === "held" && hero.held === "staff" ? ["Staff", "Top"] : void 0;
    return names === void 0 ? void 0 : key === "gear" ? names[0] : key === "gearLight" ? names[1] : void 0;
  }
  var KIT_SWATCHES = [
    "#D21F26",
    "#F28C28",
    "#F2C230",
    "#2F9E48",
    "#2CB5A8",
    "#2456C6",
    "#1C2E6B",
    "#6A2C91",
    "#F4F4F8",
    "#C9CED6",
    "#17181C",
    "#7A4A24"
  ];
  function withKit(look, kit2) {
    const next = { ...look };
    if (Object.keys(kit2.pieces).length === 0 && Object.keys(kit2.colors).length === 0 && kit2.powers === void 0) {
      delete next.heroKit;
    } else {
      next.heroKit = kit2;
    }
    return next;
  }
  function kitOf(look) {
    return { pieces: { ...look.heroKit?.pieces }, colors: { ...look.heroKit?.colors }, ...look.heroKit?.powers === void 0 ? {} : { powers: look.heroKit.powers } };
  }
  function changeKitPiece(look, piece, pick5) {
    const kit2 = kitOf(look);
    if (pick5 === "own") {
      delete kit2.pieces[piece];
    } else {
      kit2.pieces[piece] = pick5;
    }
    for (const key of PIECE_COLOR_KEYS[piece]) {
      delete kit2.colors[key];
    }
    return withKit(look, kit2);
  }
  function changeKitColor(look, key, color) {
    const kit2 = kitOf(look);
    kit2.colors[key] = color;
    return withKit(look, kit2);
  }
  function changeKitPowers(look, powers) {
    const kit2 = kitOf(look);
    if (powers === "none") {
      delete kit2.powers;
    } else {
      kit2.powers = powers;
    }
    return withKit(look, kit2);
  }
  function clearKit(look) {
    const next = { ...look };
    delete next.heroKit;
    return next;
  }
  function randomKit(look, random2) {
    const suited = look.hero !== void 0;
    const pick5 = (items) => items[Math.min(items.length - 1, Math.floor(random2() * items.length))];
    const kit2 = { pieces: {}, colors: {} };
    for (const piece of HERO_PIECES.filter((each) => suited || each !== "suit")) {
      const always = piece === "suit" || piece === "head" || piece === "chest";
      kit2.pieces[piece] = always || random2() < 0.6 ? pick5(pieceSources(piece, suited)) : "none";
    }
    if (!suited) {
      kit2.powers = pick5(HEROES).id;
    }
    return withKit(look, kit2);
  }

  // src/officeView/maker.ts
  var open;
  var kitOpen = false;
  var PREVIEW = [
    { pose: "stand", facing: "down", seconds: 1.4, fps: 1 },
    { pose: "walk", facing: "down", seconds: 1.6, fps: 6 },
    { pose: "walk", facing: "right", seconds: 1.6, fps: 6 },
    { pose: "walk", facing: "up", seconds: 1.6, fps: 6 },
    { pose: "walk", facing: "left", seconds: 1.6, fps: 6 },
    { pose: "cheer", facing: "down", seconds: 1.4, fps: 3 },
    { pose: "talk", facing: "down", seconds: 1.4, fps: 4 }
  ];
  var PREVIEW_SECONDS = PREVIEW.reduce((sum, step) => sum + step.seconds, 0);
  function openMaker(request, done) {
    closeMaker(void 0);
    let look = { ...request.look };
    const root = element("div", "maker");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", request.title ?? "Character maker");
    const panel = element("div", "maker-panel");
    const head = element("div", "maker-head");
    head.append(element("span", "maker-title", request.title ?? "Make your guy"));
    const body = element("div", "maker-body");
    const preview = element("div", "maker-preview");
    const canvas2 = document.createElement("canvas");
    canvas2.className = "maker-canvas";
    canvas2.setAttribute("aria-label", "Preview");
    preview.append(canvas2);
    const fields = element("div", "maker-fields");
    body.append(preview, fields);
    const actions = element("div", "maker-actions");
    const randomize = button("Randomize", () => update(changeHero(
      { ...randomLook(Math.random), ...look.heroKit === void 0 ? {} : { heroKit: look.heroKit } },
      look.hero === void 0 ? "none" : randomHero(Math.random)
    )));
    const cancel = button("Cancel", () => closeMaker(void 0));
    const save = button("Save", () => closeMaker(look));
    save.classList.add("primary");
    actions.append(randomize, element("span", "maker-spacer"), cancel, save);
    panel.append(head, body, actions);
    root.append(panel);
    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMaker(void 0);
      }
    });
    document.body.append(root);
    function update(next) {
      look = next;
      const scroll = fields.scrollTop;
      const focused = document.activeElement instanceof HTMLElement && fields.contains(document.activeElement) ? document.activeElement.dataset.key : void 0;
      renderFields(fields, look, update);
      fields.scrollTop = scroll;
      if (focused !== void 0) {
        fields.querySelector(`[data-key="${focused}"]`)?.focus();
      }
    }
    kitOpen = look.heroKit !== void 0;
    update(look);
    const started = performance.now();
    const draw2 = (now) => {
      if (open?.root !== root) {
        return;
      }
      drawPreview(canvas2, look, (now - started) / 1e3);
      open.frameHandle = requestAnimationFrame(draw2);
    };
    open = { root, done, frameHandle: requestAnimationFrame(draw2) };
    fields.querySelector("select, button")?.focus();
  }
  function closeMaker(look) {
    const current = open;
    if (current === void 0) {
      return;
    }
    open = void 0;
    cancelAnimationFrame(current.frameHandle);
    current.root.remove();
    current.done(look);
  }
  function renderFields(fields, look, update) {
    const options = makerOptions(look);
    const set = (change) => update({ ...look, ...change });
    fields.replaceChildren();
    const race = document.createElement("select");
    race.className = "maker-select";
    const current = makerRace(look);
    for (const option of options.races) {
      const item = document.createElement("option");
      item.value = option.id;
      item.textContent = option.label;
      item.selected = option.id === current;
      race.append(item);
    }
    race.dataset.key = "race";
    race.addEventListener("change", () => update(pickMakerRace(look, race.value, Math.random)));
    fields.append(section("Race", race));
    if (current === DC_RACE) {
      for (const group of options.heroTeams) {
        const grid = element("div", "maker-heroes");
        for (const hero of group.heroes) {
          const pick5 = button("", () => update(changeHero(look, hero.id)));
          pick5.className = "maker-hero";
          pick5.title = hero.label;
          pick5.setAttribute("aria-label", hero.label);
          pick5.setAttribute("aria-pressed", String(hero.id === look.hero));
          const portrait = document.createElement("canvas");
          portrait.className = "maker-hero-canvas";
          drawStanding(portrait, clearKit(changeHero(look, hero.id)));
          pick5.append(portrait, element("span", "maker-hero-name", hero.label));
          grid.append(pick5);
        }
        fields.append(section(group.team, grid));
      }
      fields.append(kitFields(look, update));
      return;
    }
    fields.append(section("Skin", swatches(options.skins, look.skin, (skin) => set({ skin }))));
    fields.append(section(
      "Hair",
      chips(options.hairStyles, look.hairStyle, (id) => HAIR_STYLE_LABELS[id], (hairStyle) => set({ hairStyle })),
      swatches(options.hairs, look.hair, (hair) => set({ hair }))
    ));
    fields.append(section("Eyes", swatches(options.eyes, look.eyes ?? options.eyes[0], (eyes) => set({ eyes }))));
    const extra = section("Extra", chips(options.accessories, look.accessory, (id) => ACCESSORY_LABELS[id], (accessory) => set({ accessory })));
    const bearded = look.accessory === "beard" || look.accessory === "fullBeard";
    if (bearded && !options.alwaysBeard) {
      extra.append(label("Beard color"), swatches(options.beards, look.beard ?? look.hair, (beard) => set({ beard })));
    } else if (look.accessory !== "none" && !bearded) {
      extra.append(swatches(options.accessoryColors, look.accessoryColor, (accessoryColor) => set({ accessoryColor })));
    }
    fields.append(extra);
    const shirt = section("Shirt", swatches(options.shirts, look.shirt, (color) => set({ shirt: color })));
    shirt.append(toggle("Sleeveless", options.alwaysSleeveless || look.sleeveless === true, (sleeveless) => set({ sleeveless }), options.alwaysSleeveless));
    fields.append(shirt);
    const pants = section("Pants", swatches(options.pants, look.pants, (color) => set({ pants: color })));
    pants.append(toggle("Shorts", look.shorts === true, (shorts) => set({ shorts })));
    fields.append(pants);
    const shoes = section("Shoes", swatches(options.shoes, look.shoes, (color) => set({ shoes: color })));
    shoes.append(toggle("Flip flops", look.flipFlops === true, (flipFlops) => set({ flipFlops })));
    fields.append(shoes);
    if (options.marks.length === 3 && look.marks !== void 0) {
      const marks = look.marks;
      const markSection = section("Marks");
      options.marks.forEach((palette2, index) => {
        markSection.append(swatches(palette2, marks[index], (color) => {
          const next = [...marks];
          next[index] = color;
          set({ marks: next });
        }));
      });
      fields.append(markSection);
    }
    fields.append(kitFields(look, update));
  }
  function kitFields(look, update) {
    const suited = look.hero !== void 0;
    const details = document.createElement("details");
    details.className = "maker-kit";
    details.open = kitOpen;
    details.addEventListener("toggle", () => {
      kitOpen = details.open;
    });
    const summary = document.createElement("summary");
    summary.className = "maker-kit-summary";
    summary.textContent = suited ? "Swap hero pieces" : "Hero pieces";
    summary.dataset.key = "kit";
    details.append(summary);
    const hint = suited ? `Swap any piece of ${heroSpec(look.hero)?.label ?? "the costume"} for another hero's, or take it off.` : "Put on any hero's mask, emblem, cape, and more over your own clothes, and color them your way.";
    const tools = element("div", "maker-chips");
    const random2 = button("Random pieces", () => update(randomKit(look, Math.random)));
    random2.dataset.key = "kit-random";
    const clear = button(suited ? "As the hero comes" : "Take all off", () => update(clearKit(look)));
    clear.dataset.key = "kit-clear";
    tools.append(random2, clear);
    details.append(section("", element("div", "maker-hint", hint), tools));
    if (!suited) {
      const powers = select(
        "kit-powers",
        [{ value: "none", label: "None (stays out of brawls)" }, ...HEROES.map((hero) => ({ value: hero.id, label: hero.label }))],
        look.heroKit?.powers ?? "none",
        (value) => update(changeKitPowers(look, value))
      );
      details.append(section("Powers", powers));
    }
    const own = suited ? `${heroSpec(look.hero)?.label ?? "Hero"}'s own` : "None";
    for (const option of kitPieceOptions(look)) {
      const picks = [
        { value: "own", label: own },
        ...suited ? [{ value: "none", label: "None" }] : [],
        ...option.sources.map((source) => ({ value: source.id, label: source.label }))
      ];
      const pick5 = select(`kit-${option.piece}`, picks, option.current, (value) => update(changeKitPiece(look, option.piece, value)));
      const part = section(option.label, pick5);
      for (const color of option.colors) {
        const row = element("div", "maker-kit-color");
        const colors = swatches(KIT_SWATCHES, color.value, (value) => update(changeKitColor(look, color.key, value)));
        colors.classList.add("maker-kit-swatches");
        row.append(element("span", "maker-kit-color-label", color.label), colors);
        part.append(row);
      }
      details.append(part);
    }
    return details;
  }
  function select(key, options, current, onPick) {
    const node = document.createElement("select");
    node.className = "maker-select";
    node.dataset.key = key;
    for (const option of options) {
      const item = document.createElement("option");
      item.value = option.value;
      item.textContent = option.label;
      item.selected = option.value === current;
      node.append(item);
    }
    node.addEventListener("change", () => onPick(node.value));
    return node;
  }
  function drawPreview(canvas2, look, seconds) {
    const pixelRatio = window.devicePixelRatio || 1;
    const width2 = Math.round(canvas2.clientWidth * pixelRatio);
    const height2 = Math.round(canvas2.clientHeight * pixelRatio);
    if (width2 === 0 || height2 === 0) {
      return;
    }
    if (canvas2.width !== width2 || canvas2.height !== height2) {
      canvas2.width = width2;
      canvas2.height = height2;
    }
    const context2 = canvas2.getContext("2d");
    context2.clearRect(0, 0, width2, height2);
    let time = seconds % PREVIEW_SECONDS;
    let step = PREVIEW[0];
    for (const candidate of PREVIEW) {
      step = candidate;
      if (time < candidate.seconds) {
        break;
      }
      time -= candidate.seconds;
    }
    const scale2 = Math.max(1, Math.floor(Math.min(width2 / FRAME_WIDTH, height2 * 0.92 / FRAME_HEIGHT)));
    const left = Math.floor((width2 - FRAME_WIDTH * scale2) / 2);
    const top = Math.floor((height2 - FRAME_HEIGHT * scale2) / 2);
    context2.fillStyle = "rgba(0, 0, 0, 0.25)";
    context2.beginPath();
    context2.ellipse(width2 / 2, top + (FRAME_HEIGHT - 0.6) * scale2, FRAME_WIDTH * scale2 * 0.38, scale2 * 1.1, 0, 0, Math.PI * 2);
    context2.fill();
    pixelGuyFrame(look, step.pose, step.facing, Math.floor(time * step.fps)).forEach((row, y) => row.forEach((color, x) => {
      if (color !== null) {
        context2.fillStyle = color;
        context2.fillRect(left + x * scale2, top + y * scale2, scale2, scale2);
      }
    }));
  }
  function drawStanding(canvas2, look) {
    const scale2 = 2;
    canvas2.width = FRAME_WIDTH * scale2;
    canvas2.height = FRAME_HEIGHT * scale2;
    const context2 = canvas2.getContext("2d");
    pixelGuyFrame(look, "stand", "down", 0).forEach((row, y) => row.forEach((color, x) => {
      if (color !== null) {
        context2.fillStyle = color;
        context2.fillRect(x * scale2, y * scale2, scale2, scale2);
      }
    }));
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== void 0) {
      node.textContent = text;
    }
    return node;
  }
  function button(text, onClick) {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "maker-button";
    node.textContent = text;
    node.addEventListener("click", onClick);
    return node;
  }
  function label(text) {
    return element("div", "maker-label", text);
  }
  function section(title, ...children) {
    const node = element("div", "maker-section");
    node.append(...title === "" ? [] : [label(title)], ...children);
    return node;
  }
  function swatches(colors, current, onPick) {
    const row = element("div", "maker-swatches");
    const lower = current.toLowerCase();
    for (const color of colors) {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "maker-swatch";
      swatch.style.background = color;
      swatch.title = color;
      swatch.setAttribute("aria-label", color);
      swatch.setAttribute("aria-pressed", String(color.toLowerCase() === lower));
      swatch.addEventListener("click", () => onPick(color));
      row.append(swatch);
    }
    const custom = document.createElement("input");
    custom.type = "color";
    custom.className = "maker-custom";
    custom.value = /^#[0-9a-f]{6}$/i.test(current) ? current.toLowerCase() : "#000000";
    custom.title = "Any color";
    custom.setAttribute("aria-label", "Any color");
    custom.addEventListener("change", () => onPick(custom.value.toUpperCase()));
    row.append(custom);
    return row;
  }
  function chips(ids, current, labelOf, onPick) {
    const row = element("div", "maker-chips");
    for (const id of ids) {
      const chip = button(labelOf(id), () => onPick(id));
      chip.classList.add("maker-chip");
      chip.setAttribute("aria-pressed", String(id === current));
      row.append(chip);
    }
    return row;
  }
  function toggle(text, checked, onChange, disabled = false) {
    const wrap3 = document.createElement("label");
    wrap3.className = "maker-toggle";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = checked;
    input.disabled = disabled;
    input.addEventListener("change", () => onChange(input.checked));
    wrap3.append(input, document.createTextNode(` ${text}`));
    return wrap3;
  }

  // src/officeView/palettes.ts
  var SCENE_PALETTES = {
    office: {
      floor: "#C9A26B",
      floorAlt: "#C29B64",
      floorLine: "#A9824F",
      floorStyle: "planks",
      shadow: "rgba(0,0,0,0.18)",
      wall: "#E9DFC9",
      wallTrim: "#B5A283",
      backdrop: "windows",
      doorStyle: "door",
      couchStyle: "sofa",
      windowFrame: "#F7F3EA",
      door: "#8B5A2B",
      doorFrame: "#5E3B1B",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#7FD1FF", "#F3A712", "#4CB944", "#F06595", "#E9ECEF"],
      deskTop: "#9C6B3C",
      deskFront: "#7A4E26",
      keyboard: "#D9D9DE",
      mug: "#E4572E",
      chair: "#3B3B48",
      chairLight: "#55556A",
      chairLeg: "#26262E",
      pot: "#B5562F",
      couch: "#4C6EF5",
      couchLight: "#7591F7",
      bubble: "#FFFFFF",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    },
    serverRoom: {
      floor: "#2A2F3A",
      floorAlt: "#272C36",
      floorLine: "#363D4B",
      floorStyle: "tiles",
      shadow: "rgba(0,0,0,0.35)",
      wall: "#1A1E26",
      wallTrim: "#3A4150",
      backdrop: "panels",
      doorStyle: "door",
      couchStyle: "sofa",
      windowFrame: "#3A4150",
      door: "#4A5262",
      doorFrame: "#2C323D",
      monitor: "#14171D",
      screenOn: "#0B1F12",
      screenIdle: "#0E1712",
      screenOff: "#08090B",
      code: ["#3DDC6A", "#8EF5A8", "#4FC3F7", "#F1C24B"],
      deskTop: "#4A5262",
      deskFront: "#353B47",
      keyboard: "#8590A3",
      mug: "#4FC3F7",
      chair: "#20242C",
      chairLight: "#3A4150",
      chairLeg: "#111317",
      pot: "#3A4150",
      couch: "#7950F2",
      couchLight: "#9775FA",
      bubble: "#0B1F12",
      bubbleEdge: "#3DDC6A",
      bubbleText: "#8EF5A8",
      snore: "#9ED8F5"
    },
    forest: {
      floor: "#4F7A3A",
      floorAlt: "#4A7336",
      floorLine: "#3E6430",
      floorStyle: "grass",
      shadow: "rgba(0,0,0,0.28)",
      wall: "#23402A",
      wallTrim: "#2F5A2E",
      backdrop: "trees",
      doorStyle: "trail",
      couchStyle: "log",
      windowFrame: "#5B3A21",
      door: "#B89A6A",
      doorFrame: "#8A6E48",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#A6E37A", "#F3A712", "#7FD1FF", "#FFD166", "#E9ECEF"],
      deskTop: "#8A5B33",
      deskFront: "#6B4424",
      keyboard: "#D9D9DE",
      mug: "#C9572E",
      chair: "#6B4424",
      chairLight: "#8A5B33",
      chairLeg: "#4A2E17",
      pot: "#7A5230",
      couch: "#7A5230",
      couchLight: "#A8784A",
      bubble: "#FFFDF5",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    },
    field: {
      floor: "#8DBA4E",
      floorAlt: "#87B449",
      floorLine: "#76A03E",
      floorStyle: "meadow",
      shadow: "rgba(0,0,0,0.18)",
      wall: "#8FD3F4",
      wallTrim: "#9A6B3E",
      backdrop: "sky",
      doorStyle: "gate",
      couchStyle: "log",
      windowFrame: "#9A6B3E",
      door: "#B4844F",
      doorFrame: "#6E4A27",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#7FD1FF", "#F3A712", "#4CB944", "#F06595", "#E9ECEF"],
      deskTop: "#C99A5E",
      deskFront: "#A47A44",
      keyboard: "#E6E6EA",
      mug: "#E4572E",
      chair: "#C9572E",
      chairLight: "#E0784F",
      chairLeg: "#7A3A1E",
      pot: "#B5562F",
      couch: "#D9B44A",
      couchLight: "#EED27A",
      bubble: "#FFFFFF",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    },
    riverbed: {
      floor: "#B8A27E",
      floorAlt: "#B29C78",
      floorLine: "#9C8664",
      floorStyle: "pebbles",
      shadow: "rgba(0,0,0,0.2)",
      wall: "#3C8FC4",
      wallTrim: "#8E8574",
      backdrop: "river",
      doorStyle: "trail",
      couchStyle: "log",
      windowFrame: "#6E6A60",
      door: "#D2C2A2",
      doorFrame: "#A8957A",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#7FD1FF", "#F3A712", "#4CB944", "#9ED8F5", "#E9ECEF"],
      deskTop: "#9AA0A6",
      deskFront: "#7A8086",
      keyboard: "#D9D9DE",
      mug: "#2E86AB",
      chair: "#4A5568",
      chairLight: "#64748B",
      chairLeg: "#2D3748",
      pot: "#8E8574",
      couch: "#6E4A2A",
      couchLight: "#94693F",
      bubble: "#FFFFFF",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    },
    cave: {
      floor: "#4A4440",
      floorAlt: "#45403C",
      floorLine: "#36322F",
      floorStyle: "stone",
      shadow: "rgba(0,0,0,0.4)",
      wall: "#2C2826",
      wallTrim: "#3D3734",
      backdrop: "rock",
      doorStyle: "tunnel",
      couchStyle: "slab",
      windowFrame: "#3D3734",
      door: "#0A0908",
      doorFrame: "#1E1B19",
      monitor: "#1A1A1F",
      screenOn: "#12202E",
      screenIdle: "#161C24",
      screenOff: "#0B0C0F",
      code: ["#B197FC", "#63E6BE", "#F3A712", "#74C0FC", "#E9ECEF"],
      deskTop: "#6A625C",
      deskFront: "#524B46",
      keyboard: "#B8B8C0",
      mug: "#B197FC",
      chair: "#3D3734",
      chairLight: "#5A524D",
      chairLeg: "#252220",
      pot: "#524B46",
      couch: "#6A625C",
      couchLight: "#857C75",
      bubble: "#1E1B19",
      bubbleEdge: "#B197FC",
      bubbleText: "#E5DBFF",
      snore: "#B197FC"
    },
    moon: {
      floor: "#A6A6AE",
      floorAlt: "#A0A0A8",
      floorLine: "#8E8E96",
      floorStyle: "regolith",
      shadow: "rgba(0,0,0,0.35)",
      wall: "#05060C",
      wallTrim: "#7E7E86",
      backdrop: "space",
      doorStyle: "hatch",
      couchStyle: "sofa",
      windowFrame: "#D8D8E0",
      door: "#C8C8D0",
      doorFrame: "#6E6E78",
      monitor: "#2B2B33",
      screenOn: "#0F1E33",
      screenIdle: "#141C28",
      screenOff: "#0A0C10",
      code: ["#7FD1FF", "#F3A712", "#E9ECEF", "#FF8787", "#B2F2BB"],
      deskTop: "#E4E4EA",
      deskFront: "#B8B8C2",
      keyboard: "#5A5A66",
      mug: "#F08C00",
      chair: "#F1F1F5",
      chairLight: "#FFFFFF",
      chairLeg: "#8E8E96",
      pot: "#B8B8C2",
      couch: "#F08C00",
      couchLight: "#FFA94D",
      bubble: "#FFFFFF",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#7FD1FF"
    },
    beach: {
      floor: "#EBD59E",
      floorAlt: "#E3CB90",
      floorLine: "#D1B67E",
      floorStyle: "sand",
      shadow: "rgba(0,0,0,0.16)",
      wall: "#2E9CC8",
      wallTrim: "#F6F0DA",
      backdrop: "sea",
      doorStyle: "trail",
      couchStyle: "towel",
      windowFrame: "#8A6A44",
      door: "#C8A878",
      doorFrame: "#8A6A44",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#7FD1FF", "#F3A712", "#4CB944", "#F06595", "#E9ECEF"],
      deskTop: "#C8A878",
      deskFront: "#A08458",
      keyboard: "#E6E6EA",
      mug: "#F06595",
      chair: "#2E9CC8",
      chairLight: "#5FBCE0",
      chairLeg: "#D8D8DE",
      pot: "#C8A878",
      couch: "#F06595",
      couchLight: "#FFFFFF",
      bubble: "#FFFFFF",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    },
    snowfield: {
      floor: "#EEF3F8",
      floorAlt: "#E3EBF3",
      floorLine: "#C9D6E4",
      floorStyle: "snow",
      shadow: "rgba(40,60,100,0.18)",
      wall: "#8AA0C0",
      wallTrim: "#FFFFFF",
      backdrop: "peaks",
      doorStyle: "trail",
      couchStyle: "log",
      windowFrame: "#5B3A21",
      door: "#FFFFFF",
      doorFrame: "#9AACC4",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#7FD1FF", "#F3A712", "#E9ECEF", "#FF8787", "#B2F2BB"],
      deskTop: "#8A5B33",
      deskFront: "#6B4424",
      keyboard: "#D9D9DE",
      mug: "#C0392B",
      chair: "#C0392B",
      chairLight: "#E05A4A",
      chairLeg: "#6B2A1E",
      pot: "#7A5230",
      couch: "#6B4424",
      couchLight: "#8A5B33",
      bubble: "#FFFFFF",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    },
    desert: {
      floor: "#E2B878",
      floorAlt: "#D8AC6C",
      floorLine: "#C49558",
      floorStyle: "dunes",
      shadow: "rgba(90,40,0,0.18)",
      wall: "#C9784A",
      wallTrim: "#E8C48A",
      backdrop: "mesa",
      doorStyle: "trail",
      couchStyle: "slab",
      windowFrame: "#8A5A34",
      door: "#F0D4A0",
      doorFrame: "#C49558",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#7FD1FF", "#F3A712", "#4CB944", "#F06595", "#E9ECEF"],
      deskTop: "#B07A48",
      deskFront: "#8A5A34",
      keyboard: "#E6E0D6",
      mug: "#2E86AB",
      chair: "#8A5A34",
      chairLight: "#B07A48",
      chairLeg: "#5A3A20",
      pot: "#C9784A",
      couch: "#C9784A",
      couchLight: "#E09A6A",
      bubble: "#FFFDF5",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    },
    reef: {
      floor: "#D8C08A",
      floorAlt: "#CDB47E",
      floorLine: "#B89E6A",
      floorStyle: "seabed",
      shadow: "rgba(0,20,60,0.25)",
      wall: "#1C5A8E",
      wallTrim: "#0F3E66",
      backdrop: "water",
      doorStyle: "tunnel",
      couchStyle: "slab",
      windowFrame: "#0F3E66",
      door: "#06223C",
      doorFrame: "#D9756A",
      monitor: "#2B2B33",
      screenOn: "#0F2A3E",
      screenIdle: "#142430",
      screenOff: "#0A1218",
      code: ["#7FE0FF", "#63E6BE", "#F3A712", "#F783AC", "#E9ECEF"],
      deskTop: "#D98A7A",
      deskFront: "#B86A5A",
      keyboard: "#D9D9DE",
      mug: "#F3A712",
      chair: "#3C8FC4",
      chairLight: "#6AB4E0",
      chairLeg: "#1C5A8E",
      pot: "#B86A5A",
      couch: "#8E8574",
      couchLight: "#A8A090",
      bubble: "#E8F8FF",
      bubbleEdge: "#1C5A8E",
      bubbleText: "#0B2A44",
      snore: "#7FE0FF"
    },
    library: {
      floor: "#6E4A2C",
      floorAlt: "#684528",
      floorLine: "#4A2E18",
      floorStyle: "planks",
      shadow: "rgba(0,0,0,0.3)",
      wall: "#3A2618",
      wallTrim: "#5A3A22",
      backdrop: "bookcases",
      doorStyle: "door",
      couchStyle: "sofa",
      windowFrame: "#5A3A22",
      door: "#7A4A28",
      doorFrame: "#3A2414",
      monitor: "#2B2B33",
      screenOn: "#1E1A30",
      screenIdle: "#1E1C28",
      screenOff: "#111014",
      code: ["#E8C048", "#B197FC", "#63E6BE", "#F08C4A", "#E9ECEF"],
      deskTop: "#7A4A28",
      deskFront: "#5A3420",
      keyboard: "#D8D0C0",
      mug: "#7A3A9A",
      chair: "#7A2A2A",
      chairLight: "#9A3A3A",
      chairLeg: "#3A2414",
      pot: "#8A5A34",
      couch: "#7A2A3A",
      couchLight: "#9A3A4A",
      bubble: "#F4EEDC",
      bubbleEdge: "#3A2618",
      bubbleText: "#2A1A10",
      snore: "#B197FC"
    },
    rooftop: {
      floor: "#5E5E64",
      floorAlt: "#58585E",
      floorLine: "#48484E",
      floorStyle: "gravel",
      shadow: "rgba(0,0,0,0.25)",
      wall: "#6A7890",
      wallTrim: "#8A8478",
      backdrop: "skyline",
      doorStyle: "door",
      couchStyle: "sofa",
      windowFrame: "#6A6A70",
      door: "#7A8290",
      doorFrame: "#4A505A",
      monitor: "#2B2B33",
      screenOn: "#1C2B3A",
      screenIdle: "#202833",
      screenOff: "#111317",
      code: ["#7FD1FF", "#F3A712", "#4CB944", "#F06595", "#E9ECEF"],
      deskTop: "#8A8E96",
      deskFront: "#6A6E76",
      keyboard: "#D9D9DE",
      mug: "#E4572E",
      chair: "#3A6A4A",
      chairLight: "#5A8A6A",
      chairLeg: "#B8B8C0",
      pot: "#B5562F",
      couch: "#8A6A4A",
      couchLight: "#A8886A",
      bubble: "#FFFFFF",
      bubbleEdge: "#2B2B33",
      bubbleText: "#1A1A2E",
      snore: "#3D5A80"
    }
  };

  // src/pixelRaster.ts
  var FIELDS = 6;
  var EDGE_SLACK = 1 / 1024;
  var RectList = class {
    values = new Float64Array(FIELDS * 16);
    count = 0;
    clear() {
      this.count = 0;
    }
    add(x, y, width2, height2, color, alpha) {
      const at = this.count * FIELDS;
      if (at === this.values.length) {
        const grown = new Float64Array(this.values.length * 2);
        grown.set(this.values);
        this.values = grown;
      }
      this.values[at] = x;
      this.values[at + 1] = y;
      this.values[at + 2] = width2;
      this.values[at + 3] = height2;
      this.values[at + 4] = color;
      this.values[at + 5] = alpha;
      this.count += 1;
    }
    equals(other) {
      if (this.count !== other.count) {
        return false;
      }
      for (let at = 0; at < this.count * FIELDS; at++) {
        if (this.values[at] !== other.values[at]) {
          return false;
        }
      }
      return true;
    }
    // The device pixels the list touches inside the limits, or undefined when there are none.
    bounds(view, limits) {
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      for (let at = 0; at < this.count * FIELDS; at += FIELDS) {
        left = Math.min(left, this.values[at]);
        top = Math.min(top, this.values[at + 1]);
        right = Math.max(right, this.values[at] + this.values[at + 2]);
        bottom = Math.max(bottom, this.values[at + 1] + this.values[at + 3]);
      }
      const leftEdge = Math.max(limits.left, Math.floor(deviceEdge(left, view.scale, view.x)));
      const topEdge = Math.max(limits.top, Math.floor(deviceEdge(top, view.scale, view.y)));
      const width2 = Math.min(limits.left + limits.width, Math.ceil(deviceEdge(right, view.scale, view.x))) - leftEdge;
      const height2 = Math.min(limits.top + limits.height, Math.ceil(deviceEdge(bottom, view.scale, view.y))) - topEdge;
      return width2 > 0 && height2 > 0 ? { left: leftEdge, top: topEdge, width: width2, height: height2 } : void 0;
    }
    // Draws the list into RGBA bytes (rows of `stride` pixels, the bounds' corner first), clearing that part first.
    paint(view, bounds, bytes, stride) {
      const words = new Uint32Array(bytes.buffer);
      for (let row = 0; row < bounds.height; row++) {
        words.fill(0, row * stride, row * stride + bounds.width);
      }
      for (let at = 0; at < this.count * FIELDS; at += FIELDS) {
        const x = this.values[at];
        const y = this.values[at + 1];
        const left = Math.max(0, deviceEdge(x, view.scale, view.x) - bounds.left);
        const top = Math.max(0, deviceEdge(y, view.scale, view.y) - bounds.top);
        const right = Math.min(bounds.width, deviceEdge(x + this.values[at + 2], view.scale, view.x) - bounds.left);
        const bottom = Math.min(bounds.height, deviceEdge(y + this.values[at + 3], view.scale, view.y) - bounds.top);
        fillRect(bytes, words, stride, left, top, right, bottom, this.values[at + 4], this.values[at + 5]);
      }
    }
  };
  function deviceEdge(roomPixels, scale2, offset) {
    const edge = roomPixels * scale2 + offset;
    const whole = Math.round(edge);
    return Math.abs(edge - whole) < EDGE_SLACK ? whole : edge;
  }
  function fillRect(bytes, words, stride, left, top, right, bottom, color, alpha) {
    if (right <= left || bottom <= top) {
      return;
    }
    const opacity = alpha * ((color & 255) / 255);
    const firstColumn = Math.floor(left);
    const lastColumn = Math.ceil(right) - 1;
    const wholeFrom = Math.ceil(left);
    const wholeTo = Math.floor(right);
    const solid = littleEndian(color);
    for (let row = Math.floor(top); row < bottom; row++) {
      const rowOpacity = opacity * (Math.min(row + 1, bottom) - Math.max(row, top));
      const start = row * stride;
      if (firstColumn < wholeFrom) {
        blend(bytes, start + firstColumn, color, rowOpacity * (Math.min(wholeFrom, right) - left));
      }
      if (rowOpacity >= 1) {
        for (let column = wholeFrom; column < wholeTo; column++) {
          words[start + column] = solid;
        }
      } else {
        for (let column = wholeFrom; column < wholeTo; column++) {
          blend(bytes, start + column, color, rowOpacity);
        }
      }
      if (lastColumn >= wholeTo && lastColumn >= wholeFrom) {
        blend(bytes, start + lastColumn, color, rowOpacity * (right - lastColumn));
      }
    }
  }
  function blend(bytes, pixel, color, opacity) {
    if (opacity <= 0) {
      return;
    }
    const at = pixel * 4;
    const under = bytes[at + 3] / 255 * (1 - opacity);
    const total = opacity + under;
    const share = opacity / total;
    bytes[at] = bytes[at] + ((color >>> 24 & 255) - bytes[at]) * share;
    bytes[at + 1] = bytes[at + 1] + ((color >>> 16 & 255) - bytes[at + 1]) * share;
    bytes[at + 2] = bytes[at + 2] + ((color >>> 8 & 255) - bytes[at + 2]) * share;
    bytes[at + 3] = total * 255;
  }
  function littleEndian(color) {
    return (4278190080 | (color >>> 8 & 255) << 16 | (color >>> 16 & 255) << 8 | color >>> 24 & 255) >>> 0;
  }
  function packColor(text) {
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text)?.[1];
    if (hex !== void 0) {
      const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
      return parseInt(full.padEnd(8, "f"), 16);
    }
    const channels = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(text);
    if (channels === null) {
      return void 0;
    }
    const [red, green, blue] = channels.slice(1, 4).map((channel) => Math.min(255, Math.round(Number(channel))));
    const opacity = Math.min(255, Math.round(Number(channels[4] ?? 1) * 255));
    return (red << 24 | green << 16 | blue << 8 | opacity) >>> 0;
  }

  // src/officeView/piecePainter.ts
  var SWEEP_FRAMES = 300;
  var MAX_COLORS = 4e3;
  var SHAKE_MARGIN = 4;
  var PiecePainter = class {
    constructor(context2) {
      this.context = context2;
    }
    context;
    pieces = /* @__PURE__ */ new Map();
    colors = /* @__PURE__ */ new Map();
    listed = new RectList();
    isListing = false;
    view = { scale: 1, x: 0, y: 0 };
    viewNumber = 0;
    limits = { left: 0, top: 0, width: 0, height: 0 };
    frame = 0;
    shiftX = 0;
    clipLeft = -Infinity;
    clipTop = -Infinity;
    clipRight = Infinity;
    clipBottom = Infinity;
    // The pixels of the piece being drawn; grows to the biggest one.
    pixels;
    // Call once a frame, before drawing. A new zoom, place, or canvas size draws every piece again.
    beginFrame(view) {
      const { width: width2, height: height2 } = this.context.canvas;
      const margin = Math.ceil(SHAKE_MARGIN * view.scale);
      const limits = { left: -margin, top: -margin, width: width2 + margin * 2, height: height2 + margin * 2 };
      if (view.scale !== this.view.scale || view.x !== this.view.x || view.y !== this.view.y || limits.width !== this.limits.width || limits.height !== this.limits.height) {
        this.view = { ...view };
        this.limits = limits;
        this.viewNumber += 1;
      }
      this.frame += 1;
      if (this.frame % SWEEP_FRAMES === 0) {
        for (const [key, piece] of this.pieces) {
          if (this.frame - piece.usedAt > SWEEP_FRAMES) {
            this.pieces.delete(key);
          }
        }
      }
    }
    // A rectangle in room pixels: listed inside a piece, straight to the canvas outside one.
    rect = (x, y, width2, height2, color) => {
      if (!this.isListing) {
        this.context.fillStyle = color;
        this.context.fillRect(x, y, width2, height2);
        return;
      }
      const left = Math.max(this.clipLeft, Math.min(x, x + width2) + this.shiftX);
      const top = Math.max(this.clipTop, Math.min(y, y + height2));
      const right = Math.min(this.clipRight, Math.max(x, x + width2) + this.shiftX);
      const bottom = Math.min(this.clipBottom, Math.max(y, y + height2));
      const alpha = this.context.globalAlpha;
      if (right > left && bottom > top && alpha > 0) {
        this.listed.add(left, top, right - left, bottom - top, this.colorNumber(color), alpha);
      }
    };
    // Draws what paint draws as one picture. paint may only use rect, clip, shift, and the canvas's globalAlpha: anything
    // else goes straight to the canvas, under the piece.
    piece(key, paint2) {
      if (this.isListing) {
        paint2();
        return;
      }
      this.list(paint2);
      const piece = this.pieceFor(key);
      if (piece.viewNumber !== this.viewNumber || !piece.rects.equals(this.listed)) {
        this.redraw(piece);
      }
      this.show(piece);
    }
    // A piece that only changes when source does: paint isn't even called until then.
    stillPiece(key, source, paint2) {
      const piece = this.pieceFor(key);
      if (piece.viewNumber !== this.viewNumber || piece.source !== source) {
        this.list(paint2);
        this.redraw(piece);
        piece.source = source;
      }
      this.show(piece);
    }
    // Keeps what paint draws inside a box, in room pixels.
    clip = (left, top, width2, height2, paint2) => {
      if (!this.isListing) {
        this.context.save();
        this.context.beginPath();
        this.context.rect(left, top, width2, height2);
        this.context.clip();
        paint2();
        this.context.restore();
        return;
      }
      const outer = [this.clipLeft, this.clipTop, this.clipRight, this.clipBottom];
      this.clipLeft = Math.max(this.clipLeft, left + this.shiftX);
      this.clipTop = Math.max(this.clipTop, top);
      this.clipRight = Math.min(this.clipRight, left + width2 + this.shiftX);
      this.clipBottom = Math.min(this.clipBottom, top + height2);
      paint2();
      [this.clipLeft, this.clipTop, this.clipRight, this.clipBottom] = outer;
    };
    // Moves what paint draws right by dx room pixels.
    shift(dx, paint2) {
      this.shiftX += dx;
      if (this.isListing) {
        paint2();
      } else {
        this.context.save();
        this.context.translate(dx, 0);
        paint2();
        this.context.restore();
      }
      this.shiftX -= dx;
    }
    // A canvas of pixel art this wide, from its colored pixels (for the guys' sprites).
    pixelImage(rows, width2) {
      const image = document.createElement("canvas");
      image.width = width2;
      image.height = rows.length;
      const context2 = image.getContext("2d");
      const art = new RectList();
      rows.forEach((row, y) => row.forEach((color, x) => {
        if (color !== null) {
          art.add(x, y, 1, 1, this.colorNumber(color), 1);
        }
      }));
      const pixels = context2.createImageData(width2, rows.length);
      art.paint({ scale: 1, x: 0, y: 0 }, { left: 0, top: 0, width: width2, height: rows.length }, pixels.data, width2);
      context2.putImageData(pixels, 0, 0);
      return image;
    }
    list(paint2) {
      this.listed.clear();
      this.isListing = true;
      try {
        paint2();
      } finally {
        this.isListing = false;
      }
    }
    pieceFor(key) {
      let piece = this.pieces.get(key);
      if (piece === void 0) {
        const image = document.createElement("canvas");
        image.width = 1;
        image.height = 1;
        const context2 = image.getContext("2d", { willReadFrequently: true });
        piece = { image, context: context2, rects: new RectList(), source: void 0, viewNumber: -1, bounds: void 0, usedAt: this.frame };
        this.pieces.set(key, piece);
      }
      piece.usedAt = this.frame;
      return piece;
    }
    redraw(piece) {
      [piece.rects, this.listed] = [this.listed, piece.rects];
      piece.viewNumber = this.viewNumber;
      piece.bounds = piece.rects.bounds(this.view, this.limits);
      if (piece.bounds === void 0) {
        return;
      }
      const { width: width2, height: height2 } = piece.bounds;
      if (piece.image.width < width2 || piece.image.height < height2) {
        piece.image.width = Math.max(piece.image.width, width2);
        piece.image.height = Math.max(piece.image.height, height2);
      }
      if (this.pixels === void 0 || this.pixels.width < width2 || this.pixels.height < height2) {
        this.pixels = this.context.createImageData(Math.max(this.pixels?.width ?? 0, width2), Math.max(this.pixels?.height ?? 0, height2));
      }
      piece.rects.paint(this.view, piece.bounds, this.pixels.data, this.pixels.width);
      piece.context.putImageData(this.pixels, 0, 0, 0, 0, width2, height2);
    }
    // The picture is already in device pixels, so it lands on them one to one.
    show(piece) {
      if (piece.bounds === void 0) {
        return;
      }
      const { left, top, width: width2, height: height2 } = piece.bounds;
      const { scale: scale2, x, y } = this.view;
      this.context.drawImage(piece.image, 0, 0, width2, height2, (left - x) / scale2 - this.shiftX, (top - y) / scale2, width2 / scale2, height2 / scale2);
    }
    colorNumber(color) {
      let packed = this.colors.get(color);
      if (packed === void 0) {
        packed = packColor(color) ?? this.canvasColor(color);
        if (this.colors.size > MAX_COLORS) {
          this.colors.clear();
        }
        this.colors.set(color, packed);
      }
      return packed;
    }
    // A theme color in any other form, as the canvas reads it.
    canvasColor(color) {
      this.context.fillStyle = color;
      return packColor(this.context.fillStyle) ?? 0;
    }
  };

  // src/officeView/shows.ts
  var TILE4 = 16;
  var FRAME4 = 12;
  function painter2(kit2, box, mirror) {
    return (x, y, w, h, color) => kit2.rect(mirror ? box.left + FRAME4 - x - w : box.left + x, box.top + y, w, h, color);
  }
  var FOOD_ART = {
    pizza: { rows: ["cccc", "ysry", ".yy.", ".s.."], colors: { c: "#C8873A", y: "#F5C542", s: "#F5C542", r: "#C0392B" } },
    taco: { rows: ["grgr", "ssss", ".ss."], colors: { g: "#5DBB46", r: "#D64545", s: "#E8B04A" } },
    burger: { rows: [".bb.", "bbbb", "gggg", "pppp", ".bb."], colors: { b: "#D9963F", g: "#5DBB46", p: "#6B3A1E" } },
    sushi: { rows: ["ssss", "rnrr", "rnrr"], colors: { s: "#E8743B", r: "#F8F8F0", n: "#1E2A1E" } },
    donut: { rows: [".pp.", "pdkp", "p..p", ".pp."], colors: { p: "#F48FB1", d: "#4FA3F7", k: "#F5C542" } },
    cookie: { rows: [".cc.", "cdcc", "ccdc", ".cc."], colors: { c: "#C8873A", d: "#4A2A12" } },
    iceCream: { rows: [".pp.", "pppp", "cccc", ".cc.", ".c.."], colors: { p: "#F7A8C4", c: "#D9A441" } },
    popcorn: { rows: ["wwww", "rwrw", "rwrw", "rwrw"], colors: { w: "#FFF6D0", r: "#D64545" } },
    cake: { rows: ["r...", "wwww", "pppp", "ssss"], colors: { r: "#D64545", w: "#FFFFFF", p: "#F7A8C4", s: "#E8C88A" } }
  };
  function drawFood(kit2, food, x, y) {
    const art = FOOD_ART[food];
    art.rows.forEach((row, dy) => [...row].forEach((cell, dx) => {
      if (cell !== ".") {
        kit2.rect(x + dx, y + dy, 1, 1, art.colors[cell]);
      }
    }));
  }
  function drawSnack(kit2, food, box, facing, step) {
    if (facing === "up") {
      return;
    }
    if (facing === "down") {
      drawFood(kit2, food, box.left + (step === 0 ? 7 : 8), box.top + (step === 0 ? 5 : 8));
      return;
    }
    const x = step === 0 ? 7 : 7;
    const y = step === 0 ? 4 : 6;
    drawFood(kit2, food, facing === "right" ? box.left + x : box.left + FRAME4 - x - 4, box.top + y);
  }
  function drawDeskPlate(kit2, food, deskX, deskY) {
    const left = deskX * TILE4;
    const top = deskY * TILE4;
    kit2.rect(left, top + 10, 5, 1, "#F4F4F4");
    kit2.rect(left + 1, top + 11, 3, 1, "#C8C8C8");
    drawFood(kit2, food, left, top + 10 - FOOD_ART[food].rows.length);
  }
  function drawGear(kit2, role, box, facing, layer, show, now, performing) {
    switch (role) {
      case "guitar":
      case "bass":
        if (layer === "front") {
          drawGuitar(kit2, box, facing, role === "bass" ? "bass" : show?.kind === "band" ? "electric" : "acoustic", now, performing);
        }
        return;
      case "magician":
        if (layer === "front") {
          drawTopHat(kit2, box, facing);
          if (facing !== "up") {
            drawWand(kit2, box, facing, now);
          }
        }
        return;
      case "cart":
        if (layer === "front") {
          drawChefHat(kit2, box);
        }
        if (layer === "behind" === (facing === "up")) {
          drawTrolley(kit2, box, facing, show, now);
        }
        return;
      default:
        return;
    }
  }
  var GUITARS = {
    acoustic: { body: "#C97B3A", edge: "#7A4318", hole: "#3A220E", neck: "#5A3A1E", head: "#2B1B0E", long: false },
    electric: { body: "#2E86AB", edge: "#1B4F66", hole: "#F4F4F4", neck: "#C8A06A", head: "#2B1B0E", long: false },
    bass: { body: "#B0303A", edge: "#6A1A22", hole: "#1D1D1D", neck: "#3A2414", head: "#1D1D1D", long: true }
  };
  function drawGuitar(kit2, box, facing, kind, now, performing) {
    const colors = GUITARS[kind];
    if (facing === "up") {
      kit2.rect(box.left + 3, box.top + 9, 6, 4, colors.edge);
      kit2.rect(box.left + 4, box.top + 9, 4, 3, colors.body);
      kit2.rect(box.left + 6, box.top - (colors.long ? 3 : 1), 1, 10, colors.neck);
      return;
    }
    const paint2 = painter2(kit2, box, facing === "left");
    if (facing === "down") {
      paint2(1, 9, 6, 4, colors.edge);
      paint2(2, 9, 4, 4, colors.body);
      paint2(2, 8, 3, 1, colors.edge);
      paint2(3, 10, 2, 2, colors.hole);
      const neck = colors.long ? [[6, 9], [7, 8], [8, 8], [9, 7], [10, 6], [11, 5]] : [[6, 9], [7, 8], [8, 8], [9, 7], [10, 6]];
      neck.forEach(([x, y]) => paint2(x, y, 1, 1, colors.neck));
      const [headX, headY] = neck[neck.length - 1];
      paint2(headX + 1, headY - 1, 1, 2, colors.head);
      if (performing && Math.floor(now * 8) % 2 === 0) {
        paint2(5, 11, 2, 1, "#F4F4F4");
      }
      return;
    }
    paint2(4, 9, 4, 4, colors.edge);
    paint2(5, 9, 3, 3, colors.body);
    paint2(8, 9, colors.long ? 5 : 4, 1, colors.neck);
    paint2(colors.long ? 13 : 12, 8, 1, 2, colors.head);
  }
  function drawTopHat(kit2, box, facing) {
    const side = facing === "left" || facing === "right";
    kit2.rect(box.left + (side ? 2 : 2), box.top + 1, 8, 1, "#141620");
    kit2.rect(box.left + 3, box.top - 4, 6, 5, "#141620");
    kit2.rect(box.left + 3, box.top, 6, 1, "#C0392B");
    kit2.rect(box.left + 4, box.top - 4, 1, 4, "#2E3242");
  }
  function drawWand(kit2, box, facing, now) {
    const paint2 = painter2(kit2, box, facing === "left");
    const tipX = facing === "down" ? 12 : 11;
    paint2(10, 11, 1, 1, "#141620");
    paint2(11, 10, 1, 1, "#141620");
    paint2(tipX, 9, 1, 1, "#F4F4F4");
    if (Math.floor(now * 3) % 3 === 0) {
      paint2(tipX + 1, 8, 1, 1, "#FFE48A");
    }
  }
  function drawChefHat(kit2, box) {
    kit2.rect(box.left + 3, box.top - 2, 6, 4, "#FAFAFA");
    kit2.rect(box.left + 2, box.top - 4, 8, 3, "#FFFFFF");
    kit2.rect(box.left + 3, box.top - 5, 2, 1, "#FFFFFF");
    kit2.rect(box.left + 7, box.top - 5, 2, 1, "#FFFFFF");
    kit2.rect(box.left + 3, box.top + 1, 6, 1, "#DADADA");
  }
  function drawTrolley(kit2, box, facing, show, now) {
    const lunch = show?.kind !== "snacks";
    const x = facing === "right" ? box.left + 9 : facing === "left" ? box.left - 15 : box.left - 3;
    const y = facing === "up" ? box.top + 6 : facing === "down" ? box.top + 11 : box.top + 9;
    const cloth = lunch ? ["#D64545", "#F4F4F4"] : ["#4FA3F7", "#E9F4FF"];
    kit2.rect(x + 1, y + 2, 1, 6, "#8A8F99");
    kit2.rect(x + 16, y + 2, 1, 6, "#8A8F99");
    kit2.rect(x, y + 6, 18, 1, "#A8ADB6");
    kit2.rect(x + 1, y + 8, 2, 1, "#2A2A2A");
    kit2.rect(x + 15, y + 8, 2, 1, "#2A2A2A");
    for (let cx = 0; cx < 18; cx++) {
      for (let cy = 0; cy < 3; cy++) {
        kit2.rect(x + cx, y + 2 + cy, 1, 1, cloth[(cx + cy) % 2]);
      }
    }
    kit2.rect(x, y, 18, 2, "#C8CCD4");
    kit2.rect(x, y, 18, 1, "#E8ECF0");
    const food = show?.food ?? [];
    if (food.length > 0) {
      [2, 7, 12].forEach((dx, index) => {
        const item = food[index % food.length];
        drawFood(kit2, item, x + dx, y - FOOD_ART[item].rows.length);
      });
    }
    if (facing === "down" && Math.floor(now * 2) % 2 === 0) {
      kit2.rect(x + 3 + Math.floor(now) % 12, y, 2, 1, "#FFFFFF");
    }
  }
  function drawSetPiece(kit2, role, spot, show, now) {
    const box = { left: spot.x * TILE4 + (TILE4 - FRAME4) / 2, top: spot.y * TILE4 + TILE4 - 18 };
    switch (role) {
      case "singer":
      case "comic":
        drawMicStand(kit2, box);
        return;
      case "drums":
        drawDrumKit(kit2, box, now, show.phase === "playing");
        return;
      case "dj":
        drawDecks(kit2, box, now, show.phase !== "arriving");
        return;
      case "magician":
        drawMagicTable(kit2, box, show, now);
        return;
      default:
        return;
    }
  }
  function drawMicStand(kit2, box) {
    kit2.rect(box.left + 10, box.top + 8, 1, 9, "#3A3A3A");
    kit2.rect(box.left + 9, box.top + 17, 3, 1, "#2A2A2A");
    kit2.rect(box.left + 9, box.top + 7, 2, 1, "#3A3A3A");
    kit2.rect(box.left + 8, box.top + 6, 2, 2, "#9A9AA4");
    kit2.rect(box.left + 8, box.top + 6, 1, 1, "#D8D8E0");
  }
  function drawDrumKit(kit2, box, now, playing) {
    const beat = playing ? Math.floor(now * 4) % 2 : 0;
    kit2.rect(box.left - 2, box.top + 8, 1, 10, "#6A6A72");
    kit2.rect(box.left - 4, box.top + 7 - beat, 5, 1, "#E8B931");
    kit2.rect(box.left + 13, box.top + 7, 1, 11, "#6A6A72");
    kit2.rect(box.left + 11, box.top + 6 + beat, 5, 1, "#E8B931");
    kit2.rect(box.left, box.top + 9, 4, 2, "#B0303A");
    kit2.rect(box.left, box.top + 9, 4, 1, "#E9E9E9");
    kit2.rect(box.left + 8, box.top + 9, 4, 2, "#B0303A");
    kit2.rect(box.left + 8, box.top + 9, 4, 1, "#E9E9E9");
    kit2.rect(box.left + 2, box.top + 11, 8, 7, "#8A1F2A");
    kit2.rect(box.left + 3, box.top + 12, 6, 5, "#F2F2F2");
    kit2.rect(box.left + 4, box.top + 13, 4, 3, playing && beat === 1 ? "#FFFFFF" : "#E2E2E2");
    kit2.rect(box.left + 5, box.top + 14, 2, 1, "#B0303A");
    if (playing) {
      kit2.rect(box.left + (beat === 0 ? 1 : 2), box.top + 7, 1, 2, "#E8D2A6");
      kit2.rect(box.left + (beat === 0 ? 10 : 9), box.top + 8, 1, 2, "#E8D2A6");
    }
  }
  function drawDecks(kit2, box, now, on) {
    const left = box.left - 4;
    const top = box.top + 9;
    kit2.rect(left, top + 2, 20, 6, "#24242E");
    kit2.rect(left, top, 20, 2, "#3C3C4A");
    kit2.rect(left + 1, top + 8, 1, 1, "#1A1A20");
    kit2.rect(left + 18, top + 8, 1, 1, "#1A1A20");
    for (const deck of [left + 1, left + 13]) {
      kit2.rect(deck, top, 6, 2, "#111116");
      const spin = on ? Math.floor(now * 10) % 4 : 0;
      kit2.rect(deck + 1 + spin, top + spin % 2, 1, 1, "#C8C8D0");
    }
    kit2.rect(left + 8, top, 4, 2, "#55556A");
    kit2.rect(left + 8, top - 3, 4, 3, "#C8C8D0");
    kit2.rect(left + 9, top - 2, 2, 1, on ? "#7CFFB2" : "#6A6A72");
    const colors = ["#F06595", "#4FA3F7", "#5DBB46", "#F5C542", "#B56CE0"];
    for (let led = 0; led < 8; led++) {
      const lit = on && (led + Math.floor(now * 8)) % 4 === 0;
      kit2.rect(left + 2 + led * 2, top + 4, 1, 1, lit ? colors[led % colors.length] : "#3A3A48");
    }
  }
  function drawMagicTable(kit2, box, show, now) {
    const left = box.left - 1;
    const top = box.top + 11;
    kit2.rect(left, top, 14, 1, "#9A3AAA");
    kit2.rect(left + 1, top + 1, 12, 5, "#5E1F6A");
    kit2.rect(left + 1, top + 5, 12, 1, "#E8B931");
    kit2.rect(left + 2, top + 6, 1, 1, "#E8B931");
    kit2.rect(left + 11, top + 6, 1, 1, "#E8B931");
    const cue = show.lastCue;
    const age = cue === void 0 ? Infinity : now - cue.at;
    if ((cue?.cue === "gasp" || cue?.cue === "applause") && age < 3.5) {
      const rise2 = Math.min(3, Math.floor(age * 10));
      const rabbitTop = top - 3 - rise2;
      kit2.rect(left + 9, rabbitTop - 3, 1, 3, "#F4F4F4");
      kit2.rect(left + 11, rabbitTop - 3, 1, 3, "#F4F4F4");
      kit2.rect(left + 9, rabbitTop - 2, 1, 1, "#F7A8C4");
      kit2.rect(left + 11, rabbitTop - 2, 1, 1, "#F7A8C4");
      kit2.rect(left + 8, rabbitTop, 5, 3, "#F4F4F4");
      kit2.rect(left + 9, rabbitTop + 1, 1, 1, "#1A1A2E");
      kit2.rect(left + 11, rabbitTop + 1, 1, 1, "#1A1A2E");
      kit2.rect(left + 10, rabbitTop + 2, 1, 1, "#F48FB1");
    }
    kit2.rect(left + 7, top - 1, 7, 1, "#141620");
    kit2.rect(left + 8, top - 4, 5, 3, "#141620");
    kit2.rect(left + 8, top - 2, 5, 1, "#C0392B");
  }
  var NOTE_COLORS = ["#F5C542", "#F06595", "#4FA3F7", "#7CFFB2", "#B56CE0", "#FF8A3D"];
  var CONFETTI = ["#F5C542", "#F06595", "#4FA3F7", "#5DBB46", "#B56CE0", "#FFFFFF", "#FF8A3D"];
  var NOTES = [
    [".##", ".#.", ".#.", "##.", "##."],
    ["####", "#..#", "#..#", "##.##"]
  ];
  var ShowEffects = class {
    particles = [];
    lastCueAt = -1;
    nextEmitAt = 0;
    lastTime;
    clear() {
      this.particles = [];
      this.lastCueAt = -1;
      this.lastTime = void 0;
    }
    step(show, performers, roomWidth, now, random2) {
      const dt = this.lastTime === void 0 ? 0 : Math.max(0, Math.min(0.25, now - this.lastTime));
      this.lastTime = now;
      for (const particle of this.particles) {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        if (particle.kind === "confetti") {
          particle.vx = Math.sin((now - particle.born) * 4 + particle.variant) * 8;
        }
      }
      this.particles = this.particles.filter((particle) => now - particle.born < particle.life);
      if (show === void 0) {
        return;
      }
      const effect = PERFORMANCES[show.kind].effect;
      const playing = show.phase !== "arriving";
      const players = performers.filter((performer) => performer.performing);
      if (playing && players.length > 0 && now >= this.nextEmitAt) {
        const performer = players[Math.floor(random2() * players.length)];
        const centerX = performer.box.left + FRAME4 / 2;
        if (effect === "notes" || effect === "disco") {
          this.nextEmitAt = now + (effect === "disco" ? 0.5 : 0.32);
          this.particles.push({
            kind: "note",
            x: centerX - 6 + random2() * 12,
            y: performer.box.top - 1,
            vx: (random2() - 0.5) * 6,
            vy: -9 - random2() * 5,
            born: now,
            life: 2.6,
            color: NOTE_COLORS[Math.floor(random2() * NOTE_COLORS.length)],
            variant: random2() < 0.7 ? 0 : 1
          });
        } else if (effect === "food" && performer.role === "cart") {
          this.nextEmitAt = now + 0.22;
          this.particles.push({ kind: "steam", x: performer.box.left - 2 + random2() * 16, y: performer.box.top + 5, vx: (random2() - 0.5) * 2, vy: -6 - random2() * 3, born: now, life: 1.6, color: "#FFFFFF", variant: 0 });
        } else if (effect === "sparkles" && performer.role === "magician") {
          this.nextEmitAt = now + 0.6;
          this.particles.push({ kind: "star", x: performer.box.left + 12 + random2() * 3, y: performer.box.top + 7 + random2() * 3, vx: 0, vy: -3, born: now, life: 0.6, color: "#FFE48A", variant: 0 });
        } else {
          this.nextEmitAt = now + 1;
        }
      }
      const cue = show.lastCue;
      if (cue !== void 0 && cue.at !== this.lastCueAt) {
        this.lastCueAt = cue.at;
        const lead = performers[0];
        if ((effect === "notes" || effect === "disco") && cue.cue === "cheer") {
          for (let piece = 0; piece < 36; piece++) {
            this.particles.push({
              kind: "confetti",
              x: random2() * roomWidth,
              y: -4 - random2() * 20,
              vx: 0,
              vy: 16 + random2() * 14,
              born: now,
              life: 3 + random2(),
              color: CONFETTI[Math.floor(random2() * CONFETTI.length)],
              variant: random2() * 6
            });
          }
        }
        if (effect === "sparkles" && lead !== void 0 && (cue.cue === "gasp" || cue.cue === "applause")) {
          const centerX = lead.box.left + FRAME4 / 2 + 4;
          const centerY = lead.box.top + 8;
          for (let star = 0; star < 12; star++) {
            const angle = star / 12 * Math.PI * 2;
            const speed = 14 + random2() * 10;
            this.particles.push({ kind: "star", x: centerX, y: centerY, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, born: now, life: 1.1, color: star % 2 === 0 ? "#FFE48A" : "#FFFFFF", variant: 0 });
          }
          for (let puff = 0; puff < 6; puff++) {
            this.particles.push({ kind: "puff", x: centerX + 6 + (random2() - 0.5) * 8, y: centerY + 4 + (random2() - 0.5) * 4, vx: (random2() - 0.5) * 6, vy: -4, born: now, life: 1.2, color: "#D8D8E4", variant: 0 });
          }
        }
      }
    }
    draw(kit2, now) {
      const context2 = kit2.context;
      for (const particle of this.particles) {
        const age = (now - particle.born) / particle.life;
        const x = Math.round(particle.x);
        const y = Math.round(particle.y);
        switch (particle.kind) {
          case "note": {
            context2.globalAlpha = age > 0.7 ? (1 - age) / 0.3 : 1;
            const sway2 = Math.round(Math.sin((now - particle.born) * 4 + particle.x) * 1.5);
            NOTES[particle.variant].forEach((row, dy) => [...row].forEach((cell, dx) => {
              if (cell === "#") {
                kit2.rect(x + dx + sway2, y + dy, 1, 1, particle.color);
              }
            }));
            break;
          }
          case "confetti":
            context2.globalAlpha = age > 0.8 ? (1 - age) / 0.2 : 1;
            kit2.rect(x, y, 1, Math.floor(now * 6 + particle.variant) % 2 === 0 ? 2 : 1, particle.color);
            break;
          case "steam":
            context2.globalAlpha = 0.5 * (1 - age);
            kit2.rect(x, y, age < 0.5 ? 1 : 2, 1, particle.color);
            break;
          case "star":
            context2.globalAlpha = 1 - age;
            kit2.rect(x, y, 1, 1, particle.color);
            if (age < 0.5) {
              kit2.rect(x - 1, y, 3, 1, particle.color);
              kit2.rect(x, y - 1, 1, 3, particle.color);
            }
            break;
          case "puff": {
            context2.globalAlpha = 0.6 * (1 - age);
            const size = 2 + Math.floor(age * 4);
            kit2.rect(x - Math.floor(size / 2), y - Math.floor(size / 2), size, size, particle.color);
            break;
          }
        }
      }
      context2.globalAlpha = 1;
    }
  };
  function showLightLevel(show, now) {
    if (show === void 0 || show.phase === "arriving") {
      return 0;
    }
    return Math.max(0, Math.min(1, (now - show.startedAt) / 1.5));
  }
  function drawSpotlight(kit2, show, area, level) {
    if (level <= 0) {
      return;
    }
    const context2 = kit2.context;
    const centerX = show.stage.x * TILE4 + TILE4 / 2;
    const feetY = show.stage.y * TILE4 + TILE4 - 1;
    const poolX = 11;
    const poolY = 3;
    const halfWidth = (y) => {
      if (y <= feetY) {
        return Math.round(3 + (poolX - 3) * (y / feetY));
      }
      const dy = (y - feetY) / poolY;
      return dy >= 1 ? -1 : Math.round(poolX * Math.sqrt(1 - dy * dy));
    };
    const right = area.left + area.width;
    context2.globalAlpha = 0.5 * level;
    for (let y = 0; y < area.height; y++) {
      const half = halfWidth(y);
      if (half < 0) {
        kit2.rect(area.left, y, area.width, 1, "#05040C");
        continue;
      }
      kit2.rect(area.left, y, Math.max(0, centerX - half - area.left), 1, "#05040C");
      kit2.rect(centerX + half, y, Math.max(0, right - centerX - half), 1, "#05040C");
    }
    context2.globalCompositeOperation = "lighter";
    context2.globalAlpha = 0.12 * level;
    for (let y = 0; y < area.height; y++) {
      const half = halfWidth(y);
      if (half >= 0) {
        kit2.rect(centerX - half, y, half * 2, 1, "#FFE9B8");
      }
    }
    context2.globalCompositeOperation = "source-over";
    context2.globalAlpha = 1;
  }
  function drawDisco(kit2, show, area, now, level) {
    if (level <= 0) {
      return;
    }
    const context2 = kit2.context;
    const centerX = show.stage.x * TILE4 + TILE4 / 2;
    const roomWidth = area.width;
    const roomHeight = area.height;
    context2.globalAlpha = 0.3 * level;
    kit2.rect(area.left, 0, area.width, area.height, "#14062A");
    context2.globalAlpha = level;
    const ballY = 8;
    kit2.rect(centerX, 0, 1, ballY - 3, "#8A8A96");
    const widths = [3, 5, 7, 7, 7, 5, 3];
    const facets = ["#E8E8F0", "#9AA0B0", "#FFFFFF", "#C0C4D0"];
    widths.forEach((width2, row) => {
      for (let column = 0; column < width2; column++) {
        const x = centerX - Math.floor(width2 / 2) + column;
        kit2.rect(x, ballY - 3 + row, 1, 1, facets[(column + row + Math.floor(now * 6)) % facets.length]);
      }
    });
    context2.globalCompositeOperation = "lighter";
    const colors = ["#F06595", "#4FA3F7", "#7CFFB2", "#F5C542", "#B56CE0", "#FF8A3D"];
    for (let spot = 0; spot < 16; spot++) {
      const angle = spot / 16 * Math.PI * 2 + now * (spot % 2 === 0 ? 0.6 : -0.45);
      const reach = 0.35 + spot * 37 % 10 / 16;
      const x = Math.round(centerX + Math.cos(angle) * roomWidth * 0.45 * reach);
      const y = Math.round(roomHeight * 0.55 + Math.sin(angle) * roomHeight * 0.38 * reach);
      context2.globalAlpha = 0.5 * level;
      kit2.rect(x, y, 3, 2, colors[(spot + Math.floor(now * 2)) % colors.length]);
    }
    context2.globalAlpha = (Math.floor(now * 2) % 2 === 0 ? 0.06 : 0.02) * level;
    kit2.rect(area.left, 0, area.width, area.height, colors[Math.floor(now / 2) % colors.length]);
    context2.globalCompositeOperation = "source-over";
    context2.globalAlpha = 1;
  }

  // src/officeView/gatherings.ts
  var TILE5 = 16;
  var FRAME5 = 12;
  function gatherLightLevel(gathering, now) {
    if (gathering === void 0) {
      return 0;
    }
    if (gathering.phase === "on") {
      return Math.max(0, Math.min(1, (now - (gathering.endsAt - gathering.length)) / 1.5));
    }
    if (gathering.phase === "closing") {
      return Math.max(0, Math.min(1, (gathering.phaseEndsAt - now) / 4));
    }
    return 0;
  }
  var MAT_COLORS = ["#4FB3A9", "#9B6BD1", "#E37BA8", "#4F8FE0", "#E0A13B", "#5DBB46"];
  function drawGatheringFloor(kit2, gathering) {
    if (GATHERINGS[gathering.kind].prop !== "mats" || gathering.phase === "call") {
      return;
    }
    const spots = [...gathering.spots.values(), ...gathering.front === void 0 ? [] : [gathering.front]];
    spots.forEach((spot, index) => {
      const color = MAT_COLORS[(spot.x * 7 + spot.y * 3 + index) % MAT_COLORS.length];
      const left = spot.x * TILE5 + 1;
      const top = spot.y * TILE5 + 9;
      kit2.rect(left, top, TILE5 - 2, 6, color);
      kit2.rect(left, top, TILE5 - 2, 1, "#FFFFFF33");
      kit2.rect(left, top + 5, TILE5 - 2, 1, "#00000033");
    });
  }
  function gatheringPieces(gathering) {
    if (gathering.phase === "call") {
      return [];
    }
    const spec = GATHERINGS[gathering.kind];
    const pieces = [];
    const at = gathering.propAt;
    switch (spec.prop) {
      case "fireDemo":
        if (at !== void 0) {
          pieces.push({ depth: at.y + 0.6, paint: (kit2, now) => drawFireBin(kit2, at.x, at.y, gathering, now) });
        }
        break;
      case "cardTable":
        if (at !== void 0) {
          pieces.push({ depth: at.y + 0.6, paint: (kit2, now) => drawCardTable(kit2, at.x, at.y, gathering, now) });
        }
        break;
      case "cake":
        if (at !== void 0) {
          pieces.push({ depth: at.y + 0.6, paint: (kit2, now) => drawCake(kit2, at.x, at.y, gathering, now) });
        }
        break;
      case "campfire":
        if (at !== void 0) {
          pieces.push({ depth: at.y + 0.4, paint: (kit2, now) => drawCampfire(kit2, at.x, at.y, now) });
        }
        break;
      case "boombox":
        if (at !== void 0) {
          pieces.push({ depth: at.y + 0.6, paint: (kit2, now) => drawBoombox(kit2, at.x, at.y, now) });
        }
        break;
      case "screen": {
        const front = gathering.front;
        if (front !== void 0) {
          pieces.push({ depth: -0.5, paint: (kit2, now) => drawScreen(kit2, front.x, gathering, now) });
        }
        break;
      }
      case "mic": {
        const spot = spec.turns === "sing" ? gathering.center : gathering.front;
        if (spot !== void 0) {
          const offset = spec.turns === "sing" ? 0 : 11;
          pieces.push({ depth: spot.y + 0.6, paint: (kit2) => drawMicStand2(kit2, spot.x * TILE5 + 3 + offset, spot.y * TILE5) });
        }
        break;
      }
      default:
        break;
    }
    return pieces;
  }
  function drawGatheringLights(kit2, gathering, area, now) {
    const level = gatherLightLevel(gathering, now);
    if (gathering === void 0 || level <= 0) {
      return;
    }
    const spec = GATHERINGS[gathering.kind];
    const stage = spec.formation === "rows" ? gathering.front ?? gathering.center : gathering.center;
    const context2 = kit2.context;
    switch (spec.effect) {
      case "spotlight":
        drawSpotlight(kit2, { stage }, area, level * 0.8);
        break;
      case "disco":
        drawDisco(kit2, { stage: gathering.center }, area, now, level);
        break;
      case "calm":
        context2.globalAlpha = 0.12 * level;
        kit2.rect(area.left, 0, area.width, area.height, "#FFD9A8");
        context2.globalAlpha = 1;
        break;
      case "flicker": {
        context2.globalAlpha = 0.35 * level;
        kit2.rect(area.left, 0, area.width, area.height, "#0A0612");
        context2.globalAlpha = 1;
        const flicker = 0.8 + Math.sin(now * 11) * 0.1 + Math.sin(now * 17.3) * 0.08;
        kit2.glow(gathering.center.x * TILE5 + TILE5 / 2, gathering.center.y * TILE5 + 10, 44 * flicker, "#FF9A3C", 0.32 * level);
        break;
      }
      default:
        break;
    }
  }
  function drawHostGear(kit2, agent, gathering, box, facing, now) {
    if (gathering === void 0 || agent.id !== gathering.hostId || gathering.kind !== "fireSafety" || facing === "up") {
      return;
    }
    const mirror = facing === "left";
    const x = (offset, width2) => mirror ? box.left + FRAME5 - offset - width2 : box.left + offset;
    kit2.rect(x(8, 3), box.top + 9, 3, 6, "#D0302A");
    kit2.rect(x(8, 3), box.top + 9, 3, 1, "#2A2A2A");
    kit2.rect(x(9, 1), box.top + 7, 1, 2, "#2A2A2A");
    const douse = gathering.acts.douse;
    const target = gathering.propAt;
    if (douse !== void 0 && now < douse + 3.5 && target !== void 0) {
      const fromX = x(10, 1);
      const fromY = box.top + 8;
      const toX = target.x * TILE5 + 8;
      const toY = target.y * TILE5 + 6;
      for (let index = 0; index < 10; index++) {
        const along = (now * 2.5 + index / 10) % 1;
        const px = Math.round(fromX + (toX - fromX) * along + Math.sin(index * 5 + now * 9) * 1.5);
        const py = Math.round(fromY + (toY - fromY) * along - Math.sin(along * Math.PI) * 4);
        kit2.rect(px, py, 2, 2, index % 3 === 0 ? "#DDE6EE" : "#FFFFFF");
      }
    }
  }
  function drawSlideDust(kit2, deskX, deskY, dx, now) {
    const left = dx > 0 ? deskX * TILE5 - 3 : deskX * TILE5 + TILE5;
    for (let index = 0; index < 3; index++) {
      const rise2 = (now * 3 + index * 0.33) % 1;
      kit2.context.globalAlpha = 0.5 * (1 - rise2);
      kit2.rect(Math.round(left + index), Math.round(deskY * TILE5 + 30 - rise2 * 5 - index), 2, 2, "#C9C2B4");
    }
    kit2.context.globalAlpha = 1;
  }
  function flames(kit2, centerX, baseY, now, size) {
    for (let column = -size; column <= size; column++) {
      const height2 = Math.max(1, Math.round((size + 1 - Math.abs(column)) * 2 + Math.sin(now * 13 + column * 2.1) * 1.5));
      kit2.rect(centerX + column, baseY - height2, 1, height2, "#E8572A");
      if (height2 > 2) {
        kit2.rect(centerX + column, baseY - height2 + 2, 1, height2 - 2, "#F5A623");
      }
      if (height2 > 4 && Math.abs(column) < size) {
        kit2.rect(centerX + column, baseY - height2 + 4, 1, height2 - 4, "#FFE07A");
      }
    }
  }
  function drawFireBin(kit2, tileX, tileY, gathering, now) {
    const left = tileX * TILE5 + 4;
    const top = tileY * TILE5 + 7;
    kit2.rect(left, top, 8, 8, "#7D8590");
    kit2.rect(left, top, 8, 1, "#A9B0BA");
    kit2.rect(left + 2, top + 2, 1, 5, "#656C75");
    kit2.rect(left + 5, top + 2, 1, 5, "#656C75");
    const lit = gathering.acts.light;
    const doused = gathering.acts.douse;
    if (lit !== void 0 && (doused === void 0 || now < doused + 1.2)) {
      flames(kit2, left + 4, top, now, 3);
    }
    if (doused !== void 0 && now >= doused + 0.6) {
      kit2.rect(left - 1, top - 2, 10, 3, "#F4F7FA");
      kit2.rect(left + 1, top - 4, 6, 2, "#FFFFFF");
      const wisp = (now - doused) % 2;
      kit2.context.globalAlpha = Math.max(0, 0.5 - wisp * 0.25);
      kit2.rect(left + 3 + Math.round(Math.sin(now * 3) * 2), top - 7 - Math.round(wisp * 6), 3, 2, "#9A9A9A");
      kit2.context.globalAlpha = 1;
    }
  }
  function drawCardTable(kit2, tileX, tileY, gathering, now) {
    const left = tileX * TILE5;
    const top = tileY * TILE5 + 6;
    kit2.rect(left + 1, top + 4, 1, 6, "#5A3A22");
    kit2.rect(left + TILE5 - 2, top + 4, 1, 6, "#5A3A22");
    kit2.rect(left, top, TILE5, 4, "#2E6B3F");
    kit2.rect(left, top + 4, TILE5, 1, "#1E4A2B");
    const card = (x, y, color) => {
      kit2.rect(x, y, 3, 4, "#F4F4F4");
      kit2.rect(x + 1, y + 1, 1, 2, color);
    };
    card(left + 2, top - 1, "#C0392B");
    card(left + 11, top - 1, "#2E86DE");
    card(left + 6, top, "#8E44AD");
    const played = gathering.acts.play;
    if (played !== void 0 && now < played + 1.2) {
      const rise2 = Math.round((now - played) * 8);
      kit2.context.globalAlpha = Math.max(0, 1 - (now - played) / 1.2);
      kit2.rect(left + 6, top - 4 - rise2, 4, 5, "#FFF6D0");
      kit2.rect(left + 7, top - 3 - rise2, 2, 3, "#F5C542");
      kit2.glow(left + 8, top - 2 - rise2, 9, "#F5C542", 0.4);
      kit2.context.globalAlpha = 1;
    }
  }
  function drawCake(kit2, tileX, tileY, gathering, now) {
    const left = tileX * TILE5 + 2;
    const top = tileY * TILE5 + 7;
    kit2.rect(left - 1, top + 6, 14, 2, "#E9E2D0");
    kit2.rect(left, top + 8, 1, 4, "#B8AE96");
    kit2.rect(left + 11, top + 8, 1, 4, "#B8AE96");
    const served = gathering.acts.serve !== void 0;
    const width2 = served ? 7 : 10;
    kit2.rect(left + 1, top + 1, width2, 5, "#F7A8C4");
    kit2.rect(left + 1, top, width2, 2, "#FFFFFF");
    kit2.rect(left + 1, top + 3, width2, 1, "#E8C88A");
    if (served) {
      return;
    }
    const blown = gathering.acts.blow;
    [3, 6, 9].forEach((x, index) => {
      kit2.rect(left + x - 1, top - 3, 1, 3, ["#4FA3F7", "#F5C542", "#5DBB46"][index]);
      if (blown === void 0 || now < blown + 0.3) {
        kit2.rect(left + x - 1, top - 5 + Math.floor(now * 8 + index) % 2, 1, 2, "#FFB13B");
      } else if (now < blown + 2.5) {
        kit2.context.globalAlpha = Math.max(0, 0.6 - (now - blown) * 0.25);
        kit2.rect(left + x - 1 + Math.round(Math.sin(now * 4 + index)), top - 6 - Math.round((now - blown) * 3), 1, 2, "#B0B0B0");
        kit2.context.globalAlpha = 1;
      }
    });
  }
  function drawCampfire(kit2, tileX, tileY, now) {
    const centerX = tileX * TILE5 + 8;
    const baseY = tileY * TILE5 + 13;
    for (const [dx, dy] of [[-6, 0], [-4, 2], [0, 3], [4, 2], [6, 0], [-4, -2], [4, -2]]) {
      kit2.rect(centerX + dx - 1, baseY + dy - 1, 2, 2, "#8A8A8A");
    }
    kit2.rect(centerX - 5, baseY - 1, 10, 2, "#6B4423");
    kit2.rect(centerX - 2, baseY - 2, 4, 4, "#5A3A1C");
    flames(kit2, centerX, baseY - 1, now, 3);
    for (let index = 0; index < 3; index++) {
      const rise2 = (now * 0.8 + index * 0.37) % 1;
      kit2.context.globalAlpha = 1 - rise2;
      kit2.rect(centerX + Math.round(Math.sin(now * 2 + index * 4) * 4), baseY - 8 - Math.round(rise2 * 14), 1, 1, "#FFD27A");
    }
    kit2.context.globalAlpha = 1;
  }
  function drawBoombox(kit2, tileX, tileY, now) {
    const left = tileX * TILE5 + 2;
    const top = tileY * TILE5 + 8;
    const beat = Math.floor(now * 4) % 2;
    kit2.rect(left + 3, top - 2, 6, 1, "#2A2A2A");
    kit2.rect(left, top, 12, 7, "#3A3A44");
    kit2.rect(left, top, 12, 1, "#5A5A66");
    kit2.rect(left + 1, top + 2, 4 + beat, 4 + beat, "#15151A");
    kit2.rect(left + 7 - beat, top + 2, 4 + beat, 4 + beat, "#15151A");
    kit2.rect(left + 2, top + 3, 2, 2, "#8A8A96");
    kit2.rect(left + 8, top + 3, 2, 2, "#8A8A96");
    for (let index = 0; index < 2; index++) {
      const rise2 = (now * 0.7 + index * 0.5) % 1;
      const x = left + 4 + index * 5 + Math.round(Math.sin(now * 3 + index) * 2);
      const y = top - 4 - Math.round(rise2 * 14);
      kit2.context.globalAlpha = 1 - rise2;
      kit2.rect(x, y, 2, 2, index === 0 ? "#F06595" : "#7CFFB2");
      kit2.rect(x + 1, y - 4, 1, 4, index === 0 ? "#F06595" : "#7CFFB2");
    }
    kit2.context.globalAlpha = 1;
  }
  function drawMicStand2(kit2, x, tileTop) {
    kit2.rect(x - 2, tileTop + 15, 5, 1, "#2A2A2A");
    kit2.rect(x, tileTop + 4, 1, 11, "#4A4A52");
    kit2.rect(x - 1, tileTop + 2, 3, 3, "#1E1E22");
    kit2.rect(x, tileTop + 2, 1, 1, "#8A8A96");
  }
  function drawScreen(kit2, tileX, gathering, now) {
    const width2 = 22;
    const left = tileX * TILE5 + 8 - width2 / 2;
    const top = 1;
    kit2.rect(left - 1, top - 1, width2 + 2, 1, "#3A3A44");
    kit2.rect(left, top, width2, 13, "#F2F2F2");
    kit2.rect(left, top + 13, width2, 1, "#C8C8C8");
    const charted = gathering.acts.chart;
    const growth = charted === void 0 ? 0 : Math.min(1, (now - charted) / 1.2);
    const bars = [3, 4, 3, 5, 9];
    bars.forEach((bar, index) => {
      const height2 = Math.max(1, Math.round(index === bars.length - 1 ? 2 + (bar - 2) * growth : bar));
      kit2.rect(left + 3 + index * 4, top + 11 - height2, 3, height2, index === bars.length - 1 && growth > 0 ? "#2EB872" : "#4F8FE0");
    });
    if (growth >= 1) {
      kit2.rect(left + 18, top + 2, 2, 1, "#2EB872");
      kit2.rect(left + 19, top + 3, 1, 1, "#2EB872");
    }
  }

  // src/officeWeather.ts
  var WEATHER_KINDS = [
    "clear",
    "cloudy",
    "overcast",
    "fog",
    "drizzle",
    "rain",
    "storm",
    "hail",
    "sleet",
    "snow",
    "blizzard",
    "windy",
    "sandstorm",
    "heatwave"
  ];
  var WEATHER = {
    clear: {
      label: "Clear",
      description: "a few small clouds drifting by",
      levels: { cover: 0.12 },
      lines: ["Sun's out!", "Nice out now.", "Cleared right up.", "Blue skies.", "Finally."]
    },
    cloudy: {
      label: "Cloudy",
      description: "clouds come and go over the sun",
      levels: { cover: 0.5, gloom: 0.08 },
      lines: ["Clouding over.", "Bit grey.", "Here come the clouds."]
    },
    overcast: {
      label: "Overcast",
      description: "one grey sheet of cloud, a little dim",
      levels: { cover: 1, gloom: 0.32 },
      lines: ["Grey day.", "Gloomy out.", "No sun today."]
    },
    fog: {
      label: "Fog",
      description: "banks of fog drift through and hide the sky",
      levels: { cover: 0.75, gloom: 0.22, fog: 1 },
      lines: ["Pea soup out there.", "Where'd everything go?", "Foggy!", "Can't see a thing."]
    },
    drizzle: {
      label: "Drizzle",
      description: "a fine rain, a few puddles",
      levels: { cover: 1, gloom: 0.38, rain: 0.3, wind: 0.08 },
      lines: ["Bit drizzly.", "Spitting out.", "Is that rain?"]
    },
    rain: {
      label: "Rain",
      description: "steady rain, puddles, umbrellas out",
      levels: { cover: 1, gloom: 0.5, rain: 0.7, wind: 0.25 },
      lines: ["Raining again.", "Good coding weather.", "Anyone bring an umbrella?", "Listen to that rain.", "Here it comes."]
    },
    storm: {
      label: "Thunderstorm",
      description: "heavy rain, dark sky, lightning and thunder",
      levels: { cover: 1, gloom: 0.75, rain: 1, wind: 0.6, lightning: 1 },
      lines: ["Storm's here.", "That's a big one.", "Save your work!", "Whoa, it's coming down."]
    },
    hail: {
      label: "Hail",
      description: "ice bouncing off everything, now and then a flash",
      levels: { cover: 1, gloom: 0.62, rain: 0.35, hail: 1, wind: 0.45, lightning: 0.35 },
      lines: ["Hail!", "Is that ice?", "Ow! Ow!", "My car!"]
    },
    sleet: {
      label: "Sleet",
      description: "half rain, half snow",
      levels: { cover: 1, gloom: 0.45, rain: 0.45, snow: 0.35, wind: 0.3 },
      lines: ["Ugh, sleet.", "Can't decide what it wants to be.", "Slushy out."]
    },
    snow: {
      label: "Snow",
      description: "flakes drifting down; outside, the ground goes white",
      levels: { cover: 1, gloom: 0.3, snow: 0.6, wind: 0.12 },
      lines: ["Snow!", "It's snowing!", "Snow day?", "Look at it come down."]
    },
    blizzard: {
      label: "Blizzard",
      description: "snow sideways in a howling wind",
      levels: { cover: 1, gloom: 0.55, snow: 1, wind: 1, fog: 0.35 },
      lines: ["We're snowed in.", "Can't see the door!", "Nobody's going home tonight."]
    },
    windy: {
      label: "Windy",
      description: "clouds racing, leaves and litter blowing past",
      levels: { cover: 0.35, wind: 0.9 },
      lines: ["Windy one.", "Hold onto your papers!", "Blowing a gale."]
    },
    sandstorm: {
      label: "Sandstorm",
      description: "sand blowing through in an orange haze",
      levels: { cover: 0.4, gloom: 0.4, sand: 1, wind: 1 },
      lines: ["Sand in everything.", "Cover the keyboards!", "Not again."]
    },
    heatwave: {
      label: "Heatwave",
      description: "not a cloud, a warm glow, the air shimmers",
      levels: { cover: 0, heat: 1 },
      lines: ["It's roasting.", "Is the AC on?", "I'm melting.", "Too hot to code."]
    }
  };
  var THUNDER_LINES = ["Whoa!", "That was close!", "Eek!", "Did the power blink?", "One Mississippi...", "Yikes."];
  var LEVEL_KEYS = ["cover", "gloom", "rain", "snow", "hail", "fog", "wind", "sand", "heat", "lightning"];
  function weatherLevels(kind) {
    const levels = WEATHER[kind].levels;
    return { cover: 0, gloom: 0, rain: 0, snow: 0, hail: 0, fog: 0, wind: 0, sand: 0, heat: 0, lightning: 0, ...levels };
  }
  function isWeatherKind(value) {
    return WEATHER_KINDS.includes(value);
  }
  function weatherSetting(value) {
    return value === "off" || isWeatherKind(value) ? value : "auto";
  }
  var SCENE_CLIMATES = {
    office: "temperate",
    serverRoom: "temperate",
    forest: "temperate",
    field: "temperate",
    riverbed: "temperate",
    cave: "temperate",
    moon: "airless",
    beach: "coastal",
    snowfield: "polar",
    desert: "arid",
    reef: "coastal",
    library: "temperate",
    rooftop: "temperate"
  };
  function sceneClimate(scene) {
    return SCENE_CLIMATES[scene];
  }
  var SYSTEMS = {
    fair: [["clear", 1]],
    fairClouds: [["clear", 1], ["cloudy", 1.5], ["clear", 1]],
    grey: [["cloudy", 1], ["overcast", 2], ["drizzle", 1.5], ["overcast", 1], ["cloudy", 1]],
    showers: [["cloudy", 1], ["rain", 1], ["cloudy", 0.8], ["drizzle", 0.6], ["rain", 1], ["cloudy", 1]],
    thunder: [["cloudy", 0.8], ["overcast", 0.7], ["rain", 0.8], ["storm", 1.8], ["rain", 0.8], ["cloudy", 1]],
    hailstorm: [["cloudy", 0.8], ["overcast", 0.6], ["storm", 1], ["hail", 0.8], ["storm", 0.6], ["rain", 0.8], ["cloudy", 1]],
    fog: [["fog", 2], ["cloudy", 1], ["clear", 1]],
    blustery: [["windy", 1.5], ["cloudy", 1], ["windy", 1]],
    snow: [["overcast", 1], ["snow", 3], ["cloudy", 1]],
    blizzard: [["overcast", 0.8], ["snow", 1], ["blizzard", 2], ["snow", 1], ["cloudy", 0.8]],
    sleet: [["overcast", 1], ["sleet", 1.5], ["snow", 1], ["cloudy", 1]],
    sandstorm: [["windy", 1], ["sandstorm", 2], ["windy", 1], ["clear", 1]],
    heat: [["clear", 1], ["heatwave", 3], ["clear", 1]]
  };
  function systemWeights(climate, cold) {
    const warm = 1 - cold;
    const over = (value, from) => Math.max(0, value - from) / (1 - from);
    switch (climate) {
      case "temperate":
        return [
          ["fair", 3],
          ["fairClouds", 3],
          ["grey", 2 + cold],
          ["showers", 2.5],
          ["thunder", 0.4 + 2 * warm],
          ["hailstorm", 0.2 + 0.5 * warm],
          ["fog", 1 + cold],
          ["blustery", 1.5],
          ["snow", 4 * over(cold, 0.5)],
          ["blizzard", 2 * over(cold, 0.7)],
          ["sleet", 1.5 * over(cold, 0.45)],
          ["heat", 2.5 * over(warm, 0.7)]
        ];
      case "coastal":
        return [
          ["fair", 4],
          ["fairClouds", 3],
          ["grey", 1],
          ["showers", 2.5],
          ["thunder", 1 + warm],
          ["hailstorm", 0.2],
          ["fog", 1.5],
          ["blustery", 2],
          ["heat", 1.5 * over(warm, 0.5)]
        ];
      case "polar":
        return [
          ["fair", 2],
          ["fairClouds", 2],
          ["grey", 1],
          ["snow", 4],
          ["blizzard", 2],
          ["fog", 1.5],
          ["blustery", 1.5],
          ["sleet", 0.6 * warm]
        ];
      case "arid":
        return [
          ["fair", 6],
          ["fairClouds", 2],
          ["heat", 1 + 3 * warm],
          ["sandstorm", 2],
          ["blustery", 2],
          ["thunder", 0.4],
          ["showers", 0.3]
        ];
      case "airless":
        return [["fair", 1]];
    }
  }
  function seasonColdness(date) {
    const turn = guessLatitude(date) < 0 ? 0.5 : 0;
    return (1 + Math.cos(2 * Math.PI * ((dayOfYear(date) - 15) / 365 - turn))) / 2;
  }
  var SYSTEM_MS = 90 * 6e4;
  var BLEND_MS = 4 * 6e4;
  var RAINBOW_MS = 10 * 6e4;
  var WET = /* @__PURE__ */ new Set(["drizzle", "rain", "storm", "hail"]);
  function hash(...values) {
    let state2 = 625341585;
    for (const value of values) {
      state2 = Math.imul(state2 ^ (value | 0), 2246822507);
      state2 ^= state2 >>> 13;
      state2 = Math.imul(state2, 3266489909);
      state2 ^= state2 >>> 16;
    }
    return (state2 >>> 0) / 4294967296;
  }
  var CLIMATE_SALT = { temperate: 11, coastal: 23, polar: 37, arid: 53, airless: 71 };
  function systemAt(slot, climate, cold) {
    const weights = systemWeights(climate, cold).filter(([, weight]) => weight > 0);
    const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = hash(slot, CLIMATE_SALT[climate]) * total;
    for (const [id, weight] of weights) {
      roll -= weight;
      if (roll < 0) {
        return id;
      }
    }
    return weights[weights.length - 1][0];
  }
  function stagesOf(slot, climate, cold) {
    const system = SYSTEMS[systemAt(slot, climate, cold)];
    const total = system.reduce((sum, [, length]) => sum + length, 0);
    const windSign = hash(slot, CLIMATE_SALT[climate], 5) < 0.5 ? -1 : 1;
    const stages = [];
    let start = slot * SYSTEM_MS;
    for (const [kind, length] of system) {
      const end = start + length / total * SYSTEM_MS;
      stages.push({ kind, start, end, windSign });
      start = end;
    }
    stages[stages.length - 1].end = (slot + 1) * SYSTEM_MS;
    return stages;
  }
  function levelsOf(stage) {
    const levels = weatherLevels(stage.kind);
    return { ...levels, wind: levels.wind * stage.windSign };
  }
  function blend2(first, second, amount) {
    const result = { ...first };
    for (const key of LEVEL_KEYS) {
      result[key] = first[key] + (second[key] - first[key]) * amount;
    }
    return result;
  }
  function smooth(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }
  function forecastAt(time, climate, cold) {
    const slot = Math.floor(time / SYSTEM_MS);
    const stages = [...stagesOf(slot - 1, climate, cold), ...stagesOf(slot, climate, cold), ...stagesOf(slot + 1, climate, cold)];
    const runs = [];
    for (const stage2 of stages) {
      const last = runs[runs.length - 1];
      if (last !== void 0 && last.kind === stage2.kind && last.windSign === stage2.windSign) {
        last.end = stage2.end;
      } else {
        runs.push({ ...stage2 });
      }
    }
    const index = runs.findIndex((stage2) => time >= stage2.start && time < stage2.end);
    const stage = runs[index];
    let levels = levelsOf(stage);
    const previous = runs[index - 1];
    const next = runs[index + 1];
    const half = BLEND_MS / 2;
    if (previous !== void 0 && time - stage.start < half) {
      levels = blend2(levelsOf(previous), levels, smooth(0.5 + (time - stage.start) / BLEND_MS));
    } else if (next !== void 0 && stage.end - time < half) {
      levels = blend2(levels, levelsOf(next), smooth(0.5 - (stage.end - time) / BLEND_MS));
    }
    let rainbow = 0;
    if ((stage.kind === "clear" || stage.kind === "cloudy") && previous !== void 0 && WET.has(previous.kind)) {
      const age = time - stage.start;
      rainbow = smooth((age - half * 0.5) / 6e4) * smooth((RAINBOW_MS - age) / (3 * 6e4));
    }
    return { kind: stage.kind, ...levels, rainbow };
  }
  function steadyWeather(kind) {
    return { kind, ...weatherLevels(kind), rainbow: 0 };
  }
  function weatherNow(setting, scene, date) {
    const climate = sceneClimate(scene);
    if (climate === "airless") {
      return steadyWeather("clear");
    }
    if (setting === "off") {
      return steadyWeather(scene === "snowfield" ? "snow" : "clear");
    }
    if (setting !== "auto") {
      return steadyWeather(setting);
    }
    return forecastAt(date.getTime(), climate, seasonColdness(date));
  }
  var GROUND_STEP_MS = 2 * 6e4;
  var GROUND_HISTORY_MS = 2 * 60 * 6e4;
  function groundAt(time, climate, cold) {
    let wet = 0;
    let snow = 0;
    for (let at = time - GROUND_HISTORY_MS; at <= time; at += GROUND_STEP_MS) {
      const weather2 = forecastAt(at, climate, cold);
      const minutes = GROUND_STEP_MS / 6e4;
      const water = Math.min(1, weather2.rain * 1.2 + weather2.hail * 0.5);
      wet = Math.max(water, wet - minutes / 40, 0);
      const melt = (weather2.rain * 2 + weather2.heat * 3 + Math.max(0, 0.6 - cold) + 0.15) * (minutes / 60);
      snow = Math.max(0, Math.min(1, snow + weather2.snow * (minutes / 15) - melt));
    }
    return { wet: climate === "arid" ? Math.min(wet, 0.3) : wet, snow };
  }
  function steadyGround(weather2) {
    return { wet: Math.min(1, weather2.rain * 1.2 + weather2.hail * 0.5), snow: weather2.snow > 0.5 ? 1 : weather2.snow };
  }
  var STRIKE_TICK_MS = 1500;
  var STRIKE_CHANCE = 0.09;
  function strikeIn(tick, lightning) {
    if (lightning <= 0 || hash(tick, 7) >= lightning * STRIKE_CHANCE) {
      return void 0;
    }
    return { id: tick, at: (tick + hash(tick, 13) * 0.8) * STRIKE_TICK_MS, x: 0.1 + hash(tick, 17) * 0.8 };
  }
  function lightningAt(time, lightning) {
    const tick = Math.floor(time / STRIKE_TICK_MS);
    let flash2 = 0;
    let latest;
    for (const candidate of [tick - 1, tick]) {
      const strike3 = strikeIn(candidate, lightning);
      if (strike3 === void 0 || strike3.at > time) {
        continue;
      }
      latest = strike3;
      flash2 = Math.max(flash2, flashAt((time - strike3.at) / 1e3));
    }
    return { flash: flash2, strike: latest };
  }
  function flashAt(age) {
    if (age < 0.06) {
      return 1;
    }
    if (age < 0.12) {
      return 0.25;
    }
    if (age < 0.2) {
      return 0.85;
    }
    return 0.85 * Math.exp(-(age - 0.2) * 7);
  }
  var THUNDER_DELAY = 1.2;
  function grounded(weather2) {
    return weather2.rain > 0.6 || weather2.hail > 0.3 || weather2.snow > 0.8 || weather2.sand > 0.5 || Math.abs(weather2.wind) > 0.85;
  }
  function umbrellaWeather(weather2) {
    return weather2.rain + weather2.hail * 0.6 + weather2.snow * 0.3 > 0.4;
  }
  function weatherLight(scene, light2, weather2, flash2 = 0) {
    const exposure = sceneExposure(scene);
    if (sceneClimate(scene) === "airless") {
      return light2;
    }
    if (scene === "serverRoom" || scene === "cave") {
      const dip = scene === "serverRoom" ? flash2 * 0.55 : 0;
      return dip > 0.01 ? { ...light2, ambient: multiply(light2.ambient, mix("#FFFFFF", "#2A3246", dip)), darkness: Math.max(light2.darkness, dip) } : light2;
    }
    const reach = scene === "reef" ? 0.6 : Math.sqrt(exposure);
    const cover = weather2.cover;
    const grey = greyOf(light2.sky, 1 - weather2.gloom * 0.45);
    let sky = mix(light2.sky, grey, Math.pow(cover, 1.3) * 0.9);
    sky = mix(sky, multiply("#D0D4D8", greyOf(light2.sky, 1)), weather2.fog * 0.6);
    sky = mix(sky, multiply("#D9A35E", greyOf(light2.sky, 1.15)), weather2.sand * 0.75);
    sky = mix(sky, "#F4E6B8", weather2.heat * 0.2 * (1 - light2.stars));
    const cloud = mix(light2.cloud, mix(greyOf(light2.cloud, 0.55), "#4A505C", 0.3), weather2.gloom * 0.9);
    const stars = light2.stars * Math.pow(1 - cover, 2) * (1 - weather2.fog) * (1 - weather2.sand);
    const dim = Math.min(1, weather2.gloom * 0.5 + weather2.fog * 0.08) * reach;
    let ambient = multiply(light2.ambient, mix("#FFFFFF", "#5C6678", Math.min(1, dim * 1.5)));
    ambient = multiply(ambient, mix("#FFFFFF", "#E8B070", weather2.sand * 0.55 * reach));
    ambient = multiply(ambient, mix("#FFFFFF", "#FFE2B8", weather2.heat * 0.3 * reach));
    let darkness = Math.min(0.88, 1 - (1 - light2.darkness) * (1 - dim));
    const lit = flash2 * reach;
    if (lit > 0.01) {
      ambient = mix(ambient, "#F2F4FF", lit * 0.85);
      darkness *= 1 - lit * 0.85;
      sky = mix(sky, "#E6EAFF", flash2 * 0.8);
    }
    return { ...light2, ambient, darkness, sky, cloud, stars, sun: light2.sun };
  }
  function greyOf(hex, scale2) {
    const value = parseInt(hex.slice(1), 16);
    const luma = 0.3 * (value >> 16 & 255) + 0.59 * (value >> 8 & 255) + 0.11 * (value & 255);
    const level = Math.max(0, Math.min(255, Math.round(luma * scale2)));
    return `#${(1 << 24 | level << 16 | level << 8 | level).toString(16).slice(1).toUpperCase()}`;
  }
  function multiply(first, second) {
    const a = parseInt(first.slice(1), 16);
    const b = parseInt(second.slice(1), 16);
    const channel = (shift) => Math.round((a >> shift & 255) * (b >> shift & 255) / 255);
    return `#${(1 << 24 | channel(16) << 16 | channel(8) << 8 | channel(0)).toString(16).slice(1).toUpperCase()}`;
  }
  function weatherWord(weather2) {
    return weather2.kind === "clear" ? void 0 : WEATHER[weather2.kind].label.toLowerCase();
  }

  // src/officeView/weather.ts
  var TILE6 = 16;
  var noise = (value) => {
    const wave = Math.sin(value * 12.9898) * 43758.5453;
    return wave - Math.floor(wave);
  };
  function wrap2(value, span) {
    return (value % span + span) % span;
  }
  function bodyVisibility(weather2) {
    return Math.max(0, Math.min(1, 1 - (weather2.cover - 0.55) / 0.35)) * (1 - weather2.fog * 0.8) * (1 - weather2.sand * 0.6);
  }
  function drawClouds(kit2, weather2, width2, seconds, color) {
    const { rect: rect2, context: context2 } = kit2;
    const speed = 1.5 + weather2.wind * 14;
    const count = Math.ceil(width2 / 70 * (0.6 + weather2.cover * 3));
    const span = width2 + 30;
    for (let cloud = 0; cloud < count; cloud++) {
      const size = 0.8 + noise(cloud * 5) * 0.6 + weather2.cover * 0.7;
      const cloudWidth = Math.round(9 * size);
      const x = Math.floor(wrap2(seconds * speed * (0.7 + noise(cloud * 3) * 0.6) + cloud * span / count + noise(cloud) * 30, span) - 15);
      const y = 1 + cloud % 3 + Math.floor(noise(cloud * 11) * 2);
      rect2(x, y + 1, cloudWidth, 2, color);
      rect2(x + 2, y, Math.max(2, cloudWidth - 5), 1, color);
      if (size > 1.3) {
        rect2(x + 1, y + 3, cloudWidth - 2, 1, color);
      }
    }
    const deck = (weather2.cover - 0.6) / 0.4;
    if (deck > 0) {
      context2.globalAlpha = Math.min(1, deck);
      rect2(0, 0, width2, 3, color);
      for (let x = 0; x < width2; x += 3) {
        const drift = Math.floor(x + seconds * speed);
        rect2(x, 3, 3, 1 + Math.floor(noise(Math.floor(drift / 3)) * 3), color);
      }
      context2.globalAlpha = 1;
    }
  }
  function drawRainbow(kit2, strength, width2, sunX) {
    if (strength <= 0.02) {
      return;
    }
    const { rect: rect2, context: context2 } = kit2;
    const colors = ["#FF5A5A", "#FFA94D", "#FFE066", "#69DB7C", "#4DABF7", "#9775FA"];
    const centerX = Math.round(width2 - sunX);
    const centerY = 22;
    context2.globalAlpha = strength * 0.5;
    colors.forEach((color, band) => {
      const radius = 24 - band;
      for (let dx = -radius; dx <= radius; dx++) {
        const y = Math.round(centerY - Math.sqrt(radius * radius - dx * dx));
        if (y < TILE6) {
          rect2(centerX + dx, y, 1, 1, color);
        }
      }
    });
    context2.globalAlpha = 1;
  }
  function drawBolt(kit2, strike3, width2, age, bottom) {
    if (age < 0 || age > 0.28 || age > 0.07 && age < 0.13) {
      return;
    }
    const { rect: rect2 } = kit2;
    let x = Math.round(strike3.x * width2);
    for (let y = 0; y < bottom; y++) {
      rect2(x, y, 1, 1, "#FFFFFF");
      if (y % 3 === 2) {
        x += noise(strike3.id * 7 + y) < 0.5 ? -1 : 1;
        rect2(x, y, 1, 1, "#DDE6FF");
      }
      if (y === 4) {
        for (let branch = 1; branch < 4; branch++) {
          rect2(x + branch, y + branch, 1, 1, "#C8D4FF");
        }
      }
    }
  }
  function drawPaneWeather(kit2, left, top, paneWidth, paneHeight, weather2, seconds, cloud, flash2) {
    kit2.clip(left, top, paneWidth, paneHeight, () => paintPane(kit2, left, top, paneWidth, paneHeight, weather2, seconds, cloud, flash2));
  }
  function paintPane(kit2, left, top, paneWidth, paneHeight, weather2, seconds, cloud, flash2) {
    const { rect: rect2, context: context2 } = kit2;
    if (weather2.cover > 0.4) {
      context2.globalAlpha = Math.min(1, (weather2.cover - 0.4) / 0.5);
      rect2(left, top, paneWidth, 2, cloud);
      for (let x = 0; x < paneWidth; x += 2) {
        rect2(left + x, top + 2, 2, Math.floor(noise(left + x + Math.floor(seconds * (0.3 + Math.abs(weather2.wind)))) * 3), cloud);
      }
    }
    const tilt = weather2.wind * 0.6;
    if (weather2.rain > 0.05) {
      context2.globalAlpha = 0.45 + weather2.rain * 0.35;
      const drops = Math.ceil(weather2.rain * 6);
      for (let drop = 0; drop < drops; drop++) {
        const fall = wrap2(seconds * (40 + noise(drop + left) * 20) + noise(drop * 3 + left) * paneHeight * 2, paneHeight + 4) - 3;
        const x = Math.floor(wrap2(noise(drop * 7 + left) * paneWidth + fall * tilt, paneWidth));
        rect2(left + x, top + Math.floor(fall), 1, 2 + Math.round(weather2.rain), "#C4DAF2");
      }
      for (let bead = 0; bead < 2; bead++) {
        const slide = wrap2(seconds * (2 + bead) + noise(bead + left) * paneHeight, paneHeight);
        rect2(left + 2 + Math.floor(noise(bead * 9 + left) * (paneWidth - 4)), top + Math.floor(slide), 1, 1, "#E8F2FF");
      }
    }
    if (weather2.snow > 0.05 || weather2.hail > 0.05) {
      context2.globalAlpha = 0.9;
      const flakes = Math.ceil((weather2.snow + weather2.hail) * 5);
      for (let flake = 0; flake < flakes; flake++) {
        const fall = wrap2(seconds * (weather2.hail > weather2.snow ? 50 : 6 + noise(flake) * 5) + noise(flake * 5 + left) * paneHeight, paneHeight);
        const x = wrap2(noise(flake * 3 + left) * paneWidth + seconds * weather2.wind * 20 + Math.sin(seconds + flake) * 1.5, paneWidth);
        rect2(left + Math.floor(x), top + Math.floor(fall), 1, 1, "#FFFFFF");
      }
    }
    if (weather2.fog > 0.05 || weather2.sand > 0.05) {
      context2.globalAlpha = Math.min(0.7, weather2.fog * 0.6 + weather2.sand * 0.55);
      rect2(left, top, paneWidth, paneHeight, weather2.sand > weather2.fog ? "#D8A868" : "#DDE2E6");
    }
    if (flash2 > 0.05) {
      context2.globalAlpha = flash2 * 0.9;
      rect2(left, top, paneWidth, paneHeight, "#F4F6FF");
    }
    context2.globalAlpha = 1;
  }
  var LEAVES = {
    forest: ["#C8742E", "#E0A23A", "#7FA84A", "#A0522D"],
    field: ["#E0A23A", "#9CC45A", "#C8742E"],
    riverbed: ["#7FA84A", "#C8742E", "#E0A23A"],
    beach: ["#E8D4A0", "#D8C08A"],
    desert: ["#D8B47A", "#B89060"],
    snowfield: ["#FFFFFF", "#DDE8F2"],
    rooftop: ["#F0F0E8", "#DADAD0", "#E8D8A0"]
  };
  function drawPuddles(kit2, ground2, weather2, width2, height2, seconds) {
    const { rect: rect2, context: context2 } = kit2;
    if (ground2.wet > 0.05) {
      const puddles = Math.floor(width2 * height2 / 2600);
      for (let puddle = 0; puddle < puddles; puddle++) {
        const need = noise(puddle * 19 + 3);
        if (need > ground2.wet) {
          continue;
        }
        const size = Math.min(1, (ground2.wet - need) * 3);
        const puddleWidth = 4 + Math.round(size * (4 + noise(puddle * 7) * 7));
        const x = Math.floor(noise(puddle * 5 + 1) * width2);
        const y = TILE6 + 2 + Math.floor(noise(puddle * 13 + 2) * (height2 - TILE6 - 5));
        context2.globalAlpha = 0.5;
        rect2(x + 2, y, puddleWidth - 4, 1, "#5E7C9C");
        rect2(x, y + 1, puddleWidth, 1, "#5E7C9C");
        if (puddleWidth > 7) {
          rect2(x + 2, y + 2, puddleWidth - 4, 1, "#5E7C9C");
        }
        context2.globalAlpha = 0.55;
        rect2(x + 1, y, Math.max(1, Math.floor(puddleWidth / 3)), 1, "#A8C8E8");
        if (weather2.rain > 0.1) {
          const ring = Math.floor(seconds * 4 + puddle) % 4;
          if (noise(puddle + Math.floor(seconds * 4)) < weather2.rain) {
            context2.globalAlpha = 0.6;
            rect2(x + Math.floor(noise(puddle * 3 + Math.floor(seconds * 4)) * puddleWidth), y + (ring > 1 ? 1 : 0), 1, 1, "#D8EAFA");
          }
        }
      }
      context2.globalAlpha = 1;
    }
  }
  function drawSnowCover(kit2, ground2, width2, height2, sceneId2) {
    const { rect: rect2, context: context2 } = kit2;
    if (ground2.snow > 0.03 && sceneId2 !== "snowfield") {
      const cell = 4;
      for (let y = TILE6; y < height2; y += cell) {
        for (let x = 0; x < width2; x += cell) {
          const patch = noise(Math.floor(x / 12) * 3.1 + Math.floor(y / 12) * 7.7) * 0.6 + noise(x * 0.37 + y * 1.91) * 0.4;
          if (patch < ground2.snow) {
            context2.globalAlpha = Math.min(0.92, 0.5 + (ground2.snow - patch) * 2);
            rect2(x, y, cell, cell, noise(x * 1.3 + y * 0.7) < 0.15 ? "#DCE6F0" : "#F2F6FA");
          }
        }
      }
      context2.globalAlpha = 1;
    }
  }
  function drawPrecipitation(kit2, weather2, width2, height2, seconds, sceneId2) {
    const { rect: rect2, context: context2 } = kit2;
    const area = width2 * height2;
    if (weather2.heat > 0.05) {
      context2.globalAlpha = weather2.heat * 0.14;
      for (let y = TILE6 + 6; y < height2; y += 20) {
        const rise2 = wrap2(y - seconds * 6, height2 - TILE6) + TILE6;
        for (let x = 0; x < width2; x += 4) {
          rect2(x, Math.round(rise2 + Math.sin(x / 6 + seconds * 3) * 1.5), 3, 1, "#FFF2CC");
        }
      }
    }
    if (weather2.rain > 0.03) {
      const tilt = weather2.wind * 0.7;
      const length = 2 + Math.round(weather2.rain * 3);
      context2.globalAlpha = 0.45 + weather2.rain * 0.35;
      const drops = Math.floor(area / 330 * weather2.rain);
      for (let drop = 0; drop < drops; drop++) {
        const speed = 120 + noise(drop * 3) * 50;
        const y = wrap2(seconds * speed + noise(drop) * height2, height2 + length);
        const x = wrap2(noise(drop * 7) * width2 + y * tilt, width2);
        for (let step = 0; step < length; step++) {
          rect2(Math.floor(x + step * tilt), Math.floor(y + step - length), 1, 1, "#C8DCF4");
        }
      }
      context2.globalAlpha = 0.55;
      const splashes = Math.floor(area / 1800 * weather2.rain);
      for (let splash = 0; splash < splashes; splash++) {
        const beat = seconds * 3 + noise(splash) * 3;
        const slot = Math.floor(beat);
        if (beat - slot > 0.4) {
          continue;
        }
        const x = Math.floor(noise(splash * 13 + slot * 7) * width2);
        const y = TILE6 + Math.floor(noise(splash * 17 + slot * 3) * (height2 - TILE6));
        rect2(x - 1, y, 1, 1, "#D0E4F8");
        rect2(x + 1, y, 1, 1, "#D0E4F8");
        rect2(x, y - 1, 1, 1, "#D0E4F8");
      }
    }
    if (weather2.hail > 0.03) {
      context2.globalAlpha = 0.95;
      const stones = Math.floor(area / 900 * weather2.hail);
      for (let stone = 0; stone < stones; stone++) {
        const land = TILE6 + noise(stone * 3) * (height2 - TILE6);
        const cycle = land + 10;
        const at = wrap2(seconds * 150 + noise(stone) * cycle, cycle);
        const x = noise(stone * 7) * width2 + weather2.wind * at * 0.3;
        if (at < land) {
          rect2(Math.floor(wrap2(x, width2)), Math.floor(at), stone % 3 === 0 ? 2 : 1, stone % 3 === 0 ? 2 : 1, "#F2F8FF");
        } else {
          const bounce = at - land;
          rect2(Math.floor(wrap2(x + bounce * 0.4, width2)), Math.floor(land - bounce * (10 - bounce) / 8), 1, 1, "#F2F8FF");
        }
      }
    }
    if (weather2.snow > 0.03) {
      context2.globalAlpha = 0.9;
      const flakes = Math.floor(area / 420 * weather2.snow);
      const gust = weather2.wind * 45;
      for (let flake = 0; flake < flakes; flake++) {
        const fall = (8 + noise(flake * 5) * 8) * (1 + Math.abs(weather2.wind) * 1.5);
        const x = wrap2(noise(flake) * width2 + Math.sin(seconds * 0.7 + flake) * 4 + seconds * (3 + gust * (0.7 + noise(flake * 2) * 0.6)), width2);
        const y = wrap2(noise(flake * 3) * height2 + seconds * fall, height2);
        const big = weather2.snow > 0.5 && flake % 5 === 0;
        rect2(Math.floor(x), Math.floor(y), big ? 2 : 1, 1, "#FFFFFF");
        if (Math.abs(weather2.wind) > 0.7 && flake % 2 === 0) {
          rect2(Math.floor(x) - Math.sign(weather2.wind) * 2, Math.floor(y), 2, 1, "#E8F0F8");
        }
      }
    }
    if (weather2.sand > 0.03) {
      context2.globalAlpha = weather2.sand * 0.18;
      rect2(0, 0, width2, height2, "#D8A060");
      context2.globalAlpha = 0.6;
      const grains = Math.floor(area / 500 * weather2.sand);
      const dir = weather2.wind >= 0 ? 1 : -1;
      for (let grain = 0; grain < grains; grain++) {
        const x = wrap2(noise(grain) * width2 + dir * seconds * (110 + noise(grain * 3) * 60), width2);
        const y = Math.floor(noise(grain * 7) * height2 + Math.sin(seconds * 2 + grain) * 2);
        rect2(Math.floor(x), y, 3 + grain % 4, 1, grain % 3 === 0 ? "#C8955A" : "#E8C890");
      }
    }
    const gusty = Math.abs(weather2.wind) - 0.35;
    const leaves = LEAVES[sceneId2];
    if (gusty > 0 && leaves !== void 0 && weather2.sand < 0.5) {
      context2.globalAlpha = 1;
      const dir = weather2.wind >= 0 ? 1 : -1;
      const count = Math.ceil(width2 / 30 * gusty);
      for (let leaf = 0; leaf < count; leaf++) {
        const x = wrap2(noise(leaf * 5) * width2 + dir * seconds * (60 + noise(leaf) * 50), width2 + 20) - 10;
        const y = TILE6 + noise(leaf * 9) * (height2 - TILE6 * 2) + Math.sin(seconds * 4 + leaf) * 6;
        const flip = Math.floor(seconds * 8 + leaf) % 2;
        rect2(Math.floor(x), Math.floor(y), flip === 0 ? 2 : 1, flip === 0 ? 1 : 2, leaves[leaf % leaves.length]);
      }
    }
    context2.globalAlpha = 1;
  }
  function drawFog(kit2, weather2, width2, height2, seconds) {
    const { rect: rect2, context: context2 } = kit2;
    if (weather2.fog > 0.03) {
      context2.globalAlpha = weather2.fog * 0.22;
      rect2(0, 0, width2, height2, "#E4E8EC");
      const drift = (4 + Math.abs(weather2.wind) * 14) * (weather2.wind >= 0 ? 1 : -1);
      for (let bank = 0; bank < Math.ceil(height2 / 20) * 2; bank++) {
        const bankWidth = 40 + Math.floor(noise(bank * 3) * 50);
        const x = Math.floor(wrap2(noise(bank) * width2 + seconds * drift * (0.6 + noise(bank * 5) * 0.8), width2 + bankWidth) - bankWidth);
        const y = Math.floor(bank * 10 % height2 + Math.sin(seconds * 0.2 + bank) * 3);
        context2.globalAlpha = weather2.fog * 0.26;
        rect2(x, y, bankWidth, 10, "#EEF1F4");
        rect2(x + 6, y - 3, bankWidth - 12, 3, "#EEF1F4");
        rect2(x + 10, y + 10, bankWidth - 20, 2, "#EEF1F4");
      }
    }
    context2.globalAlpha = 1;
  }
  function drawDrips(kit2, wet, width2, height2, seconds) {
    const { rect: rect2, context: context2 } = kit2;
    const drips = Math.ceil(width2 / 40 * wet);
    context2.globalAlpha = 0.75;
    for (let drip = 0; drip < drips; drip++) {
      const x = Math.floor(noise(drip * 11) * width2);
      const land = TILE6 * 2 + Math.floor(noise(drip * 3) * (height2 - TILE6 * 3));
      const cycle = 2.5 + noise(drip) * 2;
      const at = wrap2(seconds + noise(drip * 5) * cycle, cycle);
      const y = TILE6 - 2 + at * at * 60;
      if (y < land) {
        rect2(x, Math.floor(y), 1, 2, "#8EC8F0");
      } else if (y < land + 12) {
        rect2(x - 1, land, 1, 1, "#8EC8F0");
        rect2(x + 1, land, 1, 1, "#8EC8F0");
      }
    }
    context2.globalAlpha = 1;
  }
  function drawFlash(kit2, flash2, strength, width2, height2) {
    if (flash2 * strength <= 0.01) {
      return;
    }
    kit2.context.globalAlpha = Math.min(0.6, flash2 * strength);
    kit2.rect(0, 0, width2, height2, "#EEF2FF");
    kit2.context.globalAlpha = 1;
  }
  var UMBRELLA_COLORS = ["#E0464E", "#3A7BD5", "#F2C14E", "#4CAF50", "#9B59B6", "#2D2D2D", "#FF8A3D", "#F06595"];
  function drawUmbrella(kit2, box, seed, wind) {
    const { rect: rect2 } = kit2;
    let sum = 0;
    for (let index = 0; index < seed.length; index++) {
      sum = sum * 31 + seed.charCodeAt(index) >>> 0;
    }
    const color = UMBRELLA_COLORS[sum % UMBRELLA_COLORS.length];
    const lean = Math.abs(wind) > 0.5 ? Math.sign(wind) : 0;
    const left = box.left + lean;
    const top = box.top - 6;
    rect2(left + 9, top + 3, 1, 10, "#3A3A3A");
    rect2(left + 3, top, 6, 1, color);
    rect2(left + 1, top + 1, 10, 1, color);
    rect2(left, top + 2, 12, 1, color);
    for (let x = 0; x < 12; x += 3) {
      rect2(left + x, top + 3, 2, 1, color);
    }
    rect2(left + 5, top - 1, 1, 1, "#3A3A3A");
  }

  // src/officeView/scenery.ts
  var TILE7 = 16;
  var noise2 = (value) => {
    const wave = Math.sin(value * 12.9898) * 43758.5453;
    return wave - Math.floor(wave);
  };
  function backdropHasSky(backdrop) {
    return backdrop === "sea" || backdrop === "peaks" || backdrop === "mesa" || backdrop === "skyline";
  }
  function skyBottom(backdrop, x) {
    switch (backdrop) {
      case "sea":
        return SEA_HORIZON;
      case "peaks":
        return peakTop(x);
      case "mesa":
        return Math.min(mesaTop(x), duneTop(x));
      case "skyline":
        return skylineTop(x);
      default:
        return 0;
    }
  }
  function drawBackdrop(kit2, palette2, width2, seconds, light2, pane) {
    switch (palette2.backdrop) {
      case "sea":
        drawSea(kit2, palette2, width2, seconds);
        return;
      case "peaks":
        drawPeaks(kit2, palette2, width2, seconds, light2);
        return;
      case "mesa":
        drawMesa(kit2, palette2, width2);
        return;
      case "water":
        drawWater(kit2, palette2, width2, seconds);
        return;
      case "bookcases":
        drawBookcases(kit2, palette2, width2, light2, pane);
        return;
      case "skyline":
        drawSkyline(kit2, palette2, width2);
        return;
    }
  }
  var SEA_HORIZON = 6;
  function drawSea(kit2, palette2, width2, seconds) {
    const { rect: rect2 } = kit2;
    rect2(0, SEA_HORIZON, width2, TILE7 - SEA_HORIZON, palette2.wall);
    rect2(0, SEA_HORIZON, width2, 1, "#1E7AA8");
    for (let glint = 0; glint < width2 / 8; glint++) {
      const x = Math.floor((noise2(glint) * width2 + seconds * (3 + glint % 3 * 2)) % width2);
      rect2(x, SEA_HORIZON + 1 + Math.floor(glint % 4 * 1.5), 2 + glint % 2, 1, glint % 3 === 0 ? "#BFE8F8" : "#6CC4E8");
    }
    const wash = Math.round(Math.sin(seconds * 0.8) * 1.2);
    rect2(0, 13, width2, 3, "#D8C08A");
    rect2(0, 12 + wash, width2, 2, "#7ACBE6");
    for (let x = 0; x < width2; x += 3) {
      rect2(x, 12 + wash + (noise2(x + Math.floor(seconds)) > 0.5 ? 0 : 1), 3, 1, palette2.wallTrim);
    }
    rect2(0, 14 + Math.max(0, wash), width2, 1, "#CDB27A");
  }
  function peakTop(x) {
    const ridge = Math.abs((x / 15 + noise2(Math.floor(x / 30)) * 0.6) % 2 - 1);
    return 3 + Math.round(ridge * 6);
  }
  function snowHill(x) {
    return 11 + Math.round(Math.sin(x / 11) * 1.2 + Math.sin(x / 4.5) * 0.4);
  }
  function drawPeaks(kit2, palette2, width2, seconds, light2) {
    const { rect: rect2, context: context2 } = kit2;
    if (light2.stars > 0.3) {
      context2.globalAlpha = Math.min(0.55, light2.stars * 0.6);
      for (let x = 0; x < width2; x++) {
        const y = 2 + Math.sin(x / 9 + seconds * 0.5) * 1.3 + Math.sin(x / 23 - seconds * 0.3);
        const bright = 0.5 + 0.5 * Math.sin(x / 17 + seconds * 0.8);
        rect2(x, Math.round(y), 1, 2, bright > 0.4 ? "#5AF0A0" : "#3AC890");
        if (bright > 0.6) {
          rect2(x, Math.round(y) + 2, 1, 1, "#B080F0");
        }
      }
      context2.globalAlpha = 1;
    }
    for (let x = 0; x < width2; x += 2) {
      const top = peakTop(x);
      rect2(x, top, 2, TILE7 - top, palette2.wall);
      rect2(x, top, 2, top < 6 ? 2 : 1, "#FFFFFF");
      if (noise2(x) > 0.6) {
        rect2(x, top + 3, 1, 2, "#6E86A8");
      }
    }
    for (let x = 0; x < width2; x += 2) {
      const top = snowHill(x);
      rect2(x, top, 2, TILE7 - top, "#F4F8FC");
      rect2(x, top, 2, 1, "#FFFFFF");
    }
    for (let x = 5; x < width2; x += 13) {
      const base2 = snowHill(x);
      rect2(x, base2 - 4, 1, 1, "#2F5A4E");
      rect2(x - 1, base2 - 3, 3, 2, "#2F5A4E");
      rect2(x - 1, base2 - 3, 1, 1, "#FFFFFF");
      rect2(x, base2 - 1, 1, 1, "#4A3220");
    }
  }
  function mesaTop(x) {
    const segment = Math.floor(x / 40);
    const local = x - segment * 40;
    if (noise2(segment + 3) < 0.3 || local < 5 || local > 34) {
      return 13;
    }
    const top = 4 + Math.floor(noise2(segment * 3) * 3);
    const edge = Math.min(local - 5, 34 - local);
    return edge < 3 ? top + (3 - edge) * 2 : top;
  }
  function duneTop(x) {
    return 11 + Math.round(Math.sin(x / 13) * 1.5 + Math.sin(x / 5) * 0.5);
  }
  function drawMesa(kit2, palette2, width2) {
    const { rect: rect2 } = kit2;
    for (let x = 0; x < width2; x += 2) {
      const top = mesaTop(x);
      if (top < 13) {
        rect2(x, top, 2, TILE7 - top, palette2.wall);
        rect2(x, top, 2, 1, "#E09A6A");
        rect2(x, top + 3, 2, 1, "#B0603A");
        rect2(x, top + 5, 2, 1, "#D8885A");
      }
    }
    for (let x = 0; x < width2; x += 2) {
      const top = duneTop(x);
      rect2(x, top, 2, TILE7 - top, palette2.wallTrim);
      rect2(x, top, 2, 1, "#F4D8A8");
    }
    for (let x = 23; x < width2; x += 47) {
      const base2 = duneTop(x);
      rect2(x, base2 - 4, 1, 4, "#4E8A4A");
      rect2(x - 1, base2 - 3, 1, 1, "#4E8A4A");
      rect2(x + 1, base2 - 2, 1, 1, "#4E8A4A");
    }
  }
  function drawWater(kit2, palette2, width2, seconds) {
    const { rect: rect2, context: context2 } = kit2;
    rect2(0, 0, width2, TILE7, palette2.wall);
    rect2(0, 0, width2, 4, "#2A78B0");
    for (let x = 0; x < width2; x += 4) {
      const shimmer = Math.round(Math.sin(seconds * 2 + x / 5) * 1.5);
      rect2(x + shimmer + 2, 0, 2, 1, "#8ED0F4");
    }
    context2.globalAlpha = 0.25;
    for (let ray = 0; ray < width2 / 30; ray++) {
      const start = (ray * 37 + seconds * 2) % (width2 + 30) - 15;
      for (let y = 0; y < 12; y++) {
        rect2(Math.round(start + y * 0.6), y, 3, 1, "#8ED0F4");
      }
    }
    context2.globalAlpha = 1;
    for (let x = 0; x < width2; x += 2) {
      const top = 10 + Math.round(noise2(Math.floor(x / 6)) * 3);
      rect2(x, top, 2, TILE7 - top, palette2.wallTrim);
    }
    for (let x = 9; x < width2; x += 17) {
      const sway2 = Math.round(Math.sin(seconds * 1.1 + x) * 1);
      rect2(x + sway2, 4, 1, 8, "#174A70");
      rect2(x + sway2 + 1, 6, 1, 2, "#174A70");
    }
    rect2(0, TILE7 - 2, width2, 2, "#0B3254");
  }
  var LIBRARY_WINDOW_EVERY = 5;
  function drawBookcases(kit2, palette2, width2, light2, pane) {
    const { rect: rect2 } = kit2;
    rect2(0, 0, width2, TILE7, palette2.wall);
    const colors = ["#8A2E2E", "#2E5A8A", "#3E7A3E", "#8A6A2E", "#5A2E7A", "#2E2E3A", "#A8743A"];
    for (const shelfTop of [0, 5, 10]) {
      for (let x = 0; x < width2; x += 2) {
        const height2 = 3 + Math.floor(noise2(x * 7 + shelfTop) * 2);
        rect2(x, shelfTop + 4 - height2, 2, height2, colors[Math.floor(noise2(x * 3 + shelfTop * 11) * colors.length)]);
      }
      rect2(0, shelfTop + 4, width2, 1, palette2.wallTrim);
    }
    for (let column = 3; column * TILE7 < width2 - TILE7; column += LIBRARY_WINDOW_EVERY) {
      const left = column * TILE7 + 1;
      rect2(left, 0, 14, 13, palette2.wallTrim);
      rect2(left + 1, 2, 12, 10, light2.sky);
      rect2(left + 3, 1, 8, 1, light2.sky);
      if (light2.stars > 0) {
        kit2.context.globalAlpha = light2.stars;
        rect2(left + 4, 4, 1, 1, "#FFFFFF");
        rect2(left + 9, 3, 1, 1, "#FFF6C8");
        rect2(left + 7, 8, 1, 1, "#FFFFFF");
        kit2.context.globalAlpha = 1;
      }
      pane?.(left + 1, 2, 12, 10);
      rect2(left + 7, 1, 1, 11, palette2.wallTrim);
      rect2(left + 1, 6, 12, 1, palette2.wallTrim);
    }
    rect2(0, TILE7 - 3, width2, 3, palette2.wallTrim);
    rect2(0, TILE7 - 3, width2, 1, "#7A5232");
  }
  function skylineTowers(width2) {
    const towers = [];
    for (const near of [false, true]) {
      let left = near ? -3 : -6;
      for (let index = 0; left < width2; index++) {
        const towerWidth = 7 + Math.floor(noise2(index * 5 + (near ? 50 : 0)) * 9);
        const top = near ? 6 + Math.floor(noise2(index * 7 + 9) * 5) : 2 + Math.floor(noise2(index * 3 + 1) * 5);
        towers.push({ left, width: towerWidth, top, near });
        left += towerWidth + (near ? 2 + Math.floor(noise2(index + 70) * 6) : 0);
      }
    }
    return towers;
  }
  function skylineTop(x) {
    let top = 13;
    for (const tower of skylineTowers(x + 1)) {
      if (x >= tower.left && x < tower.left + tower.width) {
        top = Math.min(top, tower.top);
      }
    }
    return top;
  }
  function drawSkyline(kit2, palette2, width2) {
    const { rect: rect2 } = kit2;
    for (const tower of skylineTowers(width2)) {
      const color = tower.near ? palette2.wall : "#9AA8BC";
      rect2(tower.left, tower.top, tower.width, TILE7 - tower.top, color);
      if (tower.near) {
        for (let y = tower.top + 2; y < 13; y += 2) {
          for (let x = tower.left + 1; x < tower.left + tower.width - 1; x += 2) {
            rect2(x, y, 1, 1, "#8A9AB0");
          }
        }
      } else if (noise2(tower.left) > 0.7) {
        rect2(tower.left + Math.floor(tower.width / 2), tower.top - 3, 1, 3, "#9AA8BC");
      }
    }
    const tank = Math.floor(width2 * 0.62);
    rect2(tank, 4, 7, 5, "#8A5A3A");
    rect2(tank + 1, 3, 5, 1, "#6A4428");
    rect2(tank + 3, 2, 1, 1, "#6A4428");
    rect2(tank + 1, 9, 1, 4, "#4A3A30");
    rect2(tank + 5, 9, 1, 4, "#4A3A30");
    rect2(tank, 6, 7, 1, "#6A4428");
    rect2(0, 13, width2, 3, palette2.wallTrim);
    rect2(0, 13, width2, 1, "#A8A296");
  }
  function drawGroundDetail(kit2, palette2, seed, at) {
    const { rect: rect2 } = kit2;
    switch (palette2.floorStyle) {
      case "sand": {
        for (let speck = 0; speck < 3; speck++) {
          const spot = at(60 + speck);
          rect2(spot.x, spot.y, 1, 1, palette2.floorLine);
        }
        if (noise2(seed + 64) > 0.82) {
          const shell = at(65);
          rect2(shell.x, shell.y, 2, 1, "#F8EEE0");
          rect2(shell.x, shell.y + 1, 2, 1, "#E8A8A0");
        }
        return;
      }
      case "snow": {
        const sparkle = at(70);
        rect2(sparkle.x, sparkle.y, 1, 1, "#FFFFFF");
        const dip = at(71);
        rect2(dip.x, dip.y, 2, 1, palette2.floorLine);
        if (noise2(seed + 72) > 0.78) {
          const track = at(73);
          rect2(track.x, track.y, 1, 1, "#D4E0EC");
          rect2(track.x + 2, track.y + 2, 1, 1, "#D4E0EC");
        }
        return;
      }
      case "dunes": {
        const ripple = at(80);
        rect2(ripple.x, ripple.y, 4, 1, palette2.floorLine);
        rect2(ripple.x + 3, ripple.y + 1, 3, 1, palette2.floorLine);
        if (noise2(seed + 81) > 0.85) {
          const pebble = at(82);
          rect2(pebble.x, pebble.y, 2, 1, "#A07A4A");
        }
        return;
      }
      case "seabed": {
        for (let speck = 0; speck < 2; speck++) {
          const spot = at(90 + speck);
          rect2(spot.x, spot.y, 1, 1, palette2.floorLine);
        }
        if (noise2(seed + 93) > 0.75) {
          const tuft = at(94);
          rect2(tuft.x, tuft.y, 1, 3, "#4E9A5A");
          rect2(tuft.x + 2, tuft.y - 1, 1, 4, "#5AAE5A");
        } else if (noise2(seed + 95) > 0.85) {
          const shell = at(96);
          rect2(shell.x, shell.y, 2, 1, "#F4D0C8");
        }
        return;
      }
      case "gravel": {
        for (let speck = 0; speck < 5; speck++) {
          const spot = at(100 + speck);
          rect2(spot.x, spot.y, 1, 1, speck % 2 === 0 ? "#48484E" : "#74747A");
        }
        if (seed % 5 === 0) {
          const seam = at(106);
          rect2(seam.x, seam.y, 6, 1, "#3A3A40");
        }
        return;
      }
    }
  }
  function drawSceneryProp(kit2, kind, left, top, seconds, index) {
    const { rect: rect2, glow: glow2, context: context2 } = kit2;
    switch (kind) {
      case "palm": {
        for (let row = 0; row < 22; row++) {
          const x = left + 7 + Math.round(Math.sin(row / 7) * 1.5);
          rect2(x, top + 16 - row, 2, 1, row % 3 === 0 ? "#7A5230" : "#9A6A3E");
        }
        const crown = top - 6;
        const sway2 = Math.round(Math.sin(seconds * 0.9 + index) * 0.6);
        rect2(left + 6, crown, 4, 2, "#3E9A4A");
        rect2(left - 1 + sway2, crown - 1, 8, 2, "#5ABE5A");
        rect2(left - 3 + sway2, crown + 1, 3, 2, "#3E9A4A");
        rect2(left + 9 + sway2, crown - 1, 8, 2, "#5ABE5A");
        rect2(left + 16 + sway2, crown + 1, 3, 2, "#3E9A4A");
        rect2(left + 4, crown - 3, 3, 2, "#3E9A4A");
        rect2(left + 9, crown - 3, 3, 2, "#3E9A4A");
        rect2(left + 6, crown + 2, 2, 2, "#6A4424");
        rect2(left + 8, crown + 2, 2, 2, "#5A3A20");
        return;
      }
      case "tiki":
        rect2(left + 1, top - 4, 2, 12, "#8A5A2E");
        rect2(left + 13, top - 4, 2, 12, "#8A5A2E");
        rect2(left, top - 8, 16, 4, "#D8B060");
        for (let x = 0; x < 16; x += 2) {
          rect2(left + x, top - 4, 1, 1 + (x / 2 + index) % 2, "#B8903E");
        }
        rect2(left, top + 6, 16, 10, "#A0703E");
        rect2(left, top + 6, 16, 2, "#C08A50");
        rect2(left + 3, top + 10, 1, 6, "#7A5230");
        rect2(left + 8, top + 10, 1, 6, "#7A5230");
        rect2(left + 12, top + 10, 1, 6, "#7A5230");
        rect2(left + 4, top + 3, 2, 3, "#F06595");
        rect2(left + 3, top + 2, 3, 1, "#4CB944");
        rect2(left + 9, top + 3, 3, 3, "#6A4424");
        rect2(left + 10, top + 2, 1, 1, "#F4C848");
        return;
      case "umbrella": {
        rect2(left + 7, top - 6, 1, 22, "#E8E8E8");
        const stripe = (x) => Math.floor(x / 3) % 2 === 0 ? "#E8404A" : "#FFFFFF";
        for (let x = 5; x < 11; x++) {
          rect2(left + x, top - 10, 1, 1, stripe(x));
        }
        for (let x = 2; x < 14; x++) {
          rect2(left + x, top - 9, 1, 1, stripe(x));
        }
        for (let x = 0; x < 16; x++) {
          rect2(left + x, top - 8, 1, 2, stripe(x));
        }
        rect2(left + 7, top - 11, 1, 1, "#E8E8E8");
        rect2(left + 1, top + 13, 12, 3, "#F4E4BA");
        return;
      }
      case "sandcastle": {
        rect2(left + 1, top + 8, 14, 8, "#E0C080");
        rect2(left + 2, top + 3, 4, 6, "#E0C080");
        rect2(left + 10, top + 3, 4, 6, "#E0C080");
        rect2(left + 2, top + 2, 1, 1, "#E0C080");
        rect2(left + 5, top + 2, 1, 1, "#E0C080");
        rect2(left + 10, top + 2, 1, 1, "#E0C080");
        rect2(left + 13, top + 2, 1, 1, "#E0C080");
        rect2(left + 1, top + 8, 14, 1, "#F0D498");
        rect2(left + 7, top + 11, 2, 5, "#B89858");
        rect2(left + 3, top + 5, 1, 1, "#B89858");
        rect2(left + 12, top + 5, 1, 1, "#B89858");
        rect2(left + 11, top - 2, 1, 5, "#B8B8B8");
        rect2(left + 12, top - 2, 2 + Math.floor(seconds * 3) % 2, 2, "#E8404A");
        return;
      }
      case "snowPine":
        rect2(left + 7, top + 9, 2, 7, "#4A3220");
        for (let row = 0; row < 18; row++) {
          const half = 1 + Math.floor(row % 6 * 0.9 + row / 4);
          rect2(left + 8 - half, top - 9 + row, half * 2, 1, row % 6 < 2 ? "#3E6E5A" : "#2F5A4E");
          if (row % 6 === 0) {
            rect2(left + 8 - half, top - 9 + row, half * 2, 1, "#FFFFFF");
          }
        }
        return;
      case "cocoa": {
        rect2(left + 1, top + 5, 14, 11, "#8A5A34");
        rect2(left, top + 4, 16, 2, "#A8784A");
        rect2(left + 3, top + 9, 10, 4, "#F4EEDC");
        rect2(left + 4, top + 10, 8, 1, "#8A5A34");
        rect2(left + 6, top + 12, 4, 1, "#8A5A34");
        rect2(left + 3, top - 1, 7, 5, "#3A3A44");
        rect2(left + 3, top - 1, 7, 1, "#6A4A30");
        rect2(left + 12, top + 1, 2, 3, "#C0392B");
        rect2(left + 14, top + 2, 1, 1, "#C0392B");
        context2.globalAlpha = 0.6;
        for (let puff = 0; puff < 3; puff++) {
          const rise2 = (seconds * 4 + puff * 3) % 9;
          rect2(left + 5 + puff + Math.round(Math.sin(seconds * 2 + puff)), top - 2 - Math.floor(rise2), 1, 1, "#FFFFFF");
        }
        context2.globalAlpha = 1;
        return;
      }
      case "snowman":
        rect2(left + 4, top + 6, 8, 10, "#FFFFFF");
        rect2(left + 3, top + 8, 10, 6, "#FFFFFF");
        rect2(left + 4, top + 14, 8, 2, "#DCE6F0");
        rect2(left + 5, top, 6, 7, "#FFFFFF");
        rect2(left + 4, top + 1, 8, 5, "#FFFFFF");
        rect2(left + 7, top + 2, 1, 1, "#2A2A30");
        rect2(left + 7, top + 4, 1, 1, "#2A2A30");
        rect2(left + 7, top + 9, 1, 1, "#2A2A30");
        rect2(left + 5, top - 6, 6, 6, "#FFFFFF");
        rect2(left + 6, top - 4, 1, 1, "#2A2A30");
        rect2(left + 9, top - 4, 1, 1, "#2A2A30");
        rect2(left + 10, top - 3, 3, 1, "#F08C3A");
        rect2(left + 4, top - 1, 8, 2, "#C0392B");
        rect2(left + 5, top + 1, 2, 3, "#C0392B");
        rect2(left + 4, top - 7, 8, 1, "#2A2A30");
        rect2(left + 5, top - 10, 6, 3, "#2A2A30");
        rect2(left + 1, top + 1, 3, 1, "#6A4424");
        rect2(left, top, 1, 1, "#6A4424");
        rect2(left + 12, top + 1, 3, 1, "#6A4424");
        rect2(left + 15, top, 1, 1, "#6A4424");
        return;
      case "igloo": {
        for (let row = 0; row < 13; row++) {
          const rise2 = (12 - row) / 12;
          const half = Math.round(Math.sqrt(Math.max(0, 1 - rise2 * rise2)) * 8);
          rect2(left + 8 - half, top + 3 + row, half * 2, 1, row % 3 === 2 ? "#C9D6E4" : "#F4F8FC");
        }
        for (let row = 2; row < 13; row += 3) {
          rect2(left + 4 + row * 3 % 5, top + 3 + row - 2, 1, 2, "#C9D6E4");
          rect2(left + 10 + row * 2 % 3, top + 3 + row - 2, 1, 2, "#C9D6E4");
        }
        rect2(left + 5, top + 11, 6, 5, "#C9D6E4");
        rect2(left + 6, top + 12, 4, 4, "#2A3450");
        rect2(left + 7, top + 11, 2, 1, "#2A3450");
        return;
      }
      case "cactus":
        rect2(left + 6, top - 6, 4, 22, "#4E9A4A");
        rect2(left + 7, top - 7, 2, 1, "#4E9A4A");
        rect2(left + 7, top - 5, 1, 20, "#3E7A3A");
        rect2(left + 2, top + 1, 4, 2, "#4E9A4A");
        rect2(left + 2, top - 3, 2, 5, "#4E9A4A");
        rect2(left + 10, top + 4, 3, 2, "#4E9A4A");
        rect2(left + 12, top - 1, 2, 6, "#4E9A4A");
        rect2(left + 2, top - 3, 1, 4, "#3E7A3A");
        rect2(left + 7, top - 8, 2, 1, "#F06595");
        return;
      case "oasis": {
        rect2(left + 1, top + 8, 14, 7, "#C49558");
        rect2(left + 2, top + 9, 12, 5, "#3C9AC8");
        const ring = Math.floor(seconds * 2) % 4;
        rect2(left + 8 - ring, top + 11, 1 + ring * 2, 1, "#8FD3F4");
        for (let reed = 0; reed < 3; reed++) {
          const sway2 = Math.round(Math.sin(seconds * 1.2 + reed) * 0.8);
          rect2(left + 2 + reed * 2 + sway2, top + 2 + reed, 1, 7 - reed, "#4E9A4A");
        }
        rect2(left + 12, top + 4, 1, 5, "#4E9A4A");
        return;
      }
      case "skull":
        rect2(left + 5, top + 10, 6, 4, "#F4EEE0");
        rect2(left + 6, top + 14, 4, 2, "#F4EEE0");
        rect2(left + 6, top + 11, 1, 1, "#3A2A1A");
        rect2(left + 9, top + 11, 1, 1, "#3A2A1A");
        rect2(left + 2, top + 9, 3, 1, "#E8E0CC");
        rect2(left + 1, top + 7, 1, 2, "#E8E0CC");
        rect2(left + 11, top + 9, 3, 1, "#E8E0CC");
        rect2(left + 14, top + 7, 1, 2, "#E8E0CC");
        rect2(left + 3, top + 15, 10, 1, "#C49558");
        return;
      case "urn":
        rect2(left + 4, top + 4, 8, 11, "#C9784A");
        rect2(left + 3, top + 6, 10, 7, "#C9784A");
        rect2(left + 6, top + 1, 4, 3, "#C9784A");
        rect2(left + 5, top, 6, 1, "#B0603A");
        rect2(left + 3, top + 8, 10, 1, "#F0D4A0");
        for (let x = 4; x < 12; x += 2) {
          rect2(left + x, top + 10, 1, 1, "#7A3A20");
        }
        rect2(left + 4, top + 5, 1, 4, "#E09A6A");
        rect2(left + 5, top + 15, 6, 1, "#8A4A2A");
        return;
      case "kelp":
        for (let strand = 0; strand < 3; strand++) {
          for (let row = 0; row < 24; row++) {
            const bend = Math.round(Math.sin(seconds * 1.2 + row * 0.35 + strand + index) * 1.4 * (row / 24));
            const x = left + 2 + strand * 5 + bend;
            rect2(x, top + 16 - row, 2, 1, strand === 1 ? "#5AAE5A" : "#3E8A4A");
            if (row % 5 === 3) {
              rect2(x + 2, top + 16 - row, 2, 1, "#6AC46A");
            }
          }
        }
        return;
      case "vent": {
        rect2(left + 3, top + 6, 10, 10, "#6E6A60");
        rect2(left + 5, top + 3, 6, 3, "#6E6A60");
        rect2(left + 6, top + 3, 4, 1, "#2A2A30");
        rect2(left + 4, top + 8, 2, 4, "#8E8574");
        rect2(left + 10, top + 10, 2, 3, "#5A564E");
        for (let bubble = 0; bubble < 4; bubble++) {
          const rise2 = (seconds * 10 + bubble * 6) % 22;
          const x = left + 7 + Math.round(Math.sin(seconds * 3 + bubble * 2) * 1.5);
          const size = bubble % 2 === 0 ? 2 : 1;
          rect2(x, top + 2 - Math.floor(rise2), size, size, "#CFEFFF");
        }
        return;
      }
      case "coral":
        rect2(left + 2, top + 13, 12, 3, "#B86A5A");
        rect2(left + 4, top + 2, 2, 11, "#F06595");
        rect2(left + 2, top + 5, 2, 2, "#F06595");
        rect2(left + 1, top + 2, 2, 3, "#F06595");
        rect2(left + 6, top + 6, 2, 2, "#F06595");
        rect2(left + 7, top + 3, 2, 3, "#F06595");
        rect2(left + 4, top + 1, 2, 1, "#F8A8C8");
        rect2(left + 9, top + 5, 5, 8, "#B197FC");
        rect2(left + 10, top + 3, 3, 2, "#B197FC");
        rect2(left + 10, top + 6, 1, 1, "#7A5AC8");
        rect2(left + 12, top + 8, 1, 1, "#7A5AC8");
        rect2(left + 11, top + 10, 1, 1, "#7A5AC8");
        rect2(left + 7, top + 10, 2, 3, "#F08C4A");
        return;
      case "chest": {
        rect2(left + 2, top + 7, 12, 9, "#8A5A2E");
        rect2(left + 2, top + 1, 12, 3, "#A06A36");
        rect2(left + 3, top + 4, 10, 3, "#F4C848");
        rect2(left + 2, top + 7, 12, 1, "#E8C048");
        rect2(left + 2, top + 12, 12, 1, "#6A4424");
        rect2(left + 7, top + 8, 2, 3, "#E8C048");
        const glint = Math.floor(seconds * 2 + index) % 5;
        rect2(left + 4 + glint * 2, top + 4, 1, 1, "#FFFFFF");
        glow2(left + 8, top + 5, 6, "#F4D860", 0.15);
        return;
      }
      case "cauldron": {
        for (let flame = 0; flame < 3; flame++) {
          const height2 = 2 + Math.floor(noise2(flame * 7 + Math.floor(seconds * 8)) * 3);
          rect2(left + 5 + flame * 2, top + 16 - height2, 2, height2, flame % 2 === 0 ? "#F76707" : "#FFD43B");
        }
        rect2(left + 3, top + 6, 10, 8, "#2A2A30");
        rect2(left + 2, top + 7, 12, 5, "#2A2A30");
        rect2(left + 2, top + 5, 12, 2, "#3A3A44");
        rect2(left + 3, top + 5, 10, 1, "#7AF07A");
        rect2(left + 3, top + 14, 2, 2, "#2A2A30");
        rect2(left + 11, top + 14, 2, 2, "#2A2A30");
        const pop = Math.floor(seconds * 3 + index) % 4;
        rect2(left + 4 + pop * 2, top + 4, 2, 1, "#B8FFB0");
        context2.globalAlpha = 0.5;
        for (let puff = 0; puff < 3; puff++) {
          const rise2 = (seconds * 5 + puff * 4) % 12;
          rect2(left + 6 + puff * 2 + Math.round(Math.sin(seconds + puff) * 1.5), top + 3 - Math.floor(rise2), 1, 1, "#9AF09A");
        }
        context2.globalAlpha = 1;
        return;
      }
      case "globe": {
        rect2(left + 4, top + 14, 8, 2, "#5A3A22");
        rect2(left + 7, top + 10, 2, 4, "#8A5A2E");
        const turn = seconds * 3;
        for (let dy = -5; dy <= 5; dy++) {
          const half = Math.round(Math.sqrt(25 - dy * dy));
          for (let dx = -half; dx < half; dx++) {
            const land = noise2(Math.floor((dx + turn) / 3) * 7 + Math.floor((dy + 5) / 3) * 13) > 0.55;
            rect2(left + 8 + dx, top + 4 + dy, 1, 1, land ? "#5AAE5A" : "#3A78B8");
          }
        }
        rect2(left + 2, top + 3, 1, 3, "#E8C048");
        rect2(left + 13, top + 3, 1, 3, "#E8C048");
        rect2(left + 3, top - 2, 1, 2, "#E8C048");
        rect2(left + 12, top + 6, 1, 3, "#E8C048");
        rect2(left + 7, top - 2, 2, 1, "#E8C048");
        return;
      }
      case "candelabra": {
        rect2(left + 7, top - 2, 2, 16, "#C8A040");
        rect2(left + 4, top + 14, 8, 2, "#C8A040");
        rect2(left + 3, top + 1, 10, 1, "#C8A040");
        rect2(left + 3, top - 1, 1, 2, "#C8A040");
        rect2(left + 12, top - 1, 1, 2, "#C8A040");
        rect2(left + 2, top - 4, 3, 3, "#F4EEDC");
        rect2(left + 6, top - 7, 4, 5, "#F4EEDC");
        rect2(left + 11, top - 4, 3, 3, "#F4EEDC");
        for (const [x, y, salt] of [[3, -6, 1], [7, -9, 2], [12, -6, 3]]) {
          const tall = noise2(salt + Math.floor(seconds * 7)) > 0.5;
          rect2(left + x, top + y + (tall ? 0 : 1), 1, tall ? 2 : 1, "#FFD43B");
          rect2(left + x, top + y + 1, 1, 1, "#F76707");
        }
        glow2(left + 8, top - 6, 9, "#FFC870", 0.25 + 0.05 * Math.sin(seconds * 6));
        return;
      }
      case "ac": {
        rect2(left + 1, top + 4, 14, 12, "#B8BCC4");
        rect2(left + 1, top + 3, 14, 1, "#D8DCE4");
        rect2(left + 3, top + 6, 10, 8, "#5A5E66");
        const spin = Math.floor(seconds * 10) % 2;
        if (spin === 0) {
          rect2(left + 7, top + 6, 2, 8, "#9AA0AA");
          rect2(left + 3, top + 9, 10, 2, "#9AA0AA");
        } else {
          for (let step = 0; step < 4; step++) {
            rect2(left + 4 + step * 2, top + 7 + step * 2, 2, 1, "#9AA0AA");
            rect2(left + 10 - step * 2, top + 7 + step * 2, 2, 1, "#9AA0AA");
          }
        }
        rect2(left + 7, top + 9, 2, 2, "#3A3E46");
        rect2(left + 1, top + 15, 14, 1, "#8A8E96");
        return;
      }
      case "grill": {
        rect2(left + 3, top + 5, 10, 5, "#2A2A30");
        rect2(left + 4, top + 10, 8, 1, "#2A2A30");
        rect2(left + 2, top + 4, 12, 1, "#8A8E96");
        rect2(left + 4, top + 3, 3, 1, "#C0603A");
        rect2(left + 8, top + 3, 3, 1, "#C0603A");
        rect2(left + 4, top + 11, 1, 5, "#3A3A44");
        rect2(left + 11, top + 11, 1, 5, "#3A3A44");
        rect2(left + 7, top + 11, 2, 5, "#3A3A44");
        context2.globalAlpha = 0.45;
        for (let puff = 0; puff < 4; puff++) {
          const rise2 = (seconds * 4 + puff * 3) % 14;
          rect2(left + 5 + puff * 2 + Math.round(Math.sin(seconds * 1.5 + puff) * 1.5), top + 2 - Math.floor(rise2), 2, 1, "#C8C8D0");
        }
        context2.globalAlpha = 1;
        return;
      }
      case "antenna": {
        rect2(left + 7, top - 12, 1, 28, "#8A8E96");
        rect2(left + 4, top - 9, 7, 1, "#8A8E96");
        rect2(left + 3, top - 5, 9, 1, "#8A8E96");
        rect2(left + 5, top - 1, 5, 1, "#8A8E96");
        rect2(left + 9, top + 3, 4, 4, "#D8DCE4");
        rect2(left + 8, top + 4, 1, 2, "#8A8E96");
        rect2(left + 5, top + 13, 6, 3, "#6A6E76");
        rect2(left + 7, top - 13, 1, 1, Math.floor(seconds * 1.2) % 2 === 0 ? "#FF5050" : "#5C2A2A");
        return;
      }
    }
  }
  function propLight(kind) {
    switch (kind) {
      case "tiki":
        return { dx: 8, dy: 2, radius: 16, color: "#FFB060", alpha: 0.5 };
      case "cocoa":
        return { dx: 8, dy: 4, radius: 11, color: "#FFB070", alpha: 0.35 };
      case "igloo":
        return { dx: 8, dy: 14, radius: 10, color: "#FFB060", alpha: 0.4 };
      case "cauldron":
        return { dx: 8, dy: 6, radius: 18, color: "#7AF07A", alpha: 0.45 };
      case "candelabra":
        return { dx: 8, dy: -5, radius: 28, color: "#FFC870", alpha: 0.75 };
      case "chest":
        return { dx: 8, dy: 4, radius: 9, color: "#F4D860", alpha: 0.3 };
      case "grill":
        return { dx: 8, dy: 5, radius: 12, color: "#FF8040", alpha: 0.35 };
      case "antenna":
        return { dx: 8, dy: -12, radius: 6, color: "#FF5050", alpha: 0.4 };
      default:
        return void 0;
    }
  }
  function drawWeather(kit2, sceneId2, roomWidth, roomHeight, seconds) {
    const { rect: rect2, context: context2 } = kit2;
    if (sceneId2 === "reef") {
      context2.globalAlpha = 0.55;
      for (let bubble = 0; bubble < roomWidth / 18; bubble++) {
        const rise2 = (seconds * (8 + noise2(bubble * 9) * 6) + noise2(bubble) * roomHeight) % (roomHeight + 8);
        const x = noise2(bubble * 7) * roomWidth + Math.sin(seconds * 2 + bubble) * 2;
        const size = bubble % 3 === 0 ? 2 : 1;
        rect2(Math.floor(x), Math.floor(roomHeight - rise2), size, size, "#CFEFFF");
      }
      context2.globalAlpha = 1;
    }
  }
  function drawAfterLight(kit2, sceneId2, roomWidth, light2) {
    if (sceneId2 !== "rooftop" || light2.stars < 0.15) {
      return;
    }
    const { rect: rect2, clip, context: context2 } = kit2;
    context2.globalAlpha = Math.min(1, light2.stars * 1.6);
    clip(0, 0, roomWidth, 13, () => skylineTowers(roomWidth).forEach((tower) => {
      const step = tower.near ? 2 : 3;
      for (let y = tower.top + 2; y < 13; y += step) {
        for (let x = tower.left + 1; x < tower.left + tower.width - 1; x += step) {
          if (noise2(x * 13 + y * 7) > 0.55) {
            rect2(x, y, 1, 1, noise2(x + y) > 0.8 ? "#BFE0FF" : "#FFD98A");
          }
        }
      }
    }));
    context2.globalAlpha = 1;
  }

  // src/officeView/main.ts
  var TILE8 = 16;
  var SEATED_LIFT = 5;
  var GUY_HEIGHT = FRAME_HEIGHT - HEAD_ROOM;
  var vscode = acquireVsCodeApi();
  var canvas = document.getElementById("office");
  var context = canvas.getContext("2d");
  var statusLabel = document.getElementById("status");
  var sceneLabel = document.getElementById("scene");
  var tooltip = document.getElementById("tooltip");
  var painter3 = new PiecePainter(context);
  var { rect } = painter3;
  var kit = { rect, glow, clip: painter3.clip, context };
  var sceneId = "office";
  var latestInputs = [];
  var hasSynced = false;
  var state = createOffice(buildOfficeLayout(12, 8, sceneId));
  var width = 0;
  var height = 0;
  var scale = 1;
  var originX = 0;
  var originY = 0;
  var hoveredId;
  var keptLookIds = /* @__PURE__ */ new Set();
  var youKey;
  var youHovered = false;
  var sceneEvent;
  var roomReactions = [];
  var focusedId;
  var visitorsSetting = "normal";
  var visits = /* @__PURE__ */ new Map();
  var visitCount = 0;
  var nextVisitorAt = visitorGap(Math.random, "normal", true);
  var REMARK_REACH = 4;
  var chatterSetting = "tidy";
  var LOG_LINE = 16;
  var LOG_LINES = 3;
  var LOG_RESERVE = 20 + LOG_LINES * LOG_LINE + 6;
  var performancesSetting = "normal";
  var nextShowAt = performanceGap(Math.random, "normal", true);
  var showCount = 0;
  var showEffects = new ShowEffects();
  var invasionsSetting = "normal";
  var nextInvasionAt = invasionGap(Math.random, "normal", true);
  var invasionCount = 0;
  var heroEventsSetting = "normal";
  var brawlsSetting = "normal";
  var nextBrawlAt;
  var brawlHeroes = 0;
  var nextHeroEventAt = heroEventGap(Math.random, "normal", true);
  var gatheringsSetting = "normal";
  var nextGatheringAt = gatheringGap(Math.random, "normal", true);
  var gatheringCount = 0;
  var quiet = false;
  var random = Math.random;
  var crittersOn = true;
  var racesOn = true;
  var allDC = false;
  var heroesKey = "";
  var roomHeroes = /* @__PURE__ */ new Map();
  var critterRun;
  var critterWatchers = /* @__PURE__ */ new Set();
  var nextCritterAt = 5;
  var fliersOn = true;
  var flight;
  var flightWatchers = /* @__PURE__ */ new Set();
  var nextFlightAt = 20;
  var dayNightOn = true;
  var skyOverride;
  var skyCache;
  var light = sceneLight("office", DAYTIME_SKY);
  var steadyLight;
  var steadyLightKey = "";
  var lightMap;
  var weatherChoice = "auto";
  var weather = steadyWeather("clear");
  var ground = { wet: 0, snow: 0 };
  var weatherCache;
  var groundCache;
  var remarkedKind;
  var heardStrike;
  var thunderAt;
  var flash = 0;
  var strike2;
  var umbrellasUp = false;
  function updateWeather() {
    const now = Date.now();
    const key = `${sceneId}|${weatherChoice}`;
    if (weatherCache === void 0 || weatherCache.key !== key || Math.abs(now - weatherCache.at) > 2e3) {
      const date = new Date(now);
      weather = weatherNow(weatherChoice, sceneId, date);
      const freshScene = weatherCache === void 0 || !weatherCache.key.startsWith(`${sceneId}|`);
      weatherCache = { at: now, key };
      if (groundCache === void 0 || groundCache.key !== key || Math.abs(now - groundCache.at) > 15e3) {
        const climate = sceneClimate(sceneId);
        ground = weatherChoice === "auto" && climate !== "airless" ? groundAt(now, climate, seasonColdness(date)) : steadyGround(weather);
        groundCache = { at: now, key };
      }
      if (freshScene) {
        remarkedKind = weather.kind;
      } else if (weather.kind !== remarkedKind) {
        remarkedKind = weather.kind;
        if (noticesWeather() && (state.talk ?? 1) > 0) {
          remarkOnWeather(state, WEATHER[weather.kind].lines, 1 + Math.floor(random() * 2), random);
        }
      }
    }
    const lightning = lightningAt(now, weather.lightning);
    flash = lightning.flash;
    strike2 = lightning.strike;
    if (strike2 !== void 0 && strike2.id !== heardStrike) {
      heardStrike = strike2.id;
      thunderAt = strike2.at + THUNDER_DELAY * 1e3;
    }
    if (thunderAt !== void 0 && now >= thunderAt) {
      thunderAt = void 0;
      if (noticesWeather() && sceneId !== "cave" && (state.talk ?? 1) > 0 && random() < 0.6) {
        remarkOnWeather(state, THUNDER_LINES, random() < 0.5 ? 1 : 2, random, true);
      }
    }
  }
  function updateSceneLabel() {
    const scene = OFFICE_SCENES.find((item) => item.id === sceneId)?.label.toLowerCase() ?? "office";
    const word = noticesWeather() && sceneId !== "serverRoom" ? weatherWord(weather) : void 0;
    const text = word === void 0 ? scene : `${scene} \xB7 ${word}`;
    if (sceneLabel.textContent !== text) {
      sceneLabel.textContent = text;
    }
  }
  function noticesWeather() {
    return sceneId !== "cave" && sceneId !== "moon";
  }
  function currentSky() {
    if (skyOverride !== void 0) {
      return skyOverride === "night" ? NIGHT_SKY : DAYTIME_SKY;
    }
    if (!dayNightOn) {
      return DAYTIME_SKY;
    }
    const now = Date.now();
    if (skyCache === void 0 || Math.abs(now - skyCache.at) > 5e3) {
      skyCache = { at: now, sky: skyNow(new Date(now)) };
    }
    return skyCache.sky;
  }
  function fitLayout() {
    const withStation = youKey !== void 0;
    roomTop = chatterSetting === "log" ? LOG_RESERVE : 0;
    const roomHeight = Math.max(TILE8 * 4, height - roomTop);
    const shape = officeShape(desksNeeded(latestInputs.length) + (withStation ? STATION_DESKS : 0), width, roomHeight, TILE8, withStation);
    const pixelRatio = window.devicePixelRatio || 1;
    const fit = Math.min(width / (shape.cols * TILE8), roomHeight / (shape.rows * TILE8));
    const snapped = Math.floor(fit * pixelRatio) / pixelRatio;
    scale = snapped >= fit * 0.85 ? snapped : fit;
    const cols = Math.max(shape.cols, Math.floor(width / (TILE8 * scale) + 1e-6));
    const rows = Math.max(shape.rows, Math.floor(roomHeight / (TILE8 * scale) + 1e-6));
    const layout = state.layout;
    if (cols !== layout.cols || rows !== layout.rows || sceneChanged || layout.station !== void 0 !== withStation) {
      sceneChanged = false;
      relayoutOffice(state, buildOfficeLayout(cols, rows, sceneId, withStation), random);
    }
    originX = Math.floor((width - state.layout.cols * TILE8 * scale) / 2);
    originY = roomTop;
  }
  var roomTop = 0;
  var BLEED = 1;
  var sceneChanged = false;
  new ResizeObserver(() => {
    const pixelRatio = window.devicePixelRatio || 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    if (width > 0 && height > 0) {
      fitLayout();
      draw(state.time);
    }
  }).observe(canvas);
  window.addEventListener("message", (event) => {
    const data = event.data;
    if (data !== null && typeof data === "object" && data.type === "maker") {
      const requestId = data.requestId;
      openMaker({ look: data.look, title: data.title }, (look) => vscode.postMessage({ type: "makerDone", requestId, look: look ?? null }));
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "visitor") {
      sendVisitor(typeof data.kind === "string" ? data.kind : void 0);
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "say") {
      sayLine(data);
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "performance") {
      playShow(isPerformanceKind(data.kind) ? data.kind : void 0);
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "stop") {
      stopEverything();
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "invasion") {
      playInvasion(isInvasionKind(data.kind) ? data.kind : void 0);
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "heroEvent") {
      playHeroEvent(isHeroEventKind(data.kind) ? data.kind : void 0);
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "brawl") {
      playBrawl();
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "gathering") {
      playGathering(isGatheringKind(data.kind) ? data.kind : void 0);
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "sceneEvent") {
      startSceneEvent(data);
      return;
    }
    if (data !== null && typeof data === "object" && data.type === "tint") {
      setTint(data);
      return;
    }
    if (data === null || typeof data !== "object" || data.type !== "office" || !Array.isArray(data.agents)) {
      return;
    }
    const nextYouKey = data.you === null || typeof data.you !== "object" ? void 0 : `you|${JSON.stringify(data.you)}`;
    if (nextYouKey !== youKey) {
      youKey = nextYouKey;
      if (data.you !== null && nextYouKey !== void 0) {
        lookCache.set(nextYouKey, data.you);
      }
    }
    const nextScene = officeSceneId(data.scene);
    crittersOn = data.critters !== false;
    fliersOn = data.fliers !== false;
    const nextRaces = data.races !== false;
    if (nextRaces !== racesOn) {
      racesOn = nextRaces;
      for (const key of [...lookCache.keys()]) {
        if (!key.startsWith("you|") && !key.startsWith("visitor|") && !key.startsWith("show|") && !key.startsWith("invader|") && !key.startsWith("gather|") && !customLooks.has(key)) {
          lookCache.delete(key);
        }
      }
      spriteCache.clear();
    }
    const nextHeroes = data.allDC === true && data.heroes !== null && typeof data.heroes === "object" ? data.heroes : void 0;
    const nextHeroesKey = nextHeroes === void 0 ? "" : JSON.stringify(nextHeroes);
    if (nextHeroesKey !== heroesKey) {
      heroesKey = nextHeroesKey;
      roomHeroes = new Map(Object.entries(nextHeroes ?? {}).filter((entry) => isHeroId(entry[1])));
      allDC = nextHeroes !== void 0;
      spriteCache.clear();
    }
    dayNightOn = data.dayNight !== false;
    weatherChoice = weatherSetting(data.weather);
    quiet = data.quiet === true;
    skyOverride = data.sky === "night" || data.sky === "day" ? data.sky : void 0;
    const nextVisitors = visitorFrequency(data.visitors);
    if (nextVisitors !== visitorsSetting && nextVisitors !== "off") {
      nextVisitorAt = Math.min(nextVisitorAt, state.time + visitorGap(random, nextVisitors, true));
    }
    visitorsSetting = nextVisitors;
    const nextPerformances = performanceFrequency(data.performances);
    if (nextPerformances !== performancesSetting && nextPerformances !== "off") {
      nextShowAt = Math.min(nextShowAt, state.time + performanceGap(random, nextPerformances, true));
    }
    performancesSetting = nextPerformances;
    const nextInvasions = invasionFrequency(data.invasions);
    if (nextInvasions !== invasionsSetting && nextInvasions !== "off") {
      nextInvasionAt = Math.min(nextInvasionAt, state.time + invasionGap(random, nextInvasions, true));
    }
    invasionsSetting = nextInvasions;
    const nextHeroEvents = heroEventFrequency(data.heroEvents);
    if (nextHeroEvents !== heroEventsSetting && nextHeroEvents !== "off") {
      nextHeroEventAt = Math.min(nextHeroEventAt, state.time + heroEventGap(random, nextHeroEvents, true));
    }
    heroEventsSetting = nextHeroEvents;
    const nextBrawls = brawlFrequency(data.brawls);
    if (nextBrawls !== brawlsSetting) {
      nextBrawlAt = void 0;
    }
    brawlsSetting = nextBrawls;
    const nextGatherings = gatheringFrequency(data.gatherings);
    if (nextGatherings !== gatheringsSetting && nextGatherings !== "off") {
      nextGatheringAt = Math.min(nextGatheringAt, state.time + gatheringGap(random, nextGatherings, true));
    }
    gatheringsSetting = nextGatherings;
    state.talk = talkFactor(talkFrequency(data.talk));
    state.activityLevel = activityLevel(data.activities);
    state.activitySwaps = activitySwaps(data.activitySwaps);
    bubbleLookSetting = bubbleLook(data.bubbleLook);
    bubbleSizeSetting = bubbleSize(data.bubbleSize);
    const nextChatter = chatterStyle(data.chatter);
    if (nextChatter !== chatterSetting) {
      chatterSetting = nextChatter;
      if (width > 0 && height > 0) {
        fitLayout();
      }
    }
    focusedId = typeof data.focusedId === "string" ? data.focusedId : void 0;
    if (nextScene !== sceneId) {
      sceneId = nextScene;
      sceneChanged = true;
      critterRun = void 0;
      nextCritterAt = state.time + 3;
      flight = void 0;
      nextFlightAt = state.time + 12;
      showEffects.clear();
      if (width > 0 && height > 0) {
        fitLayout();
      }
    }
    const agents = data.agents.filter(
      (agent) => typeof agent?.id === "string" && typeof agent.seed === "string" && (agent.status === "working" || agent.status === "idle" || agent.status === "asleep")
    );
    setCustomLooks(agents);
    keptLookIds = new Set(agents.filter((agent) => agent.custom === true).map((agent) => agent.id));
    latestInputs = agents.map(({ id, seed, status, title }) => ({ id, seed, status, title: typeof title === "string" ? title : "" }));
    const nextYouStatus = data.youStatus === "busy" || data.youStatus === "idle" ? data.youStatus : "auto";
    if (width > 0 && height > 0) {
      fitLayout();
    }
    syncOffice(state, latestInputs, random, hasSynced ? "door" : "seated");
    syncYou(state, youKey, random);
    setYouStatus(state, nextYouStatus, random);
    hasSynced = true;
    updateSceneLabel();
  });
  function startSceneEvent(data) {
    if (document.hidden || !SCENE_EVENT_KINDS.includes(data.kind)) {
      return;
    }
    const start = state.time;
    sceneEvent = { kind: data.kind, variant: Math.floor(Number(data.variant) || 0), age: 0, start };
    roomReactions = [];
    callYouBack(state, random);
    for (const agent of state.agents) {
      const text = agent.mode === "sleep" || agent.leaving || agent.you || agent.invader !== void 0 || agent.scare !== void 0 ? void 0 : roomReaction(data.kind, random);
      if (text !== void 0) {
        roomReactions.push({ id: agent.id, text, at: start + 0.2 + random() * 0.9 });
      }
    }
  }
  function playRoomReactions() {
    const due = roomReactions.filter((reaction) => reaction.at <= state.time);
    roomReactions = roomReactions.filter((reaction) => reaction.at > state.time);
    for (const reaction of due) {
      const agent = state.agents.find((candidate) => candidate.id === reaction.id);
      if (agent !== void 0) {
        agent.bubble = { text: reaction.text, until: state.time + (reaction.seconds ?? 1.6) };
      }
    }
  }
  function stepVisitors() {
    const here2 = visitorAgents(state);
    for (const id of [...visits.keys()]) {
      if (!here2.some((agent) => agent.id === id)) {
        visits.delete(id);
      }
    }
    for (const visitor of here2) {
      const known = visits.get(visitor.id);
      const remarks = visitor.visitor?.remarks ?? 0;
      if (known === void 0 || remarks <= known.heard) {
        continue;
      }
      const arriving = known.heard === 0;
      known.heard = remarks;
      answerVisitor(visitor, known.kind, arriving);
    }
    if (visitorsSetting === "off" || sceneEvent !== void 0 || state.time < nextVisitorAt) {
      return;
    }
    if (quiet) {
      nextVisitorAt = state.time + 60;
      return;
    }
    if (state.show !== void 0 || state.invasion !== void 0 || state.gathering !== void 0) {
      nextVisitorAt = state.time + 20;
      return;
    }
    nextVisitorAt = state.time + visitorGap(random, visitorsSetting);
    sendVisitor(void 0);
  }
  function sendVisitor(kindId) {
    if (!state.agents.some((agent) => agent.visitor === void 0)) {
      return;
    }
    const plan = planVisit(random, kindId);
    visitCount += 1;
    const seed = `visitor|${plan.kind.id}|${visitCount % 12}`;
    const id = `${seed}|${visitCount}`;
    const look = pixelGuyLook(seed, racesOn);
    lookCache.set(seed, { ...look, shirt: plan.kind.shirt, pants: plan.kind.pants, accessory: plan.kind.accessory ?? look.accessory, tie: plan.kind.tie });
    const arrived = visitorArrives(state, {
      id,
      seed,
      title: plan.kind.title,
      lines: plan.lines,
      boss: plan.kind.boss,
      smallTalk: visitorSmallTalk(plan.kind),
      farewell: plan.farewell,
      stay: plan.stay
    }, random);
    if (arrived !== void 0) {
      visits.set(id, { kind: plan.kind, heard: 0 });
    }
  }
  function answerVisitor(visitor, kind, wholeRoom) {
    for (const agent of state.agents) {
      if (agent === visitor || agent.leaving || agent.bubble !== void 0 || agent.crew !== void 0) {
        continue;
      }
      if (!wholeRoom && Math.hypot(agent.x - visitor.x, agent.y - visitor.y) > REMARK_REACH) {
        continue;
      }
      lookToward(state, agent, visitor, 3);
      const text = agent.visitor !== void 0 ? random() < 0.3 ? "mhm" : void 0 : visitorReaction(personalityOf(agent.seed), kind.boss, agent.mode === "sleep", random);
      if (text !== void 0) {
        roomReactions.push({ id: agent.id, text, at: state.time + 0.9 + random() * 1.8, seconds: 2 });
      }
    }
  }
  function stepShows() {
    if (state.show !== void 0 || performancesSetting === "off" || sceneEvent !== void 0 || state.time < nextShowAt) {
      return;
    }
    if (state.invasion !== void 0 || state.gathering !== void 0 || quiet) {
      nextShowAt = state.time + 60;
      return;
    }
    nextShowAt = state.time + performanceGap(random, performancesSetting);
    const crowd = state.agents.some(
      (agent) => !agent.leaving && agent.performer === void 0 && agent.crew === void 0 && (agent.status === "idle" || agent.status === "asleep")
    );
    if (!crowd) {
      nextShowAt = state.time + 120;
      return;
    }
    playShow(void 0);
  }
  function playShow(kind) {
    if (state.show !== void 0) {
      endShow(state, random);
    }
    endGathering(state, random);
    const plan = planPerformance(random, kind);
    showCount += 1;
    const performers = PERFORMANCES[plan.kind].roles.map((role, index) => {
      const seed = `show|${plan.kind}|${role}|${showCount % 5}`;
      const look = pixelGuyLook(seed, racesOn);
      const outfit = ROLE_OUTFITS[role];
      lookCache.set(seed, {
        ...look,
        shirt: outfit.shirt,
        pants: outfit.pants,
        accessory: outfit.accessory ?? look.accessory,
        accessoryColor: outfit.accessoryColor ?? look.accessoryColor,
        tie: outfit.tie
      });
      return { id: `${seed}|${showCount}`, seed, title: plan.titles[index] ?? plan.title, role };
    });
    if (startShow(state, { kind: plan.kind, title: plan.title, performers, lines: plan.lines, closer: plan.closer, length: plan.length, food: plan.food }, random)) {
      nextShowAt = Math.max(nextShowAt, state.time + plan.length + 120);
      vscode.postMessage({ type: "showStart", kind: plan.kind });
    }
  }
  function stepInvasions() {
    if (state.invasion !== void 0 || invasionsSetting === "off" || state.time < nextInvasionAt) {
      return;
    }
    if (state.show !== void 0 || state.gathering !== void 0 || sceneEvent !== void 0 || quiet) {
      nextInvasionAt = state.time + (quiet ? 120 : 30);
      return;
    }
    nextInvasionAt = state.time + invasionGap(random, invasionsSetting);
    playInvasion(void 0);
  }
  function playInvasion(kind) {
    if (state.invasion !== void 0) {
      return;
    }
    const guys = state.agents.filter((agent) => !agent.leaving && agent.crew === void 0 && agent.performer === void 0).length;
    const plan = planInvasion(random, kind, guys);
    const spec = INVASIONS[plan.kind];
    invasionCount += 1;
    const invaders = plan.titles.map((title, index) => {
      const seed = `invader|${plan.kind}|${(invasionCount + index) % 6}`;
      const base2 = pixelGuyLook(seed, true);
      const race = spec.altRace !== void 0 && index % 2 === 1 ? spec.altRace : spec.outfit.race;
      lookCache.set(seed, { ...lookWithRace(base2, race), ...invaderClothes(spec.outfit) });
      forgetSprites(seed);
      return { id: `${seed}|${invasionCount}|${index}`, seed, title };
    });
    if (startInvasion(state, { kind: plan.kind, invaders, length: plan.length }, random)) {
      nextInvasionAt = Math.max(nextInvasionAt, state.time + 5 * 60);
      vscode.postMessage({ type: "invasionStart", kind: plan.kind });
    }
  }
  function stepHeroEvents() {
    if (state.invasion !== void 0 || heroEventsSetting === "off" || state.time < nextHeroEventAt) {
      return;
    }
    if (state.show !== void 0 || state.gathering !== void 0 || sceneEvent !== void 0 || quiet) {
      nextHeroEventAt = state.time + (quiet ? 120 : 30);
      return;
    }
    nextHeroEventAt = state.time + heroEventGap(random, heroEventsSetting);
    playHeroEvent(void 0);
  }
  function heroOf(agent) {
    if (agent.leaving || agent.visitor !== void 0 || agent.crew !== void 0 || agent.performer !== void 0 || agent.invader !== void 0 || agent.heroic !== void 0 || agent.gatherHost === true) {
      return void 0;
    }
    return heroPowers(suitedLook(agent.seed, lookOf(agent.seed)));
  }
  function stepBrawls() {
    if (state.brawl !== void 0) {
      return;
    }
    const heroes = state.agents.filter((agent) => heroOf(agent) !== void 0).length;
    if (brawlsSetting === "off" || heroes < 2) {
      nextBrawlAt = void 0;
      return;
    }
    if (nextBrawlAt === void 0 || heroes > brawlHeroes) {
      const gap = state.time + brawlGap(random, brawlsSetting, heroes, true);
      nextBrawlAt = nextBrawlAt === void 0 ? gap : Math.min(nextBrawlAt, gap);
    }
    brawlHeroes = heroes;
    if (state.time < nextBrawlAt) {
      return;
    }
    if (state.show !== void 0 || state.gathering !== void 0 || state.invasion !== void 0 || sceneEvent !== void 0 || quiet) {
      nextBrawlAt = state.time + (quiet ? 120 : 30);
      return;
    }
    nextBrawlAt = state.time + (playBrawl() ? brawlGap(random, brawlsSetting, heroes) : 15);
  }
  function playBrawl() {
    const candidates = state.agents.flatMap((agent) => {
      const hero = heroOf(agent);
      return hero !== void 0 && canBrawl(agent) ? [{ id: agent.id, hero }] : [];
    });
    const plan = planBrawl(random, candidates);
    return plan !== void 0 && startBrawl(state, plan, random);
  }
  function playHeroEvent(kind) {
    if (state.invasion !== void 0) {
      return;
    }
    const guys = state.agents.filter((agent) => !agent.leaving && agent.crew === void 0 && agent.performer === void 0).length;
    const plan = planHeroEvent(random, kind, guys);
    invasionCount += 1;
    const invaders = plan.villains.map((villain, index) => {
      const seed = `villain|${plan.kind}|${index}`;
      lookCache.set(seed, { ...pixelGuyLook(`${seed}|${invasionCount % 4}`, false), ...villain.look });
      forgetSprites(seed);
      return { id: `${seed}|${invasionCount}`, seed, title: villain.title };
    });
    const heroes = plan.heroes.map((hero, index) => {
      const seed = `hero|${plan.kind}|${hero}|${index}`;
      lookCache.set(seed, { ...pixelGuyLook(seed, false), hero });
      forgetSprites(seed);
      return { id: `${seed}|${invasionCount}`, seed, title: heroSpec(hero)?.label ?? hero, hero };
    });
    const base2 = HERO_EVENTS[plan.kind].villains.base;
    if (startInvasion(state, { kind: base2, invaders, length: plan.length, rescue: { kind: plan.kind, heroes, arriveAfter: plan.arriveAfter } }, random)) {
      nextHeroEventAt = Math.max(nextHeroEventAt, state.time + 5 * 60);
      nextInvasionAt = Math.max(nextInvasionAt, state.time + 3 * 60);
      vscode.postMessage({ type: "heroEventStart", kind: plan.kind });
    }
  }
  function stepGatherings() {
    if (state.gathering !== void 0 || gatheringsSetting === "off" || state.time < nextGatheringAt) {
      return;
    }
    if (state.show !== void 0 || state.invasion !== void 0 || sceneEvent !== void 0 || quiet) {
      nextGatheringAt = state.time + (quiet ? 120 : 45);
      return;
    }
    nextGatheringAt = state.time + gatheringGap(random, gatheringsSetting);
    if (!playGathering(void 0)) {
      nextGatheringAt = state.time + 120;
    }
  }
  function playGathering(kind) {
    if (state.gathering !== void 0 || state.invasion !== void 0) {
      return false;
    }
    endShow(state, random);
    const plan = planGathering(random, kind);
    const spec = GATHERINGS[plan.kind];
    gatheringCount += 1;
    let host;
    if (spec.host !== void 0) {
      const seed = `gather|${plan.kind}|${gatheringCount % 5}`;
      const look = pixelGuyLook(seed, racesOn);
      const outfit = spec.host.outfit;
      lookCache.set(seed, {
        ...look,
        shirt: outfit.shirt,
        pants: outfit.pants,
        accessory: outfit.accessory ?? look.accessory,
        accessoryColor: outfit.accessoryColor ?? look.accessoryColor,
        tie: outfit.tie
      });
      forgetSprites(seed);
      host = { id: `${seed}|${gatheringCount}`, seed, title: spec.host.title };
    }
    const started = startGathering(state, {
      kind: plan.kind,
      title: plan.title,
      call: plan.call,
      lines: plan.lines,
      closer: plan.closer,
      length: plan.length,
      turnLines: plan.turnLines,
      host
    }, random);
    if (started) {
      nextGatheringAt = Math.max(nextGatheringAt, state.time + plan.length + 180);
      nextShowAt = Math.max(nextShowAt, state.time + plan.length + 60);
      vscode.postMessage({ type: "gatheringStart", kind: plan.kind });
    }
    return started;
  }
  function stopEverything() {
    endBrawl(state, random);
    endShow(state, random);
    endGathering(state, random);
    endInvasion(state, random);
    sendVisitorsHome(state);
    if (sceneEvent !== void 0) {
      vscode.postMessage({ type: "eventEnd", kind: sceneEvent.kind });
      sceneEvent = void 0;
      roomReactions = [];
    }
  }
  function currentEvent() {
    if (sceneEvent === void 0) {
      return void 0;
    }
    sceneEvent.age = state.time - sceneEvent.start;
    if (sceneEvent.age >= yourEventSeconds(sceneEvent.kind)) {
      vscode.postMessage({ type: "eventEnd", kind: sceneEvent.kind });
      sceneEvent = void 0;
    }
    return sceneEvent;
  }
  var lookCache = /* @__PURE__ */ new Map();
  var customLooks = /* @__PURE__ */ new Map();
  function setCustomLooks(agents) {
    const next = /* @__PURE__ */ new Map();
    for (const agent of agents) {
      if (agent.look !== null && typeof agent.look === "object") {
        next.set(agent.seed, agent.look);
      }
    }
    for (const seed of /* @__PURE__ */ new Set([...customLooks.keys(), ...next.keys()])) {
      const look = next.get(seed);
      const text = look === void 0 ? void 0 : JSON.stringify(look);
      if (text === customLooks.get(seed)) {
        continue;
      }
      if (look === void 0 || text === void 0) {
        customLooks.delete(seed);
        lookCache.delete(seed);
      } else {
        customLooks.set(seed, text);
        lookCache.set(seed, look);
      }
      forgetSprites(seed);
    }
  }
  function forgetSprites(seed) {
    for (const key of [...spriteCache.keys()]) {
      if (key.startsWith(`${seed}|`)) {
        spriteCache.delete(key);
      }
    }
  }
  var CREW_UNIFORM = { shirt: "#F28C28", pants: "#2F3E55", shoes: "#3A2B26", accessory: "cap", accessoryColor: "#E8B931" };
  function suitedLook(seed, look) {
    if (!allDC) {
      return look;
    }
    if (seed.startsWith("you|")) {
      return look;
    }
    if (seed.startsWith("visitor|")) {
      return suitedUp(look, preferredHero(seed, new Set(roomHeroes.values())));
    }
    return suitedUp(look, roomHeroes.get(seed));
  }
  function lookOf(seed) {
    let look = lookCache.get(seed);
    if (look === void 0) {
      look = pixelGuyLook(seed, racesOn);
      if (seed.startsWith("crew|")) {
        look = { ...look, ...CREW_UNIFORM };
      }
      lookCache.set(seed, look);
    }
    return look;
  }
  function deskStyleOf(seed) {
    return deskStyleFor(seed === void 0 ? void 0 : lookOf(seed).race);
  }
  var spriteCache = /* @__PURE__ */ new Map();
  function sprite(seed, pose, facing, frame, variant) {
    const key = `${seed}|${pose}|${facing}|${frame}|${variant ?? ""}`;
    const cached = spriteCache.get(key);
    if (cached !== void 0) {
      return cached;
    }
    const worn = suitedLook(seed, lookOf(seed));
    const look = variant === void 0 ? worn : variantLook(worn, variant);
    const image = painter3.pixelImage(pixelGuyFrame(look, pose, facing, frame), FRAME_WIDTH);
    if (spriteCache.size > 4e3) {
      spriteCache.clear();
    }
    spriteCache.set(key, image);
    return image;
  }
  var noise3 = (value) => {
    const wave = Math.sin(value * 12.9898) * 43758.5453;
    return wave - Math.floor(wave);
  };
  function drawnArea(layout) {
    return { left: -BLEED * TILE8, width: (layout.cols + BLEED * 2) * TILE8, height: (layout.rows + BLEED) * TILE8 };
  }
  function acrossArea(layout, paint2) {
    const area = drawnArea(layout);
    painter3.shift(area.left, () => paint2(area.width, area.height));
  }
  function drawFloor(layout, palette2) {
    for (let y = 1; y < layout.rows + BLEED; y++) {
      for (let x = -BLEED; x < layout.cols + BLEED; x++) {
        const left = x * TILE8;
        const top = y * TILE8;
        if (palette2.floorStyle === "planks" || palette2.floorStyle === "tiles") {
          rect(left, top, TILE8, TILE8, (x + y) % 2 === 0 ? palette2.floor : palette2.floorAlt);
          rect(left, top + TILE8 - 1, TILE8, 1, palette2.floorLine);
          if (palette2.floorStyle === "planks") {
            rect(left + y * 5 % TILE8, top, 1, TILE8 - 1, palette2.floorLine);
          } else {
            rect(left + TILE8 - 1, top, 1, TILE8, palette2.floorLine);
          }
        } else {
          drawGround(left, top, x * 31 + y * 17, palette2);
        }
      }
    }
    const area = drawnArea(layout);
    rect(area.left, TILE8, area.width, 2, palette2.shadow);
  }
  function drawGround(left, top, seed, palette2) {
    rect(left, top, TILE8, TILE8, palette2.floor);
    const at = (salt) => ({
      x: left + Math.floor(noise3(seed + salt) * (TILE8 - 2)),
      y: top + Math.floor(noise3(seed * 3 + salt) * (TILE8 - 2))
    });
    const patch = at(1);
    rect(patch.x, patch.y, 5, 3, palette2.floorAlt);
    switch (palette2.floorStyle) {
      case "grass":
      case "meadow":
        for (let blade = 0; blade < 4; blade++) {
          const spot = at(10 + blade);
          rect(spot.x, spot.y, 1, 2, palette2.floorLine);
          rect(spot.x + 1, spot.y + 1, 1, 1, palette2.floorLine);
        }
        if (palette2.floorStyle === "meadow" && noise3(seed + 40) > 0.55) {
          const flower = at(41);
          rect(flower.x, flower.y, 1, 1, ["#FFFFFF", "#FFD43B", "#F783AC", "#B197FC"][Math.floor(noise3(seed + 42) * 4)]);
        }
        return;
      case "pebbles":
        for (let pebble = 0; pebble < 3; pebble++) {
          const spot = at(20 + pebble);
          rect(spot.x, spot.y, 2, 1, ["#8E8574", "#A39A88", "#7A7264"][pebble]);
        }
        return;
      case "stone": {
        const crack = at(30);
        rect(crack.x, crack.y, 3, 1, palette2.floorLine);
        rect(crack.x + 2, crack.y + 1, 2, 1, palette2.floorLine);
        if (noise3(seed + 31) > 0.6) {
          const rock = at(32);
          rect(rock.x, rock.y, 2, 2, palette2.floorLine);
          rect(rock.x, rock.y, 1, 1, "#5E5752");
        }
        return;
      }
      case "regolith": {
        if (noise3(seed + 50) > 0.6) {
          const crater = at(51);
          rect(crater.x, crater.y, 4, 1, palette2.floorLine);
          rect(crater.x, crater.y + 1, 1, 1, palette2.floorLine);
          rect(crater.x + 1, crater.y + 2, 3, 1, "#BDBDC4");
        }
        const dust = at(52);
        rect(dust.x, dust.y, 1, 1, "#BDBDC4");
        return;
      }
      default:
        drawGroundDetail(kit, palette2, seed, at);
    }
  }
  function drawWall(layout, palette2, seconds) {
    painter3.piece("backRow", () => acrossArea(layout, (width2) => painter3.clip(0, 0, width2, TILE8, () => drawBackRow(layout, palette2, width2, seconds))));
    painter3.piece("luckyCat", () => drawLuckyCat(rect, TILE8 + 8, 1, seconds, /* @__PURE__ */ new Date(), currentEvent() !== void 0));
    painter3.piece("door", () => drawDoor(layout.door, palette2));
  }
  function drawBackRow(layout, palette2, width2, seconds) {
    switch (palette2.backdrop) {
      case "windows":
      case "panels":
        rect(0, 0, width2, TILE8, palette2.wall);
        rect(0, TILE8 - 3, width2, 3, palette2.wallTrim);
        for (let x = 3; x < layout.cols - 1; x += 5) {
          if (palette2.backdrop === "windows") {
            drawWindow((x + BLEED) * TILE8 + 1, 2, palette2, seconds);
          } else {
            drawWallPanel((x + BLEED) * TILE8 + 1, 2, palette2, seconds, x);
          }
        }
        break;
      case "trees":
        drawTrees(width2, palette2);
        break;
      case "sky":
        drawSky(width2, palette2, seconds);
        break;
      case "river":
        drawRiver(width2, palette2, seconds);
        break;
      case "rock":
        drawRockWall(width2, palette2, seconds);
        break;
      case "space":
        drawSpace(width2, palette2, seconds);
        break;
      default:
        if (backdropHasSky(palette2.backdrop)) {
          drawSkyBodies(width2, seconds);
        }
        drawBackdrop(kit, palette2, width2, seconds, light, (left, top, paneWidth, paneHeight) => drawPaneWeather(kit, left, top, paneWidth, paneHeight, weather, seconds, light.cloud, flash));
    }
  }
  function drawWindow(left, top, palette2, seconds) {
    rect(left, top, 14, 10, palette2.windowFrame);
    rect(left + 1, top + 1, 12, 8, light.sky);
    if (light.stars > 0) {
      context.globalAlpha = light.stars;
      rect(left + 3, top + 3, 1, 1, "#FFFFFF");
      rect(left + 9, top + 2, 1, 1, "#FFF6C8");
      rect(left + 7, top + 6, 1, 1, "#FFFFFF");
      context.globalAlpha = 1;
    }
    if (light.stars < 0.8) {
      rect(left + 2, top + 6, 5, 2, light.cloud);
      rect(left + 3, top + 5, 3, 1, light.cloud);
    }
    drawPaneWeather(kit, left + 1, top + 1, 12, 8, weather, seconds, light.cloud, flash);
    rect(left + 7, top + 1, 1, 8, palette2.windowFrame);
    rect(left + 1, top + 5, 12, 1, palette2.windowFrame);
  }
  function drawWallPanel(left, top, palette2, seconds, index) {
    rect(left, top, 14, 10, palette2.windowFrame);
    rect(left + 1, top + 1, 12, 8, "#0B0F14");
    for (let led = 0; led < 6; led++) {
      const on = noise3(index * 7 + led + Math.floor(seconds * 3 + led)) > 0.4;
      rect(left + 2 + led * 2, top + 3, 1, 1, on ? led % 3 === 0 ? "#F1C24B" : "#3DDC6A" : "#1B2A1F");
      rect(left + 2 + led * 2, top + 6, 1, 1, noise3(index * 3 + led * 5 + Math.floor(seconds * 2)) > 0.5 ? "#4FC3F7" : "#132530");
    }
  }
  function drawTrees(width2, palette2) {
    rect(0, 0, width2, TILE8, palette2.wall);
    for (let x = 2; x < width2; x += 7) {
      const shift = Math.floor(noise3(x) * 3);
      rect(x + shift, 5, 2, 9, "#4A3220");
    }
    for (let x = -4; x < width2; x += 6) {
      const height2 = 5 + Math.floor(noise3(x * 5) * 4);
      rect(x, 0, 8, height2, "#2F5A2E");
      rect(x + 2, 0, 4, height2 - 2, "#3E6E36");
    }
    for (let x = 0; x < width2; x += 4) {
      rect(x, 12 - Math.floor(noise3(x * 7) * 2), 4, 4, palette2.wallTrim);
      rect(x + 1, 12, 2, 1, "#3E7A38");
    }
  }
  function drawFireflies(width2, seconds) {
    if (sceneId !== "forest" || light.stars < 0.3) {
      return;
    }
    for (let fly = 0; fly < Math.ceil(width2 / 24); fly++) {
      const glowing = Math.sin(seconds * 2 + fly * 1.7) > 0.2;
      if (glowing) {
        const x = Math.floor((noise3(fly * 9) * width2 + Math.sin(seconds * 0.5 + fly) * 6 + width2) % width2);
        rect(x, 4 + Math.floor(noise3(fly * 13) * 8), 1, 1, "#E9F77A");
      }
    }
  }
  function drawSky(width2, palette2, seconds) {
    drawSkyBodies(width2, seconds);
    for (let x = 0; x < width2; x += 2) {
      const hill = hillTop(x);
      rect(x, hill, 2, TILE8 - hill, "#6FA84A");
    }
    rect(0, 12, width2, 1, palette2.wallTrim);
    rect(0, 14, width2, 1, palette2.wallTrim);
    for (let x = 3; x < width2; x += 8) {
      rect(x, 10, 1, 6, palette2.wallTrim);
    }
  }
  function drawSkyBodies(width2, seconds) {
    const sky = currentSky();
    rect(0, 0, width2, TILE8, light.sky);
    if (light.stars > 0) {
      context.globalAlpha = light.stars;
      for (let star = 0; star < width2 / 10; star++) {
        rect(Math.floor(noise3(star * 3) * width2), Math.floor(noise3(star * 7) * 7), 1, 1, "#FFF6C8");
      }
      context.globalAlpha = 1;
    }
    const showing = bodyVisibility(weather);
    context.globalAlpha = showing;
    if (showing > 0.02 && sky.moon.elevation > -2 && sky.moon.illumination > 0.03) {
      drawMoonDisc(skyX(sky.moon.hourAngle, width2), skyY(sky.moon.elevation), sky.moon.illumination, sky.moon.phase < 0.5);
    }
    const sunX = skyX(sky.sun.hourAngle, width2);
    if (showing > 0.02 && sky.sun.elevation > -3) {
      const sunY = skyY(sky.sun.elevation);
      if (sky.sun.elevation < 8) {
        glow(sunX, sunY, 7, light.sun, 0.25 * showing);
      }
      rect(sunX - 2, sunY - 2, 4, 4, light.sun);
      rect(sunX - 3, sunY - 1, 6, 2, light.sun);
    }
    context.globalAlpha = 1;
    if (sky.sun.elevation > 0 && sky.sun.elevation < 42) {
      drawRainbow(kit, weather.rainbow * Math.min(1, showing + 0.4), width2, sunX);
    }
    drawClouds(kit, weather, width2, seconds, light.cloud);
    if (strike2 !== void 0) {
      drawBolt(kit, strike2, width2, (Date.now() - strike2.at) / 1e3, 12);
    }
  }
  function hillTop(x) {
    return 8 + Math.round(Math.sin(x / 19) * 1.5 + Math.sin(x / 7) * 0.8);
  }
  function skyX(hourAngle, width2) {
    return Math.round(width2 / 2 + hourAngle / 120 * (width2 / 2 - 8));
  }
  function skyY(elevation2) {
    return Math.max(2, Math.round(8 - elevation2 / 55 * 6));
  }
  function drawMoonDisc(centerX, centerY, illumination, waxing) {
    const lit = light.stars > 0.3 ? "#F4F1DE" : mix(light.sky, "#FFFFFF", 0.65);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy > 10) {
          continue;
        }
        if (discLit(dx / 3.2, dy / 3.2, illumination, waxing)) {
          rect(centerX + dx, centerY + dy, 1, 1, lit);
        } else if (light.stars > 0.3) {
          rect(centerX + dx, centerY + dy, 1, 1, mix(light.sky, "#FFFFFF", 0.08));
        }
      }
    }
  }
  function drawRiver(width2, palette2, seconds) {
    rect(0, 0, width2, 3, "#5E8F3E");
    rect(0, 3, width2, 10, palette2.wall);
    rect(0, 3, width2, 1, "#2F6E9C");
    for (let ripple = 0; ripple < width2 / 9; ripple++) {
      const x = Math.floor((noise3(ripple) * width2 + seconds * (8 + ripple % 3 * 4)) % width2);
      rect(x, 5 + ripple % 4 * 2, 3, 1, ripple % 2 === 0 ? "#8FD3F4" : "#5FAEDC");
    }
    for (let x = 0; x < width2; x += 5) {
      const rise2 = Math.floor(noise3(x * 3) * 2);
      rect(x, 12 - rise2, 5, 4 + rise2, x % 10 === 0 ? palette2.wallTrim : "#A39A88");
      rect(x + 1, 12 - rise2, 2, 1, "#C2B9A6");
    }
  }
  function drawRockWall(width2, palette2, seconds) {
    rect(0, 0, width2, TILE8, palette2.wall);
    for (let x = 0; x < width2; x += 5) {
      rect(x, Math.floor(noise3(x) * 10), 4, 3, palette2.wallTrim);
    }
    for (let x = 4; x < width2; x += 11) {
      const length = 3 + Math.floor(noise3(x * 7) * 4);
      for (let row = 0; row < length; row++) {
        const half = Math.max(0, 2 - Math.floor(row * 3 / length));
        rect(x - half, row, half * 2 + 1, 1, "#4A4440");
      }
    }
    for (let x = 30; x < width2; x += 37) {
      const pulse = 0.5 + 0.5 * Math.sin(seconds * 1.5 + x);
      const color = x % 2 === 0 ? "#B197FC" : "#63E6BE";
      glow(x + 1, 8, 5, color, 0.15 + pulse * 0.2);
      rect(x, 6, 1, 5, color);
      rect(x + 2, 8, 1, 3, color);
      rect(x - 1, 9, 1, 2, color);
    }
    rect(0, TILE8 - 3, width2, 3, "#1E1B19");
  }
  function drawSpace(width2, palette2, seconds) {
    rect(0, 0, width2, TILE8, palette2.wall);
    for (let star = 0; star < width2 / 6; star++) {
      const twinkle = noise3(star * 5 + Math.floor(seconds * 1.5 + star)) > 0.15;
      rect(Math.floor(noise3(star * 3) * width2), Math.floor(noise3(star * 7) * 11), 1, 1, twinkle ? "#FFFFFF" : "#555A70");
    }
    const phase = currentSky().moon.phase;
    const sunUp = lunarSunElevation(phase);
    if (sunUp > -4) {
      const sunX = skyX((phase - 0.5) * 240, width2);
      const sunY = Math.max(2, Math.round(10 - sunUp / 90 * 8));
      rect(sunX - 1, sunY - 1, 3, 3, "#FFFFFF");
      rect(sunX - 2, sunY, 5, 1, "#FFF6E0");
      rect(sunX, sunY - 2, 1, 5, "#FFF6E0");
    }
    const earthX = width2 - 36;
    rect(earthX + 1, 1, 6, 8, "#2E86DE");
    rect(earthX, 2, 8, 6, "#2E86DE");
    rect(earthX + 2, 2, 3, 2, "#4CB944");
    rect(earthX + 4, 5, 3, 2, "#4CB944");
    rect(earthX + 1, 4, 2, 1, "#FFFFFF");
    context.globalAlpha = 0.82;
    for (let y = 1; y < 9; y++) {
      for (let x = earthX; x < earthX + 8; x++) {
        const inside = y >= 2 && y < 8 || x > earthX && x < earthX + 7;
        if (inside && !discLit((x + 0.5 - (earthX + 4)) / 4, (y + 0.5 - 5) / 4, earthIllumination(phase), phase > 0.5)) {
          rect(x, y, 1, 1, "#070A18");
        }
      }
    }
    context.globalAlpha = 1;
    for (let x = 0; x < width2; x += 3) {
      const ridge = ridgeTop(x);
      rect(x, ridge, 3, TILE8 - ridge, palette2.wallTrim);
    }
    rect(0, TILE8 - 1, width2, 1, "#6A6A72");
  }
  function ridgeTop(x) {
    return 11 + Math.round(Math.sin(x / 13) * 1.2 + noise3(x) * 0.8);
  }
  function drawDoor(door, palette2) {
    const open2 = state.agents.some((agent) => Math.abs(agent.x - door.x) + Math.abs(agent.y - door.y) < 1.2);
    const left = door.x * TILE8 + 2;
    switch (palette2.doorStyle) {
      case "door":
        rect(left, 1, 12, TILE8 - 1, palette2.doorFrame);
        rect(left + 1, 2, 10, TILE8 - 2, open2 ? "#121212" : palette2.door);
        if (!open2) {
          rect(left + 8, 9, 1, 1, "#F1C24B");
        }
        return;
      case "trail":
        for (let row = 0; row < TILE8; row++) {
          const half = 2 + Math.floor(row * 4 / TILE8);
          rect(left + 6 - half - 1, row, half * 2 + 2, 1, palette2.doorFrame);
          rect(left + 6 - half, row, half * 2, 1, palette2.door);
        }
        rect(left + 4, 5, 1, 1, palette2.doorFrame);
        rect(left + 7, 10, 2, 1, palette2.doorFrame);
        return;
      case "gate": {
        rect(left, 6, 1, TILE8 - 6, palette2.doorFrame);
        rect(left + 11, 6, 1, TILE8 - 6, palette2.doorFrame);
        rect(left + 1, 7, 10, TILE8 - 7, "#6FA84A");
        const span = open2 ? 3 : 10;
        rect(left + 1, 9, span, 1, palette2.door);
        rect(left + 1, 13, span, 1, palette2.door);
        rect(left + span, 9, 1, 5, palette2.door);
        return;
      }
      case "tunnel":
        rect(left - 1, 3, 14, TILE8 - 3, palette2.doorFrame);
        rect(left + 1, 2, 10, 2, palette2.doorFrame);
        rect(left + 1, 5, 10, TILE8 - 5, palette2.door);
        rect(left + 2, 4, 8, 1, palette2.door);
        return;
      case "hatch":
        rect(left, 2, 12, TILE8 - 2, palette2.doorFrame);
        rect(left + 1, 3, 10, TILE8 - 3, open2 ? "#05060C" : palette2.door);
        if (!open2) {
          rect(left + 4, 5, 4, 3, "#1B2340");
          rect(left + 4, 5, 1, 1, "#7FD1FF");
          rect(left + 2, 10, 8, 1, palette2.doorFrame);
        }
        rect(left + 10, 4, 1, 1, Math.floor(Date.now() / 600) % 2 === 0 ? "#FF6B6B" : "#5C2A2A");
        return;
    }
  }
  function eventCodeColor(event) {
    if (event === void 0) {
      return void 0;
    }
    if (event.kind === "error") {
      return event.age < ERROR_FLASH_SECONDS && Math.floor(event.age / ERROR_BEAT_SECONDS) % 2 === 0 ? "#FF5A4F" : void 0;
    }
    if (event.kind === "hack") {
      return event.age < EVENT_SECONDS.hack ? "#3DDC6A" : void 0;
    }
    const beat = DEFENSE_BEATS.filter((start) => event.age >= start).length - 1;
    return event.age >= EVENT_SECONDS.defense ? void 0 : ["#FF5A4F", "#F1C24B", "#F1C24B", "#4FC3F7"][beat];
  }
  function drawDesk(desk, owner, palette2, seconds, index, eventColor, style) {
    const left = desk.desk.x * TILE8;
    const top = desk.desk.y * TILE8;
    rect(left + 3, top, 10, 8, palette2.monitor);
    const typing2 = owner !== void 0 && owner.mode === "type" && owner.path.length === 0;
    const present = owner !== void 0 && !owner.leaving && owner.status !== "asleep";
    rect(left + 4, top + 1, 8, 6, typing2 ? palette2.screenOn : present ? palette2.screenIdle : palette2.screenOff);
    if (typing2) {
      for (let line2 = 0; line2 < 3; line2++) {
        const scroll = Math.floor(seconds * 4) + line2;
        const lineWidth = 2 + Math.floor(noise3(index * 31 + scroll) * 6);
        const indent = Math.floor(noise3(index * 17 + scroll) * 2);
        rect(left + 5 + indent, top + 2 + line2 * 2, Math.min(lineWidth, 6 - indent), 1, eventColor ?? palette2.code[(scroll + index) % palette2.code.length]);
      }
    } else if (present) {
      const bounce = Math.floor(seconds * 2) % 6;
      rect(left + 5 + bounce, top + 3 + bounce % 2, 1, 1, palette2.code[0]);
    }
    rect(left + 7, top + 8, 2, 1, palette2.monitor);
    const deskTop = style.top ?? palette2.deskTop;
    const deskFront = style.front ?? palette2.deskFront;
    rect(left, top + 9, TILE8, 3, deskTop);
    rect(left + 4, top + 10, 8, 1, palette2.keyboard);
    rect(left, top + 12, TILE8, 4, deskFront);
    rect(left + 1, top + 12, 1, 4, deskTop);
    rect(left + TILE8 - 2, top + 12, 1, 4, deskTop);
    drawDeskDecor(left, top, style, palette2, seconds, index);
  }
  function drawDeskDecor(left, top, style, palette2, seconds, index) {
    const edge = style.edge ?? palette2.deskFront;
    const accent = style.accent ?? palette2.mug;
    switch (style.decor) {
      case "mug":
        if (index % 3 === 1) {
          rect(left + 13, top + 7, 2, 2, palette2.mug);
        }
        return;
      case "planks":
        rect(left, top + 14, TILE8, 1, edge);
        [3, 12].forEach((x) => rect(left + x, top + 12, 1, 1, accent));
        [3, 12].forEach((x) => rect(left + x, top + 15, 1, 1, accent));
        rect(left + 6, top + 12, 1, 1, edge);
        rect(left + 9, top + 15, 1, 1, edge);
        return;
      case "hammer":
        rect(left + 12, top + 9, 1, 3, edge);
        rect(left + 11, top + 8, 3, 1, accent);
        rect(left + 2, top + 12, 3, 2, accent);
        return;
      case "leaves":
        [4, 8, 11].forEach((x) => rect(left + x, top + 12, 1, 4, edge));
        rect(left, top + 8, 2, 1, accent);
        rect(left + 1, top + 7, 1, 1, accent);
        rect(left + TILE8 - 2, top + 8, 2, 1, accent);
        rect(left + 14, top + 13, 1, 1, "#F28FB8");
        return;
      case "candle": {
        rect(left + 1, top + 12, TILE8 - 2, 1, edge);
        rect(left + 13, top + 5, 2, 4, "#EDE6D8");
        const flicker = Math.floor(seconds * 8 + index) % 3;
        rect(left + 13 + (flicker === 2 ? 1 : 0), top + 3, 1, 2, accent);
        rect(left + 13, top + 4, 2, 1, flicker === 0 ? "#FFE48A" : accent);
        return;
      }
      case "glowStrip": {
        rect(left, top + 15, 1, 1, palette2.floor);
        rect(left + TILE8 - 1, top + 15, 1, 1, palette2.floor);
        const pulse = 0.55 + Math.sin(seconds * 2 + index) * 0.3;
        context.globalAlpha = pulse;
        rect(left + 2, top + 13, TILE8 - 4, 1, accent);
        context.globalAlpha = 1;
        return;
      }
      case "led": {
        const lit = Math.floor(seconds * 3 + index) % (TILE8 - 4);
        rect(left + 2, top + 13, TILE8 - 4, 1, edge);
        rect(left + 2 + lit, top + 13, 2, 1, accent);
        return;
      }
      case "shell":
        rect(left + 1, top + 4, 1, 5, accent);
        rect(left, top + 5, 1, 1, accent);
        rect(left + 2, top + 6, 1, 1, accent);
        rect(left + 12, top + 7, 3, 2, "#F7EEDF");
        rect(left + 13, top + 7, 1, 1, edge);
        return;
      case "rune": {
        const glow2 = 0.5 + Math.sin(seconds * 1.5 + index) * 0.4;
        context.globalAlpha = glow2;
        rect(left + 7, top + 12, 2, 1, accent);
        rect(left + 7, top + 13, 1, 2, accent);
        rect(left + 8, top + 14, 1, 1, accent);
        context.globalAlpha = 1;
        rect(left + 3, top + 14, 1, 1, edge);
        rect(left + 12, top + 13, 1, 1, edge);
        return;
      }
      case "coins":
        rect(left + 11, top + 7, 4, 2, accent);
        rect(left + 12, top + 6, 2, 1, accent);
        rect(left + 12, top + 7, 1, 1, "#FFF0A0");
        rect(left + 2, top + 8, 1, 1, accent);
        context.globalAlpha = Math.floor(seconds * 2 + index) % 5 === 0 ? 1 : 0;
        rect(left + 13, top + 6, 1, 1, "#FFFFFF");
        context.globalAlpha = 1;
        return;
      case "yarn":
        rect(left + 12, top + 7, 3, 2, accent);
        rect(left + 13, top + 7, 1, 1, "#FF8A80");
        rect(left + 11, top + 9, 1, 1, accent);
        rect(left + 10, top + 10, 1, 1, accent);
        return;
      case "egg":
        [12, 14].forEach((y) => rect(left + 1, top + y, TILE8 - 2, 1, edge));
        rect(left + 12, top + 6, 2, 3, accent);
        rect(left + 13, top + 7, 1, 1, "#C9BFAE");
        return;
    }
  }
  function drawCarried(box, style, bob, palette2) {
    const left = box.left - 1;
    const top = box.top - HEAD_ROOM - 5 + bob;
    if (style === void 0) {
      rect(left + 4, top + 1, 6, 2, palette2.chair);
      rect(left + 4, top - 2, 1, 3, palette2.chair);
      rect(left + 5, top + 3, 1, 1, "#000");
      rect(left + 8, top + 3, 1, 1, "#000");
      return;
    }
    rect(left, top, 14, 2, style.top ?? palette2.deskTop);
    rect(left, top + 2, 14, 2, style.front ?? palette2.deskFront);
    rect(left + 1, top + 4, 1, 1, style.front ?? palette2.deskFront);
    rect(left + 12, top + 4, 1, 1, style.front ?? palette2.deskFront);
  }
  var TINT_SWEEP_SECONDS = 0.8;
  var tintIndex = 0;
  var tintSweep;
  var tintList;
  new MutationObserver(() => {
    tintList = void 0;
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  function tintColors() {
    if (tintList === void 0) {
      const style = getComputedStyle(document.documentElement);
      const pick5 = (fallback, ...names) => names.map((name) => style.getPropertyValue(name).trim()).find(Boolean) || fallback;
      tintList = [
        pick5("#888", "--vscode-textLink-foreground", "--vscode-focusBorder"),
        pick5("#E0624A", "--vscode-charts-red"),
        pick5("#E08A55", "--vscode-charts-orange"),
        pick5("#F0C24B", "--vscode-charts-yellow"),
        pick5("#5FC27E", "--vscode-charts-green"),
        pick5("#8FD0F5", "--vscode-terminal-ansiBrightCyan"),
        pick5("#4FC3F7", "--vscode-charts-blue", "--vscode-terminal-ansiBrightBlue"),
        pick5("#9A72E0", "--vscode-charts-purple")
      ];
    }
    return tintList;
  }
  function setTint(data) {
    if (!Number.isInteger(data.index)) {
      return;
    }
    const count = tintColors().length;
    const index = (data.index % count + count) % count;
    tintSweep = data.burst === true && !document.hidden && index !== tintIndex ? { from: tintColors()[tintIndex], at: state.time } : void 0;
    tintIndex = index;
  }
  function graphColor(column, width2, seconds) {
    const color = tintColors()[tintIndex];
    if (tintSweep === void 0) {
      return color;
    }
    const progress = (seconds - tintSweep.at) / TINT_SWEEP_SECONDS;
    if (progress >= 1) {
      tintSweep = void 0;
      return color;
    }
    return column < progress * width2 ? color : tintSweep.from;
  }
  function sideScreen(screen) {
    switch (screen) {
      case "code":
      case "idle":
        return "graph";
      case "error":
      case "alert":
        return "log";
      case "matrix":
      case "granted":
        return "matrix";
      case "progress":
        return "radar";
      case "shield":
        return "ok";
    }
  }
  function drawStation(station, reaction, palette2, seconds) {
    const left = station.desk.x * TILE8;
    const top = station.desk.y * TILE8;
    const width2 = TILE8 * STATION_DESKS;
    rect(left + 1, top + 2, 4, 2, palette2.monitor);
    rect(left + 2, top + 4, 1, 5, palette2.monitor);
    context.globalAlpha = 0.25;
    rect(left + 1, top + 9, 6, 2, "#FFE7A0");
    context.globalAlpha = 1;
    rect(left + 5, top - 2, 14, 9, palette2.monitor);
    const glow2 = drawYourScreen(left + 6, top - 1, reaction.screen, reaction.progress, palette2, seconds);
    rect(left + 20, top - 1, 11, 8, palette2.monitor);
    drawYourScreen(left + 21, top, sideScreen(reaction.screen), reaction.progress, palette2, seconds, 9, 6);
    rect(left + 11, top + 7, 2, 2, palette2.monitor);
    rect(left + 25, top + 7, 2, 2, palette2.monitor);
    rect(left, top + 9, width2, 3, palette2.deskTop);
    rect(left + 11, top + 10, 10, 1, palette2.keyboard);
    rect(left + 23, top + 10, 2, 1, palette2.keyboard);
    rect(left, top + 12, width2, 4, palette2.deskFront);
    rect(left + 1, top + 12, 1, 4, palette2.deskTop);
    rect(left + width2 - 2, top + 12, 1, 4, palette2.deskTop);
    rect(left + 3, top + 13, width2 - 6, 1, glow2);
    rect(left + 7, top + 9, 2, 2, palette2.mug);
    rect(left + 8, top + 8, 1, 1, "rgba(255,255,255,0.5)");
  }
  function drawYourScreen(left, top, screen, progress, palette2, seconds, width2 = 12, height2 = 7) {
    let glow2 = palette2.screenIdle;
    painter3.clip(left, top, width2, height2, () => {
      glow2 = paintScreen(left, top, screen, progress, palette2, seconds, width2, height2);
    });
    return glow2;
  }
  function paintScreen(left, top, screen, progress, palette2, seconds, width2, height2) {
    const blink = Math.floor(seconds / ERROR_BEAT_SECONDS) % 2 === 0;
    const pixels = (rows, color, offsetX, offsetY) => rows.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === "#") {
        rect(left + offsetX + x, top + offsetY + y, 1, 1, color);
      }
    }));
    switch (screen) {
      case "graph": {
        rect(left, top, width2, height2, palette2.screenOn);
        rect(left, top + height2 - 1, width2, 1, palette2.screenIdle);
        const shift = Math.floor(seconds * 3);
        for (let x = 0; x < width2; x++) {
          const value = Math.floor(noise3((shift + x) * 0.37) * (height2 - 2));
          rect(left + x, top + height2 - 2 - value, 1, 1, graphColor(x, width2, seconds));
        }
        return graphColor(width2, width2, seconds);
      }
      case "log":
        rect(left, top, width2, height2, "#1A0505");
        for (let line2 = 0; line2 < 3; line2++) {
          const scroll = Math.floor(seconds * 8) + line2;
          rect(left + 1, top + 1 + line2 * 2, 1 + Math.floor(noise3(scroll * 5.3) * (width2 - 3)), 1, line2 === 2 && blink ? "#FFFFFF" : "#FF5A4F");
        }
        return "#FF5A4F";
      case "radar": {
        rect(left, top, width2, height2, "#04140A");
        const centerX = left + Math.floor(width2 / 2);
        const centerY = top + Math.floor(height2 / 2);
        const angle = seconds * 5;
        for (let reach = 1; reach <= 4; reach++) {
          rect(Math.round(centerX + Math.cos(angle) * reach), Math.round(centerY + Math.sin(angle) * reach * 0.8), 1, 1, "#3DDC6A");
        }
        rect(centerX, centerY, 1, 1, "#B6FFC8");
        if (Math.floor(seconds * 3) % 2 === 0) {
          rect(left + 2, top + 1, 1, 1, "#FF5A4F");
          rect(left + width2 - 3, top + height2 - 2, 1, 1, "#FF5A4F");
        }
        return "#3DDC6A";
      }
      case "ok":
        rect(left, top, width2, height2, "#06260F");
        pixels(["....#", "...#.", "#.#..", ".#..."], "#3DDC6A", Math.floor((width2 - 5) / 2), 1);
        return "#3DDC6A";
      case "code":
        rect(left, top, 12, 7, palette2.screenOn);
        for (let line2 = 0; line2 < 3; line2++) {
          const scroll = Math.floor(seconds * 5) + line2;
          const indent = Math.floor(noise3(scroll * 3.1) * 3);
          rect(left + 1 + indent, top + 1 + line2 * 2, 2 + Math.floor(noise3(scroll * 7.7) * (8 - indent)), 1, palette2.code[scroll % palette2.code.length]);
        }
        return palette2.code[0];
      case "idle": {
        rect(left, top, 12, 7, palette2.screenIdle);
        const bounce = Math.floor(seconds * 2) % 10;
        rect(left + 1 + bounce, top + 3 + bounce % 2, 1, 1, palette2.code[0]);
        return palette2.screenIdle;
      }
      case "error":
        rect(left, top, 12, 7, blink ? "#B3261E" : "#2A0A0A");
        pixels(["#...#", ".#.#.", "..#..", ".#.#.", "#...#"], blink ? "#FFFFFF" : "#FF5A4F", 4, 1);
        return "#FF5A4F";
      case "alert":
        rect(left, top, 12, 7, blink ? "#B3261E" : "#1A0505");
        pixels(["#", "#", "#", ".", "#"], "#FFFFFF", 6, 1);
        rect(left, top, 12, 1, "#FF5A4F");
        rect(left, top + 6, 12, 1, "#FF5A4F");
        return "#FF5A4F";
      case "matrix":
        rect(left, top, 12, 7, "#020A04");
        for (let column = 0; column < 12; column++) {
          const head = Math.floor(seconds * (6 + noise3(column) * 8) + noise3(column * 9) * 7) % 10;
          for (let trail = 0; trail < 4; trail++) {
            const y = head - trail;
            if (y >= 0 && y < 7) {
              rect(left + column, top + y, 1, 1, trail === 0 ? "#B6FFC8" : trail === 1 ? "#3DDC6A" : "#14692E");
            }
          }
        }
        return "#3DDC6A";
      case "granted":
        rect(left, top, 12, 7, "#06260F");
        pixels([".###.", "#####", "#.#.#", "#####", ".#.#."], blink ? "#3DDC6A" : "#B6FFC8", 4, 1);
        return "#3DDC6A";
      case "progress": {
        rect(left, top, 12, 7, "#231A04");
        rect(left + 1, top + 3, 10, 3, "#F1C24B");
        rect(left + 2, top + 4, 8, 1, "#231A04");
        rect(left + 2, top + 4, Math.round(progress / 100 * 8), 1, "#FFE08A");
        rect(left + 1, top + 1, blink ? 6 : 4, 1, "#F1C24B");
        return "#F1C24B";
      }
      case "shield":
        rect(left, top, 12, 7, "#071B2C");
        pixels(["#####", "#####", "#####", ".###.", "..#.."], "#4FC3F7", 4, 1);
        rect(left + 6, top + 2, 1, 2, "#FFFFFF");
        return "#4FC3F7";
    }
  }
  function drawChairBack(seat, palette2, shiftX = 0) {
    const left = seat.x * TILE8 + shiftX;
    const top = seat.y * TILE8;
    rect(left + 3, top + 6, 10, 6, palette2.chair);
    rect(left + 4, top + 7, 8, 1, palette2.chairLight);
    rect(left + 7, top + 12, 2, 3, palette2.chairLeg);
    rect(left + 4, top + 15, 8, 1, palette2.chairLeg);
  }
  function drawProp(prop, palette2, seconds, index) {
    const left = prop.at.x * TILE8;
    const top = prop.at.y * TILE8;
    switch (prop.kind) {
      case "plant":
        rect(left + 4, top + 9, 8, 7, palette2.pot);
        rect(left + 3, top + 9, 10, 2, shadeColor(palette2.pot));
        rect(left + 5, top - 2, 6, 11, "#3E8E41");
        rect(left + 2, top + 1, 4, 5, "#57A85A");
        rect(left + 10, top, 4, 6, "#57A85A");
        rect(left + 6, top - 5, 3, 4, "#6BBF59");
        return;
      case "cooler":
        rect(left + 4, top - 6, 8, 8, "#9ED8F5");
        rect(left + 5, top - 5, 2, 6, "#CFEFFF");
        rect(left + 3, top + 2, 10, 14, "#E8E8EC");
        rect(left + 5, top + 5, 2, 2, "#4E9BE0");
        rect(left + 9, top + 5, 2, 2, "#E0624A");
        rect(left + 4, top + 12, 8, 1, "#B9B9C2");
        return;
      case "coffee":
        rect(left + 1, top + 4, 14, 12, "#5A4636");
        rect(left + 2, top - 2, 12, 7, "#3A2D23");
        rect(left + 5, top + 6, 6, 5, "#1E1612");
        rect(left + 7, top + 9, 2, 2, "#FFFFFF");
        rect(left + 11, top, 2, 1, Math.floor(seconds * 2) % 2 === 0 ? "#E0624A" : "#5C2A20");
        return;
      case "vending":
        rect(left + 1, top - 8, 14, 24, "#C0392B");
        rect(left + 2, top - 7, 9, 18, "#1B2340");
        for (let row = 0; row < 4; row++) {
          for (let column = 0; column < 3; column++) {
            rect(left + 3 + column * 3, top - 6 + row * 4, 2, 2, ["#F1C24B", "#3DDC6A", "#4FC3F7", "#F06595"][(row + column + index) % 4]);
          }
        }
        rect(left + 12, top - 5, 2, 6, "#ECECEC");
        return;
      case "shelf":
        rect(left + 1, top - 8, 14, 24, "#7A5230");
        for (let shelf = 0; shelf < 3; shelf++) {
          const shelfTop = top - 6 + shelf * 7;
          rect(left + 2, shelfTop, 12, 6, "#3B2716");
          for (let book = 0; book < 5; book++) {
            const bookHeight = 3 + Math.floor(noise3(index * 11 + shelf * 5 + book) * 3);
            rect(left + 3 + book * 2, shelfTop + 6 - bookHeight, 2, bookHeight, ["#C0392B", "#2E86AB", "#F3A712", "#4CB944", "#7950F2"][(book + shelf) % 5]);
          }
        }
        return;
      case "rack":
        rect(left + 1, top - 10, 14, 26, "#1C1F26");
        rect(left + 2, top - 9, 12, 24, "#2A2F3A");
        for (let unit = 0; unit < 6; unit++) {
          const unitTop = top - 8 + unit * 4;
          rect(left + 3, unitTop, 10, 3, "#14171D");
          const blink = noise3(index * 13 + unit * 7 + Math.floor(seconds * (2 + unit % 3))) > 0.35;
          rect(left + 4, unitTop + 1, 1, 1, blink ? "#3DDC6A" : "#123018");
          rect(left + 6, unitTop + 1, 1, 1, noise3(index + unit + Math.floor(seconds * 5)) > 0.7 ? "#F1C24B" : "#2A2410");
        }
        return;
      case "couch":
        if (palette2.couchStyle === "towel") {
          for (let x = 1; x < TILE8 * 2 - 1; x++) {
            rect(left + x, top + 5, 1, 9, Math.floor((x - 1) / 3) % 2 === 0 ? palette2.couch : palette2.couchLight);
          }
          rect(left + 1, top + 13, TILE8 * 2 - 2, 1, palette2.shadow);
          return;
        }
        rect(left + 1, top + 4, TILE8 * 2 - 2, 6, palette2.couch);
        if (palette2.couchStyle === "sofa") {
          rect(left + 2, top + 5, TILE8 - 3, 4, palette2.couchLight);
          rect(left + TILE8 + 1, top + 5, TILE8 - 3, 4, palette2.couchLight);
        } else {
          rect(left + 2, top + 4, TILE8 * 2 - 4, 1, palette2.couchLight);
        }
        return;
      case "pine":
        rect(left + 7, top + 9, 2, 7, "#4A3220");
        for (let row = 0; row < 18; row++) {
          const half = 1 + Math.floor(row % 6 * 0.9 + row / 4);
          rect(left + 8 - half, top - 9 + row, half * 2, 1, row % 6 < 2 ? "#3E7A38" : "#2F5A2E");
        }
        return;
      case "campfire": {
        rect(left + 1, top + 13, 3, 2, "#7A7264");
        rect(left + 12, top + 13, 3, 2, "#7A7264");
        rect(left + 3, top + 14, 10, 2, "#8E8574");
        rect(left + 3, top + 11, 10, 2, "#5B3A21");
        glow(left + 8, top + 9, 9, "#FFB347", 0.22 + 0.08 * Math.sin(seconds * 9));
        for (let flame = 0; flame < 4; flame++) {
          const height2 = 3 + Math.floor(noise3(flame * 7 + Math.floor(seconds * 8)) * 5);
          rect(left + 4 + flame * 2, top + 11 - height2, 2, height2, flame % 2 === 0 ? "#F76707" : "#FFD43B");
        }
        for (let row = 0; row < 12; row++) {
          rect(left + 2 + Math.floor(row / 2), top - 1 + row, 1, 1, "#3A2716");
          rect(left + 13 - Math.floor(row / 2), top - 1 + row, 1, 1, "#3A2716");
        }
        rect(left + 8, top, 1, 2, "#3A2716");
        rect(left + 6, top + 2, 5, 4, "#2B2B33");
        rect(left + 7, top + 2, 2, 1, "#55556A");
        return;
      }
      case "stump":
        rect(left + 3, top + 6, 10, 10, "#6B4424");
        rect(left + 3, top + 4, 10, 3, "#C99A5E");
        rect(left + 5, top + 5, 6, 1, "#A47A44");
        rect(left + 4, top + 9, 1, 6, "#4A2E17");
        rect(left + 10, top + 8, 1, 7, "#4A2E17");
        return;
      case "mushroom": {
        const glows = sceneId === "cave";
        const cap = glows ? "#63E6BE" : "#E03131";
        if (glows) {
          glow(left + 8, top + 7, 8, cap, 0.2 + 0.1 * Math.sin(seconds * 2 + index));
        }
        rect(left + 6, top + 8, 4, 8, "#F1EBDD");
        rect(left + 2, top + 4, 12, 5, cap);
        rect(left + 4, top + 2, 8, 2, cap);
        rect(left + 5, top + 4, 2, 2, "#FFFFFF");
        rect(left + 10, top + 5, 2, 1, "#FFFFFF");
        rect(left + 8, top + 3, 1, 1, "#FFFFFF");
        return;
      }
      case "hay":
        rect(left + 1, top + 4, 14, 12, "#D9B44A");
        rect(left + 1, top + 4, 14, 2, "#EED27A");
        rect(left + 1, top + 9, 14, 1, "#B8902E");
        rect(left + 4, top + 4, 1, 12, "#9A6B3E");
        rect(left + 11, top + 4, 1, 12, "#9A6B3E");
        return;
      case "well":
        rect(left + 2, top + 7, 12, 9, "#8E8574");
        rect(left + 2, top + 9, 12, 1, "#7A7264");
        rect(left + 2, top + 12, 12, 1, "#7A7264");
        rect(left + 3, top + 6, 10, 2, "#1B2A3A");
        rect(left + 2, top - 6, 1, 13, "#6E4A27");
        rect(left + 13, top - 6, 1, 13, "#6E4A27");
        rect(left, top - 8, 16, 2, "#B5562F");
        rect(left + 2, top - 9, 12, 1, "#B5562F");
        rect(left + 8, top - 6, 1, 5 + Math.round(Math.sin(seconds) * 1), "#3A2716");
        rect(left + 7, top - 1 + Math.round(Math.sin(seconds)), 3, 3, "#9A6B3E");
        return;
      case "flowers":
        for (let stem = 0; stem < 4; stem++) {
          const sway2 = Math.round(Math.sin(seconds * 1.5 + stem + index) * 0.8);
          const x = left + 2 + stem * 3;
          const height2 = 6 + (stem * 3 + index) % 4;
          rect(x, top + 16 - height2, 1, height2, "#3E7A38");
          rect(x - 1 + sway2, top + 14 - height2, 3, 3, ["#F783AC", "#FFD43B", "#FFFFFF", "#B197FC"][(stem + index) % 4]);
          rect(x + sway2, top + 15 - height2, 1, 1, "#F59F00");
        }
        return;
      case "scarecrow":
        rect(left + 7, top - 2, 2, 18, "#6E4A27");
        rect(left + 1, top + 1, 14, 2, "#6E4A27");
        rect(left + 4, top, 8, 7, "#C0392B");
        rect(left + 4, top + 3, 8, 1, "#8E2A1F");
        rect(left + 1, top + 3, 2, 2, "#EED27A");
        rect(left + 13, top + 3, 2, 2, "#EED27A");
        rect(left + 5, top - 6, 6, 5, "#EED27A");
        rect(left + 6, top - 4, 1, 1, "#2B2B33");
        rect(left + 9, top - 4, 1, 1, "#2B2B33");
        rect(left + 3, top - 7, 10, 1, "#9A6B3E");
        rect(left + 5, top - 9, 6, 2, "#9A6B3E");
        return;
      case "reeds":
        for (let reed = 0; reed < 5; reed++) {
          const sway2 = Math.round(Math.sin(seconds * 1.2 + reed * 0.9 + index) * 1);
          const x = left + 2 + reed * 3;
          const height2 = 12 + (reed * 5 + index) % 7;
          rect(x, top + 16 - height2 + 3, 1, height2 - 3, "#4F7A3A");
          rect(x + sway2, top + 16 - height2, 1, 4, "#6E4A2A");
        }
        return;
      case "spring": {
        rect(left + 1, top + 8, 14, 7, "#8E8574");
        rect(left + 2, top + 9, 12, 5, "#3C8FC4");
        const ring = Math.floor(seconds * 3) % 4;
        rect(left + 8 - ring, top + 11, 1 + ring * 2, 1, "#8FD3F4");
        rect(left + 7, top + 10 - Math.floor(seconds * 4) % 2, 1, 1, "#CFEFFF");
        rect(left + 1, top + 14, 3, 2, "#7A7264");
        rect(left + 11, top + 14, 4, 2, "#7A7264");
        return;
      }
      case "boulder":
        rect(left + 2, top + 6, 12, 10, "#8E8574");
        rect(left + 4, top + 4, 8, 2, "#8E8574");
        rect(left + 4, top + 5, 4, 2, "#B5AD9C");
        rect(left + 2, top + 13, 12, 3, "#6E6A60");
        rect(left + 9, top + 4, 3, 1, "#4F7A3A");
        return;
      case "stalagmite":
        for (let row = 0; row < 20; row++) {
          const half = 1 + Math.floor(row / 3.5);
          rect(left + 8 - half, top - 4 + row, half * 2, 1, row % 5 === 0 ? "#6A625C" : "#7A716A");
          rect(left + 8 - half, top - 4 + row, 1, 1, "#5A524D");
        }
        rect(left + 7, top - 3, 1, 8, "#958B83");
        return;
      case "crystal": {
        const pulse = 0.5 + 0.5 * Math.sin(seconds * 2 + index);
        glow(left + 8, top + 5, 10, "#B197FC", 0.12 + pulse * 0.18);
        rect(left + 6, top - 3, 3, 18, "#9775FA");
        rect(left + 7, top - 5, 1, 2, "#E5DBFF");
        rect(left + 2, top + 5, 3, 10, "#63E6BE");
        rect(left + 3, top + 3, 1, 2, "#C3FAE8");
        rect(left + 10, top + 2, 3, 13, "#B197FC");
        rect(left + 11, top, 1, 2, "#E5DBFF");
        rect(left + 1, top + 14, 14, 2, "#3D3734");
        return;
      }
      case "moonRock":
        rect(left + 2, top + 8, 12, 8, "#8E8E96");
        rect(left + 4, top + 6, 7, 2, "#8E8E96");
        rect(left + 4, top + 7, 3, 2, "#BDBDC4");
        rect(left + 9, top + 11, 3, 2, "#6E6E78");
        return;
      case "oxygen":
        rect(left + 1, top - 6, 14, 22, "#6E6E78");
        for (let tank = 0; tank < 3; tank++) {
          rect(left + 2 + tank * 4, top - 4, 3, 16, "#F1F1F5");
          rect(left + 2 + tank * 4, top + 1, 3, 2, "#F08C00");
        }
        rect(left + 3, top + 13, 10, 2, "#2B2B33");
        rect(left + 4, top + 13, 1 + Math.floor(seconds * 2) % 8, 1, "#3DDC6A");
        return;
      case "dish": {
        const turn = Math.round(Math.sin(seconds * 0.4) * 2);
        rect(left + 7, top + 2, 2, 14, "#B8B8C2");
        rect(left + 4, top + 13, 8, 3, "#8E8E96");
        rect(left + 2 + turn, top - 6, 12, 2, "#E4E4EA");
        rect(left + 3 + turn, top - 4, 10, 2, "#D0D0D8");
        rect(left + 5 + turn, top - 2, 6, 2, "#B8B8C2");
        rect(left + 7 + turn, top - 9, 1, 3, "#8E8E96");
        rect(left + 7 + turn, top - 10, 1, 1, Math.floor(seconds * 1.5) % 2 === 0 ? "#FF6B6B" : "#5C2A2A");
        return;
      }
      case "flag":
        rect(left + 3, top - 8, 1, 24, "#D8D8E0");
        rect(left + 4, top - 8, 10, 1, "#D8D8E0");
        rect(left + 4, top - 7, 10, 7, "#F08C00");
        rect(left + 8, top - 5, 2, 3, "#FFFFFF");
        rect(left + 7, top - 4, 4, 1, "#FFFFFF");
        rect(left + 2, top + 14, 3, 2, "#8E8E96");
        return;
      default:
        drawSceneryProp(kit, prop.kind, left, top, seconds, index);
    }
  }
  function glow(centerX, centerY, radius, color, alpha) {
    context.globalAlpha = alpha / 3;
    for (let step = 3; step >= 1; step--) {
      const r = Math.round(radius * step / 3);
      const inner = Math.round(r * 0.6);
      rect(centerX - r, centerY - inner, r * 2, inner * 2, color);
      rect(centerX - inner, centerY - r, inner * 2, r * 2, color);
    }
    context.globalAlpha = 1;
  }
  function drawCouchBack(prop, palette2) {
    const left = prop.at.x * TILE8;
    const top = prop.at.y * TILE8;
    if (palette2.couchStyle === "towel") {
      return;
    }
    if (palette2.couchStyle !== "sofa") {
      rect(left + 1, top + 9, TILE8 * 2 - 2, 6, shadeColor(palette2.couch));
      rect(left + 1, top + 15, TILE8 * 2 - 2, 1, palette2.shadow);
      if (palette2.couchStyle === "log") {
        for (let x = 5; x < TILE8 * 2 - 4; x += 6) {
          rect(left + x, top + 11, 3, 1, palette2.couch);
        }
        rect(left, top + 5, 3, 10, palette2.couchLight);
        rect(left + 1, top + 8, 1, 3, palette2.couch);
        rect(left + TILE8 * 2 - 3, top + 5, 3, 10, palette2.couchLight);
        rect(left + TILE8 * 2 - 2, top + 8, 1, 3, palette2.couch);
      } else {
        rect(left + 6, top + 11, 4, 1, palette2.couchLight);
        rect(left + 18, top + 12, 3, 1, palette2.couchLight);
      }
      return;
    }
    rect(left, top + 9, TILE8 * 2, 7, shadeColor(palette2.couch));
    rect(left, top + 4, 3, 12, palette2.couch);
    rect(left + TILE8 * 2 - 3, top + 4, 3, 12, palette2.couch);
    rect(left + 3, top + 10, TILE8 * 2 - 6, 1, palette2.couchLight);
  }
  function shadeColor(color) {
    const match = /^#([0-9a-f]{6})$/i.exec(color);
    if (match === null) {
      return color;
    }
    const value = parseInt(match[1], 16);
    return "rgb(" + [value >> 16 & 255, value >> 8 & 255, value & 255].map((channel) => Math.round(channel * 0.75)).join(",") + ")";
  }
  function agentBox(agent, seated) {
    const left = Math.round((agent.x + stationSlide(agent)) * TILE8 + (TILE8 - FRAME_WIDTH) / 2);
    const top = Math.round(agent.y * TILE8 + TILE8 - GUY_HEIGHT - (seated ? SEATED_LIFT : 0));
    return { agent, left, top };
  }
  function stationSlide(agent) {
    if (!agent.you) {
      return 0;
    }
    const distance = Math.hypot(agent.x - agent.workSpot.x, agent.y - agent.workSpot.y);
    return 0.5 * Math.max(0, 1 - distance);
  }
  function drawLying(agent, pose, seconds, resting = false) {
    const centerX = Math.round(agent.x * TILE8 + TILE8 / 2);
    const floorY = Math.round(agent.y * TILE8 + TILE8 - 1);
    const headLeft = agent.scare?.headLeft !== false;
    context.globalAlpha = 0.25;
    rect(centerX - 8, floorY - 1, 16, 2, "#000");
    context.globalAlpha = 1;
    context.save();
    context.translate(centerX, floorY - FRAME_WIDTH / 2);
    context.rotate(headLeft ? -Math.PI / 2 : Math.PI / 2);
    context.drawImage(sprite(agent.seed, pose, "down", 0, agent.variant), -FRAME_WIDTH / 2, -FRAME_HEIGHT / 2 - 1);
    context.restore();
    const headX = centerX + (headLeft ? -6 : 6);
    if (!resting && (state.invasion?.phase !== "aftermath" || agent.scare?.woke !== true)) {
      painter3.piece(`dizzy|${agent.id}`, () => drawDizzy(kit, headX, floorY - 9, seconds + agent.x));
    }
    return { agent, left: centerX - FRAME_WIDTH / 2, top: floorY - 9 };
  }
  function drawAgent(agent, seconds) {
    const pose = agentPose(agent, seconds, state.gathering);
    if (pose.lying === true) {
      return drawLying(agent, pose.pose, seconds, pose.resting === true);
    }
    const baseBox = agentBox(agent, pose.seated);
    const box = pose.offset === void 0 ? baseBox : { ...baseBox, left: baseBox.left + pose.offset.x, top: baseBox.top + pose.offset.y };
    if (!pose.seated) {
      context.globalAlpha = 0.25;
      rect(box.left + 2, Math.round(agent.y * TILE8) + TILE8 - 2, FRAME_WIDTH - 4, 2, "#000");
      context.globalAlpha = 1;
    }
    const show = state.show;
    const dancing = (agent.mode === "watch" && show !== void 0 && show.phase === "playing" && (PERFORMANCES[show.kind].effect === "notes" || PERFORMANCES[show.kind].effect === "disco") || agent.mode === "gather" && state.gathering?.phase === "on" && GATHERINGS[state.gathering.kind].effect === "disco" && agent.id !== state.gathering.turn?.id) && pose.pose !== "cheer" && Math.floor(seconds * 2.5 + agent.x) % 2 === 0;
    const bob = pose.pose === "walk" && pose.frame % 2 === 1 || dancing ? -1 : 0;
    const performer = agent.performer;
    const gearBox = { left: box.left, top: box.top + bob };
    painter3.piece(`behind|${agent.id}`, () => {
      if (performer !== void 0) {
        drawGear(kit, performer.role, gearBox, pose.facing, "behind", show, seconds, agent.mode === "perform");
      }
      drawInvaderGear(kit, agent, gearBox, pose.facing, pose.frame, "behind");
    });
    const fading = agent.mode === "beam" && agent.invader !== void 0 ? Math.max(0, Math.min(1, agent.invader.exiting ? (agent.modeUntil - seconds) / 1 : 1 - (agent.modeUntil - seconds) / 1.2)) : void 0;
    const opacity = agent.invader === void 0 ? 1 : INVASIONS[agent.invader.kind].opacity ?? 1;
    context.globalAlpha = opacity * (fading ?? (agent.leaving && agent.visitor === void 0 && performer === void 0 && agent.invader === void 0 ? 0.7 : 1));
    context.drawImage(sprite(agent.seed, pose.pose, pose.facing, pose.frame, agent.variant), box.left, box.top + bob - HEAD_ROOM);
    context.globalAlpha = 1;
    painter3.piece(`front|${agent.id}`, () => {
      if (performer !== void 0) {
        drawGear(kit, performer.role, gearBox, pose.facing, "front", show, seconds, agent.mode === "perform");
      }
      drawInvaderGear(kit, agent, gearBox, pose.facing, pose.frame, "front");
      if (agent.gatherHost === true) {
        drawHostGear(kit, agent, state.gathering, gearBox, pose.facing, seconds);
      }
      if (agent.mode === "sweep" && agent.path.length === 0) {
        drawBroom(kit, gearBox, pose.facing, pose.frame);
      } else if (agent.mode === "dust") {
        drawDust(kit, gearBox, seconds);
      }
      if (pose.pose === "eat" && agent.snack !== void 0) {
        drawSnack(kit, agent.snack, gearBox, pose.facing, pose.frame % 2);
      }
      if (agent.goal?.kind === "activity" && agent.mode === "play" && agent.path.length === 0) {
        drawHeld2(kit, agent.goal.activity, gearBox, pose.facing, pose.frame);
      }
      const crew = agent.crew;
      const settingDown = crew?.phase === "build" && crew.job?.kind === "deliver";
      const item = crew?.job?.item;
      if (crew !== void 0 && crew.carrying !== void 0 && item !== void 0 && !settingDown) {
        drawCarriedActivity(kit, item, box, HEAD_ROOM, bob);
      } else if (crew !== void 0 && (crew.carrying !== void 0 || crew.chair) && !settingDown) {
        drawCarried(box, crew.carrying === void 0 ? void 0 : deskStyleOf(crew.carrying), bob, SCENE_PALETTES[sceneId]);
      } else if (umbrellasUp && !pose.seated && performer === void 0 && agent.invader === void 0 && agent.gatherHost !== true && crew === void 0 && agent.mode !== "play" && agent.mode !== "sweep") {
        drawUmbrella(kit, gearBox, agent.seed, weather.wind);
      }
    });
    return box;
  }
  var deskSlides = /* @__PURE__ */ new Map();
  function slidDesk(key, spot, seconds) {
    const drawn = deskSlides.get(key);
    const sliding = seconds < (state.slideUntil ?? -Infinity) + 0.5;
    if (drawn === void 0 || !sliding) {
      deskSlides.set(key, { x: spot.desk.x, y: spot.desk.y, at: seconds });
      return { desk: spot, dx: 0 };
    }
    const ease = Math.min(1, Math.max(0, seconds - drawn.at) * 4.5);
    const stepX = (spot.desk.x - drawn.x) * ease;
    drawn.x += stepX;
    drawn.y += (spot.desk.y - drawn.y) * ease;
    drawn.at = seconds;
    const offX = Math.round((drawn.x - spot.desk.x) * TILE8) / TILE8;
    const offY = Math.round((drawn.y - spot.desk.y) * TILE8) / TILE8;
    if (offX === 0 && offY === 0) {
      return { desk: spot, dx: 0 };
    }
    return {
      desk: { ...spot, desk: { x: spot.desk.x + offX, y: spot.desk.y + offY }, seat: { x: spot.seat.x + offX, y: spot.seat.y + offY } },
      dx: Math.abs(stepX) > 2e-3 ? Math.sign(stepX) : 0
    };
  }
  var CROWN = ["#..#..#", "##.#.##", "#######", "#######"];
  function drawCrown(box, seconds) {
    const left = box.left + Math.floor((FRAME_WIDTH - 7) / 2);
    const top = box.top - 2 + (Math.floor(seconds * 2) % 2 === 0 ? 0 : -1);
    CROWN.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === "#") {
        rect(left + x - 1, top + y, 1, 1, "#5A3A00");
        rect(left + x + 1, top + y, 1, 1, "#5A3A00");
        rect(left + x, top + y + 1, 1, 1, "#5A3A00");
      }
    }));
    CROWN.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === "#") {
        rect(left + x, top + y, 1, 1, y === 2 ? "#FFE48A" : "#F5B82E");
      }
    }));
    rect(left + 3, top + 3, 1, 1, "#E0413A");
    rect(left + 1, top + 3, 1, 1, "#4FA3F7");
    rect(left + 5, top + 3, 1, 1, "#4FA3F7");
    const glint = Math.floor(seconds / 1.5) % 3;
    if (seconds % 1.5 < 0.25) {
      rect(left + glint * 3, top - 1, 1, 1, "#FFFFFF");
    }
  }
  function drawYou(station, reaction) {
    const left = Math.round(station.seat.x * TILE8 + TILE8 / 2 + (TILE8 - FRAME_WIDTH) / 2);
    const top = Math.round(station.seat.y * TILE8 + TILE8 - GUY_HEIGHT - (reaction.seated ? SEATED_LIFT : 0) - reaction.hop);
    if (!reaction.seated) {
      context.globalAlpha = 0.25;
      rect(left + 2, station.seat.y * TILE8 + TILE8 - 2, FRAME_WIDTH - 4, 2, "#000");
      context.globalAlpha = 1;
    }
    if (youKey !== void 0) {
      context.drawImage(sprite(youKey, reaction.pose, reaction.facing, reaction.frame), left, top - HEAD_ROOM);
    }
    return { left, top };
  }
  var BUBBLE_WRAP = 96;
  var bubbleLookSetting = "soft";
  var bubbleSizeSetting = 100;
  function layoutBubble(box, text, bubbleTop = box.top - 11, hovered = false) {
    const { font, fill } = bubbleStyle(bubbleLookSetting, hovered, bubbleSizeSetting);
    const size = bubbleSizeSetting / 100;
    context.font = `${font}px monospace`;
    const lines = wrapText(text, Math.min(BUBBLE_WRAP * size, state.layout.cols * TILE8 - 8));
    const textWidth = Math.max(...lines.map((line2) => Math.ceil(context.measureText(line2).width)));
    const width2 = textWidth + bubblePad(font) * 2;
    const height2 = font + 2 + (lines.length - 1) * font;
    const left = Math.max(1, Math.min(state.layout.cols * TILE8 - width2 - 1, Math.round(box.left + FRAME_WIDTH / 2 - width2 / 2)));
    return { lines, left, top: bubbleTop + 9 - height2, width: width2, height: height2, tailX: box.left + FRAME_WIDTH / 2 - 1, tailY: bubbleTop + 9, font, fill };
  }
  function spreadBubbles(bubbles) {
    const placed = [];
    for (const bubble of [...bubbles].sort((first, second) => second.tailY - first.tailY)) {
      for (let tries = 0; tries < 8; tries++) {
        const hit = placed.find(
          (other) => bubble.left < other.left + other.width + 1 && other.left < bubble.left + bubble.width + 1 && bubble.top < other.top + other.height + 1 && other.top < bubble.top + bubble.height + 1
        );
        if (hit === void 0 || hit.top - bubble.height - 1 < 1) {
          break;
        }
        bubble.top = hit.top - bubble.height - 1;
      }
      placed.push(bubble);
    }
  }
  function paintBubbleStem(bubble, palette2) {
    context.globalAlpha = bubble.alpha ?? 1;
    const stem = bubble.tailY - (bubble.top + bubble.height);
    if (stem > 0) {
      rect(Math.round(bubble.tailX), bubble.top + bubble.height, 1, stem, palette2.bubbleEdge);
    }
    context.globalAlpha = 1;
  }
  function paintBubble(bubble, pieceKey, palette2) {
    const { lines, left, top, width: width2, height: height2 } = bubble;
    const base2 = bubble.alpha ?? 1;
    painter3.piece(pieceKey, () => {
      context.globalAlpha = base2 * Math.min(1, bubble.fill + 0.25);
      rect(left, top, width2, 1, palette2.bubbleEdge);
      rect(left, top + height2 - 1, width2, 1, palette2.bubbleEdge);
      rect(left, top + 1, 1, height2 - 2, palette2.bubbleEdge);
      rect(left + width2 - 1, top + 1, 1, height2 - 2, palette2.bubbleEdge);
      rect(bubble.tailX, bubble.tailY, 2, 1, palette2.bubbleEdge);
      context.globalAlpha = base2 * bubble.fill;
      rect(left + 1, top + 1, width2 - 2, height2 - 2, palette2.bubble);
      context.globalAlpha = 1;
    });
    context.globalAlpha = base2;
    context.font = `${bubble.font}px monospace`;
    context.fillStyle = palette2.bubbleText;
    context.textBaseline = "top";
    lines.forEach((line2, index) => context.fillText(line2, left + bubblePad(bubble.font), top + 1.5 + index * bubble.font));
    context.globalAlpha = 1;
  }
  function bubblePad(font) {
    return Math.max(2, Math.round(font * 3 / 7));
  }
  function wrapText(text, maxWidth) {
    const lines = [];
    let line2 = "";
    for (const word of text.split(" ")) {
      const next = line2 === "" ? word : `${line2} ${word}`;
      if (line2 !== "" && context.measureText(next).width > maxWidth) {
        lines.push(line2);
        line2 = word;
      } else {
        line2 = next;
      }
    }
    lines.push(line2);
    return lines;
  }
  var bubbleSince = /* @__PURE__ */ new WeakMap();
  var loggedBubbles = /* @__PURE__ */ new WeakSet();
  var shownLines = /* @__PURE__ */ new Set();
  var chatLog = [];
  function spokenLine(id, seed, bubble, priority, box, bubbleTop) {
    let since = bubbleSince.get(bubble);
    if (since === void 0) {
      since = state.time;
      bubbleSince.set(bubble, since);
    }
    return { id, seed, key: bubble, text: bubble.text, since, until: bubble.until, priority, box, bubbleTop };
  }
  function logRoomLines() {
    return Math.floor((Math.max(0, originY) - 22) / LOG_LINE);
  }
  function drawChatter(lines, palette2, seconds) {
    const logOn = showsChatLog(chatterSetting, logRoomLines() >= 2);
    const logged = new Set(lines.filter((line2) => loggedBubbles.has(line2.key)).map((line2) => line2.id));
    const chat = layoutChatter(lines, chatterSetting, shownLines, bubbleLimit(state.layout.cols, bubbleSizeSetting), state.time, hoveredId, logged);
    shownLines = chat.full;
    if (logOn) {
      lines.filter((line2) => line2.priority !== "must" && !loggedBubbles.has(line2.key) && (chatterSetting === "log" || chat.pips.has(line2.id))).forEach((line2) => {
        loggedBubbles.add(line2.key);
        chatLog = pushChatLog(chatLog, { id: line2.seed, text: line2.text, at: state.time });
      });
    }
    lines.filter((line2) => chat.pips.has(line2.id)).forEach((line2) => painter3.piece(`pip|${line2.id}`, () => paintPip(line2, palette2, seconds)));
    const bubbles = lines.filter((line2) => chat.full.has(line2.id)).map((line2) => ({
      ...layoutBubble(line2.box, line2.text, line2.bubbleTop, line2.id === hoveredId),
      alpha: line2.id === hoveredId ? 1 : bubbleAlpha(line2.since, line2.until, state.time)
    }));
    spreadBubbles(bubbles);
    bubbles.forEach((bubble) => paintBubbleStem(bubble, palette2));
    bubbles.forEach((bubble, index) => paintBubble(bubble, `bubble|${index}`, palette2));
  }
  function paintPip(line2, palette2, seconds) {
    const left = Math.round(line2.box.left + FRAME_WIDTH / 2 - 4);
    const top = line2.bubbleTop + 4;
    const alpha = bubbleAlpha(line2.since, line2.until, state.time) * 0.8;
    context.globalAlpha = alpha;
    rect(left, top, 9, 5, palette2.bubbleEdge);
    rect(left + 1, top + 1, 7, 3, palette2.bubble);
    rect(left + 3, top + 5, 2, 1, palette2.bubbleEdge);
    const lit = Math.floor((seconds + line2.since) * 3) % 3;
    for (let dot = 0; dot < 3; dot++) {
      context.globalAlpha = alpha * (dot === lit ? 1 : 0.4);
      rect(left + 2 + dot * 2, top + 2, 1, 1, palette2.bubbleText);
    }
    context.globalAlpha = 1;
  }
  var logStyle = { font: "11px monospace", text: "#ccc", background: "#1e1e1e", stamp: -1 };
  function drawChatLog(seconds) {
    const above = logRoomLines();
    if (!showsChatLog(chatterSetting, above >= 2)) {
      return;
    }
    if (seconds - logStyle.stamp > 2 || logStyle.stamp < 0) {
      const css = getComputedStyle(document.body);
      const family = css.getPropertyValue("--vscode-editor-font-family").trim() || "monospace";
      logStyle = {
        font: `11px ${family}`,
        text: css.getPropertyValue("--vscode-foreground").trim() || "#ccc",
        background: css.getPropertyValue("--vscode-sideBar-background").trim() || "#1e1e1e",
        stamp: seconds
      };
    }
    const overlay = above < 2;
    const visible = visibleChatLog(chatLog, state.time, overlay ? LOG_LINES : Math.min(5, above));
    if (visible.length === 0) {
      return;
    }
    const pixelRatio = window.devicePixelRatio || 1;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.imageSmoothingEnabled = false;
    const bottom = overlay ? 20 + visible.length * LOG_LINE + 4 : roomTop - 4;
    if (overlay) {
      context.globalAlpha = 0.78 * Math.max(...visible.map((line2) => line2.alpha));
      context.fillStyle = logStyle.background;
      context.fillRect(0, 18, width, bottom - 18);
    }
    context.font = logStyle.font;
    context.textBaseline = "middle";
    const textLeft = 8 + 20;
    visible.forEach(({ entry, alpha }, index) => {
      const middle = bottom - (visible.length - index) * LOG_LINE + LOG_LINE / 2;
      context.globalAlpha = alpha;
      context.drawImage(sprite(entry.id, "stand", "down", 0), 0, 0, FRAME_WIDTH, 11, 8, middle - 8, 18, 16.5);
      context.fillStyle = logStyle.text;
      context.fillText(fitText(entry.text, width - textLeft - 8), textLeft, middle + 0.5);
    });
    context.globalAlpha = 1;
  }
  function fitText(text, maxWidth) {
    if (context.measureText(text).width <= maxWidth) {
      return text;
    }
    let cut = text;
    while (cut.length > 1 && context.measureText(cut + "\u2026").width > maxWidth) {
      cut = cut.slice(0, -1);
    }
    return cut.trimEnd() + "\u2026";
  }
  function drawSnore(box, seconds, palette2) {
    const offset = box.agent.id.length * 0.73 % 3;
    context.textBaseline = "alphabetic";
    for (let index = 0; index < 3; index++) {
      const age = (seconds + offset + index) % 3;
      const rise2 = age / 3;
      context.globalAlpha = Math.sin(rise2 * Math.PI);
      context.font = `${5 + index}px monospace`;
      context.fillStyle = palette2.snore;
      context.fillText("z", box.left + 8 + rise2 * 6 + Math.sin(age * 3) * 1.5, box.top + 6 - rise2 * 12);
    }
    context.globalAlpha = 1;
  }
  function drawNameTag(box, palette2) {
    const text = box.agent.title.length > 28 ? box.agent.title.slice(0, 27) + "\u2026" : box.agent.title;
    context.font = "7px monospace";
    const textWidth = Math.ceil(context.measureText(text).width);
    const tagLeft = Math.max(1, Math.min(state.layout.cols * TILE8 - textWidth - 5, Math.round(box.left + FRAME_WIDTH / 2 - textWidth / 2 - 2)));
    const tagTop = box.top + GUY_HEIGHT + 1;
    rect(tagLeft, tagTop, textWidth + 4, 9, palette2.bubbleEdge);
    context.fillStyle = palette2.bubble;
    context.textBaseline = "top";
    context.fillText(text, tagLeft + 2, tagTop + 1.5);
  }
  function drawEventTint(event, layout) {
    if (event === void 0) {
      return;
    }
    let color;
    let alpha = 0;
    if (event.kind === "error" && event.age < ERROR_FLASH_SECONDS) {
      color = "#FF2A1F";
      alpha = Math.floor(event.age / ERROR_BEAT_SECONDS) % 2 === 0 ? 0.16 : 0.06;
    } else if (event.kind === "hack" && event.age < EVENT_SECONDS.hack) {
      color = "#3DDC6A";
      alpha = 0.08 * Math.min(1, event.age / 0.6, (EVENT_SECONDS.hack - event.age) / 0.6);
    } else if (event.kind === "defense" && event.age < EVENT_SECONDS.defense) {
      const beat = DEFENSE_BEATS.filter((start) => event.age >= start).length - 1;
      const beatAge = event.age - DEFENSE_BEATS[beat];
      color = ["#FF2A1F", "#F1C24B", "#F1C24B", "#4FC3F7"][beat];
      alpha = beat === 0 ? 0.06 + 0.08 * (0.5 + 0.5 * Math.sin(event.age * 14)) : beat === 3 ? 0.3 * Math.max(0, 1 - beatAge / 0.6) : 0.05;
    }
    if (color === void 0 || alpha <= 0) {
      return;
    }
    context.globalAlpha = alpha;
    const area = drawnArea(layout);
    rect(area.left, 0, area.width, area.height, color);
    context.globalAlpha = 1;
  }
  var boxes = [];
  var youArea;
  var shakeSide = 1;
  function draw(seconds) {
    const pixelRatio = window.devicePixelRatio || 1;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const event = currentEvent();
    const station = state.layout.station;
    const you = youAgent(state);
    const atStation = you !== void 0 && isAtStation(you) && you.scare === void 0;
    const deskReaction = yourReaction(event, seconds);
    const reaction = atStation || event !== void 0 ? deskReaction : { ...deskReaction, screen: "idle", shake: 0 };
    shakeSide = -shakeSide;
    const shake = Math.round(reaction.shake * scale * pixelRatio) * shakeSide;
    const view = { scale: pixelRatio * scale, x: pixelRatio * originX, y: pixelRatio * originY };
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shake, view.y);
    context.imageSmoothingEnabled = false;
    const palette2 = SCENE_PALETTES[sceneId];
    const layout = state.layout;
    const eventColor = eventCodeColor(event);
    updateWeather();
    light = weatherLight(sceneId, sceneLight(sceneId, currentSky()), weather, flash);
    umbrellasUp = OUTDOOR_SCENES.has(sceneId) && umbrellaWeather(weather);
    painter3.beginFrame(view);
    const roomKey = `${sceneId}|${layout.cols}|${layout.rows}`;
    painter3.stillPiece("floor", roomKey, () => drawFloor(layout, palette2));
    drawWall(layout, palette2, seconds);
    const gathering = state.gathering;
    if (gathering !== void 0) {
      painter3.piece("gatheringFloor", () => drawGatheringFloor(kit, gathering));
    }
    if (OUTDOOR_SCENES.has(sceneId)) {
      painter3.piece("puddles", () => acrossArea(layout, (areaWidth, areaHeight) => drawPuddles(kit, ground, weather, areaWidth, areaHeight, seconds)));
      painter3.stillPiece("snowCover", `${roomKey}|${ground.snow}`, () => acrossArea(layout, (areaWidth, areaHeight) => drawSnowCover(kit, ground, areaWidth, areaHeight, sceneId)));
    }
    const owners = /* @__PURE__ */ new Map();
    state.agents.forEach((agent) => {
      if (agent.deskIndex !== void 0) {
        owners.set(agent.deskIndex, agent);
      }
    });
    const layers = [];
    state.placed.forEach((seed, index) => {
      const spot = layout.desks[index];
      if (spot === void 0) {
        return;
      }
      const { desk, dx } = slidDesk(`desk${index}`, spot, seconds);
      const style = deskStyleOf(seed);
      layers.push({ depth: desk.desk.y + 0.4, key: `desk|${index}`, paint: () => {
        drawDesk(desk, owners.get(index), palette2, seconds, index, eventColor, style);
        if (dx !== 0) {
          drawSlideDust(kit, desk.desk.x, desk.desk.y, dx, seconds);
        }
      } });
      layers.push({ depth: desk.seat.y + 0.7, key: `chair|${index}`, paint: () => drawChairBack(desk.seat, palette2) });
    });
    for (const member of state.agents) {
      const job = member.crew?.job;
      const desk = job === void 0 ? void 0 : layout.desks[job.deskIndex];
      if (member.crew?.phase === "build" && job?.kind === "deliver" && job.item === void 0 && desk !== void 0) {
        const style = deskStyleOf(job.seed);
        layers.push({ depth: desk.desk.y + 0.4, key: `newDesk|${job.deskIndex}`, paint: () => drawDesk(desk, void 0, palette2, seconds, job.deskIndex, eventColor, style) });
      }
    }
    const activityAt = (kind, index, playing, key) => {
      const fit = activityFit(layout, kind, index);
      if (fit === void 0) {
        return;
      }
      const row = fit.blocked[0]?.y ?? fit.seats[0].y - 1;
      const depth = fit.blocked.length > 0 ? row + 0.4 : row + 1.3;
      layers.push({ depth, key, paint: () => drawActivity(kit, kind, fit, playing, seconds, index) });
    };
    (state.activities ?? []).forEach((activity) => {
      const playing = state.agents.some((agent) => agent.goal?.kind === "activity" && agent.goal.activityId === activity.id && agent.mode === "play" && agent.path.length === 0);
      activityAt(activity.kind, activity.index, playing, `activity|${activity.index}`);
    });
    for (const member of state.agents) {
      const job = member.crew?.job;
      if (member.crew?.phase === "build" && job?.kind === "deliver" && job.item !== void 0) {
        activityAt(job.item, job.deskIndex, false, `newActivity|${job.deskIndex}`);
      }
    }
    layout.props.forEach((prop, index) => {
      layers.push({ depth: prop.at.y + (prop.kind === "couch" ? 0.3 : 0.8), key: `prop|${index}`, paint: () => drawProp(prop, palette2, seconds, index) });
      if (prop.kind === "couch") {
        layers.push({ depth: prop.at.y + 0.7, key: `couchBack|${index}`, paint: () => drawCouchBack(prop, palette2) });
      }
    });
    let youBox;
    if (station !== void 0 && you !== void 0) {
      const { desk: slid, dx } = slidDesk("station", station, seconds);
      layers.push({ depth: station.desk.y + 0.4, key: "station", paint: () => {
        drawStation(slid, reaction, palette2, seconds);
        if (dx !== 0) {
          drawSlideDust(kit, slid.desk.x + (dx > 0 ? 0 : 1), slid.desk.y, dx, seconds);
        }
      } });
      layers.push({ depth: station.seat.y + 0.7, key: "yourChair", paint: () => drawChairBack(slid.seat, palette2, TILE8 / 2) });
      if (atStation) {
        layers.push({ depth: station.seat.y + 0.5, paint: () => {
          youBox = drawYou(station, reaction);
        } });
      }
    }
    const nextBoxes = [];
    state.agents.forEach((agent) => {
      if (agent.you && atStation) {
        return;
      }
      layers.push({ depth: agent.y + 0.5, paint: () => nextBoxes.push(drawAgent(agent, seconds)) });
    });
    const show = state.show;
    if (show !== void 0) {
      const roles = PERFORMANCES[show.kind].roles.slice(0, show.spots.length);
      show.spots.forEach((spot, index) => {
        const role = roles[index];
        if (role !== void 0) {
          layers.push({ depth: spot.y + 0.55, key: `setPiece|${index}`, paint: () => drawSetPiece(kit, role, spot, show, seconds) });
        }
      });
      if (show.food.length > 0 && show.phase !== "arriving") {
        state.placed.forEach((_, index) => {
          const owner = owners.get(index);
          const desk = layout.desks[index];
          if (owner !== void 0 && owner.status === "working" && desk !== void 0) {
            layers.push({ depth: desk.desk.y + 0.45, key: `plate|${index}`, paint: () => drawDeskPlate(kit, show.food[index % show.food.length], desk.desk.x, desk.desk.y) });
          }
        });
      }
    }
    (gathering === void 0 ? [] : gatheringPieces(gathering)).forEach((piece, index) => {
      layers.push({ depth: piece.depth, key: `gathering|${index}`, paint: () => piece.paint(kit, seconds) });
    });
    for (const piece of state.invasion?.debris ?? []) {
      layers.push({ depth: piece.y + 0.2, key: `debris|${piece.id}`, paint: () => drawDebris(kit, piece) });
    }
    const run = critterRun;
    if (run !== void 0) {
      layers.push({ depth: run.row + 0.6, key: "critters", paint: () => drawCritters(run, palette2, seconds) });
    }
    const overhead = flight;
    if (overhead !== void 0) {
      layers.push({ depth: -1, key: "flightShadows", paint: () => drawFlightShadows(overhead, palette2, seconds) });
    }
    for (const { key, paint: paint2 } of layers.sort((first, second) => first.depth - second.depth)) {
      if (key === void 0) {
        paint2();
      } else {
        painter3.piece(key, paint2);
      }
    }
    boxes = nextBoxes;
    if (overhead !== void 0) {
      painter3.piece("flight", () => drawFlight(overhead, seconds, false));
    }
    painter3.piece("air", () => acrossArea(layout, (areaWidth, areaHeight) => {
      drawWeather(kit, sceneId, areaWidth, areaHeight, seconds);
      if (OUTDOOR_SCENES.has(sceneId)) {
        drawPrecipitation(kit, weather, areaWidth, areaHeight, seconds, sceneId);
      } else if (sceneId === "cave" && ground.wet > 0.15) {
        drawDrips(kit, ground.wet, areaWidth, areaHeight, seconds);
      }
    }));
    if (OUTDOOR_SCENES.has(sceneId)) {
      acrossArea(layout, (areaWidth, areaHeight) => drawFog(kit, weather, areaWidth, areaHeight, seconds));
    }
    drawLighting(layout, owners, atStation || event !== void 0, seconds);
    if (OUTDOOR_SCENES.has(sceneId)) {
      acrossArea(layout, (areaWidth, areaHeight) => drawFlash(kit, flash, 0.3, areaWidth, areaHeight));
    } else if (sceneId === "office" || sceneId === "library") {
      acrossArea(layout, (areaWidth, areaHeight) => drawFlash(kit, flash, 0.1, areaWidth, areaHeight));
    }
    painter3.piece("afterLight", () => acrossArea(layout, (areaWidth) => drawAfterLight(kit, sceneId, areaWidth, light)));
    drawShowLights(seconds);
    drawGatheringLights(kit, state.gathering, drawnArea(layout), seconds);
    acrossArea(layout, (areaWidth, areaHeight) => drawInvasionTint(kit, state.invasion, areaWidth, areaHeight, seconds));
    drawInvasionEffects(kit, state.invasion, state.agents, (agent) => boxes.find((box) => box.agent === agent), seconds);
    drawBrawlEffects(kit, state.brawl, state.agents, (agent) => boxes.find((box) => box.agent === agent), seconds);
    if (overhead !== void 0) {
      painter3.piece("glowingFlight", () => drawFlight(overhead, seconds, true));
    }
    painter3.piece("fireflies", () => acrossArea(layout, (areaWidth) => drawFireflies(areaWidth, seconds)));
    const lines = [];
    boxes.forEach((box) => {
      if (box.agent.mode === "sleep" && box.agent.path.length === 0 && box.agent.bubble === void 0) {
        drawSnore(box, seconds, palette2);
      }
      const crowned = box.agent.id === focusedId;
      if (crowned) {
        painter3.piece("crown", () => drawCrown(box, seconds));
      }
      const bubble = box.agent.bubble;
      if (bubble !== void 0) {
        const leading = box.agent.gatherHost === true || box.agent.id === state.gathering?.leadId || box.agent.id === state.gathering?.otherId || box.agent.id === state.gathering?.turn?.id;
        const priority = box.agent.performer !== void 0 || leading ? "must" : box.agent.visitor !== void 0 || box.agent.invader !== void 0 || hostLines.has(bubble) ? "high" : "normal";
        lines.push(spokenLine(box.agent.id, box.agent.seed, bubble, priority, box, box.top - (crowned ? 14 : 11)));
      }
    });
    youArea = youBox;
    const finalYouBox = youBox;
    if (finalYouBox !== void 0 && youKey !== void 0) {
      const monitorsTop = station === void 0 ? finalYouBox.top : station.desk.y * TILE8 - 2;
      const bubbleTop = Math.min(finalYouBox.top, monitorsTop) - 11;
      if (reaction.bubble !== void 0) {
        lines.push({ id: "you", seed: youKey, key: {}, text: reaction.bubble, since: -Infinity, until: Infinity, priority: "must", box: finalYouBox, bubbleTop });
      } else if (you?.bubble !== void 0) {
        lines.push(spokenLine("you", youKey, you.bubble, "high", finalYouBox, bubbleTop));
      }
    }
    drawChatter(lines, palette2, seconds);
    acrossArea(layout, (areaWidth) => drawInvasionBanner(kit, state.invasion, areaWidth, seconds));
    drawEventTint(event, layout);
    const hovered = boxes.find((box) => box.agent.id === hoveredId);
    if (hovered !== void 0) {
      drawNameTag(hovered, palette2);
    }
    const counts = officeCounts(state);
    const countText = [`${counts.working} working`, `${counts.idle} idle`, ...counts.asleep > 0 ? [`${counts.asleep} asleep`] : []];
    statusLabel.textContent = state.agents.length === 0 ? "quiet" : countText.join(" \xB7 ");
    updateSceneLabel();
    drawChatLog(seconds);
  }
  function drawShowLights(seconds) {
    const show = state.show;
    const roomWidth = state.layout.cols * TILE8;
    const area = drawnArea(state.layout);
    if (show !== void 0) {
      const level = showLightLevel(show, seconds);
      const effect = PERFORMANCES[show.kind].effect;
      if (effect === "spotlight") {
        drawSpotlight(kit, show, area, level);
      } else if (effect === "disco") {
        drawDisco(kit, show, area, seconds, level);
      }
    }
    const performers = [];
    for (const id of show?.performerIds ?? []) {
      const box = boxes.find((candidate) => candidate.agent.id === id);
      const performer = box?.agent.performer;
      if (box !== void 0 && performer !== void 0) {
        performers.push({ role: performer.role, box, performing: box.agent.mode === "perform" });
      }
    }
    showEffects.step(show, performers, roomWidth, seconds, random);
    painter3.piece("showParticles", () => showEffects.draw(kit, seconds));
  }
  function drawLighting(layout, owners, stationOn, seconds) {
    if (light.darkness < 0.01) {
      return;
    }
    const area = drawnArea(layout);
    const strength = Math.min(1, light.darkness / 0.6);
    const steady = [];
    const flickering = [];
    const pool = (x, y, radius, color, alpha, flickers = false) => {
      (flickers ? flickering : steady).push({ x, y, radius, color, alpha: alpha * strength });
    };
    layout.desks.forEach((desk, index) => {
      if (!state.placed.has(index)) {
        return;
      }
      const owner = owners.get(index);
      const typing2 = owner !== void 0 && owner.mode === "type" && owner.path.length === 0;
      const present = owner !== void 0 && !owner.leaving && owner.status !== "asleep";
      if (typing2 || present) {
        pool(desk.desk.x * TILE8 + 8, desk.desk.y * TILE8 + 5, typing2 ? 15 : 10, "#8CC8FF", typing2 ? 0.42 : 0.22);
      }
    });
    for (const activity of state.activities ?? []) {
      const glowing = activityLight(activity.kind);
      const fit = activityFit(layout, activity.kind, activity.index);
      const at = fit?.blocked[0] ?? (fit === void 0 ? void 0 : { x: fit.seats[0].x, y: fit.seats[0].y - 1 });
      if (glowing !== void 0 && at !== void 0) {
        pool(at.x * TILE8 + glowing.dx, at.y * TILE8 + glowing.dy, glowing.radius, glowing.color, 0.45);
      }
    }
    const station = layout.station;
    if (station !== void 0) {
      const left = station.desk.x * TILE8;
      const top = station.desk.y * TILE8;
      pool(left + 3, top + 8, 14, "#FFD98A", 0.5);
      if (stationOn) {
        pool(left + 16, top + 3, 22, "#9AD0FF", 0.45);
      }
    }
    layout.props.forEach((prop, index) => {
      const left = prop.at.x * TILE8;
      const top = prop.at.y * TILE8;
      switch (prop.kind) {
        case "campfire":
          pool(left + 8, top + 9, 38 + Math.sin(seconds * 9) * 2 + noise3(Math.floor(seconds * 6) + index) * 3, "#FFB060", 0.85, true);
          return;
        case "vending":
          pool(left + 6, top, 14, "#A8C0FF", 0.4);
          return;
        case "cooler":
          pool(left + 8, top - 2, 10, "#9ED8F5", 0.35);
          return;
        case "coffee":
          pool(left + 8, top + 8, 9, "#FFB070", 0.3);
          return;
        case "oxygen":
        case "dish":
          pool(left + 8, top, 10, "#FF8A80", 0.25);
          return;
        default: {
          const glowing = propLight(prop.kind);
          if (glowing !== void 0) {
            pool(left + glowing.dx, top + glowing.dy, glowing.radius, glowing.color, glowing.alpha);
          }
        }
      }
    });
    if (layout.door !== void 0 && palette().doorStyle === "hatch") {
      pool(layout.door.x * TILE8 + 8, 8, 14, "#9AD0FF", 0.4);
    }
    const show = state.show;
    const stageLevel = showLightLevel(show, seconds);
    if (show !== void 0 && stageLevel > 0 && PERFORMANCES[show.kind].effect !== "spotlight") {
      const spots = show.spots;
      const middleX = (Math.min(...spots.map((spot) => spot.x)) + Math.max(...spots.map((spot) => spot.x))) / 2;
      pool(middleX * TILE8 + 8, show.stage.y * TILE8 + 6, 26 + spots.length * 6, "#FFE2B0", 0.75 * stageLevel, stageLevel < 1);
    }
    const key = `${sceneId}|${area.width}|${area.height}|${light.ambient}|${steady.map(({ x, y, radius, color, alpha }) => `${x},${y},${radius},${color},${alpha}`).join("|")}`;
    steadyLight ??= document.createElement("canvas");
    if (key !== steadyLightKey) {
      steadyLightKey = key;
      const map = lightContext(steadyLight, area);
      map.fillStyle = light.ambient;
      map.fillRect(0, 0, area.width, area.height);
      map.fillStyle = "#FFFFFF";
      map.beginPath();
      paintOpenSky(map, layout);
      map.fill();
      addPools(map, steady, area.left);
    }
    let lit = steadyLight;
    if (flickering.length > 0) {
      lit = lightMap ??= document.createElement("canvas");
      const map = lightContext(lit, area);
      map.drawImage(steadyLight, 0, 0);
      addPools(map, flickering, area.left);
    }
    context.globalCompositeOperation = "multiply";
    context.drawImage(lit, area.left, 0);
    context.globalCompositeOperation = "source-over";
  }
  function lightContext(canvas2, area) {
    if (canvas2.width !== area.width || canvas2.height !== area.height) {
      canvas2.width = area.width;
      canvas2.height = area.height;
    }
    return canvas2.getContext("2d", { willReadFrequently: true });
  }
  function addPools(map, pools, left) {
    map.globalCompositeOperation = "lighter";
    for (const { x, y, radius, color, alpha } of pools) {
      const gradient = map.createRadialGradient(x - left, y, 0, x - left, y, radius);
      gradient.addColorStop(0, rgba(color, alpha));
      gradient.addColorStop(1, rgba(color, 0));
      map.fillStyle = gradient;
      map.fillRect(x - left - radius, y - radius, radius * 2, radius * 2);
    }
    map.globalCompositeOperation = "source-over";
  }
  function palette() {
    return SCENE_PALETTES[sceneId];
  }
  function paintOpenSky(map, layout) {
    const roomWidth = drawnArea(layout).width;
    const backdrop = palette().backdrop;
    if (backdropHasSky(backdrop)) {
      for (let x = 0; x < roomWidth; x++) {
        map.rect(x, 0, 1, skyBottom(backdrop, x));
      }
      return;
    }
    switch (backdrop) {
      case "windows":
        for (let x = 3; x < layout.cols - 1; x += 5) {
          map.rect((x + BLEED) * TILE8 + 2, 3, 12, 8);
        }
        return;
      case "bookcases":
        for (let x = 3; x * TILE8 < roomWidth - TILE8; x += LIBRARY_WINDOW_EVERY) {
          map.rect(x * TILE8 + 2, 2, 12, 10);
        }
        return;
      case "sky":
        for (let x = 0; x < roomWidth; x += 2) {
          map.rect(x, 0, 2, hillTop(x));
        }
        return;
      case "space":
        for (let x = 0; x < roomWidth; x += 3) {
          map.rect(x, 0, 3, ridgeTop(x));
        }
        return;
    }
  }
  function rgba(hex, alpha) {
    const value = parseInt(hex.slice(1), 16);
    return `rgba(${value >> 16 & 255},${value >> 8 & 255},${value & 255},${Math.max(0, Math.min(1, alpha))})`;
  }
  function stepCritters() {
    const now = state.time;
    if (critterRun !== void 0 && (critterRunDone(critterRun, now) || !crittersOn)) {
      critterRun = void 0;
      nextCritterAt = now + critterGap(random);
    }
    if (critterRun === void 0) {
      if (crittersOn && now >= nextCritterAt && width > 0) {
        critterRun = planCritterRun(state.layout, sceneId, now, random, TILE8);
        critterWatchers = /* @__PURE__ */ new Set();
        if (critterRun === void 0) {
          nextCritterAt = now + critterGap(random);
        }
      }
      return;
    }
    for (const pose of critterPoses(critterRun, now)) {
      const at = { x: pose.x / TILE8 - 0.5, y: pose.y / TILE8 - 0.9 };
      reactToCritter(state, at, critterLines(pose.kind), critterWatchers, random).forEach((id) => critterWatchers.add(id));
    }
  }
  function drawCritters(run, palette2, seconds) {
    const layout = state.layout;
    const area = drawnArea(layout);
    const flies = run.row >= layout.rows;
    painter3.clip(area.left, 0, area.width, area.height, () => critterPoses(run, seconds).forEach((pose) => drawCritter(rect, pose, run.groundY, flies ? void 0 : palette2.shadow)));
  }
  function fliersNight() {
    return OUTDOOR_SCENES.has(sceneId) ? light.stars > 0.3 : void 0;
  }
  function stepFliers() {
    const now = state.time;
    if (flight !== void 0 && (flightDone(flight, now) || !fliersOn)) {
      flight = void 0;
      nextFlightAt = now + flierGap(random);
    }
    if (flight === void 0) {
      if (fliersOn && now >= nextFlightAt && width > 0 && OUTDOOR_SCENES.has(sceneId) && grounded(weather)) {
        nextFlightAt = now + 10;
      } else if (fliersOn && now >= nextFlightAt && width > 0) {
        flight = planFlight(state.layout, sceneId, now, random, TILE8, fliersNight());
        flightWatchers = /* @__PURE__ */ new Set();
        if (flight === void 0) {
          nextFlightAt = now + flierGap(random);
        }
      }
      return;
    }
    for (const pose of flierPoses(flight, now)) {
      const at = { x: pose.x / TILE8 - 0.5, y: pose.y / TILE8 + 1 };
      reactToCritter(state, at, flierLines(pose.kind), flightWatchers, random).forEach((id) => flightWatchers.add(id));
    }
  }
  function clipToRoom(paint2) {
    const area = drawnArea(state.layout);
    painter3.clip(area.left, 0, area.width, area.height, paint2);
  }
  function drawFlightShadows(current, palette2, seconds) {
    clipToRoom(() => {
      for (const pose of flierPoses(current, seconds)) {
        if (FLIERS[pose.kind].shadow === true) {
          drawFlierShadow(rect, context, pose, current.shadowY, palette2.shadow);
        }
      }
    });
  }
  function drawFlight(current, seconds, glowing) {
    const poses = flierPoses(current, seconds);
    clipToRoom(() => poses.forEach((pose, index) => {
      const spec = FLIERS[pose.kind];
      if (spec.glow === true !== glowing) {
        return;
      }
      if (spec.trail !== void 0) {
        const points3 = [];
        for (let step = 1; step <= 10; step++) {
          const back = flierPoses(current, seconds - step * 0.035)[index];
          points3.push({ x: back.x - back.facing * (spec.width / 2 - 1), y: back.y + Math.sin(seconds * 20 + step) * 0.6 });
        }
        drawFlierTrail(rect, context, points3, spec.trail);
      }
      drawFlier(rect, context, pose);
    }));
  }
  var invasionOn;
  function noticeInvasionEnd() {
    const now = state.invasion;
    if (invasionOn !== void 0 && (now === void 0 || now.startedAt !== invasionOn.startedAt)) {
      vscode.postMessage(invasionOn.hero !== void 0 ? { type: "heroEventEnd", kind: invasionOn.hero } : { type: "invasionEnd", kind: invasionOn.kind });
    }
    invasionOn = now === void 0 ? void 0 : { kind: now.kind, hero: now.rescue?.kind, startedAt: now.startedAt };
  }
  var gatheringOn;
  function noticeGatheringEnd() {
    const now = state.gathering?.kind;
    if (gatheringOn !== void 0 && now !== gatheringOn) {
      vscode.postMessage({ type: "gatheringEnd", kind: gatheringOn });
    }
    gatheringOn = now;
  }
  var showOn;
  function noticeShowEnd() {
    const now = state.show?.kind;
    if (showOn !== void 0 && now !== showOn) {
      vscode.postMessage({ type: "showEnd", kind: showOn });
    }
    showOn = now;
  }
  function sayLine(data) {
    if (typeof data.text !== "string" || data.text.trim() === "") {
      return;
    }
    const agent = state.agents.find((candidate) => data.id === "you" ? candidate.you : candidate.id === data.id);
    if (agent === void 0) {
      return;
    }
    const seconds = typeof data.seconds === "number" && Number.isFinite(data.seconds) ? Math.min(20, Math.max(1, data.seconds)) : 3;
    agent.bubble = { text: data.text.trim().slice(0, 80), until: state.time + seconds };
    hostLines.add(agent.bubble);
  }
  var hostLines = /* @__PURE__ */ new WeakSet();
  var pacer = new FramePacer({
    now: () => performance.now(),
    setTimer: (callback, milliseconds) => window.setTimeout(callback, milliseconds),
    clearTimer: (handle) => window.clearTimeout(handle),
    requestFrame: (callback) => requestAnimationFrame(callback),
    cancelFrame: (handle) => cancelAnimationFrame(handle)
  }, (_now, elapsed) => {
    if (elapsed !== void 0) {
      stepOffice(state, elapsed, random);
      stepVisitors();
      stepShows();
      stepInvasions();
      stepHeroEvents();
      stepBrawls();
      playRoomReactions();
      stepCritters();
      stepFliers();
      stepGatherings();
      noticeShowEnd();
      noticeInvasionEnd();
      noticeGatheringEnd();
    }
    if (width > 0 && height > 0) {
      draw(state.time);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pacer.stop();
    } else {
      pacer.start();
    }
  });
  pacer.start();
  var { getBattery } = navigator;
  void followBattery(pacer, getBattery?.bind(navigator));
  function agentAt(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    const roomX = (clientX - bounds.left - originX) / scale;
    const roomY = (clientY - bounds.top - originY) / scale;
    return [...boxes].reverse().find(
      (box) => roomX >= box.left && roomX < box.left + FRAME_WIDTH && roomY >= box.top && roomY < box.top + GUY_HEIGHT
    )?.agent;
  }
  function isOverYou(clientX, clientY) {
    if (youArea === void 0) {
      return false;
    }
    const bounds = canvas.getBoundingClientRect();
    const roomX = (clientX - bounds.left - originX) / scale;
    const roomY = (clientY - bounds.top - originY) / scale;
    return roomX >= youArea.left && roomX < youArea.left + FRAME_WIDTH && roomY >= youArea.top && roomY < youArea.top + GUY_HEIGHT;
  }
  canvas.addEventListener("mousemove", (event) => {
    const hit = agentAt(event.clientX, event.clientY);
    const agent = hit?.you ? void 0 : hit;
    hoveredId = agent?.id;
    youHovered = hit?.you === true || agent === void 0 && isOverYou(event.clientX, event.clientY);
    canvas.style.cursor = agent === void 0 || agent.visitor !== void 0 || agent.crew !== void 0 || agent.performer !== void 0 || agent.invader !== void 0 || agent.heroic !== void 0 ? "default" : "pointer";
    if (youHovered) {
      tooltip.hidden = false;
      tooltip.textContent = sceneEvent !== void 0 ? `you \xB7 ${sceneEvent.kind}!` : hit?.you ? "you \xB7 on break" : "you \xB7 on watch";
      return;
    }
    if (agent === void 0) {
      tooltip.hidden = true;
      return;
    }
    tooltip.hidden = false;
    if (agent.heroic !== void 0) {
      tooltip.textContent = `${agent.title} \xB7 ${HERO_EVENTS[agent.heroic.kind].label}`;
      return;
    }
    if (agent.invader !== void 0) {
      const rescue = state.invasion?.rescue;
      tooltip.textContent = `${agent.title} \xB7 ${rescue !== void 0 ? agent.invader.beaten ? "beaten" : "villain" : INVASIONS[agent.invader.kind].label.toLowerCase()}`;
      return;
    }
    const scared = scareText(agent);
    if (scared !== void 0) {
      tooltip.textContent = `${agent.title} \xB7 ${scared}`;
      return;
    }
    if (agent.visitor !== void 0) {
      tooltip.textContent = `${agent.title} \xB7 visiting`;
      return;
    }
    if (agent.performer !== void 0) {
      tooltip.textContent = `${agent.title} \xB7 ${agent.performer.role === "cart" ? "serving" : "performing"}`;
      return;
    }
    if (agent.crew !== void 0) {
      tooltip.textContent = `${agent.title} \xB7 ${agent.crew.carrying !== void 0 ? `carrying ${agent.crew.job?.item === void 0 ? "a desk" : ACTIVITIES[agent.crew.job.item].label.toLowerCase()}` : agent.crew.phase === "build" ? agent.crew.job?.item === void 0 ? "on a desk" : "setting up" : "on the job"}`;
      return;
    }
    tooltip.textContent = `${agent.title}${agent.id === focusedId ? " \xB7 selected" : ""} \xB7 ${agent.status === "asleep" ? "suspended" : agent.status}`;
  });
  function scareText(agent) {
    if (agent.scare === void 0) {
      return void 0;
    }
    if (agent.scare.turned) {
      return "a zombie (for now)";
    }
    switch (agent.mode) {
      case "down":
        return agent.scare.woke ? "coming to" : "knocked out";
      case "float":
        return "abducted";
      case "struggle":
        return "caught";
      case "cower":
        return "hiding";
      case "dazed":
      case "dust":
        return "coming to";
      case "sweep":
        return "cleaning up";
      default:
        return agent.goal?.kind === "sweep" ? "cleaning up" : "running scared";
    }
  }
  function guyAt(clientX, clientY) {
    const agent = agentAt(clientX, clientY);
    if (agent?.you === true || agent === void 0 && isOverYou(clientX, clientY)) {
      return "you";
    }
    const worker = agent !== void 0 && agent.visitor === void 0 && agent.crew === void 0 && agent.performer === void 0 && agent.invader === void 0 && agent.heroic === void 0;
    return worker ? agent.id : void 0;
  }
  canvas.addEventListener("contextmenu", (event) => {
    const id = guyAt(event.clientX, event.clientY);
    canvas.dataset.vscodeContext = JSON.stringify(id === void 0 ? { preventDefaultContextMenuItems: true } : { webviewSection: "officeGuy", officeGuy: id, officeGuyKept: keptLookIds.has(id), preventDefaultContextMenuItems: true });
  }, true);
  canvas.addEventListener("mouseleave", () => {
    hoveredId = void 0;
    youHovered = false;
    tooltip.hidden = true;
  });
  canvas.addEventListener("click", (event) => {
    const agent = agentAt(event.clientX, event.clientY);
    if (agent !== void 0 && !agent.you && agent.visitor === void 0 && agent.crew === void 0 && agent.performer === void 0 && agent.invader === void 0 && agent.heroic === void 0) {
      vscode.postMessage({ type: "click", id: agent.id });
    } else if (agent?.you === true) {
      vscode.postMessage({ type: "click", id: "you" });
    }
  });
  vscode.postMessage({ type: "ready" });
})();
//# sourceMappingURL=officeView.js.map
