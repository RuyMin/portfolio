import { readFile } from 'node:fs/promises';
import { made } from '../content/made.ts';
import { hasSecretWord } from './private.ts';

type Found = { name: string; summary: string; /** 마지막 작업일. 2026-12-26 */ pushed: string };
export type Repo = Found & { /** 포트폴리오에 처음 나온 날 */ shown: string };
type Saved = { /** 마지막으로 적어 둔 날 */ checked: string; repos: Repo[] };

/** 저장소에 이 표시(topic)를 붙이면 포트폴리오에 나온다. 크게 소개한 것은 공개만 하면 된다. */
const TAG = 'portfolio';
/** GitHub은 60일 동안 활동이 없으면 예약 실행을 끈다. 그 전에 한 번 저장한다. */
const KEEP_ALIVE_DAYS = 45;
const PAGE_SIZE = 100;
export const SUMMARY_MAX = 120;
const WAIT_MS = 10_000;
const DAY_MS = 86_400_000;

const koreanDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
export const koreanDay = (time: string | number) => koreanDate.format(new Date(time));

function shorten(text: string) {
  const letters = [...text];
  return letters.length > SUMMARY_MAX ? `${letters.slice(0, SUMMARY_MAX - 1).join('')}…` : text;
}

/** GitHub의 답에서 쓸 것만 고른다. 모양이 이상한 항목은 건너뛴다. */
export function pickRepos(answer: unknown[], introduced = made.map(({ repo }) => repo)): Found[] {
  const known = new Set(introduced.map((name) => name.toLowerCase()));
  return answer.flatMap((item) => {
    const { name, description, pushed_at: pushedAt, topics, fork, private: hidden } = (item ?? {}) as Record<string, unknown>;
    const tagged = Array.isArray(topics) && topics.some((topic) => String(topic).toLowerCase() === TAG);
    if (fork || hidden || typeof name !== 'string' || typeof pushedAt !== 'string') return [];
    if (!tagged && !known.has(name.toLowerCase())) return [];
    if (!/^[\w.-]+$/.test(name) || Number.isNaN(Date.parse(pushedAt))) return [];
    return [{ name, summary: typeof description === 'string' ? shorten(description.trim()) : '', pushed: koreanDay(pushedAt) }];
  });
}

export async function fetchRepos(owner: string, get: typeof fetch = fetch): Promise<Found[]> {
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

/** 가릴 이름이 든 저장소는 적지도 보여주지도 않는다. */
export const withoutSecret = (found: Found[], words: string[]) =>
  found.filter(({ name, summary }) => !hasSecretWord(`${name}\n${summary}`, words));

/** 새로 적어 둘 내용. 적을 필요가 없으면 undefined. */
export function nextSaved(saved: Saved, found: Found[], today: string): Saved | undefined {
  const repos = found.map((repo) => ({ ...repo, shown: saved.repos.find(({ name }) => name === repo.name)?.shown ?? today }));
  const changed = JSON.stringify(saved.repos) !== JSON.stringify(repos);
  const old = Date.parse(today) - Date.parse(saved.checked) >= KEEP_ALIVE_DAYS * DAY_MS;
  return changed || old ? { checked: today, repos } : undefined;
}

export const readSaved = async (path: string): Promise<Saved> => JSON.parse(await readFile(path, 'utf8'));
