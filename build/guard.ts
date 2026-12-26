// 공개 저장소에 올리기 전에 내 PC에서 돌린다.
import { inspect } from './inspect.ts';
import { ROOT } from './paths.ts';
import { loadSecretWords } from './private.ts';

const { count, problems } = inspect(ROOT, await loadSecretWords());
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`파일 ${count}개와 저장 기록에 개인정보 없음`);
}
