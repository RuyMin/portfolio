import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ERAS = {
  lab: { name: '내 작업실', short: '작업실' },
  seoul: { name: '서울', short: '서울' },
  japan: { name: '일본', short: '일본' },
} as const;
export const COLORS = ['sky', 'yellow', 'pink', 'mint', 'coral', 'green'] as const;
export const DEMOS = ['save', 'call'] as const;

export type Era = keyof typeof ERAS;
export type Color = (typeof COLORS)[number];

/** 직접 쓴 프로젝트. projects/<이름>/story.ts 에 하나씩 둔다. */
export type Story = {
  era: Era;
  color: Color;
  title: string;
  summary: string;
  /** 2020-12 처럼 쓴다. */
  start: string;
  end?: string;
  /** GitHub 저장소 이름. 적으면 코드 링크가 나온다. */
  repo?: string;
  demo?: (typeof DEMOS)[number];
  /** "더 보기"의 [제목, 글]. */
  more?: [string, string][];
};
export type NamedStory = Story & { id: string; art: string };

export const TITLE_MAX = 40;
export const SUMMARY_MAX = 120;
const MORE_MAX = 4;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const isText = (value: unknown, max = Infinity) =>
  typeof value === 'string' && value.trim() !== '' && value.length <= max;

/** 잘못된 곳을 모두 찾아 사람이 읽을 수 있는 말로 돌려준다. */
export function findMistakes(story: Partial<Story>): string[] {
  const { era, color, title, summary, start, end, repo, demo, more } = story;
  const rules: [boolean, string][] = [
    [era !== undefined && Object.hasOwn(ERAS, era), `era는 ${Object.keys(ERAS).join(', ')} 중 하나`],
    [COLORS.includes(color!), `color는 ${COLORS.join(', ')} 중 하나`],
    [isText(title, TITLE_MAX), `title은 1~${TITLE_MAX}자`],
    [isText(summary, SUMMARY_MAX), `summary는 1~${SUMMARY_MAX}자`],
    [MONTH.test(start ?? ''), 'start는 2020-12 같은 연월'],
    [end === undefined || (MONTH.test(end) && end >= (start ?? '')), 'end는 start와 같거나 늦은 연월'],
    [repo === undefined || /^[\w.-]+$/.test(repo), 'repo는 저장소 이름만'],
    [demo === undefined || DEMOS.includes(demo), `demo는 ${DEMOS.join(', ')} 중 하나`],
    [
      more === undefined ||
        (Array.isArray(more) && more.length <= MORE_MAX && more.every((row) => row.length === 2 && row.every((t) => isText(t)))),
      `more는 [제목, 글] ${MORE_MAX}개까지`,
    ],
  ];
  return rules.filter(([ok]) => !ok).map(([, message]) => message);
}

export async function loadStories(dir: string): Promise<NamedStory[]> {
  const folders = (await readdir(dir, { withFileTypes: true })).filter((entry) => entry.isDirectory());
  return Promise.all(
    folders.map(async ({ name: id }) => {
      const story: Story = (await import(pathToFileURL(join(dir, id, 'story.ts')).href)).default ?? {};
      const mistakes = findMistakes(story);
      if (mistakes.length) throw new Error(`projects/${id}/story.ts를 고쳐 주세요: ${mistakes.join(' / ')}`);
      return { ...story, id, art: await readFile(join(dir, id, 'art.svg'), 'utf8') };
    }),
  );
}
