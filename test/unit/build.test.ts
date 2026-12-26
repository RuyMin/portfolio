import assert from 'node:assert/strict';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { build } from '../../build/build.ts';
import { checkPhoto } from '../../build/face.ts';
import { ROOT } from '../../build/paths.ts';
import { jpg, repo, savedFile, tempFolder, WORDS } from '../helpers.ts';

let temp: Awaited<ReturnType<typeof tempFolder>>;
before(async () => void (temp = await tempFolder()));
after(() => temp.remove());

const page = (dist: string) => readFile(join(dist, 'index.html'), 'utf8');

test('GitHub에서 온 글의 코드는 글자로만 나온다', async () => {
  const dist = join(temp.dir, 'unsafe');
  await build(WORDS, { dist, saved: await savedFile(temp.dir, [repo('bad', { summary: '<script>alert(1)</script>"\'' })]) });
  const html = await page(dist);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;'));
  assert.equal(html.match(/<script/g)!.length, 1);
});

test('A10 프로젝트 파일이 틀리거나 개인정보가 있으면 멈추고, 앞에 만든 것은 남는다', async () => {
  const dist = join(temp.dir, 'keep');
  const projects = join(temp.dir, 'projects');
  await build(WORDS, { dist });
  const good = await page(dist);

  await mkdir(join(projects, 'broken'), { recursive: true });
  await writeFile(join(projects, 'broken', 'story.ts'), "export default { title: '제목만' };");
  await assert.rejects(build(WORDS, { dist, projects }), /projects\/broken\/story\.ts.*start/);

  const phone = ['010', '1234', '5678'].join('-');
  await assert.rejects(build(WORDS, { dist, saved: await savedFile(temp.dir, [repo('leak', { summary: phone })]) }), /전화번호/);
  assert.equal(await page(dist), good);
});

test('A17 사진을 넣으면 사진이, 빼면 캐릭터가 나온다', async () => {
  const dist = join(temp.dir, 'photo');
  const profile = join(temp.dir, 'profile');
  await cp(join(ROOT, 'profile'), profile, { recursive: true, filter: (path) => !/photo\.jpe?g$/i.test(path) });
  await writeFile(join(profile, 'photo.JPG'), jpg());
  await build(WORDS, { dist, profile });
  assert.match(await page(dist), /class="face"><img src="\/portfolio\/photo\.jpg" alt="민순홍"/);
  assert.ok((await readdir(dist)).includes('photo.jpg'));

  await rm(join(profile, 'photo.JPG'));
  await build(WORDS, { dist, profile });
  assert.match(await page(dist), /class="face"><svg/);
  assert.ok(!(await readdir(dist)).includes('photo.jpg'));
});

test('A11 소개에 가린 이름이 있으면 특수 글자가 있어도 만들기가 멈춘다', async () => {
  const saved = await savedFile(temp.dir, [repo('leak', { summary: 'A&B의 일' })]);
  await assert.rejects(build(['a&b'], { dist: join(temp.dir, 'leak'), saved }), /가리기로 한 이름/);
});

test('A17 사진만 든 JPG만 받는다', () => {
  for (const ok of [jpg(), jpg(0xe0, 'JFIF\0'), jpg(0xe2, 'ICC_PROFILE\0')]) assert.doesNotThrow(() => checkPhoto(ok));
  const notes = [jpg(0xe1, 'Exif\0\0'), jpg(0xe1, 'http://ns.adobe.com/xap/'), jpg(0xed, 'Photoshop 3.0\0'), jpg(0xe2, 'MPF\0'), jpg(0xfe, 'memo'), jpg(0xf0, 'memo')];
  const hidden = Buffer.concat([jpg(), jpg()]);
  for (const bad of [...notes, hidden, jpg().subarray(0, 8)]) assert.throws(() => checkPhoto(bad), /촬영 정보/);
  assert.throws(() => checkPhoto(Buffer.concat([jpg(), Buffer.alloc(1_000_001)])), /1MB/);
  for (const other of [Buffer.from('PNG?'), Buffer.alloc(0)]) assert.throws(() => checkPhoto(other), /JPG/);
});
