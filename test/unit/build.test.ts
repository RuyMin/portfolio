import assert from 'node:assert/strict';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { build as buildAny } from '../../build/build.ts';
import { repo, sample, sampleImages, savedFile, tempFolder, WORDS } from '../helpers.ts';

let temp: Awaited<ReturnType<typeof tempFolder>>;
let images: string;
before(async () => {
  temp = await tempFolder();
  images = await sampleImages(temp.dir);
});
after(() => temp.remove());

const page = (dist: string) => readFile(join(dist, 'index.html'), 'utf8');
const build = (places: Parameters<typeof buildAny>[1]) => buildAny(WORDS, { made: [sample], career: [], images, ...places });
const job = (title: string, start: string, end: string) => ({ title, start, end, summary: '' });

test('밖에서 온 글의 코드는 글자로만 나오고, 화면에는 코드가 하나도 없다', async () => {
  const dist = join(temp.dir, 'unsafe');
  await build({ dist, saved: await savedFile(temp.dir, [repo('bad', { summary: '<script>alert(1)</script>"\'' })]) });
  const html = await page(dist);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;'));
  assert.ok(!html.includes('<script'));
});

test('가릴 이름, 틀린 연월, 없는 그림이 있으면 멈추고 앞에 만든 것은 남는다', async () => {
  const dist = join(temp.dir, 'keep');
  await build({ dist });
  const good = await page(dist);

  await assert.rejects(build({ dist, career: [{ ...job('일', '2020-01', '2020-02'), summary: '비밀회사' }] }), /가리기로 한 이름/);
  await assert.rejects(build({ dist, saved: await savedFile(temp.dir, [repo('leak', { summary: 'SecretCorp' })]) }), /가리기로 한 이름/);
  await assert.rejects(build({ dist, career: [job('거꾸로', '2021-01', '2020-01'), job('없는 달', '2020-13', '2021-01')] }), /거꾸로, 없는 달/);
  await assert.rejects(build({ dist, made: [{ ...sample, screen: { ...sample.screen, wide: 'none.png' } }] }), /none\.png/);
  assert.equal(await page(dist), good);
});

test('회사에서 한 일은 적은 차례와 상관없이 최근에 끝난 것부터 나온다', async () => {
  const dist = join(temp.dir, 'order');
  await build({ dist, career: [job('처음', '2016-07', '2016-10'), job('마지막', '2023-02', '2026-10'), job('가운데', '2020-01', '2021-01')] });
  const html = await page(dist);
  assert.deepEqual(html.match(/처음|가운데|마지막/g), ['마지막', '가운데', '처음']);
});

test('새 GitHub 프로젝트는 막 공개한 것부터 저절로 나오고, 없으면 자리도 없다', async () => {
  const dist = join(temp.dir, 'others');
  await build({ dist, saved: await savedFile(temp.dir, []) });
  assert.ok(!(await page(dist)).includes('그 밖에 만든 것'));
  const repos = [repo('older', { shown: '2026-12-01' }), repo('newer', { shown: '2026-12-27', pushed: '2024-01-01', summary: '' })];
  await build({ dist, saved: await savedFile(temp.dir, repos) });
  assert.deepEqual((await page(dist)).match(/(?<=RuyMin\/)[a-z]+/g), ['newer', 'older']);
});

test('크게 소개한 것이 공개되면 코드 링크로 바뀌고 두 번 나오지 않는다', async () => {
  const dist = join(temp.dir, 'open');
  await build({ dist, saved: await savedFile(temp.dir, []) });
  assert.ok((await page(dist)).includes('아직 공개하지 않았습니다'));
  await build({ dist, saved: await savedFile(temp.dir, [repo('Sample')]) });
  const html = await page(dist);
  assert.ok(html.includes('href="https://github.com/RuyMin/sample"') && !html.includes('아직 공개하지 않았습니다'));
  assert.ok(!html.includes('그 밖에 만든 것'));
});

test('지금 적어 둔 실제 내용으로도 만들어진다', async () => {
  await buildAny(WORDS, { dist: join(temp.dir, 'real') });
});

test('내용이 비면 제목도 나오지 않는다', async () => {
  const dist = join(temp.dir, 'empty');
  await build({ dist, made: [], saved: await savedFile(temp.dir, []) });
  assert.deepEqual((await page(dist)).match(/(?<=<h2>)[^<]+/g), ['보유 기술']);
});

test('그림이 바뀌면 그 주소만 달라져 옛것이 남지 않는다', async () => {
  const dist = join(temp.dir, 'stamp');
  const links = async () => (await page(dist)).match(/(?<=")\/portfolio\/[^"]+\.(?:css|png|svg)[^"]*/g)!;
  await build({ dist });
  const old = await links();
  assert.ok(old.length > 5 && old.every((link) => /\?[0-9a-f]{8}$/.test(link)), String(old));
  const changed = await sampleImages(join(temp.dir, 'changed'));
  await writeFile(join(changed, 'part.png'), 'new');
  await build({ dist, images: changed });
  assert.deepEqual((await links()).filter((link) => !old.includes(link)).map((link) => link.split('?')[0]), ['/portfolio/images/part.png']);
});

test('쓰는 그림과 글꼴만, 글꼴의 사용 조건과 함께 싣는다', async () => {
  const dist = join(temp.dir, 'files');
  await build({ dist });
  assert.deepEqual((await readdir(join(dist, 'images'))).sort(), ['narrow.png', 'part.png', 'wide.png']);
  const fonts = await readdir(join(dist, 'font'));
  assert.ok(fonts.includes('LICENSE.txt') && fonts.length > 3 && fonts.length < 60, String(fonts.length));
});
