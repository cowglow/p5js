import p5 from 'p5';
import { bootstrapCanvas } from 'lib/bootstrap-canvas';
import { bootstrapEventListener } from 'lib/bootstrap-event-listener';
import { SketchMeta } from './index';

export const meta: SketchMeta = {
	title: 'Flow Field',
	date: '2026-07-03',
	description:
		'Thousands of particles drift through a Perlin noise vector field, their trails accumulating into wind-swept currents. Hold the mouse to bend the field into a swirl around the cursor.',
	tags: ['generative', 'noise', 'particles', 'auto'],
};

const SCALE = 22;
const SPEED = 1.6;
const PARTICLE_COUNT = 1400;

type Particle = {
	x: number;
	y: number;
	px: number;
	py: number;
	hue: number;
};

export default (p: p5) => {
	bootstrapCanvas(p);
	bootstrapEventListener(p, { filename: 'prototype-011-' + Date.now() });
	p.colorMode(p.HSB, 360, 100, 100, 255);

	let particles: Particle[] = [];
	let zOffset = 0;

	const makeParticle = (): Particle => {
		const x = p.random(p.windowWidth);
		const y = p.random(p.windowHeight);
		return { x, y, px: x, py: y, hue: p.random(360) };
	};

	const seed = () => {
		particles = Array.from({ length: PARTICLE_COUNT }, makeParticle);
	};
	seed();

	const angleAt = (x: number, y: number): number => {
		let angle = p.noise(x / SCALE / 40, y / SCALE / 40, zOffset) * p.TAU * 2;

		if (p.mouseIsPressed) {
			const dx = x - p.mouseX;
			const dy = y - p.mouseY;
			const dist = Math.sqrt(dx * dx + dy * dy) + 1;
			const swirl = p.map(dist, 0, 400, p.PI, 0, true);
			angle += Math.atan2(dy, dx) + p.HALF_PI + swirl;
		}

		return angle;
	};

	p.draw = () => {
		p.noStroke();
		p.fill(0, 0, 0, 10);
		p.rect(0, 0, p.windowWidth, p.windowHeight);

		zOffset += 0.0015;

		p.strokeWeight(1);
		for (const particle of particles) {
			particle.px = particle.x;
			particle.py = particle.y;

			const angle = angleAt(particle.x, particle.y);
			particle.x += Math.cos(angle) * SPEED;
			particle.y += Math.sin(angle) * SPEED;

			let wrapped = false;
			if (particle.x < 0) {
				particle.x = p.windowWidth;
				wrapped = true;
			}
			if (particle.x > p.windowWidth) {
				particle.x = 0;
				wrapped = true;
			}
			if (particle.y < 0) {
				particle.y = p.windowHeight;
				wrapped = true;
			}
			if (particle.y > p.windowHeight) {
				particle.y = 0;
				wrapped = true;
			}

			particle.hue = (particle.hue + 0.15) % 360;

			if (!wrapped) {
				p.stroke(particle.hue, 70, 100, 110);
				p.line(particle.px, particle.py, particle.x, particle.y);
			}
		}
	};

	p.mousePressed = () => {
		for (let i = 0; i < 40; i++) {
			particles.push(makeParticle());
		}
		if (particles.length > PARTICLE_COUNT * 2) {
			particles.splice(0, particles.length - PARTICLE_COUNT * 2);
		}
	};

	p.keyPressed = () => {
		if (p.key === 'r') {
			p.background(0);
			seed();
		}
	};
};
