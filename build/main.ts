import { build } from './build.ts';
import { loadSecretWords } from './private.ts';

await build(await loadSecretWords());
console.log('dist/를 만들었습니다.');
