import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './paths.ts';

/** 막지 않고, 올리기 전에 사람에게 한 번 보여주는 것. 모든 모양을 찾지는 않는다. */
const PERSONAL: [kind: string, pattern: RegExp][] = [
  ['전화번호', /(?<!\d)(?:\+?8[12][-. ]?)?\(?0?(?:1\d|[2-9]\d{0,2})\)?[-. ]\d{3,4}[-. ]\d{4}(?!\d)|(?<!\w)01\d{8,9}(?!\w)/g],
  ['메일', /(?<![\w.+-])(?!noreply@)[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+(\.[\w-]+)*\.[a-z]{2,}/gi],
  ['주소', /[가-힣]+(?:로|길)\s?\d+|[가-힣]+\d*[동읍면리]\s?\d+|\d+\s?[동호]\s?\d+\s?호/g],
  ['돈', /\d[\d,.]*\s*[십백천]?\s*(?:[만억]\s*원?|원)|연[봉]|월[급]|급[여]|시[급]/g],
  ['그만둔 이유', /퇴[사직]|사[직]|이[직]/g],
  ['나이나 태어난 해', /(?:19|20)?\d{2}[년.-]\s*(?:\d{1,2}[월.-]\s*\d{1,2}일?\s*)?(?:생|출생)|(?<!\d)\d{2}\s*[세살](?![대기트션])|생년월[일]|생[일]/g],
];

/** 겉모습만 다른 글자(풀어 쓴 한글, 보이지 않는 글자)를 하나로 맞춘다. */
const plainOf = (text: string) => text.normalize('NFKC').replace(/\p{Cf}/gu, '');

/** 가리기로 한 이름이 있는지 본다. 세 글자부터는 띄어 쓰거나 줄을 바꿔 쓴 것도 찾는다. */
export function hasSecretWord(text: string, words: string[]): boolean {
  const lower = plainOf(text).toLowerCase();
  return words.some((word) => {
    if (lower.includes(word)) return true;
    const letters = word.match(/[\p{L}\p{N}]/gu) ?? [];
    return letters.length > 2 && new RegExp(`(?<![a-z])${letters.join(String.raw`[\s._-]{0,3}`)}(?![a-z])`).test(lower);
  });
}

/** 개인정보처럼 보이는 것을 앞뒤 글과 함께 돌려준다. 내 PC의 화면에만 보여준다. */
export function findPersonal(text: string): string[] {
  const plain = plainOf(text);
  return PERSONAL.flatMap(([kind, pattern]) =>
    [...plain.matchAll(pattern)].map(({ 0: found, index }) => {
      const around = plain.slice(Math.max(0, index - 12), index + found.length + 12);
      return `${kind} "${around.replace(/\s+/g, ' ').trim()}"`;
    }),
  );
}

/**
 * 가릴 이름 목록. 내 PC에서는 studio/의 파일, GitHub에서는 비밀 칸(PRIVATE_WORDS)에서 읽는다.
 * 목록이 없으면 검사하지 못하므로 멈춘다.
 */
export async function loadSecretWords(file = join(ROOT, 'studio', 'private-words.txt')): Promise<string[]> {
  const text = process.env.PRIVATE_WORDS || (await readFile(file, 'utf8').catch(() => ''));
  const words = text
    .split('\n')
    .map((line) => plainOf(line).trim().toLowerCase())
    .filter((line) => line && !line.startsWith('#'));
  if (!words.length) throw new Error('가릴 이름 목록이 없어 검사할 수 없습니다. studio/private-words.txt나 GitHub의 비밀 칸 PRIVATE_WORDS를 채워 주세요.');
  return words;
}
