// Dev-only: builds public/land.json, a land/sea bitmap on a 0.25° grid (lon -180..180, lat 78..-57),
// one bit per cell, base64. The browser samples it at any zoom. Run: npm run build:map
// d3's equirectangular projection cuts shapes at the date line correctly; we then scan-fill the rings.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { geoPath, geoEquirectangular } from "d3-geo";
const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve("world-atlas/land-50m.json"), "utf8"));
const land = feature(topo, topo.objects.land);
const STEP = 0.25, LON0 = -180, LAT0 = 78, LAT1 = -57;
const W = Math.round(360 / STEP), H = Math.round((LAT0 - LAT1) / STEP);
// 1 projected unit = 1 grid cell; x=0 at lon -180, y=0 at lat 78.
const proj = geoEquirectangular().scale(180 / Math.PI / STEP).translate([W / 2, LAT0 / STEP]).precision(0.1);
const edges = [];
let start = null, last = null;
const ctx = {
	moveTo(x, y) { start = last = [x, y]; },
	lineTo(x, y) { edges.push([last[0], last[1], x, y]); last = [x, y]; },
	closePath() { if (start && last) edges.push([last[0], last[1], start[0], start[1]]); },
	arc() {}, rect() {},
};
geoPath(proj, ctx)(land);
const bits = new Uint8Array(Math.ceil((W * H) / 8));
let n = 0;
for (let y = 0; y < H; y++) {
	const cy = y + 0.5;
	const xs = [];
	for (const [x1, y1, x2, y2] of edges) {
		if ((y1 <= cy && y2 > cy) || (y2 <= cy && y1 > cy)) xs.push(x1 + ((cy - y1) / (y2 - y1)) * (x2 - x1));
	}
	xs.sort((a, b) => a - b);
	for (let k = 0; k + 1 < xs.length; k += 2) {
		const a = Math.max(0, Math.ceil(xs[k] - 0.5)), b = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
		for (let x = a; x <= b; x++) { const i = y * W + x; bits[i >> 3] |= 1 << (i & 7); n++; }
	}
}
writeFileSync(new URL("../public/land.json", import.meta.url), JSON.stringify({ w: W, h: H, step: STEP, lon0: LON0, lat0: LAT0, bits: Buffer.from(bits).toString("base64") }));
console.log(W, "x", H, "land cells:", n, "share", (n / (W * H)).toFixed(3));
