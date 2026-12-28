import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { career } from '../content/career.ts';
import { made } from '../content/made.ts';
import { writeFont } from './font.ts';
import { readSaved } from './github.ts';
import { lostPage, mainPage } from './page.ts';
import { BASE, DIST, ROOT, SAVED } from './paths.ts';
import { hasSecretWord } from './private.ts';

type Places = { made?: typeof made; career?: typeof career; images?: string; saved?: string; dist?: string };

/** 파일 주소 뒤에 내용에서 뽑은 표시를 붙인다. 파일이 바뀌면 브라우저가 옛것을 쓰지 않고 새로 받는다. */
async function stamp(page: string, dir: string) {
  const files = new Set([...page.matchAll(new RegExp(`"${BASE}([^"]+\\.(?:css|png|svg))"`, 'g'))].map(([, file]) => file!));
  for (const file of files) {
    const mark = createHash('sha256').update(await readFile(join(dir, file))).digest('hex').slice(0, 8);
    page = page.replaceAll(`"${BASE}${file}"`, `"${BASE}${file}?${mark}"`);
  }
  return page;
}

/** 옆 폴더에 다 만든 뒤 바꿔 놓는다. 중간에 틀리면 앞에 만든 것이 그대로 남는다. */
export async function build(words: string[], places: Places = {}) {
  const dist = places.dist ?? DIST;
  const { repos } = await readSaved(places.saved ?? SAVED);
  const works = places.made ?? made;
  const jobs = places.career ?? career;
  const pages = { 'index.html': mainPage(works, jobs, repos), '404.html': lostPage() };
  const text = Object.values(pages).join('');
  if (hasSecretWord(`${text}\n${JSON.stringify([works, jobs, repos])}`, words)) throw new Error('화면에 가리기로 한 이름이 있습니다.');

  const next = `${dist}.next`;
  await rm(next, { recursive: true, force: true });
  await mkdir(join(next, 'images'), { recursive: true });
  const images = new Set(works.flatMap(({ screen, features }) => [screen.wide, screen.narrow, ...features.map(({ image }) => image)]));
  await Promise.all([
    ...[...images].map((file) => copyFile(join(places.images ?? join(ROOT, 'content', 'images'), file), join(next, 'images', file))),
    cp(join(ROOT, 'site'), next, { recursive: true }),
    writeFont(text, join(next, 'font')),
  ]);
  await Promise.all(Object.entries(pages).map(async ([file, page]) => writeFile(join(next, file), await stamp(page, next))));
  await rm(dist, { recursive: true, force: true });
  await rename(next, dist);
}
