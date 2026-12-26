import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './paths.ts';

type Pattern = [kind: string, pattern: RegExp];

const GAP = String.raw`[-.\s()–]{0,3}`;
/** 모양이 뚜렷해서 자동으로 막는 것. */
const CERTAIN: Pattern[] = [
  ['전화번호', new RegExp(String.raw`(?<![\w.])\(?0(?:1[016-9]|2|[3-6][1-5]|50\d|[789]0)${GAP}\d{3,4}${GAP}\d{4}(?!\w)`)],
  ['전화번호', new RegExp(String.raw`(?<!\w)\+[1-9]\d{0,2}${GAP}\d(?:${GAP}\d){7,11}(?!\w)`)],
  ['주민등록번호', /(?<!\w)\d{6}\s?-\s?[1-8]\d{6}(?!\w)/],
  ['메일 주소', /(?<![\w.+-])(?!noreply@)[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+(\.[\w-]+)*\.[a-z]{2,}/i],
];
/** 괜찮은 글과 모양이 비슷해서(가로와 숫자를 붙인 말) 막지 않고 사람에게 보여주는 것. */
const DOUBTFUL: Pattern[] = [
  ['주소', /[가-힣]+(?:로|길)\s?\d+|[가-힣]+\d*[동읍면리]\s?\d+|\d+\s?[동호]\s?\d+\s?호/g],
  ['돈', /\d[\d,.]*\s*[십백천]?\s*[만억]?\s*원|(?:연[봉]|월[급]|급[여]|시[급])/g],
  ['그만둔 이유', /퇴[사직]/g],
  ['나이나 태어난 해', /(?<!\d)(?:(?:19|20)?\d{2}\s*년\s*(?:생|출생)|\d{2}\s*[세살](?![대기트션]))|생년월[일]|생[일]/g],
];

/** 겉모습만 다른 글자(전각 숫자, 풀어 쓴 한글, 보이지 않는 글자)를 하나로 맞춘다. */
const plainOf = (text: string) => text.normalize('NFKC').replace(/\p{Cf}/gu, '');

/** 띄어 쓰거나 줄을 바꿔 쓴 이름도 찾는다. */
function mentions(text: string, word: string) {
  if (text.includes(word)) return true;
  const letters = word.match(/[\p{L}\p{N}]/gu) ?? [];
  const spread = letters.join(String.raw`[\s._-]{0,3}`);
  return letters.length > 1 && new RegExp(`(?<![a-z])${spread}(?![a-z])`).test(text);
}

/** 공개하면 안 되는 것이 분명한 것을 찾는다. 찾은 글은 돌려주지 않고 종류만 말한다. */
export function findPrivate(text: string, words: string[]): string[] {
  const plain = plainOf(text);
  const lower = plain.toLowerCase();
  const found = new Set(CERTAIN.filter(([, pattern]) => pattern.test(plain)).map(([kind]) => kind));
  if (words.some((word) => mentions(lower, word))) found.add('가리기로 한 이름');
  return [...found];
}

/** 사람이 보고 정할 것을 앞뒤 글과 함께 돌려준다. 내 PC의 화면에만 보여준다. */
export function findDoubtful(text: string): string[] {
  const plain = plainOf(text);
  return DOUBTFUL.flatMap(([kind, pattern]) =>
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
export async function loadSecretWords(): Promise<string[]> {
  const text = process.env.PRIVATE_WORDS || (await readFile(join(ROOT, 'studio', 'private-words.txt'), 'utf8').catch(() => ''));
  const words = text
    .split('\n')
    .map((line) => plainOf(line).trim().toLowerCase())
    .filter((line) => line && !line.startsWith('#'));
  if (!words.length) throw new Error('가릴 이름 목록이 없어 검사할 수 없습니다. studio/private-words.txt나 GitHub의 비밀 칸 PRIVATE_WORDS를 채워 주세요.');
  return words;
}
