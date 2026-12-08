// fetch-course-holes.mjs — downloads hole layouts (tee, pin, hole line, green) for the courses
// below from OpenStreetMap through the Overpass API (the same API https://overpass-turbo.eu
// runs on), and saves them to assets/courses/course-holes.json, which the app bundles so rounds
// work with no signal.
//
// Run:  node scripts/fetch-course-holes.mjs
//
// To add a course: find its outline in Overpass Turbo (query leisure=golf_course), check it has
// a golf=hole line and a golf=pin for every hole, then add it to COURSES with its Google place id
// (from the course_access table in Supabase). The script prints an Overpass Turbo link for each
// course so you can look at what it downloaded.
//
// Map data © OpenStreetMap contributors, available under the Open Database Licence (ODbL).

import { writeFileSync } from "node:fs";

/**
 * osm: the OpenStreetMap outline(s) of the course. Some courses are split over more than one
 *      outline (e.g. a hole inside the driving range's outline), so list them all.
 * layouts: the separate courses at one place (e.g. an 18-hole course and a par-3 course that
 *      reuse hole numbers 1-9). `includes` decides which holes belong to each; leave it out
 *      for a single course.
 */
const COURSES = [
  {
    placeId: "ChIJx--FCix3cVMRtaYLhLtCAQQ",
    name: "Maple Ridge Golf Course",
    osm: ["way(26312538)"],
    layouts: [{ name: "18 holes" }],
  },
  {
    placeId: "ChIJ8bEuwmFpcVMR5R7rpYG8A3Q",
    name: "Lynx Ridge Golf Club",
    osm: ["way(45415566)"],
    layouts: [{ name: "18 holes" }],
  },
  {
    placeId: "ChIJ8SFM_kl2cVMRwGiOulI8Jtw",
    name: "McKenzie Meadows Golf Club",
    osm: ["way(428124264)"],
    layouts: [{ name: "18 holes" }],
  },
  // City of Calgary courses
  {
    placeId: "ChIJxQiZLp1vcVMRN_ydB0OO8BQ",
    name: "Confederation Park Golf Course",
    // Holes 1 and 9 are mapped inside the driving range's outline
    osm: ["way(9382001)", "way(485735519)"],
    layouts: [{ name: "9 holes" }],
  },
  {
    placeId: "ChIJSUJZVaRxcVMRP2eQuej7Fpo",
    name: "Lakeview Golf Course",
    osm: ["way(10556163)"],
    layouts: [{ name: "9 holes" }],
  },
  {
    placeId: "ChIJ__XIvgJlcVMRXU_UjupWW5Q",
    name: "McCall Lake Golf Course",
    osm: ["way(5341485)"],
    // The par-3 course uses hole numbers 1-9 too; it sits in the south-east corner
    layouts: [
      { name: "18 holes", includes: (hole) => !isMcCallPar3(hole) },
      { name: "Par 3 (9 holes)", includes: isMcCallPar3 },
    ],
  },
  // Not added: Shaganappi Point. Only 12 of its 27 holes are mapped in OpenStreetMap so far.
];

function isMcCallPar3(hole) {
  const [lat, lng] = centre(hole.path);
  return hole.par === 3 && lat < 51.0846 && lng > -114.0222;
}

const OUT_FILE = new URL("../assets/courses/course-holes.json", import.meta.url);

// The main server is often busy, so try a few mirrors
const SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://lz4.overpass-api.de/api/interpreter",
  "https://z.overpass-api.de/api/interpreter",
];

async function overpass(query) {
  for (let attempt = 0; attempt < 4; attempt++) {
    for (const server of SERVERS) {
      try {
        const res = await fetch(server, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "teemetric-course-holes-script",
          },
          body: "data=" + encodeURIComponent(query),
          signal: AbortSignal.timeout(120_000),
        });
        const text = await res.text();
        if (text.startsWith("{")) return JSON.parse(text);
        console.warn(`  ${server}: ${res.status}, trying another server`);
      } catch (e) {
        console.warn(`  ${server}: ${e.message}`);
      }
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error("Every Overpass server failed. Try again in a few minutes.");
}

