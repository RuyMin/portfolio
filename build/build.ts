import { copyFile, cp, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { career } from '../content/career.ts';
import { made } from '../content/made.ts';
import { writeFont } from './font.ts';
import { readSaved } from './github.ts';
import { lostPage, mainPage } from './page.ts';
import { DIST, ROOT, SAVED } from './paths.ts';
import { hasSecretWord } from './private.ts';

type Places = { made?: typeof made; career?: typeof career; images?: string; saved?: string; dist?: string };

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
    ...Object.entries(pages).map(([file, page]) => writeFile(join(next, file), page)),
    ...[...images].map((file) => copyFile(join(places.images ?? join(ROOT, 'content', 'images'), file), join(next, 'images', file))),
    cp(join(ROOT, 'site'), next, { recursive: true }),
    writeFont(text, join(next, 'font')),
  ]);
  await rm(dist, { recursive: true, force: true });
  await rename(next, dist);
}
