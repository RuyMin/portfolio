import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isCleanJpg, isJpg } from './photo.ts';
import { findPrivate } from './private.ts';

/** 글이면 개인정보를 찾고, 사진이면 촬영 정보를 찾는다. 읽을 수 없는 것은 통과시키지 않는다. */
function look(content: Buffer, words: string[]): string[] {
  if (isJpg(content)) return isCleanJpg(content) ? [] : ['사진 속 촬영 정보'];
  if (content.includes(0)) return ['안을 확인할 수 없는 파일'];
  return findPrivate(content.toString('utf8'), words);
}

/** git cat-file --batch 의 답: "번호 종류 크기\n내용\n" 이 이어진다. */
function* readObjects(answer: Buffer) {
  for (let at = 0; at < answer.length; ) {
    const lineEnd = answer.indexOf('\n', at);
    const [id = '', type = '', size = ''] = answer.toString('utf8', at, lineEnd).split(' ');
    const end = lineEnd + 1 + Number(size);
    yield { id, type, content: answer.subarray(lineEnd + 1, end) };
    at = end + 1;
  }
}

/** 공개 저장소에 올라갈 모든 파일과, 지운 것까지 포함한 저장 기록을 검사한다. */
export function inspect(root: string, words: string[]) {
  const git = (args: string[], input = '') => execFileSync('git', args, { cwd: root, input, maxBuffer: 1e9 });
  const list = (...args: string[]) => git(args).toString('utf8').split('\0').filter(Boolean);

  const deleted = new Set(list('ls-files', '-dz'));
  const files = list('ls-files', '-coz', '--exclude-standard').filter((file) => !deleted.has(file));
  const problems = files.flatMap((file) => look(readFileSync(join(root, file)), words).map((kind) => `${file}: ${kind}`));

  const objects = new Map(
    git(['rev-list', '--objects', '--all']).toString('utf8').split('\n').filter(Boolean).map((line) => [line.slice(0, 40), line.slice(41)]),
  );
  for (const { id, type, content } of readObjects(git(['cat-file', '--batch'], [...objects.keys()].join('\n')))) {
    if (type === 'tree') continue;
    const where = objects.get(id) || `저장 설명 ${id.slice(0, 7)}`;
    problems.push(...look(content, words).map((kind) => `지난 기록의 ${where}: ${kind}`));
  }

  const names = [
    ...files,
    ...list('log', '--all', '-m', '--name-only', '--format=', '-z'),
    ...git(['for-each-ref', '--format=%(refname)']).toString('utf8').split('\n'),
  ].join('\n');
  problems.push(...findPrivate(names, words).map((kind) => `파일, 가지, 표시의 이름: ${kind}`));
  return { count: files.length, problems };
}
