import p5 from 'p5';
import { bootstrapCanvas } from 'lib/bootstrap-canvas';
import { bootstrapEventListener } from 'lib/bootstrap-event-listener';
import { SketchMeta } from './index';

export const meta: SketchMeta = {
	title: 'Tendril Bloom',
	date: '2026-07-03',
	description:
		'A generative homage to early-2000s vector poster art — halftone rings, a gradient sun, ink splatter, and paisley tendrils that curl and branch outward. Click (or press r) for a new composition.',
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

	const drawSun = () => {
		const ctx = p.drawingContext as CanvasRenderingContext2D;
		const cx = p.windowWidth * 0.54;
		const cy = p.windowHeight * 0.3;
		const r = Math.min(p.windowWidth, p.windowHeight) * 0.2;

		const toCss = (c: HSB, a = 1) => `hsla(${c[0]}, ${c[1]}%, ${c[2]}%, ${a})`;
		const grad = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.05, cx, cy, r);
		grad.addColorStop(0, toCss(palette.accent));
		grad.addColorStop(0.65, toCss(palette.accent2));
		grad.addColorStop(1, toCss(palette.ink));

		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.fill();

		return { cx, cy, r };
	};

	const haloRings = (cx: number, cy: number, baseR: number) => {
		const count = Math.floor(p.random(8, 16));
		const colors = [palette.accent2, palette.accent2, palette.ink, palette.accent, palette.muted];
		let r = baseR;
		for (let i = 0; i < count; i++) {
			r += p.random() < 0.2 ? p.random(30, 60) : p.random(6, 22);
			const fade = p.map(i, 0, count, 1, 0.25);
			const c = p.random(colors);
			const alpha = p.random(40, 140) * fade;
			const style = p.random();
			const ox = cx + p.random(-4, 4);
			const oy = cy + p.random(-4, 4);

			if (style < 0.12) {
				// thick translucent band
				p.noFill();
				setColor('stroke', c, alpha * 0.6);
				p.strokeWeight(p.random(6, 18));
				p.circle(ox, oy, r * 2);
			} else if (style < 0.32) {
				// dotted ring
				p.noStroke();
				setColor('fill', c, alpha + 40);
				const dots = Math.floor((p.TAU * r) / p.random(6, 16));
				const size = p.random(1.5, 4);
				for (let d = 0; d < dots; d++) {
					const t = (d / dots) * p.TAU;
					p.circle(ox + Math.cos(t) * r, oy + Math.sin(t) * r, size);
				}
			} else if (style < 0.5) {
				// broken arc segments
				p.noFill();
				setColor('stroke', c, alpha + 30);
				p.strokeWeight(p.random(1, 3));
				const segs = Math.floor(p.random(2, 6));
				let t = p.random(p.TAU);
				for (let k = 0; k < segs; k++) {
					const len = p.random(0.3, 1.2);
					p.arc(ox, oy, r * 2, r * 2, t, t + len);
					t += len + p.random(0.2, 0.8);
				}
			} else {
				// plain hairline / medium ring
				p.noFill();
				setColor('stroke', c, alpha);
				p.strokeWeight(p.random() < 0.75 ? 1 : p.random(2, 4));
				p.circle(ox, oy, r * 2);
			}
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

	const groundMass = (cx: number) => {
		const w = p.windowWidth;
		const bottom = p.windowHeight;
		const base = bottom * p.random(0.05, 0.08);
		const peak = bottom * p.random(0.15, 0.22);
		const seed = p.random(1000);
		const heightAt = (x: number) => {
			const u = (x - cx) / (w * 0.6);
			const swell = Math.exp(-u * u * 2.5);
			const lumps = 0.65 + 0.7 * p.noise(seed + x * 0.005);
			return (base + (peak - base) * swell) * lumps;
		};
		const topY = (x: number) => bottom - heightAt(x);

		setColor('fill', palette.ink, 255);
		p.noStroke();
		p.beginShape();
		p.vertex(-10, bottom + 2);
		for (let x = -10; x <= w + 16; x += 6) p.vertex(x, topY(x));
		p.vertex(w + 16, bottom + 2);
		p.endShape(p.CLOSE);

		const satellites = Math.floor(p.random(24, 40));
		for (let i = 0; i < satellites; i++) {
			const x = p.random(w);
			const y = topY(x) - p.random(8, 90);
			const r = p.random(3, 18);
			const c = p.random() < 0.75 ? palette.ink : palette.accent;
			drawBlob(x, y, r, c, 255);
		}

		return { topY };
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
		const stepLen = len / steps;
		let cx = x;
		let cy = y;
		let a = angle;

		// per-tendril character
		const drift = p.random(-0.006, 0.018) * spinDir;
		const swayAmt = p.random() < 0.5 ? p.random(0.01, 0.045) : 0;
		const swayFreq = p.random(0.6, 2.2);
		const swayPhase = p.random(p.TAU);
		const curlStart = p.random(0.3, 0.8);
		const curlTight = p.random(0.05, 0.3);
		const curlPow = p.random(1.4, 3);
		const taper = p.random(0.5, 1.6);
		const wobbleFreq = p.random(1.5, 6);
		const wobblePhase = p.random(p.TAU);
		const wobbleAmt = p.random(0.1, 0.55);

		const maxDepth = len > p.windowHeight * 0.45 ? 3 : 2;
		const branchSteps = new Set<number>();
		if (depth < maxDepth) {
			const n = Math.floor(p.random(0, depth === 0 ? 4 : 2.5));
			for (let k = 0; k < n; k++) branchSteps.add(Math.floor(steps * p.random(0.15, 0.7)));
		}

		setColor('fill', palette.ink, 255);
		p.noStroke();
		for (let i = 0; i < steps; i++) {
			const t = i / steps;
			const envelope = Math.pow(1 - t, taper);
			const wobble = 1 - wobbleAmt + wobbleAmt * Math.sin(t * p.TAU * wobbleFreq + wobblePhase);
			p.circle(cx, cy, Math.max(width * envelope * wobble, 1.5));

			const curlOn = Math.max(0, (t - curlStart) / (1 - curlStart));
			const sway = swayAmt * Math.sin(t * p.TAU * swayFreq + swayPhase);
			a += drift + sway + spinDir * Math.pow(curlOn, curlPow) * curlTight;
			cx += Math.cos(a) * stepLen;
			cy += Math.sin(a) * stepLen;

			if (branchSteps.has(i)) {
				const side = p.random() < 0.7 ? -spinDir : spinDir;
				curl(
					cx,
					cy,
					a + side * p.random(0.4, 1.5),
					len * p.random(0.25, 0.65),
					width * envelope * p.random(0.45, 0.8),
					p.random() < 0.75 ? -spinDir : spinDir,
					depth + 1
				);
				setColor('fill', palette.ink, 255);
				p.noStroke();
			}
		}

		const cap = p.random();
		if (cap < 0.55) {
			setColor('fill', palette.accent, 255);
			p.circle(cx, cy, Math.max(width * p.random(0.2, 0.6), 4));
		} else if (cap < 0.75) {
			p.noFill();
			setColor('stroke', palette.accent, 255);
			p.strokeWeight(Math.max(1.5, width * 0.08));
			p.circle(cx, cy, Math.max(width * p.random(0.5, 0.9), 8));
			p.noStroke();
		}
	};

	const generate = () => {
		palette = p.random(PALETTES);

		p.push();
		setColor('fill', palette.paper);
		p.noStroke();
		p.rect(0, 0, p.windowWidth, p.windowHeight);
		p.pop();

		const sun = drawSun();
		const cx = sun.cx;
		haloRings(sun.cx, sun.cy, sun.r + p.random(4, 24));
		dotCloud(cx + p.windowWidth * 0.22, p.windowHeight * 0.25, p.windowWidth * 0.18, 220);
		ruleLines(cx, 10);

		const ground = groundMass(cx);

		const stemCount = Math.floor(p.random(4, 11));
		for (let i = 0; i < stemCount; i++) {
			const x = p.constrain(cx + p.random(-0.4, 0.4) * p.windowWidth, 20, p.windowWidth - 20);
			const angle = -p.HALF_PI + p.random(-1.2, 1.2);
			const len = p.windowHeight * p.lerp(0.12, 0.78, Math.pow(p.random(), 0.8));
			const width = p.map(len, p.windowHeight * 0.12, p.windowHeight * 0.78, 6, 30) * p.random(0.7, 1.3);
			curl(x, ground.topY(x) + 6, angle, len, width, p.random() < 0.5 ? 1 : -1, 0);
		}

		for (let i = 0; i < 3; i++) {
			const rx = cx + p.random(-p.windowWidth * 0.3, p.windowWidth * 0.3);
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
