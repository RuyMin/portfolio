import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT } from '../../build/paths.ts';
import { toScenes } from '../../build/scenes.ts';
import { findMistakes, loadStories } from '../../build/story.ts';
import { repo, story } from '../helpers.ts';

const SHAPES = ['<svg>1</svg>', '<svg>2</svg>'];
const scenesOf = (stories: Parameters<typeof toScenes>[0], repos: Parameters<typeof toScenes>[1] = []) =>
  toScenes(stories, repos, SHAPES, 'RuyMin');

test('A1 시기별로, 시기 안에서는 최근 것부터 나온다', () => {
  const scenes = scenesOf([
    story('first-job', { era: 'japan', start: '2016-07' }),
    story('long', { era: 'seoul', start: '2020-01', end: '2026-10' }),
    story('short', { era: 'seoul', start: '2022-01', end: '2023-01', color: 'pink' }),
    story('mine', { start: '2025-01', color: 'pink' }),
  ]);
  assert.deepEqual(scenes.map(({ id }) => id), ['mine', 'long', 'short', 'first-job']);
});

test('A1 지금 있는 프로젝트가 모두 순서대로 나온다', async () => {
  const stories = await loadStories(join(ROOT, 'projects'));
  const scenes = scenesOf(stories);
  assert.ok(stories.length > 0 && scenes.length === stories.length);
  const places = scenes.map(({ id }) => stories.find((one) => one.id === id)!);
  for (const [i, now] of places.entries()) {
    const next = places[i + 1];
    if (next?.era === now.era) assert.ok((now.end ?? now.start) >= (next.end ?? next.start), `${now.id} 다음 ${next.id}`);
  }
  assert.deepEqual([...new Set(places.map(({ era }) => era))], ['lab', 'seoul', 'japan'].filter((era) => stories.some((one) => one.era === era)));
});

test('A8 오래전에 만든 것도 막 공개하면 맨 위에 오고, 더 새것이 나오면 내려간다', () => {
  const written = story('written', { start: '2026-12' });
  const old = repo('old', { pushed: '2024-03-01', shown: '2026-12-26' });
  assert.deepEqual(scenesOf([written], [old]).map(({ title }) => title), ['old', 'written']);
  assert.deepEqual(
    scenesOf([written], [old, repo('newer', { pushed: '2025-01-01', shown: '2026-12-27' })]).map(({ title }) => title),
    ['newer', 'old', 'written'],
  );
});

test('A9 소개가 없으면 이름과 날짜만 있다', () => {
  const [scene] = scenesOf([], [repo('no-summary', { summary: '' })]);
  assert.deepEqual([scene!.title, scene!.when, scene!.summary], ['no-summary', '마지막 작업 2026.12.20', '']);
});

test('A9 직접 쓴 프로젝트와 겹치면 한 번만 나오고, 직접 쓴 글과 코드 링크를 쓴다', () => {
  const scenes = scenesOf(
    [story('Project-Board', { title: '직접 쓴 글' }), story('bot', { repo: 'bot_v2', start: '2025-01', color: 'pink' })],
    [repo('project-board'), repo('BOT_v2')],
  );
  assert.deepEqual(scenes.map(({ title }) => title), ['직접 쓴 글', 'bot']);
  assert.equal(scenes[0]!.url, 'https://github.com/RuyMin/project-board');
});

test('공개하지 않은 프로젝트에는 코드 링크가 없다', () => {
  assert.equal(scenesOf([story('secret')])[0]!.url, undefined);
});

test('저절로 온 프로젝트가 몇 개든 이웃한 바탕색이 다르다', () => {
  for (const count of [0, 1, 2, 5, 30]) {
    const colors = scenesOf(
      [story('old', { start: '2020-01', color: 'mint' })],
      Array.from({ length: count }, (_, i) => repo(`r${i}`)),
    ).map(({ color }) => color);
    assert.ok(colors.every((color, i) => color !== colors[i + 1]), `${count}개: ${colors}`);
  }
});

test('직접 쓴 이웃끼리 바탕색이 같으면 알려준다', () => {
  assert.throws(() => scenesOf([story('a'), story('b')]), /바탕색/);
});

test('A10 잘못 쓴 글은 무엇이 틀렸는지 모두 말한다', () => {
  assert.deepEqual(findMistakes(story('ok')), []);
  const wrong = { era: 'moon', color: 'red', title: '', summary: 'ㄱ'.repeat(121), start: '2020-13', end: '2019-01', more: [['제목', '']] };
  assert.equal(findMistakes(wrong as never).length, 7);
  assert.equal(findMistakes({}).length, 5);
});
