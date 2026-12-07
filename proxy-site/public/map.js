"use strict";
/*
 * The route map: land as an even dot grid (sampled from a 0.25° land bitmap at any zoom), lit from the exit node, with arcs between real places
 * (the visitor, the exit server, the opened site) and packets travelling along them.
 * One canvas. The dots are painted once into an offscreen layer; each frame only blits that
 * layer and draws arcs. The loop runs only while the canvas is on screen and the tab is visible.
 */
(function () {
	const LAT_TOP = 78;
	const LAT_BOTTOM = -57;
	const COLORS = {
		dot: [206, 232, 222],
		signal: "255,178,62",
		node: "234,241,236",
	};
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");

	function createRouteMap(canvas, opts = {}) {
		const ctx = canvas.getContext("2d");
		const layer = document.createElement("canvas");
		const lctx = layer.getContext("2d");
		let land = null; // { w, h, step, lon0, lat0, bits: Uint8Array }
		let w = 0, h = 0, dpr = 1;
		let view = { scale: 1, x: 0, y: 0 };
		let nodes = []; // {lat, lon, label, sub, kind}
		let arcs = []; // {a, b, born}
		let packets = [];
		let busyUntil = 0;
		let running = false;
		let visible = true;
		let raf = 0;
		let introStart = performance.now();
		let lastSpawn = 0;
		let lastFrame = 0;
		const focus = opts.focus || { lat: 32, lon: 20 };

		function project(lat, lon) {
			return [view.x + (lon + 180) * view.scale, view.y + (LAT_TOP - lat) * view.scale];
		}

		function layout() {
			const r = canvas.getBoundingClientRect();
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			w = Math.max(1, Math.round(r.width));
			h = Math.max(1, Math.round(r.height));
			canvas.width = layer.width = Math.round(w * dpr);
			canvas.height = layer.height = Math.round(h * dpr);
			// Cover the canvas, then zoom so the real route fills a deliberate part of the frame.
			const mapH = LAT_TOP - LAT_BOTTOM;
			const phone = w < 700;
			const cover = Math.max(w / 360, h / mapH);
			const pts = nodes.length ? nodes : [focus];
			const lons = pts.map((p) => p.lon), lats = pts.map((p) => p.lat);
			const minLon = Math.min(...lons), maxLon = Math.max(...lons);
			const minLat = Math.min(...lats), maxLat = Math.max(...lats);
			let scale = cover * (phone ? 2.4 : 1.25);
			if (pts.length >= 2) {
				const sx = (w * (phone ? 0.6 : 0.34)) / Math.max(4, maxLon - minLon);
				const sy = (h * (phone ? 0.3 : 0.4)) / Math.max(3, maxLat - minLat);
				scale = Math.min(Math.max(Math.min(sx, sy), cover), cover * 5);
			}
			view.scale = scale;
			const lon = (minLon + maxLon) / 2;
			const lat = (minLat + maxLat) / 2;
			const anchorX = w * (phone ? 0.5 : opts.anchorX ?? 0.5);
			const anchorY = h * (phone ? 0.3 : opts.anchorY ?? 0.45);
			view.x = anchorX - (lon + 180) * scale;
			view.y = anchorY - (LAT_TOP - lat) * scale;
			view.x = Math.min(0, Math.max(w - 360 * scale, view.x));
			view.y = Math.min(0, Math.max(h - mapH * scale, view.y));
			paintLayer();
			draw(performance.now());
		}

		function paintLayer() {
			lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			lctx.clearRect(0, 0, w, h);
			if (!land) return;
			// Sample the land bitmap on a fixed screen pitch, so dots keep their size at any zoom.
			const isLand = (lon, lat) => {
				const x = Math.floor((lon - land.lon0) / land.step);
				const y = Math.floor((land.lat0 - lat) / land.step);
				if (x < 0 || y < 0 || x >= land.w || y >= land.h) return false;
				const i = y * land.w + x;
				return (land.bits[i >> 3] >> (i & 7)) & 1;
			};
			const light = nodes.find((n) => n.kind === "exit");
			const [lx, ly] = light ? project(light.lat, light.lon) : [w * 0.5, h * 0.4];
			const reach = Math.max(w, h) * 0.75;
			const pitch = w < 700 ? 7 : 8;
			const r = 1.6;
			const [cr, cg, cb] = COLORS.dot;
			for (let y = pitch / 2; y < h; y += pitch) {
				for (let x = pitch / 2; x < w; x += pitch) {
					if (!isLand((x - view.x) / view.scale - 180, LAT_TOP - (y - view.y) / view.scale)) continue;
					const d = Math.hypot(x - lx, y - ly) / reach;
					const a = 0.17 + 0.58 * Math.max(0, 1 - d) ** 2;
					lctx.fillStyle = `rgba(${cr},${cg},${cb},${a.toFixed(3)})`;
					lctx.fillRect(x - r / 2, y - r / 2, r, r);
				}
			}
			// The light itself: a warm wash from the exit node.
			if (light) {
				const g = lctx.createRadialGradient(lx, ly, 0, lx, ly, reach * 0.8);
				g.addColorStop(0, `rgba(${COLORS.signal},0.16)`);
				g.addColorStop(0.35, `rgba(${COLORS.signal},0.05)`);
				g.addColorStop(1, `rgba(${COLORS.signal},0)`);
				lctx.fillStyle = g;
				lctx.fillRect(0, 0, w, h);
			}
		}

		function arcPoint(a, b, t) {
			const [x1, y1] = project(a.lat, a.lon);
			const [x2, y2] = project(b.lat, b.lon);
			const dist = Math.hypot(x2 - x1, y2 - y1);
			const cx = (x1 + x2) / 2;
			const cy = (y1 + y2) / 2 - Math.max(30, dist * 0.32);
			const u = 1 - t;
			return [u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2];
		}

		function ease(t) {
			return 1 - Math.pow(1 - t, 3);
		}

		function draw(now) {
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);
			const still = reduced.matches;
			const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
			lastFrame = now;
			const intro = still ? 1 : Math.min(1, (now - introStart) / 1100);
			ctx.globalAlpha = ease(intro);
			ctx.drawImage(layer, 0, 0, w, h);
			ctx.globalAlpha = 1;

			// Arcs draw themselves in, then stay as fine lines.
			for (const arc of arcs) {
				const p = still ? 1 : ease(Math.min(1, (now - arc.born) / 900));
				ctx.beginPath();
				const steps = 48;
				for (let i = 0; i <= steps * p; i++) {
					const [x, y] = arcPoint(arc.a, arc.b, i / steps);
					i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
				}
				ctx.strokeStyle = `rgba(${COLORS.signal},0.55)`;
				ctx.lineWidth = 1.2;
				ctx.stroke();
			}

			// Packets: a bright head and a short fading tail.
			if (!still) {
				const busy = now < busyUntil;
				if (arcs.length && now - lastSpawn > (busy ? 140 : 1300)) {
					const arc = arcs[Math.floor(Math.random() * arcs.length)];
					packets.push({ arc, t: 0, speed: (busy ? 0.0011 : 0.00045) * (0.8 + Math.random() * 0.4), back: Math.random() < 0.5 });
					lastSpawn = now;
				}
				for (const p of packets) {
					p.t += p.speed * dt;
					for (let k = 0; k < 6; k++) {
						const tt = p.t - k * 0.018;
						if (tt < 0 || tt > 1) continue;
						const t = p.back ? 1 - tt : tt;
						const [x, y] = arcPoint(p.arc.a, p.arc.b, t);
						ctx.fillStyle = `rgba(${COLORS.signal},${(1 - k / 6) * 0.95})`;
						const s = k === 0 ? 2.6 : 1.8;
						ctx.fillRect(x - s / 2, y - s / 2, s, s);
					}
				}
				packets = packets.filter((p) => p.t < 1.12);
			}

			// Nodes with labels.
			ctx.textBaseline = "middle";
			for (const n of nodes) {
				const [x, y] = project(n.lat, n.lon);
				const pulse = still ? 0 : (now / 1600) % 1;
				if (n.kind === "exit" && !still) {
					ctx.beginPath();
					ctx.arc(x, y, 5 + pulse * 18, 0, Math.PI * 2);
					ctx.strokeStyle = `rgba(${COLORS.signal},${0.5 * (1 - pulse)})`;
					ctx.lineWidth = 1;
					ctx.stroke();
				}
				ctx.beginPath();
				ctx.arc(x, y, n.kind === "exit" ? 4 : 3, 0, Math.PI * 2);
				ctx.fillStyle = n.kind === "exit" ? `rgb(${COLORS.signal})` : `rgb(${COLORS.node})`;
				ctx.fill();
				if (n.label && opts.labels !== false) {
					// "left"/"right" are absolute, so the label sits on the open side of the dot;
					// direction only orders the glyphs (Hebrew labels rtl, addresses ltr).
					const right = x < w * 0.7;
					const dx = right ? 10 : -10;
					const heb = /[\u0590-\u05FF]/.test(n.label);
					ctx.textAlign = right ? "left" : "right";
					ctx.direction = heb ? "rtl" : "ltr";
					ctx.font = heb ? '700 13px "Assistant", system-ui, sans-serif' : '500 12px "Geist Mono", ui-monospace, monospace';
					ctx.fillStyle = `rgba(${COLORS.node},0.92)`;
					ctx.fillText(n.label, x + dx, y - 7);
					if (n.sub) {
						ctx.direction = /[\u0590-\u05FF]/.test(n.sub) ? "rtl" : "ltr";
						ctx.font = '400 11px "Geist Mono", ui-monospace, monospace';
						ctx.fillStyle = `rgba(${COLORS.node},0.55)`;
						ctx.fillText(n.sub, x + dx, y + 8);
					}
				}
			}
		}

		function loop(now) {
			draw(now);
			raf = running ? requestAnimationFrame(loop) : 0;
		}
		function updateRunning() {
			const should = visible && document.visibilityState === "visible" && !reduced.matches && !opts.paused;
			if (should && !running) {
				running = true;
				raf = requestAnimationFrame(loop);
			} else if (!should && running) {
				running = false;
				cancelAnimationFrame(raf);
				draw(performance.now());
			}
		}

		const io = new IntersectionObserver((entries) => {
			visible = entries[0].isIntersecting;
			updateRunning();
		});
		io.observe(canvas);
		document.addEventListener("visibilitychange", updateRunning);
		reduced.addEventListener?.("change", () => {
			updateRunning();
			draw(performance.now());
		});
		let resizeTimer = 0;
		new ResizeObserver(() => {
			clearTimeout(resizeTimer);
			resizeTimer = setTimeout(layout, 60);
		}).observe(canvas);

		fetch("/land.json")
			.then((r) => r.json())
			.then((d) => {
				if (!d || !d.bits) return;
				land = { ...d, bits: Uint8Array.from(atob(d.bits), (c) => c.charCodeAt(0)) };
				introStart = performance.now();
				layout();
				updateRunning();
			})
			.catch(() => {});

		return {
			setRoute(list) {
				const now = performance.now();
				const prev = new Map(arcs.map((a) => [a.key, a]));
				nodes = list.filter(Boolean);
				arcs = [];
				for (let i = 1; i < nodes.length; i++) {
					const a = nodes[i - 1], b = nodes[i];
					const key = `${a.lat},${a.lon}>${b.lat},${b.lon}`;
					arcs.push(prev.get(key) || { a, b, key, born: now + (i - 1) * 250 });
				}
				packets = packets.filter((p) => arcs.includes(p.arc));
				layout();
			},
			burst(ms = 2500) {
				busyUntil = performance.now() + ms;
			},
			calm() {
				busyUntil = 0;
			},
			pause(on) {
				opts.paused = on;
				updateRunning();
			},
		};
	}

	window.createRouteMap = createRouteMap;
})();
