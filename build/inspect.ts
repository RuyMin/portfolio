import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isCleanJpg, isJpg } from './photo.ts';
import { findDoubtful, findPrivate } from './private.ts';

type Look = { /** 막을 것 */ blocked: string[]; /** 사람이 볼 것 */ doubtful: string[] };

const UNREADABLE: Look = { blocked: ['안을 확인할 수 없는 파일'], doubtful: [] };
const strictUtf8 = new TextDecoder('utf-8', { fatal: true });

/** 글이면 개인정보를, 사진이면 촬영 정보를 찾는다. 읽을 수 없는 것은 통과시키지 않는다. */
function look(content: Buffer, words: string[]): Look {
  if (isJpg(content)) return { blocked: isCleanJpg(content) ? [] : ['사진 속 촬영 정보'], doubtful: [] };
  if (content.includes(0)) return UNREADABLE;
  try {
    const text = strictUtf8.decode(content);
    // 글 안에 다른 파일이 통째로 들어 있으면 그 안은 볼 수 없다.
    if (/;base[6]4,/i.test(text)) return UNREADABLE;
    return { blocked: findPrivate(text, words), doubtful: findDoubtful(text) };
  } catch {
    return UNREADABLE;
  }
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
  const list = (separator: string, ...args: string[]) => git(args).toString('utf8').split(separator).filter(Boolean);
  const blocked = new Set<string>();
  const doubtful = new Map<string, string>();
  const add = (where: string, found: Look) => {
    for (const kind of found.blocked) blocked.add(`${where}: ${kind}`);
    for (const words of found.doubtful) if (!doubtful.has(words)) doubtful.set(words, `${where}: ${words}`);
  };

  const deleted = new Set(list('\0', 'ls-files', '-dz'));
  const files = list('\0', 'ls-files', '-coz', '--exclude-standard').filter((file) => !deleted.has(file));
  for (const file of files) add(file, look(readFileSync(join(root, file)), words));

  // 저장한 것과, 저장하려고 올려 둔 것. "번호 이름" 모양이다.
  const objects = new Map(
    [...list('\n', 'rev-list', '--objects', '--all'), ...list('\0', 'ls-files', '-z', '--format=%(objectname) %(path)')].map(
      (line) => [line.slice(0, 40), line.slice(41)],
    ),
  );
  for (const { id, type, content } of readObjects(git(['cat-file', '--batch'], [...objects.keys()].join('\n')))) {
    if (type !== 'tree') add(`지난 기록의 ${objects.get(id) || `저장 설명 ${id.slice(0, 7)}`}`, look(content, words));
  }

  const names = [
    ...files,
    ...list('\0', 'log', '--all', '-m', '--name-only', '--format=', '-z'),
    ...list('\n', 'for-each-ref', '--format=%(refname)'),
  ].join('\n');
  add('파일, 가지, 표시의 이름', { blocked: findPrivate(names, words), doubtful: findDoubtful(names) });
  return { count: files.length, blocked: [...blocked], doubtful: [...doubtful.values()] };
}
