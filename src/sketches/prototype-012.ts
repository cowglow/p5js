import p5 from 'p5';
import { bootstrapCanvas } from 'lib/bootstrap-canvas';
import { bootstrapEventListener } from 'lib/bootstrap-event-listener';
import { SketchMeta } from './index';

export const meta: SketchMeta = {
	title: 'Ghost Life',
	date: '2026-07-03',
	description:
		"Conway's Game of Life on a toroidal grid, but cells never snap off — they decay into color, leaving ghostly afterglow behind every generation. Drag to paint cells, space to run or pause, r to randomize, c to clear.",
	tags: ['generative', 'grid', 'cellular-automata', 'interactive'],
};

const CELL = 14;
const GEN_INTERVAL = 5;
const SEED_DENSITY = 0.18;

export default (p: p5) => {
	bootstrapCanvas(p);
	bootstrapEventListener(p, { filename: 'prototype-012-' + Date.now() });

	let cols = 0;
	let rows = 0;
	let alive: Uint8Array;
	let energy: Float32Array;
	let running = true;
	let frameCounter = 0;
	let generation = 0;

	const index = (x: number, y: number) => ((y + rows) % rows) * cols + ((x + cols) % cols);

	const randomize = () => {
		for (let i = 0; i < alive.length; i++) {
			alive[i] = p.random() < SEED_DENSITY ? 1 : 0;
		}
	};

	const setupGrid = () => {
		cols = Math.floor(p.windowWidth / CELL);
		rows = Math.floor(p.windowHeight / CELL);
		alive = new Uint8Array(cols * rows);
		energy = new Float32Array(cols * rows);
		randomize();
		generation = 0;
	};
	setupGrid();

	const step = () => {
		const next = new Uint8Array(alive.length);
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++) {
				let neighbors = 0;
				for (let dy = -1; dy <= 1; dy++) {
					for (let dx = -1; dx <= 1; dx++) {
						if (dx === 0 && dy === 0) continue;
						neighbors += alive[index(x + dx, y + dy)];
					}
				}
				const i = index(x, y);
				next[i] = alive[i] ? (neighbors === 2 || neighbors === 3 ? 1 : 0) : neighbors === 3 ? 1 : 0;
			}
		}
		alive = next;
		generation++;
	};

	const paintAt = (px: number, py: number) => {
		const cx = Math.floor(px / CELL);
		const cy = Math.floor(py / CELL);
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				const i = index(cx + dx, cy + dy);
				alive[i] = 1;
				energy[i] = 1;
			}
		}
	};

	p.draw = () => {
		p.background(0);

		if (running) {
			frameCounter++;
			if (frameCounter >= GEN_INTERVAL) {
				frameCounter = 0;
				step();
			}
		}

		const baseHue = (generation * 1.5) % 360;

		p.noStroke();
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++) {
				const i = index(x, y);
				energy[i] = alive[i] ? Math.min(1, energy[i] + 0.35) : energy[i] * 0.92;
				if (energy[i] < 0.015) continue;

				const hue = (baseHue + (x + y) * 0.6) % 360;
				p.fill(hue, 65, energy[i] * 100);
				p.rect(x * CELL, y * CELL, CELL - 1, CELL - 1);
			}
		}
	};

	p.mousePressed = () => paintAt(p.mouseX, p.mouseY);
	p.mouseDragged = () => paintAt(p.mouseX, p.mouseY);

	p.keyPressed = () => {
		if (p.key === ' ') running = !running;
		if (p.key === 'r') randomize();
		if (p.key === 'c') {
			alive.fill(0);
			generation = 0;
		}
	};

	p.windowResized = () => {
		p.resizeCanvas(p.windowWidth, p.windowHeight);
		setupGrid();
	};
};
