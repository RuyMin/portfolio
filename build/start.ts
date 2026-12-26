import { build } from './build.ts';
import { DIST } from './paths.ts';
import { serve } from './serve.ts';

await build();
const { url } = await serve(DIST, 4321);
console.log(`${url} 에서 열렸습니다. 끄려면 Ctrl+C`);
