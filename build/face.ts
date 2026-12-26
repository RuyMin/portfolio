import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { html, raw, type Html } from './html.ts';
import { BASE } from './paths.ts';
import { isCleanJpg, isJpg } from './photo.ts';

const MAX_BYTES = 1_000_000;

/** 휴대폰 사진에는 찍은 곳의 위치가 들어 있을 수 있어, 사진만 든 JPG만 받는다. */
export function checkPhoto(photo: Buffer) {
  if (!isJpg(photo)) throw new Error('profile/의 사진이 JPG가 아닙니다.');
  if (photo.length > MAX_BYTES) throw new Error('profile/의 사진이 1MB를 넘습니다. 줄여 주세요.');
  if (!isCleanJpg(photo)) throw new Error('profile/의 사진에 촬영 정보(위치 등)가 들어 있거나 파일이 깨졌습니다. 정보를 지운 사진으로 바꿔 주세요.');
}

/** profile/photo.jpg가 있으면 사진, 없으면 캐릭터. */
export async function loadFace(dir: string, name: string): Promise<{ view: Html; photo?: Buffer }> {
  const file = (await readdir(dir)).find((entry) => /^photo\.jpe?g$/i.test(entry));
  if (!file) return { view: raw(await readFile(join(dir, 'face.svg'), 'utf8')) };
  const photo = await readFile(join(dir, file));
  checkPhoto(photo);
  return { view: html`<img src="${BASE}photo.jpg" alt="${name}" width="76" height="76">`, photo };
}
