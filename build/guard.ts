// 공개 저장소에 올라갈 모든 파일과 저장 기록에서 개인정보를 찾는다. 올리기 전에 내 PC에서 돌린다.
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './paths.ts';
import { findPrivate, readSecretWords } from './private.ts';

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 });

const words = await readSecretWords();
if (!words.length) throw new Error('studio/private-words.txt가 없어 가릴 이름을 검사할 수 없습니다.');

const files = git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(Boolean);
const targets: [string, string][] = await Promise.all(
  files.map(async (file): Promise<[string, string]> => [file, `${file}\n${await readFile(join(ROOT, file), 'utf8').catch(() => '')}`]),
);
// 지난 저장의 내용, 쓴 사람, 메일까지 본다.
targets.push(['저장 기록', git('log', '--all', '-p', '--format=%an %ae %cn %ce %B')]);

const problems = targets.flatMap(([where, text]) => findPrivate(text, words).map((kind) => `${where}: ${kind}`));
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`파일 ${files.length}개와 저장 기록에 개인정보 없음`);
}
