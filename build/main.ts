import { build } from './build.ts';
import { loadSecretWords } from './private.ts';

const scenes = await build(await loadSecretWords());
console.log(`프로젝트 ${scenes.length}개로 dist/를 만들었습니다.`);
