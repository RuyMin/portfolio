import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchRepos, nextSaved, pickRepos } from '../../build/github.ts';
import { repo } from '../helpers.ts';

const answer = (name: string, more = {}) => ({
  name, description: ' 소개 ', pushed_at: '2026-12-20T01:02:03Z', topics: ['portfolio'], fork: false, private: false, ...more,
});
const reply = (body: unknown, status = 200) => (async () => Response.json(body, { status })) as typeof fetch;

test('A8 표시가 붙은 내 공개 저장소만 고른다', () => {
  const picked = pickRepos([
    answer('yes'),
    answer('no-tag', { topics: ['java'] }),
    answer('copied', { fork: true }),
    answer('hidden', { private: true }),
  ]);
  assert.deepEqual(picked, [repo('yes')]);
});

test('모양이 이상한 항목은 건너뛰고 나머지는 쓴다', () => {
  const picked = pickRepos([null, 3, {}, answer('"><script>'), answer('bad-date', { pushed_at: '어제' }), answer('none', { description: null })]);
  assert.deepEqual(picked, [repo('none', { summary: '' })]);
});

test('A10 GitHub이 실패하거나 이상하게 답하면 던진다', async () => {
  await assert.rejects(fetchRepos('RuyMin', reply({}, 500)), /500/);
  await assert.rejects(fetchRepos('RuyMin', reply({ message: '?' })), /목록/);
});

test('저장소가 100개를 넘으면 다음 쪽도 읽는다', async () => {
  const pages = [Array.from({ length: 100 }, (_, i) => answer(`r${i}`)), [answer('last')]];
  const get = (async (url: string) => Response.json(pages[Number(new URL(url).searchParams.get('page')) - 1])) as typeof fetch;
  assert.equal((await fetchRepos('RuyMin', get)).length, 101);
});

test('바뀌었거나 45일이 지났을 때만 새로 적는다', () => {
  const saved = { checked: '2026-11-11', repos: [repo('a')] };
  assert.equal(nextSaved(saved, [repo('a')], '2026-12-25'), undefined);
  assert.deepEqual(nextSaved(saved, [repo('a')], '2026-12-26'), { checked: '2026-12-26', repos: [repo('a')] });
  assert.deepEqual(nextSaved(saved, [], '2026-11-12'), { checked: '2026-11-12', repos: [] });
});
