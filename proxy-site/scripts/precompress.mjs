// Writes .br and .gz next to the big static files once, so the server never compresses on the fly.
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, gzipSync, constants } from "node:zlib";
const dirs = [
	"node_modules/@mercuryworkshop/scramjet/dist",
	"node_modules/@mercuryworkshop/libcurl-transport/dist",
	"node_modules/@mercuryworkshop/bare-mux/dist",
	"public",
];
for (const dir of dirs) {
	if (!existsSync(dir)) continue;
	for (const name of readdirSync(dir)) {
		if (!/\.(js|mjs|wasm|css|html|json|svg)$/.test(name)) continue;
		const file = join(dir, name);
		if (statSync(file).size < 1024) continue;
		const buf = readFileSync(file);
		writeFileSync(file + ".br", brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }));
		writeFileSync(file + ".gz", gzipSync(buf, { level: 9 }));
	}
}
console.log("precompressed");
