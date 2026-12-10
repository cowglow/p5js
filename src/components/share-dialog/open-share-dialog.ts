import qrcode from 'qrcode-generator';

let dialog: HTMLDialogElement | null = null;

const createDialog = () => {
	const el = document.createElement('dialog');
	el.className = 'share-dialog';
	el.innerHTML = `
		<div class="share-dialog-body">
			<div class="share-dialog-header">
				<span class="site-title">Share</span>
				<button type="button" class="share-dialog-close" aria-label="Close">×</button>
			</div>
			<div class="share-dialog-qr"></div>
			<a class="share-dialog-url" target="_blank" rel="noopener noreferrer"></a>
			<button type="button" class="share-dialog-copy">Copy link</button>
		</div>
	`;

	// Keep clicks inside the dialog from reaching p5's window listeners (which would
	// e.g. reseed the running sketch), and close when the backdrop is clicked.
	el.addEventListener('click', (e) => {
		e.stopPropagation();
		if (e.target === el) el.close();
	});
	el.querySelector('.share-dialog-close')!.addEventListener('click', () => el.close());

	const copy = el.querySelector<HTMLButtonElement>('.share-dialog-copy')!;
	copy.addEventListener('click', async () => {
		const url = el.querySelector<HTMLAnchorElement>('.share-dialog-url')!.href;
		try {
			await navigator.clipboard.writeText(url);
			copy.textContent = 'Copied';
		} catch {
			copy.textContent = 'Copy failed';
		}
		setTimeout(() => (copy.textContent = 'Copy link'), 1500);
	});

	document.body.appendChild(el);
	return el;
};

export default function openShareDialog(url = window.location.href) {
	dialog ??= createDialog();

	const qr = qrcode(0, 'M');
	qr.addData(url);
	qr.make();
	dialog.querySelector('.share-dialog-qr')!.innerHTML = qr.createSvgTag({
		margin: 2,
		scalable: true,
	});

	const link = dialog.querySelector<HTMLAnchorElement>('.share-dialog-url')!;
	link.href = url;
	link.textContent = url;

	dialog.showModal();
}
