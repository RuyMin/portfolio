import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './paths.ts';

// 낱말에 []를 넣은 것은 이 파일이 자기 검사에 걸리지 않게 하기 위해서다.
const GAP = String.raw`[-.\s–()]{0,3}`;
const COUNTERS = '개|명|번|건|년|월|일|시|분|초|배|줄|칸|쪽|장|자|곳|가지|단계|시간|주|회|px|%';
const PATTERNS: [string, RegExp][] = [
  ['전화번호', new RegExp(String.raw`(?<![\w.])(?:\+?82${GAP}0?|\(?0)(?:1[016-9]|2|[3-6][1-5]|70)${GAP}\d{3,4}${GAP}\d{4}(?!\w)`)],
  ['메일 주소', /(?<![\w.+-])(?!noreply@)[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+(\.[\w-]+)*\.[a-z]{2,}/i],
  // "앞으로 3개"처럼 주소가 아닌 말은 뺀다.
  ['집 주소', new RegExp(String.raw`[가-힣]+(?<!으|바|새|서|따|별|그대)(?:로|길)\s?\d+(?:번?길|-\d+)?(?!\d|\s?(?:${COUNTERS}))|[가-힣]+(?:로|길)\s?\d+번?길|[동읍면리]\s?\d+(?:-\d+)?\s?번[지]`)],
  ['금액', /\d[\d,.]*\s*[십백천]?\s*[만억]\s*원/],
  ['받는 돈', /연[봉]/],
  ['그만둔 이유', /퇴[사직]/],
  ['나이나 태어난 해', /(?<!\d)(?:(?:19|20)?\d{2}\s*년\s*생|\d{2}\s*세(?![대기트션]))|생년월[일]|생[일]\s*:/],
];

/** 띄어 쓰거나 줄을 바꿔 쓴 이름도 찾는다. */
function mentions(text: string, word: string) {
  if (text.includes(word)) return true;
  const letters = word.match(/[\p{L}\p{N}]/gu) ?? [];
  const spread = letters.join(String.raw`[\s\u200b._-]{0,3}`);
  return letters.length > 1 && new RegExp(`(?<![a-z])${spread}(?![a-z])`).test(text);
}

/** 공개하면 안 되는 것을 찾는다. 찾은 글은 돌려주지 않고 종류만 말한다. */
export function findPrivate(text: string, words: string[]): string[] {
  const plain = text.normalize('NFC');
  const lower = plain.toLowerCase();
  const found = PATTERNS.filter(([, pattern]) => pattern.test(plain)).map(([kind]) => kind);
  return words.some((word) => mentions(lower, word)) ? [...found, '가리기로 한 이름'] : found;
}

/**
 * 가릴 이름 목록. 내 PC에서는 studio/의 파일, GitHub에서는 비밀 칸(PRIVATE_WORDS)에서 읽는다.
 * 목록이 없으면 검사하지 못하므로 멈춘다.
 */
export async function loadSecretWords(): Promise<string[]> {
  const text = process.env.PRIVATE_WORDS || (await readFile(join(ROOT, 'studio', 'private-words.txt'), 'utf8').catch(() => ''));
  const words = text
    .split('\n')
    .map((line) => line.trim().normalize('NFC').toLowerCase())
    .filter((line) => line && !line.startsWith('#'));
  if (!words.length) throw new Error('가릴 이름 목록이 없어 검사할 수 없습니다. studio/private-words.txt나 GitHub의 비밀 칸 PRIVATE_WORDS를 채워 주세요.');
  return words;
}
