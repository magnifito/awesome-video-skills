import { renderClip } from '../../dist/packages/motion/src/capture.js';

const [page, output] = process.argv.slice(2);
const result = await renderClip(page, output, { fps: 24 });
if (result.warnings.length) throw new Error(result.warnings.join('\n'));
