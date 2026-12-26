import { copyFile, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { profile } from '../profile/profile.ts';
import { loadFace } from './face.ts';
import { writeFont } from './font.ts';
import { readSaved } from './github.ts';
import { lostPage, mainPage } from './page.ts';
import { DIST, OWNER, ROOT, SAVED } from './paths.ts';
import { findPrivate } from './private.ts';
import { toScenes } from './scenes.ts';
import { loadStories } from './story.ts';

type Places = { projects?: string; profile?: string; saved?: string; dist?: string };

/** 옆 폴더에 다 만든 뒤 바꿔 놓는다. 중간에 틀리면 앞에 만든 것이 그대로 남는다. */
export async function build(words: string[], places: Places = {}) {
  const site = join(ROOT, 'site');
  const dist = places.dist ?? DIST;
  const shapeFiles = (await readdir(join(site, 'shapes'))).sort();
  const [stories, saved, face, hero, lost, shapes] = await Promise.all([
    loadStories(places.projects ?? join(ROOT, 'projects')),
    readSaved(places.saved ?? SAVED),
    loadFace(places.profile ?? join(ROOT, 'profile'), profile.name),
    readFile(join(site, 'hero.svg'), 'utf8'),
    readFile(join(ROOT, 'projects', 'car-rental', 'art.svg'), 'utf8'),
    Promise.all(shapeFiles.map((file) => readFile(join(site, 'shapes', file), 'utf8'))),
  ]);

  const scenes = toScenes(stories, saved.repos, shapes, OWNER);
  const pages = { 'index.html': mainPage(profile, face.view, hero, scenes), '404.html': lostPage(profile, lost) };
  const text = Object.values(pages).join('');
  const secrets = findPrivate(`${text}\n${JSON.stringify(scenes)}`, words);
  if (secrets.length) throw new Error(`화면에 공개하면 안 되는 것이 있습니다: ${secrets.join(', ')}`);

  const next = `${dist}.next`;
  await rm(next, { recursive: true, force: true });
  await mkdir(next, { recursive: true });
  await Promise.all([
    ...Object.entries(pages).map(([file, page]) => writeFile(join(next, file), page)),
    ...['style.css', 'page.js', 'icon.svg'].map((file) => copyFile(join(site, file), join(next, file))),
    face.photo && writeFile(join(next, 'photo.jpg'), face.photo),
    writeFont(text + (await readFile(join(site, 'page.js'), 'utf8')), join(next, 'font')),
  ]);
  await rm(dist, { recursive: true, force: true });
  await rename(next, dist);
  return scenes;
}
