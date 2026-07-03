import p5 from 'p5';
import { bootstrapCanvas } from 'lib/bootstrap-canvas';
import { bootstrapEventListener } from 'lib/bootstrap-event-listener';
import { SketchMeta } from './index';

export const meta: SketchMeta = {
	title: 'Tendril Bloom',
	date: '2026-07-03',
	description:
		'A generative homage to early-2000s vector poster art — halftone rings, a gradient pillar, ink splatter, and paisley tendrils that curl and branch outward. Click (or press r) for a new composition.',
	tags: ['generative', 'vector', 'ornamental', 'click'],
};

type HSB = [number, number, number];
type Palette = { paper: HSB; ink: HSB; accent: HSB; accent2: HSB; muted: HSB };

const PALETTES: Palette[] = [
	{
		paper: [48, 18, 93],
		ink: [16, 60, 16],
		accent: [22, 82, 62],
		accent2: [10, 75, 40],
		muted: [45, 30, 58],
	},
	{
		paper: [180, 10, 94],
		ink: [200, 55, 15],
		accent: [190, 60, 45],
		accent2: [340, 55, 45],
		muted: [180, 15, 62],
	},
	{
		paper: [40, 22, 90],
		ink: [10, 20, 12],
		accent: [95, 35, 35],
		accent2: [20, 65, 45],
		muted: [50, 40, 55],
	},
];

