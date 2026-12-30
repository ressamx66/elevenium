"use strict";

// Only the command-accessible route installs this layout. The original rural
// map, expedition generator and their saves remain independently usable.
window.KervanciKirsal = (() => {
  const entry = { x: 3490, y: 1400, facing: 4 };
  const routes = { kirsal2: { name: "Taif Kırsalı II", entry, plan: ruralPlan } };
  if (window.KervanciMeadow) routes.kirsal3 = window.KervanciMeadow;
  const params = new URLSearchParams(location.search);
  const id = Object.keys(routes).find(key => params.get(key) === "1");
  const saveKey = key => "kervanci.taif." + key + ".v1";
  function originalUrl() {
    const url = new URL(location.href);
    for (const key of Object.keys(routes)) url.searchParams.delete(key);
    return url;
  }
  function open(state, key = "kirsal2") {
    const url = originalUrl();
    const slot = saveKey(key);
    const position = routes[key].entry;
    // Copy equipment and skills on the first visit, never the other map's nodes.
    if (!localStorage.getItem(slot)) {
      const { nodes, treeDrops, dirhemDrops, ...world } = state.world;
      localStorage.setItem(slot, JSON.stringify({ ...state, world: { ...world, map: "rural", position } }));
    } else {
      const copy = JSON.parse(localStorage.getItem(slot));
      Object.assign(copy.world, { map: "rural", position });
      localStorage.setItem(slot, JSON.stringify(copy));
    }
    url.searchParams.set(key, "1");
    location.assign(url);
  }
  function leave() {
    location.assign(originalUrl());
  }
  const slot = saveKey(id || "kirsal2");
  const profile = { id, routes, active: !!id, open, leave, storage: {
    getItem: () => localStorage.getItem(slot),
    setItem: (_, value) => localStorage.setItem(slot, value)
  }};
  if (!id) return profile;

  const map = window.KervanciMaps.rural;
  install(routes[id].plan(map));
  return profile;
  function install(config) {
    const { width, height, seed, exit, paths, population, enemySpawn } = config;
    Object.assign(map, { name: routes[id].name, width, height, seed, exit, paths, population, enemySpawn });
    Object.assign(window.KervanciMaps.taif.eastExit, { name: routes[id].name, spawn: { ...config.entry } });
    map.landscape = window.KervanciLandscape.create(map, config);
  }
  function ruralPlan(map) {
  const paths = [
    { width: 99, points: [[3910,1400],[3530,1400],[3310,1430],[3040,1530],[2820,1540],
      [2430,1390],[2160,1410],[1880,1540],[1670,1540],[1340,1410],[1040,1440],
      [755,1620],[390,1680],[-80,1600]] },
    { width: 41, taper: true, points: [[3180,1472],[3040,1340],[2930,1070],[2640,870],[2550,650],[2320,480],[2120,410]] },
    { width: 31, taper: true, points: [[2940,1090],[3110,825],[3380,735],[3490,530]] },
    { width: 45, points: [[2830,1540],[2700,1770],[2730,2030],[2540,2240],[2240,2320],[1940,2420],[1610,2470]] },
    { width: 32, taper: true, points: [[2730,2020],[3050,2140],[3270,2080],[3520,2210],[3650,2520]] },
    { width: 47, taper: true, points: [[1710,1550],[1620,1320],[1680,1080],[1510,830],[1160,770],[930,590],[745,455]] },
    { width: 35, points: [[930,590],[680,750],[470,1080],[580,1350],[750,1620]] },
    { width: 42, points: [[1040,1440],[1030,1750],[890,2020],[980,2200],[1310,2320],[1620,2470],[1750,2960]] },
    { width: 24, taper: true, points: [[890,2020],[680,2140],[420,2130],[210,2340]] }
  ];
  const channel = [[1530,-180],[1650,230],[1930,600],[1840,890],[2050,1150],[2460,1270],
    [2690,1480],[2890,1850],[2890,2120],[3050,2390],[2920,2720],[2720,3050]];
  // Anchor at the foot, not the centre of the visible rock. Consecutive shelves
  // form the walls of the western and northern passes.
  const ridges = [
    [3,80,245,560],[1,345,325,415],[2,723,384,535],[8,1110,333,400],
    [3,1250,478,303],[1,154,746,370],[8,260,882,280],[3,140,1190,470],
    [1,902,965,352],[3,1130,1080,498],[8,1305,1195,340],
    [1,1940,208,412],[0,2220,285,510],[1,2490,317,305],[8,2750,482,455],
    [3,3040,315,440],[2,3500,455,514],[1,3800,570,370],
    [8,2190,815,415],[1,2400,775,248],[0,2040,979,320],
    [3,3020,701,262],[8,3370,912,377],[1,3650,1030,295],[3,3840,1200,295],
    [1,96,1950,420],[0,377,1910,446],[8,660,1875,265],[3,182,2540,440],
    [0,660,2530,475],[1,956,2720,326],[8,1220,2720,375],
    [3,1390,1880,470],[1,1680,2030,403],[8,1990,1945,429],[0,2195,1825,312],
    [8,2050,2740,461],[3,2320,2845,426],[1,2500,2600,255],
    [0,3180,1890,355],[8,3490,1810,395],[1,3760,1720,313],
    [3,3290,2560,380],[1,3540,2745,435],[8,3780,2670,302],
    [4,2855,1250,121],[6,2770,1200,96],[5,3060,1748,100],[7,3630,1608,109],
    [4,1770,889,109],[5,734,981,115],[6,970,1130,132],[4,1320,605,95],
    [4,2300,2015,126],[6,1520,2160,96],[7,410,2370,100],[4,2590,2650,116]
  ];
  const habitat = {
    fox: { x: 3120, y: 1030 }, pars: { x: 627, y: 548 }, lion: { x: 477, y: 2320 },
    deer: { x: 2420, y: 1600 }, bandit: { x: 1230, y: 1510 }
  };
  const packs = [
    ["rabbit",[[3020,1130],[3090,1200],[3210,1120]]],["rabbit",[[1770,1210],[1830,1190]]],
    ["rabbit",[[2880,2410],[2790,2460]]],["gazelle",[[2350,1570],[2470,1660],[2530,1560]]],
    ["gazelle",[[990,1890],[1130,1850],[1160,1950]]],
    ["stork",[[2600,1350],[2510,1325]]],["stork",[[1870,700],[1950,720]]]
  ];
  const resources = {
    wood: [[3130,1220],[2480,1170],[2960,1910],[1820,1030],[3100,2380],[1580,475],[770,2170],[2160,1100]],
    food: [[3095,1270],[3350,1585],[2700,1340],[2480,1060],[1730,1140],[1940,650],
      [2870,1940],[2780,2350],[3190,2290],[960,1770],[675,655],[1440,670]],
    wildPalm: [[3260,1280]], oasisFlax: [[3450,1240]], desertHemp: [[3310,1100]], wildHemp: [[3500,1095]],
    sandstone: [[3420,1000]], limestone: [[3630,1130]], stone: [[3270,1960]], rockSalt: [[3400,1900]],
    copper: [[1250,1270]], tin: [[990,1220]], lead: [[1100,1170]], iron: [[2050,1045]],
    silver: [[2300,925]], gold: [[1580,2130]], agate: [[2060,2080]], diamond: [[480,470]]
  };
  const saplings = [[3,3045,1150,.62],[3,3200,1150,.73],[2,2370,1120,.69],[2,2580,1230,.56]];
  const population = packs.flatMap(([type, positions], herd) => positions.map(([x,y], i) => ({
    type, x, y, id: "k2-" + herd + "-" + i, herd, group: "herbivores",
    species: window.KervanciFauna.species[type].name, tier: window.KervanciFauna.species[type].tier
  })));
  const config = { width: 3840, height: 2880, seed: 631, paths, ridges, channel, saplings, habitat, resources,
    population, entry, exit: { ...map.exit, x: 3740, y: 1400 }, enemySpawn: { x: 1910, y: 1630 } };
  return config;
  }
})();
