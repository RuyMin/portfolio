import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './paths.ts';

// 낱말에 []를 넣은 것은 이 파일이 자기 검사에 걸리지 않게 하기 위해서다.
const PATTERNS: [string, RegExp][] = [
  ['전화번호', /01[016-9][-. ]?\d{3,4}[-. ]?\d{4}/],
  ['메일 주소', /(?<![\w.+-])(?!noreply@)[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+(\.[\w-]+)*\.[a-z]{2,}/i],
  ['집 주소', /[가-힣]+(로|길)\s?\d+(번?길)/],
  ['금액', /\d[\d,]*\s?만\s?원/],
  ['받는 돈', /연[봉]/],
  ['그만둔 이유', /퇴[사]/],
  ['나이나 태어난 해', /(19|20)\d{2}년\s?생|\d{2}세/],
];

/** 공개하면 안 되는 이름 목록. 내 PC에만 있고 공개 저장소에는 없다. */
export async function readSecretWords(path = join(ROOT, 'studio', 'private-words.txt')): Promise<string[]> {
  const text = await readFile(path, 'utf8').catch(() => '');
  return text.split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
}

/** 공개하면 안 되는 것을 찾는다. 찾은 글은 돌려주지 않고 종류만 말한다. */
export function findPrivate(text: string, words: string[] = []): string[] {
  const found = PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([kind]) => kind);
  const lower = text.toLowerCase();
  return words.some((word) => lower.includes(word.toLowerCase())) ? [...found, '가리기로 한 이름'] : found;
}
