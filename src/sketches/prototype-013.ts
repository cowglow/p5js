import p5 from 'p5';
import { bootstrapCanvas } from 'lib/bootstrap-canvas';
import { bootstrapEventListener } from 'lib/bootstrap-event-listener';
import { SketchMeta } from './index';

export const meta: SketchMeta = {
	title: 'Boids',
	date: '2026-07-03',
	description:
		'A flock of a few hundred agents steers by separation, alignment, and cohesion — three simple rules producing swarm-like motion. Hold the mouse to draw the flock toward the cursor, click to spawn more.',
	tags: ['generative', 'flocking', 'particles', 'interactive'],
};

const BOID_COUNT = 180;
const MAX_SPEED = 3.4;
const MAX_FORCE = 0.15;
const PERCEPTION = 55;
const SEPARATION_DIST = 22;

type Boid = { x: number; y: number; vx: number; vy: number };

const limit = (x: number, y: number, max: number) => {
	const mag = Math.sqrt(x * x + y * y);
	if (mag <= max || mag === 0) return { x, y };
	return { x: (x / mag) * max, y: (y / mag) * max };
};

export default (p: p5) => {
	bootstrapCanvas(p);
	bootstrapEventListener(p, { filename: 'prototype-013-' + Date.now() });

	let boids: Boid[] = [];

	const makeBoid = (x?: number, y?: number): Boid => {
		const angle = p.random(p.TAU);
		return {
			x: x ?? p.random(p.windowWidth),
			y: y ?? p.random(p.windowHeight),
			vx: Math.cos(angle) * MAX_SPEED * 0.5,
			vy: Math.sin(angle) * MAX_SPEED * 0.5,
		};
	};

	const seed = () => {
		boids = Array.from({ length: BOID_COUNT }, () => makeBoid());
	};
	seed();

	const steerToward = (boid: Boid, tx: number, ty: number, force: number) => {
		const dx = tx - boid.x;
		const dy = ty - boid.y;
		const mag = Math.sqrt(dx * dx + dy * dy) || 1;
		const desired = { x: (dx / mag) * MAX_SPEED, y: (dy / mag) * MAX_SPEED };
		return limit(desired.x - boid.vx, desired.y - boid.vy, force);
	};

	const flock = (boid: Boid) => {
		let sepX = 0,
			sepY = 0,
			sepCount = 0;
		let aliX = 0,
			aliY = 0,
			aliCount = 0;
		let cohX = 0,
			cohY = 0,
			cohCount = 0;

		for (const other of boids) {
			if (other === boid) continue;
			const dx = other.x - boid.x;
			const dy = other.y - boid.y;
			const d = Math.sqrt(dx * dx + dy * dy);
			if (d === 0 || d > PERCEPTION) continue;

			aliX += other.vx;
			aliY += other.vy;
			aliCount++;

			cohX += other.x;
			cohY += other.y;
			cohCount++;

			if (d < SEPARATION_DIST) {
				sepX -= dx / d;
				sepY -= dy / d;
				sepCount++;
			}
		}

		let ax = 0,
			ay = 0;

		if (sepCount > 0) {
			const steer = limit(sepX / sepCount, sepY / sepCount, MAX_FORCE);
			ax += steer.x * 1.6;
			ay += steer.y * 1.6;
		}
		if (aliCount > 0) {
			const steer = steerToward(boid, boid.x + aliX / aliCount, boid.y + aliY / aliCount, MAX_FORCE);
			ax += steer.x;
			ay += steer.y;
		}
		if (cohCount > 0) {
			const steer = steerToward(boid, cohX / cohCount, cohY / cohCount, MAX_FORCE);
			ax += steer.x;
			ay += steer.y;
		}
		if (p.mouseIsPressed) {
			const steer = steerToward(boid, p.mouseX, p.mouseY, MAX_FORCE * 2.2);
			ax += steer.x;
			ay += steer.y;
		}

		return { x: ax, y: ay };
	};

	p.draw = () => {
		p.noStroke();
		p.fill(0, 0, 0, 12);
		p.rect(0, 0, p.windowWidth, p.windowHeight);

		for (const boid of boids) {
			const accel = flock(boid);
			const v = limit(boid.vx + accel.x, boid.vy + accel.y, MAX_SPEED);
			boid.vx = v.x;
			boid.vy = v.y;
			boid.x += boid.vx;
			boid.y += boid.vy;

			if (boid.x < 0) boid.x += p.windowWidth;
			if (boid.x > p.windowWidth) boid.x -= p.windowWidth;
			if (boid.y < 0) boid.y += p.windowHeight;
			if (boid.y > p.windowHeight) boid.y -= p.windowHeight;

			const heading = Math.atan2(boid.vy, boid.vx);
			const hue = (p.degrees(heading) + 360) % 360;

			p.push();
			p.translate(boid.x, boid.y);
			p.rotate(heading);
			p.noStroke();
			p.fill(hue, 75, 100, 90);
			p.triangle(8, 0, -6, 4, -6, -4);
			p.pop();
		}
	};

	p.mousePressed = () => {
		for (let i = 0; i < 12; i++) {
			boids.push(makeBoid(p.mouseX + p.random(-10, 10), p.mouseY + p.random(-10, 10)));
		}
	};

	p.keyPressed = () => {
		if (p.key === 'r') {
			p.background(0);
			seed();
		}
	};
};
