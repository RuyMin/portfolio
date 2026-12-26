import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { inspect } from '../../build/inspect.ts';
import { jpg, tempFolder, WORDS } from '../helpers.ts';

async function tempRepo() {
  const { dir, remove } = await tempFolder();
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=1+x@users.noreply.github.com', ...args], { cwd: dir, stdio: 'pipe' });
  const save = () => { git('add', '-A'); git('commit', '-qm', 'save'); };
  git('init', '-q');
  await writeFile(join(dir, 'note.md'), '괜찮은 글');
  await writeFile(join(dir, 'photo.jpg'), jpg());
  save();
  return { dir, remove, git, save, problems: () => inspect(dir, WORDS).blocked };
}

test('A11 깨끗한 저장소는 통과한다', async () => {
  const repo = await tempRepo();
  assert.deepEqual(repo.problems(), []);
  await repo.remove();
});

test('A11 위치가 든 사진과 안을 볼 수 없는 파일을 찾고, 지운 뒤에도 기록에서 찾는다', async () => {
  const repo = await tempRepo();
  await writeFile(join(repo.dir, 'me.jpg'), jpg(0xe1, 'Exif\0\0GPS'));
  await writeFile(join(repo.dir, 'scan.png'), Buffer.from([0x89, 0x50, 0]));
  assert.deepEqual(repo.problems(), ['me.jpg: 사진 속 촬영 정보', 'scan.png: 안을 확인할 수 없는 파일']);
  repo.save();
  await rm(join(repo.dir, 'me.jpg'));
  await rm(join(repo.dir, 'scan.png'));
  repo.save();
  assert.deepEqual(repo.problems().sort(), ['지난 기록의 me.jpg: 사진 속 촬영 정보', '지난 기록의 scan.png: 안을 확인할 수 없는 파일']);
  await repo.remove();
});

test('A11 옛 한글 방식의 글과 그림 속에 넣은 사진은 볼 수 없다고 말한다', async () => {
  const repo = await tempRepo();
  await writeFile(join(repo.dir, 'old.txt'), Buffer.from([0xba, 0xf1, 0xb9, 0xd0]));
  await writeFile(join(repo.dir, 'art.svg'), `<image href="data:image/jpeg;base${64},/9j/">`);
  assert.deepEqual(repo.problems(), ['art.svg: 안을 확인할 수 없는 파일', 'old.txt: 안을 확인할 수 없는 파일']);
  await repo.remove();
});

test('A11 저장하려고 올려 둔 내용은 파일을 고친 뒤에도 본다', async () => {
  const repo = await tempRepo();
  await writeFile(join(repo.dir, 'note.md'), '비밀회사');
  repo.git('add', '-A');
  await writeFile(join(repo.dir, 'note.md'), '괜찮은 글');
  assert.deepEqual(repo.problems(), ['지난 기록의 note.md: 가리기로 한 이름']);
  await repo.remove();
});

test('A11 헷갈리는 것은 어디에 있는지와 함께 한 번씩 보여준다', async () => {
  const repo = await tempRepo();
  await writeFile(join(repo.dir, 'note.md'), ['어느로', ' 123'].join(''));
  repo.save();
  const { blocked, doubtful } = inspect(repo.dir, WORDS);
  assert.deepEqual([blocked, doubtful.length], [[], 1]);
  assert.match(doubtful[0]!, /^note\.md: 주소/);
  await repo.remove();
});

test('A11 지운 파일의 이름, 저장 설명, 표시와 가지의 이름, 숨기지 않은 메일도 본다', async () => {
  const cases: [string, (repo: Awaited<ReturnType<typeof tempRepo>>) => Promise<unknown> | unknown][] = [
    ['지운 파일의 이름', async ({ dir, save }) => {
      await writeFile(join(dir, '비밀회사.md'), '');
      save();
      await rm(join(dir, '비밀회사.md'));
      save();
    }],
    ['저장 설명', ({ git }) => git('commit', '-q', '--allow-empty', '-m', '비밀회사 일')],
    ['표시의 설명', ({ git }) => git('tag', '-a', 'v1', '-m', 'SecretCorp')],
    ['가지의 이름', ({ git }) => git('branch', 'secretcorp')],
    ['메일', ({ git }) => git('commit', '-q', '--allow-empty', '-m', 'x', `--author=x <${['me', 'example.com'].join('@')}>`)],
  ];
  await Promise.all(cases.map(async ([name, act]) => {
    const repo = await tempRepo();
    await act(repo);
    assert.equal(repo.problems().length, 1, `${name}: ${repo.problems()}`);
    await repo.remove();
  }));
});
