import type { Repo } from './github.ts';

export type Made = {
  /** GitHub 저장소 이름. 공개하고 portfolio 표시를 붙이면 코드 링크가 저절로 생긴다. */
  repo: string;
  title: string;
  summary: string;
  /** 넓은 화면용과 휴대폰용 그림 */
  screen: { wide: string; narrow: string; alt: string };
  features: { title: string; text: string; image: string }[];
  /** [제목, 글] */
  notes: [string, string][];
};
/** 연월은 2020-12 처럼 쓴다. */
export type Job = { start: string; end: string; title: string; summary: string };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** 최근에 끝난 것부터. 연월을 잘못 쓰면 어느 것인지 말하고 멈춘다. */
export function sortJobs(jobs: Job[]): Job[] {
  const wrong = jobs.filter(({ start, end }) => !MONTH.test(start) || !MONTH.test(end) || end < start);
  if (wrong.length) throw new Error(`content/career.ts의 연월을 고쳐 주세요: ${wrong.map(({ title }) => title).join(', ')}`);
  return jobs.toSorted((a, b) => b.end.localeCompare(a.end) || b.start.localeCompare(a.start));
}

export const isPublic = (one: Made, repos: Repo[]) => repos.some(({ name }) => same(name, one.repo));

/** 크게 소개하지 않은 GitHub 프로젝트. 막 공개한 것부터. */
export const othersOf = (made: Made[], repos: Repo[]) =>
  repos
    .filter(({ name }) => !made.some(({ repo }) => same(repo, name)))
    .sort((a, b) => b.shown.localeCompare(a.shown) || b.pushed.localeCompare(a.pushed) || a.name.localeCompare(b.name));
