import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isCleanJpg, isJpg } from './photo.ts';
import { findPersonal, hasSecretWord } from './private.ts';

type Look = { blocked?: string; /** 막지 않고 사람에게 보여줄 것 */ toSee: string[] };

const UNREADABLE: Look = { toSee: ['글로 읽을 수 없는 파일'] };
const strictUtf8 = new TextDecoder('utf-8', { fatal: true });

function lookAtText(text: string, words: string[]): Look {
  return { blocked: hasSecretWord(text, words) ? '가리기로 한 이름' : undefined, toSee: findPersonal(text) };
}

function look(content: Buffer, words: string[]): Look {
  if (isJpg(content)) return { blocked: isCleanJpg(content) ? undefined : '사진 속 촬영 정보(위치 등)', toSee: [] };
  if (content.includes(0)) return UNREADABLE;
  try {
    const text = strictUtf8.decode(content);
    const found = lookAtText(text, words);
    // 글 안에 다른 파일이 통째로 들어 있으면 그 안은 볼 수 없다.
    return /;base[6]4,/i.test(text) ? { ...found, toSee: [...found.toSee, ...UNREADABLE.toSee] } : found;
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
  const toSee = new Map<string, string>();
  const add = (where: string, found: Look) => {
    if (found.blocked) blocked.add(`${where}: ${found.blocked}`);
    // 같은 글이 여러 기록에 있어도 한 번만 보여준다.
    for (const one of found.toSee) {
      const key = one === UNREADABLE.toSee[0] ? where : one;
      if (!toSee.has(key)) toSee.set(key, `${where}: ${one}`);
    }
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
  add('파일, 가지, 표시의 이름', lookAtText(names, words));
  return { count: files.length, blocked: [...blocked], toSee: [...toSee.values()] };
}
