import p5 from 'p5';
import { bootstrapCanvas } from 'lib/bootstrap-canvas';
import { bootstrapEventListener } from 'lib/bootstrap-event-listener';
import { SketchMeta } from './index';

export const meta: SketchMeta = {
	title: 'Pulse Stack',
	date: '2026-12-11',
	description:
		'An homage to the stacked pulsar plot made iconic by Unknown Pleasures — successive radio pulses drawn as jagged, occluding ridgelines. The signal scrolls endlessly to the right. Move the mouse left to widen and raise the peaks, right to sharpen them into needles; down to amplify, up to flatten. Click to reseed, space to pause.',
	tags: ['generative', 'lines', 'homage', 'interactive'],
};

const LINES = 80;
const SAMPLES = 240; // grid points across the screen (screen spans 2 world units)
const GRID = 2 / SAMPLES;
const CELL = 0.3; // world-space cell that may hold bumps
const SPEED = 0.004; // world units per frame, rightward

export default (p: p5) => {
	bootstrapCanvas(p, 0);
	bootstrapEventListener(p, { filename: 'prototype-015-' + Date.now() });

	let seed = 1;
	let noiseBase = 0;
	let offset = 0;
	let paused = false;
	let mouseSeen = false;

	const sketchSetup = p.setup!;
	p.setup = () => {
		sketchSetup();
		reseed();
	};

	const reseed = () => {
		seed = Math.floor(p.random(1, 2 ** 31));
		noiseBase = p.random(10000);
		offset = 0;
	};

	// Deterministic [0,1) hash so the infinite strip needs no storage and never reshuffles.
	const hash = (a: number, b: number, c: number) => {
		let h = seed ^ Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647);
		h = Math.imul(h ^ (h >>> 13), 1274126177);
		h ^= h >>> 16;
		return (h >>> 0) / 4294967296;
	};

	type Bump = { center: number; width: number; height: number };

	// Bumps for one row within a world range. Density follows 2D noise over (position, row)
	// so peaks cluster into ridges that carry through neighbouring rows.
	const bumpsFor = (row: number, from: number, to: number) => {
		const out: Bump[] = [];
		for (let c = Math.floor(from / CELL); c <= Math.floor(to / CELL); c++) {
			const density = p.noise(noiseBase + c * 0.35, row * 0.05);
			const count = Math.floor(hash(row, c, 0) * density * density * 7);
			for (let i = 0; i < count; i++) {
				out.push({
					center: (c + hash(row, c, i * 3 + 1)) * CELL,
					width: 0.6 + hash(row, c, i * 3 + 2) * 1.2,
					height: Math.pow(hash(row, c, i * 3 + 3), 1.6),
				});
			}
		}
		return out;
	};

	p.draw = () => {
		if (!paused) offset += SPEED;

		const stackH = p.height * 0.62;
		const spacing = stackH / LINES;
		const top = (p.height - stackH) / 2 + p.height * 0.06;
		const maxAmp = spacing * 11;
		const toX = (u: number) => ((u + 1) / 2) * p.width;

		// sit at mid-range until the pointer first enters the canvas
		const mx = mouseSeen ? p.constrain(p.mouseX / p.width, 0, 1) : 0.5;
		const my = mouseSeen ? p.constrain(p.mouseY / p.height, 0, 1) : 0.5;
		// inverted: left = wide, bottom = tall. Exponential mapping spreads the range evenly
		// from needles to broad swells, and wider peaks also rise higher.
		const widthT = 1 - mx;
		const widthScale = 0.006 * Math.pow(0.3 / 0.006, widthT);
		const gain = p.lerp(0.25, 1.8, my) * p.lerp(0.6, 1.6, widthT);
		const reach = 1.8 * widthScale * 5;

		// world grid indices visible on screen (screen u = world + offset)
		const j0 = Math.floor((-1 - offset) / GRID) - 1;
		const j1 = Math.ceil((1 - offset) / GRID) + 1;

		p.background(0);
		p.strokeJoin(p.MITER);

		for (let r = 0; r < LINES; r++) {
			const baseY = top + r * spacing;
			const bumps = bumpsFor(r, j0 * GRID - reach, j1 * GRID + reach);
			const xs: number[] = [];
			const ys: number[] = [];

			for (let j = j0; j <= j1; j++) {
				const w = j * GRID;
				const u = w + offset;
				const env = Math.exp(-u * u * 3);

				let peak = 0;
				for (const b of bumps) {
					const d = Math.abs(w - b.center) / (b.width * widthScale);
					if (d < 5) peak += b.height * Math.exp(-d);
				}
				let h = hash(r, j, 101) * (0.03 + env * 0.06);
				h += peak * env;
				h += hash(r, j, 202) * env * (0.04 + peak * 0.25);

				xs.push(toX(u));
				ys.push(baseY - h * gain * maxAmp);
			}

			// black fill hides the lines behind (above) this one
			p.noStroke();
			p.fill(0);
			p.beginShape();
			p.vertex(xs[0], p.height);
			for (let k = 0; k < xs.length; k++) p.vertex(xs[k], ys[k]);
			p.vertex(xs[xs.length - 1], p.height);
			p.endShape(p.CLOSE);

			p.noFill();
			p.stroke(0, 0, 100);
			p.strokeWeight(1.4);
			p.beginShape();
			for (let k = 0; k < xs.length; k++) p.vertex(xs[k], ys[k]);
			p.endShape();
		}
	};

	p.mouseMoved = () => {
		mouseSeen = true;
	};

	p.mouseClicked = () => reseed();

	p.keyPressed = () => {
		if (p.key === ' ') paused = !paused;
	};
};