/** The Overpass query for a course: its holes, pins and greens */
const courseQuery = (osm) =>
  `[out:json][timeout:120];
(${osm.join("; ")};)->.outline;
.outline map_to_area->.course;
(way(area.course)["golf"="hole"]; node(area.course)["golf"="pin"]; way(area.course)["golf"="green"];);
out geom;`;

/** Link that opens the same query on the Overpass Turbo map, to check the data by eye */
const turboLink = (osm) => `https://overpass-turbo.eu/?Q=${encodeURIComponent(courseQuery(osm))}&R`;

const round6 = (n) => Math.round(n * 1e6) / 1e6;
const point = (p) => [round6(p.lat), round6(p.lon)];

/** Rough distance in metres, good enough for matching nearby features */
function metres(a, b) {
  const dLat = (b[0] - a[0]) * 111_320;
  const dLng = (b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

function centre(points) {
  return [
    points.reduce((s, p) => s + p[0], 0) / points.length,
    points.reduce((s, p) => s + p[1], 0) / points.length,
  ];
}

function nearest(target, items, get, maxMetres) {
  let best = null;
  let bestDist = maxMetres;
  for (const item of items) {
    const d = metres(target, get(item));
    if (d < bestDist) {
      best = item;
      bestDist = d;
    }
  }
  return best;
}

async function fetchCourse(course) {
  const data = await overpass(courseQuery(course.osm));

  const pins = data.elements.filter((e) => e.type === "node").map(point);
  const greens = data.elements
    .filter((e) => e.type === "way" && e.tags.golf === "green")
    .map((e) => e.geometry.map(point));

  const holes = data.elements
    .filter((e) => e.type === "way" && e.tags.golf === "hole")
    .map((h) => {
      let path = h.geometry.map(point);
      // A hole line should run tee -> green; flip it if it was drawn the other way
      const pinAtEnd = nearest(path[path.length - 1], pins, (p) => p, 80);
      const pinAtStart = nearest(path[0], pins, (p) => p, 80);
      if (!pinAtEnd && pinAtStart) path = path.reverse();
      const end = path[path.length - 1];
      const pin = nearest(end, pins, (p) => p, 80) ?? end;
      const green = nearest(pin, greens, centre, 60);
      return {
        number: Number.parseInt(h.tags.ref, 10),
        par: h.tags.par ? Number(h.tags.par) : null,
        tee: path[0],
        pin,
        path,
        green: green ?? null,
      };
    })
    .filter((h) => Number.isFinite(h.number));

  const layouts = course.layouts.map((layout) => {
    const own = holes
      .filter((h) => (layout.includes ? layout.includes(h) : true))
      .sort((a, b) => a.number - b.number);
    const expected = own.length > 9 ? 18 : 9;
    const missing = [];
    const doubled = [];
    for (let n = 1; n <= expected; n++) {
      const count = own.filter((h) => h.number === n).length;
      if (count === 0) missing.push(n);
      if (count > 1) doubled.push(n);
    }
    console.log(
      `  ${layout.name}: ${own.length} holes, par ${own.reduce((s, h) => s + (h.par ?? 0), 0)}, ` +
        `${own.filter((h) => h.green).length} greens` +
        (missing.length ? `, MISSING ${missing.join(", ")}` : "") +
        (doubled.length ? `, DUPLICATE ${doubled.join(", ")}` : ""),
    );
    return { name: layout.name, holes: own };
  });

  console.log(`  Check it on the map: ${turboLink(course.osm)}`);
  return { name: course.name, overpassTurbo: turboLink(course.osm), layouts };
}

const courses = {};
for (const course of COURSES) {
  console.log(`${course.name}`);
  courses[course.placeId] = await fetchCourse(course);
}

writeFileSync(
  OUT_FILE,
  JSON.stringify(
    {
      attribution: "Map data © OpenStreetMap contributors (ODbL)",
      fetched: new Date().toISOString().slice(0, 10),
      courses,
    },
    null,
    1,
  ) + "\n",
);
console.log(`Saved ${OUT_FILE.pathname}`);
