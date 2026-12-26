import assert from 'node:assert/strict';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { build } from '../../build/build.ts';
import { checkPhoto } from '../../build/face.ts';
import { ROOT } from '../../build/paths.ts';
import { repo, savedFile, tempFolder } from '../helpers.ts';

let temp: Awaited<ReturnType<typeof tempFolder>>;
before(async () => void (temp = await tempFolder()));
after(() => temp.remove());

const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xdb]), Buffer.alloc(100)]);
const page = (dist: string) => readFile(join(dist, 'index.html'), 'utf8');

test('GitHub에서 온 글의 코드는 글자로만 나온다', async () => {
  const dist = join(temp.dir, 'unsafe');
  await build({ dist, saved: await savedFile(temp.dir, [repo('bad', { summary: '<script>alert(1)</script>"\'' })]) });
  const html = await page(dist);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;'));
  assert.equal(html.match(/<script/g)!.length, 1);
});

test('A10 프로젝트 파일이 틀리거나 개인정보가 있으면 멈추고, 앞에 만든 것은 남는다', async () => {
  const dist = join(temp.dir, 'keep');
  const projects = join(temp.dir, 'projects');
  await build({ dist });
  const good = await page(dist);

  await mkdir(join(projects, 'broken'), { recursive: true });
  await writeFile(join(projects, 'broken', 'story.ts'), "export default { title: '제목만' };");
  await assert.rejects(build({ dist, projects }), /projects\/broken\/story\.ts.*start/);

  const phone = ['010', '1234', '5678'].join('-');
  await assert.rejects(build({ dist, saved: await savedFile(temp.dir, [repo('leak', { summary: phone })]) }), /전화번호/);
  assert.equal(await page(dist), good);
});

test('A17 사진을 넣으면 사진이, 빼면 캐릭터가 나온다', async () => {
  const dist = join(temp.dir, 'photo');
  const profile = join(temp.dir, 'profile');
  await cp(join(ROOT, 'profile'), profile, { recursive: true, filter: (path) => !path.endsWith('.jpg') });
  await writeFile(join(profile, 'photo.jpg'), JPG);
  await build({ dist, profile });
  assert.match(await page(dist), /class="face"><img src="\/portfolio\/photo\.jpg" alt="민순홍"/);
  assert.ok((await readdir(dist)).includes('photo.jpg'));

  await rm(join(profile, 'photo.jpg'));
  await build({ dist, profile });
  assert.match(await page(dist), /class="face"><svg/);
  assert.ok(!(await readdir(dist)).includes('photo.jpg'));
});

test('촬영 정보가 든 사진, 큰 사진, JPG가 아닌 것은 막는다', () => {
  assert.doesNotThrow(() => checkPhoto(JPG));
  assert.throws(() => checkPhoto(Buffer.concat([JPG, Buffer.from('Exif\0\0')])), /촬영 정보/);
  assert.throws(() => checkPhoto(Buffer.concat([JPG, Buffer.alloc(1_000_001)])), /1MB/);
  assert.throws(() => checkPhoto(Buffer.from('PNG?')), /JPG/);
  assert.throws(() => checkPhoto(Buffer.alloc(0)), /JPG/);
});
