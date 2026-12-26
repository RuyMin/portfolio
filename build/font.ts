import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './paths.ts';

const SOURCE = join(ROOT, 'node_modules', '@fontsource-variable', 'noto-sans-kr');

function covers(range: string, letters: Set<number>) {
  const spans = range.split(',').map((part) => {
    const [from = '', to = from] = part.trim().slice(2).split('-');
    return [parseInt(from, 16), parseInt(to, 16)] as const;
  });
  return [...letters].some((letter) => spans.some(([from, to]) => from <= letter && letter <= to));
}

/** 글꼴은 100여 조각으로 나뉘어 있다. 이 페이지의 글자가 든 조각만 옮긴다. */
export async function writeFont(text: string, dir: string) {
  const letters = new Set([...text].map((letter) => letter.codePointAt(0)!));
  const css = await readFile(join(SOURCE, 'index.css'), 'utf8');
  const faces = [...css.matchAll(/@font-face\s*\{[^}]*?url\(\.\/files\/([^)]+)\)[^}]*?unicode-range:\s*([^;]+);[^}]*\}/g)].filter(
    ([, , range]) => covers(range!, letters),
  );
  if (!faces.length) throw new Error('글꼴 조각을 찾지 못했습니다. 글꼴 부품의 모양이 바뀌었는지 보세요.');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'font.css'), faces.map(([face]) => face.replace('./files/', './')).join('\n'));
  await Promise.all(faces.map(([, file]) => copyFile(join(SOURCE, 'files', file!), join(dir, file!))));
}
