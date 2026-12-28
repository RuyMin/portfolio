import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fetchRepos, nextSaved, pickRepos, SUMMARY_MAX } from '../../build/github.ts';
import { refresh } from '../../build/refresh.ts';
import { repo, savedFile, tempFolder, WORDS } from '../helpers.ts';

const found = (name: string, summary = '소개', pushed = '2026-12-20') => ({ name, summary, pushed });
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
  assert.deepEqual(picked, [found('yes')]);
});

test('모양이 이상한 항목은 건너뛰고 나머지는 쓴다', () => {
  const picked = pickRepos([null, 3, {}, answer('"><script>'), answer('bad-date', { pushed_at: '어제' }), answer('none', { description: null })]);
  assert.deepEqual(picked, [found('none', '')]);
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

test('긴 소개는 글자 가운데를 끊지 않고 줄인다', () => {
  const [long] = pickRepos([answer('long', { description: '🚗'.repeat(500) })]);
  assert.equal([...long!.summary].length, SUMMARY_MAX);
  assert.match(long!.summary, /^(🚗)+…$/u);
});

test('한국 날짜로 적는다', () => {
  assert.equal(pickRepos([answer('a', { pushed_at: '2026-12-25T23:30:00Z' })])[0]!.pushed, '2026-12-26');
});

test('바뀌었거나 45일이 지났을 때만 새로 적고, 처음 나온 날은 지킨다', () => {
  const saved = { checked: '2026-11-11', repos: [repo('a', { shown: '2026-11-01' })] };
  assert.equal(nextSaved(saved, [found('a')], '2026-12-25'), undefined);
  assert.deepEqual(nextSaved(saved, [found('a')], '2026-12-26'), { ...saved, checked: '2026-12-26' });
  assert.deepEqual(
    nextSaved(saved, [found('a', '바뀐 소개'), found('b')], '2026-11-12')!.repos.map(({ shown }) => shown),
    ['2026-11-01', '2026-11-12'],
  );
});

test('A10 A11 실패하면 적어 둔 것을 지키고, 가릴 것이 든 저장소는 적지 않는다', async () => {
  const temp = await tempFolder();
  const path = await savedFile(temp.dir, [repo('kept')]);
  const before = await readFile(path, 'utf8');
  const words = async () => WORDS;
  const noWords = async () => { throw new Error('목록 없음'); };

  assert.match(await refresh(path, reply({}, 500), words), /마지막 내용/);
  assert.match(await refresh(path, reply([answer('new')]), noWords), /마지막 내용/);
  assert.equal(await readFile(path, 'utf8'), before);

  const said = await refresh(path, reply([answer('new'), answer('leak', { description: '비밀 회사의 일' })]), words);
  const after = await readFile(path, 'utf8');
  assert.match(said, /1개/);
  assert.ok(!said.includes('leak') && after.includes('"new"') && !after.includes('leak'));
  await temp.remove();
});

test('크게 소개한 것은 표시 없이 공개만 해도 찾고, 비공개는 찾지 않는다', () => {
  const plain = (name: string, more = {}) => ({ name, description: '', pushed_at: '2026-12-20T00:00:00Z', topics: [], fork: false, private: false, ...more });
  const names = (hidden: boolean) => pickRepos([plain('Sample', { private: hidden }), plain('other')], ['sample']).map(({ name }) => name);
  assert.deepEqual([names(false), names(true)], [['Sample'], []]);
});
