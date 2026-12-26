import { readFile } from 'node:fs/promises';

export type Repo = { name: string; summary: string; /** 2026-12-26 */ pushed: string };
export type Saved = { /** 마지막으로 적어 둔 날 */ checked: string; repos: Repo[] };

/** 저장소에 이 표시(topic)를 붙이면 포트폴리오에 나온다. */
export const TAG = 'portfolio';
/** GitHub은 60일 동안 활동이 없으면 예약 실행을 끈다. 그 전에 한 번 저장한다. */
const KEEP_ALIVE_DAYS = 45;
const PAGE_SIZE = 100;
const WAIT_MS = 10_000;
const DAY_MS = 86_400_000;

/** GitHub의 답에서 쓸 것만 고른다. 모양이 이상한 항목은 건너뛴다. */
export function pickRepos(answer: unknown[]): Repo[] {
  return answer.flatMap((item) => {
    const { name, description, pushed_at: pushedAt, topics, fork, private: hidden } = (item ?? {}) as Record<string, unknown>;
    const tagged = Array.isArray(topics) && topics.includes(TAG);
    if (!tagged || fork || hidden || typeof name !== 'string' || typeof pushedAt !== 'string') return [];
    if (!/^[\w.-]+$/.test(name) || Number.isNaN(Date.parse(pushedAt))) return [];
    return [{ name, summary: typeof description === 'string' ? description.trim() : '', pushed: pushedAt.slice(0, 10) }];
  });
}

export async function fetchRepos(owner: string, get: typeof fetch = fetch): Promise<Repo[]> {
  const token = process.env.GITHUB_TOKEN;
  const all: unknown[] = [];
  for (let page = 1; ; page++) {
    const answer = await get(`https://api.github.com/users/${owner}/repos?per_page=${PAGE_SIZE}&page=${page}`, {
      headers: { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) },
      signal: AbortSignal.timeout(WAIT_MS),
    });
    if (!answer.ok) throw new Error(`GitHub이 ${answer.status}로 답함`);
    const items: unknown = await answer.json();
    if (!Array.isArray(items)) throw new Error('GitHub의 답이 목록이 아님');
    all.push(...items);
    if (items.length < PAGE_SIZE) return pickRepos(all);
  }
}

/** 새로 적어 둘 내용. 적을 필요가 없으면 undefined. */
export function nextSaved(saved: Saved, repos: Repo[], today: string): Saved | undefined {
  const changed = JSON.stringify(saved.repos) !== JSON.stringify(repos);
  const old = Date.parse(today) - Date.parse(saved.checked) >= KEEP_ALIVE_DAYS * DAY_MS;
  return changed || old ? { checked: today, repos } : undefined;
}

export const readSaved = async (path: string): Promise<Saved> => JSON.parse(await readFile(path, 'utf8'));
