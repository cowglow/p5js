import sketches from 'sketches/index';
import { getRoute, navigateToGallery } from 'lib/router';
import exportCanvas from 'lib/export-canvas';
import openShareDialog from 'components/share-dialog/open-share-dialog';
import { renderGallery } from './views/gallery';
import { renderSketchDetail, destroySketch } from './views/sketch-detail';

const header = document.querySelector<HTMLElement>('header')!;
const container = document.querySelector<HTMLElement>('#container')!;

function render() {
	const route = getRoute();

	if (route.view === 'gallery') {
		destroySketch();
		header.innerHTML = `
			<span class="site-title">cowglow / p5js</span>
			<button id="share-button">Share</button>
		`;
		document.getElementById('share-button')?.addEventListener('click', () => openShareDialog());
		renderGallery(sketches, container);
		return;
	}

	const sketch = sketches.find((s) => s.file === route.file);
	if (!sketch) {
		navigateToGallery();
		return;
	}

	header.innerHTML = `
		<div class="header-left">
			<button id="back-button">← Gallery</button>
			<span class="site-title">${sketch.meta.title}</span>
		</div>
		<div class="header-right">
			<button id="share-button">Share</button>
			<button id="export-button">Export</button>
		</div>
	`;
	document.getElementById('back-button')?.addEventListener('click', navigateToGallery);
	document.getElementById('share-button')?.addEventListener('click', () => openShareDialog());
	document.getElementById('export-button')?.addEventListener('click', () => exportCanvas(sketch.file));

	renderSketchDetail(sketch, container);
}

window.addEventListener('popstate', render);
render();
