// 공개 저장소에 올리기 전에 내 PC에서 돌린다.
import { inspect } from './inspect.ts';
import { ROOT } from './paths.ts';
import { loadSecretWords } from './private.ts';

const { count, blocked, toSee } = inspect(ROOT, await loadSecretWords());
if (toSee.length) console.log(`막지 않지만 올리기 전에 한 번 볼 것 ${toSee.length}개:\n  ${toSee.join('\n  ')}\n`);
if (blocked.length) {
  console.error(`올리면 안 되는 것 ${blocked.length}개:\n  ${blocked.join('\n  ')}`);
  process.exitCode = 1;
} else {
  console.log(`파일 ${count}개와 저장 기록에 가리기로 한 이름과 사진 위치 없음`);
}
