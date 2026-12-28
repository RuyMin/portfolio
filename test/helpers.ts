import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Made } from '../build/content.ts';
import type { Repo } from '../build/github.ts';

export const repo = (name: string, more: Partial<Repo> = {}): Repo => ({ name, summary: '소개', pushed: '2026-12-20', shown: '2026-12-20', ...more });

/** 가릴 이름을 지어낸 것으로 시험한다. */
export const WORDS = ['secretcorp', '비밀회사'];

/** 가장 작은 JPG 모양. 사이에 다른 칸을 끼울 수 있다. */
export function jpg(marker?: number, note = '') {
  const size = Buffer.alloc(2);
  size.writeUInt16BE(note.length + 2);
  const extra = marker ? [Buffer.from([0xff, marker]), size, Buffer.from(note, 'latin1')] : [];
  return Buffer.concat([Buffer.from([0xff, 0xd8]), ...extra, Buffer.from([0xff, 0xda, 0, 2, 1, 0xff, 0, 2, 0xff, 0xd9])]);
}

export async function tempFolder() {
  const dir = await mkdtemp(join(tmpdir(), 'portfolio-'));
  return { dir, remove: () => rm(dir, { recursive: true, force: true }) };
}

export async function savedFile(dir: string, repos: Repo[]) {
  const path = join(dir, 'github.json');
  await writeFile(path, JSON.stringify({ checked: '2026-12-26', repos }));
  return path;
}

/** 시험용으로 지은 것. 실제 내용(content/)을 바꾸거나 빼도 시험은 그대로다. */
export const sample: Made = {
  repo: 'sample',
  title: '시험용',
  summary: '소개',
  screen: { wide: 'wide.png', narrow: 'narrow.png', alt: '화면' },
  features: [{ title: '하는 일', text: '설명', image: 'part.png' }],
  notes: [['맡은 일', '설명']],
};
const DOT = Buffer.from(['iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAA', 'C0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='].join(''), 'base64');

export async function sampleImages(dir: string) {
  const images = join(dir, 'images');
  await mkdir(images, { recursive: true });
  await Promise.all(['wide.png', 'narrow.png', 'part.png', 'unused.png'].map((name) => writeFile(join(images, name), DOT)));
  return images;
}
