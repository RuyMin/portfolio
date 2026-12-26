import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { html, raw, type Html } from './html.ts';
import { BASE } from './paths.ts';

const MAX_BYTES = 1_000_000;
const JPG_START = Buffer.from([0xff, 0xd8]);

/** 사진을 올려도 되는지 본다. 휴대폰 사진에는 찍은 곳의 위치가 들어 있을 수 있다. */
export function checkPhoto(photo: Buffer) {
  if (!photo.subarray(0, 2).equals(JPG_START)) throw new Error('profile/photo.jpg가 JPG 사진이 아닙니다.');
  if (photo.length > MAX_BYTES) throw new Error('profile/photo.jpg가 1MB를 넘습니다. 줄여 주세요.');
  if (photo.includes('Exif\0\0') || photo.includes('http://ns.adobe.com/xap/')) {
    throw new Error('profile/photo.jpg에 촬영 정보(위치 등)가 들어 있습니다. 지운 사진으로 바꿔 주세요.');
  }
}

/** profile/photo.jpg가 있으면 사진, 없으면 캐릭터. */
export async function loadFace(dir: string, name: string): Promise<{ view: Html; photo?: string }> {
  const photo = join(dir, 'photo.jpg');
  const exists = await access(photo).then(() => true, () => false);
  if (!exists) return { view: raw(await readFile(join(dir, 'face.svg'), 'utf8')) };
  checkPhoto(await readFile(photo));
  return { view: html`<img src="${BASE}photo.jpg" alt="${name}" width="76" height="76">`, photo };
}
