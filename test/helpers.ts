import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Repo } from '../build/github.ts';
import type { NamedStory } from '../build/story.ts';

export const repo = (name: string, more: Partial<Repo> = {}): Repo => ({ name, summary: '소개', pushed: '2026-12-20', ...more });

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
