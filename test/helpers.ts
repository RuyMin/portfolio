import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../build/paths.ts';
import type { Repo } from '../build/github.ts';
import type { NamedStory } from '../build/story.ts';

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

export const story = (id: string, more: Partial<NamedStory> = {}): NamedStory => ({
  id,
  era: 'lab',
  color: 'sky',
  title: id,
  summary: '소개',
  start: '2026-01',
  art: '<svg></svg>',
  ...more,
});

export async function tempFolder() {
  const dir = await mkdtemp(join(tmpdir(), 'portfolio-'));
  return { dir, remove: () => rm(dir, { recursive: true, force: true }) };
}

export async function savedFile(dir: string, repos: Repo[]) {
  const path = join(dir, 'github.json');
  await writeFile(path, JSON.stringify({ checked: '2026-12-26', repos }));
  return path;
}

/** 화면 시험에 쓰는 프로젝트 8개. 새 프로젝트를 더해도 시험은 그대로다. */
export async function eightProjects(dir: string) {
  const names = ['project-board', 'stock-signal', 'insurance', 'logistics-erp', 'spam-call', 'parts-design', 'car-rental', 'parts-warehouse'];
  const projects = join(dir, 'projects');
  await Promise.all(names.map((name) => cp(join(ROOT, 'projects', name), join(projects, name), { recursive: true })));
  return projects;
}
