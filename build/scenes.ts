import type { Repo } from './github.ts';
import { COLORS, ERAS, SUMMARY_MAX, type Color, type Era, type NamedStory } from './story.ts';

/** 화면에 나오는 프로젝트 하나. 직접 쓴 것과 GitHub에서 온 것이 같은 모양이다. */
export type Scene = {
  id: string;
  era: Era;
  color: Color;
  title: string;
  when: string;
  summary: string;
  art: string;
  /** GitHub에서 저절로 온 것. 낮게 보여준다. */
  auto: boolean;
  url?: string;
  demo?: NamedStory['demo'];
  more: [string, string][];
};
type Draft = Omit<Scene, 'color'> & { color?: Color; date: string };

const AUTO_COLORS: Color[] = ['mint', 'pink', 'yellow'];
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const repoUrl = (owner: string, name: string) => `https://github.com/${owner}/${name}`;

function years(start: string, end = start) {
  const [from, to] = [start.slice(0, 4), end.slice(0, 4)];
  return from === to ? from : `${from} ~ ${to}`;
}

function shorten(text: string) {
  const letters = [...text];
  return letters.length > SUMMARY_MAX ? `${letters.slice(0, SUMMARY_MAX - 1).join('')}…` : text;
}

/** 이웃한 프로젝트의 바탕색이 겹치지 않게 빈 색을 채운다. */
function paint(drafts: Draft[]): Scene[] {
  let turn = 0;
  let before: Color | undefined;
  return drafts.map(({ date: _, color, ...scene }, index) => {
    const after = drafts[index + 1]?.color;
    if (color && color === before) throw new Error(`"${scene.title}"의 바탕색이 바로 앞 프로젝트와 같습니다. color를 바꿔 주세요.`);
    if (!color) {
      const candidates = AUTO_COLORS.map((_, i) => AUTO_COLORS[(turn + i) % AUTO_COLORS.length]!);
      color = [...candidates, ...COLORS].find((c) => c !== before && c !== after)!;
      turn = AUTO_COLORS.indexOf(color) + 1;
    }
    before = color;
    return { ...scene, color };
  });
}

export function toScenes(stories: NamedStory[], repos: Repo[], shapes: string[], owner: string): Scene[] {
  const isAbout = (story: NamedStory, repo: Repo) => same(story.repo ?? story.id, repo.name);
  const written: Draft[] = stories.map((story) => {
    const repo = story.repo ?? repos.find((r) => isAbout(story, r))?.name;
    return {
      ...story,
      more: story.more ?? [],
      date: story.end ?? story.start,
      when: years(story.start, story.end),
      auto: false,
      url: repo && repoUrl(owner, repo),
    };
  });
  const automatic: Draft[] = repos
    .filter((repo) => !stories.some((story) => isAbout(story, repo)))
    .sort((a, b) => b.shown.localeCompare(a.shown) || b.pushed.localeCompare(a.pushed) || a.name.localeCompare(b.name))
    .map((repo, i) => ({
      id: `repo-${repo.name}`,
      era: 'lab',
      title: repo.name,
      summary: shorten(repo.summary),
      art: shapes[i % shapes.length]!,
      more: [],
      // 예전에 만든 것도 처음 나온 날에는 맨 위에 온다.
      date: `${repo.shown} ${repo.pushed}`,
      when: `마지막 작업 ${repo.pushed.replaceAll('-', '.')}`,
      auto: true,
      url: repoUrl(owner, repo.name),
    }));

  const eraOrder = Object.keys(ERAS);
  return paint(
    [...written, ...automatic].sort(
      (a, b) => eraOrder.indexOf(a.era) - eraOrder.indexOf(b.era) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
    ),
  );
}