export default (p: p5) => {
	let palette = PALETTES[0];

	bootstrapCanvas(p, 0, false);
	bootstrapEventListener(p, { filename: 'prototype-014-' + Date.now() });
	p.colorMode(p.HSB, 360, 100, 100, 255);

	const sketchSetup = p.setup!;
	p.setup = () => {
		sketchSetup();
		generate();
	};

	const setColor = (kind: 'fill' | 'stroke', c: HSB, alpha = 255) => {
		if (kind === 'fill') p.fill(c[0], c[1], c[2], alpha);
		else p.stroke(c[0], c[1], c[2], alpha);
	};

	const drawPillar = () => {
		const ctx = p.drawingContext as CanvasRenderingContext2D;
		const w = p.windowWidth * 0.17;
		const cx = p.windowWidth * 0.54;
		const radius = w / 2;
		const top = p.windowHeight * 0.02;

		const toCss = (c: HSB, a = 1) => `hsla(${c[0]}, ${c[1]}%, ${c[2]}%, ${a})`;
		const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
		grad.addColorStop(0, toCss(palette.ink));
		grad.addColorStop(0.5, toCss(palette.accent));
		grad.addColorStop(1, toCss(palette.ink));

		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.moveTo(cx - w / 2, p.windowHeight);
		ctx.lineTo(cx - w / 2, top + radius);
		ctx.arc(cx, top + radius, radius, Math.PI, 0, false);
		ctx.lineTo(cx + w / 2, p.windowHeight);
		ctx.closePath();
		ctx.fill();

		return cx;
	};

	const haloRings = (cx: number, cy: number, baseR: number, count: number) => {
		p.noFill();
		for (let i = 0; i < count; i++) {
			const r = baseR + i * 20;
			setColor('stroke', palette.accent2, Math.max(6, 90 - i * 4));
			p.strokeWeight(1);
			p.circle(cx, cy, r * 2);
		}
	};

	const ruleLines = (cx: number, count: number) => {
		for (let i = 0; i < count; i++) {
			const x = cx + p.random(-p.windowWidth * 0.3, p.windowWidth * 0.3);
			const h = p.random(30, p.windowHeight * 0.35);
			const y = p.random(p.windowHeight * 0.1, p.windowHeight * 0.8);
			setColor('stroke', palette.ink, p.random(20, 60));
			p.strokeWeight(1);
			p.line(x, y, x, y + h);
		}
	};

	const dotCloud = (cx: number, cy: number, spread: number, count: number) => {
		p.noStroke();
		for (let i = 0; i < count; i++) {
			const a = p.random(p.TAU);
			const d = p.random(spread) * p.random();
			const x = cx + Math.cos(a) * d;
			const y = cy + Math.sin(a) * d * 0.7;
			const size = p.map(d, 0, spread, 7, 1, true) * p.random(0.5, 1.2);
			setColor('fill', palette.muted, p.map(d, 0, spread, 180, 40, true));
			p.circle(x, y, size);
		}
	};

	const drawBlob = (x: number, y: number, r: number, c: HSB, alpha: number) => {
		setColor('fill', c, alpha);
		p.noStroke();
		p.beginShape();
		const pts = 14;
		for (let i = 0; i <= pts; i++) {
			const a = (i / pts) * p.TAU;
			const rr = r * (0.7 + 0.4 * p.noise(Math.cos(a) * 1.7 + x * 0.01, Math.sin(a) * 1.7 + y * 0.01));
			p.vertex(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
		}
		p.endShape(p.CLOSE);
	};

	const blotCluster = (cx: number, cy: number) => {
		drawBlob(cx, cy, p.random(50, 80), palette.ink, 255);
		const satellites = Math.floor(p.random(6, 12));
		for (let i = 0; i < satellites; i++) {
			const a = p.random(p.TAU);
			const d = p.random(30, 140);
			const r = p.random(4, 22);
			const c = p.random() < 0.75 ? palette.ink : palette.accent;
			drawBlob(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.6, r, c, 255);
		}
	};

	const rosette = (x: number, y: number, r: number, petals: number, c: HSB) => {
		p.noStroke();
		setColor('fill', c, 235);
		p.beginShape();
		const pts = 90;
		for (let i = 0; i <= pts; i++) {
			const a = (i / pts) * p.TAU;
			const rr = r * (0.55 + 0.45 * Math.cos(a * petals));
			p.vertex(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
		}
		p.endShape(p.CLOSE);
		setColor('fill', palette.ink, 255);
		p.circle(x, y, r * 0.4);
	};

	const curl = (
		x: number,
		y: number,
		angle: number,
		len: number,
		width: number,
		spinDir: number,
		depth: number
	) => {
		const steps = Math.max(6, Math.floor(len));
		let cx = x;
		let cy = y;
		let a = angle;
		const drift = 0.01 * spinDir;
		const stepLen = len / steps;
		const wobbleFreq = p.random(2.5, 4.5);
		const wobblePhase = p.random(p.TAU);
		const wobbleAmt = p.random(0.3, 0.5);

		for (let i = 0; i < steps; i++) {
			const t = i / steps;
			const envelope = Math.pow(1 - t, 0.9);
			const wobble = 1 - wobbleAmt + wobbleAmt * Math.sin(t * p.TAU * wobbleFreq + wobblePhase);
			const w = width * envelope * wobble;
			setColor('fill', palette.ink, 255);
			p.noStroke();
			p.circle(cx, cy, Math.max(w, 1.5));

			const curlOn = Math.max(0, (t - 0.55) / 0.45);
			a += drift + spinDir * curlOn * curlOn * 0.13;
			cx += Math.cos(a) * stepLen;
			cy += Math.sin(a) * stepLen;

			if (depth < 2 && i === Math.floor(steps * p.random(0.3, 0.45)) && p.random() < 0.6) {
				curl(cx, cy, a - spinDir * p.random(0.6, 1.3), len * 0.5, width * 0.55, -spinDir, depth + 1);
			}
		}

		setColor('fill', palette.accent, 255);
		p.circle(cx, cy, Math.max(width * 0.3, 4));
	};

	const generate = () => {
		palette = p.random(PALETTES);

		p.push();
		setColor('fill', palette.paper);
		p.noStroke();
		p.rect(0, 0, p.windowWidth, p.windowHeight);
		p.pop();

		const pillarCx = drawPillar();
		haloRings(pillarCx, p.windowHeight * 0.28, 60, 7);
		dotCloud(pillarCx + p.windowWidth * 0.22, p.windowHeight * 0.25, p.windowWidth * 0.18, 220);
		ruleLines(pillarCx, 10);

		const baseY = p.windowHeight * 0.97;
		blotCluster(pillarCx + p.random(-40, 40), baseY);

		const stemCount = Math.floor(p.random(5, 8));
		for (let i = 0; i < stemCount; i++) {
			const x = pillarCx + p.random(-p.windowWidth * 0.3, p.windowWidth * 0.3);
			const angle = -p.HALF_PI + p.random(-0.9, 0.9);
			const len = p.random(p.windowHeight * 0.28, p.windowHeight * 0.58);
			const width = p.random(10, 22);
			curl(x, baseY - p.random(0, 20), angle, len, width, p.random() < 0.5 ? 1 : -1, 0);
		}

		for (let i = 0; i < 3; i++) {
			const rx = pillarCx + p.random(-p.windowWidth * 0.3, p.windowWidth * 0.3);
			const ry = p.windowHeight * p.random(0.25, 0.65);
			rosette(rx, ry, p.random(24, 48), Math.floor(p.random(5, 9)), palette.accent2);
		}
	};

	p.draw = () => {};

	p.mouseClicked = () => generate();

	p.keyPressed = () => {
		if (p.key === 'r') generate();
	};
};
