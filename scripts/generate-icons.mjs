import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
const mark =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="#203e30" d="M0 0h512v512H0z"/><path d="M168 354V290M256 354V210M344 354V130" stroke="#d9ebbc" stroke-width="40" stroke-linecap="round"/></svg>';
mkdirSync('static/icons', { recursive: true });
for (const [width, name] of [
	[192, 'icon-192.png'],
	[512, 'icon-512.png'],
	[512, 'maskable-512.png'],
	[180, 'apple-touch-icon.png']
]) {
	const image = new Resvg(mark, { fitTo: { mode: 'width', value: width } }).render();
	writeFileSync(`static/icons/${name}`, image.asPng());
}
console.log('Generated app, maskable and Apple icons.');
