// 공개 저장소에 올리기 전에 내 PC에서 돌린다.
import { inspect } from './inspect.ts';
import { ROOT } from './paths.ts';
import { loadSecretWords } from './private.ts';

const { count, blocked, doubtful } = inspect(ROOT, await loadSecretWords());
if (doubtful.length) console.log(`올려도 되는지 사람이 볼 것 ${doubtful.length}개:\n  ${doubtful.join('\n  ')}\n`);
if (blocked.length) {
  console.error(`올리면 안 되는 것 ${blocked.length}개:\n  ${blocked.join('\n  ')}`);
  process.exitCode = 1;
} else {
  console.log(`파일 ${count}개와 저장 기록에 올리면 안 되는 것 없음(이름, 전화번호, 메일, 사진 위치)`);
}
