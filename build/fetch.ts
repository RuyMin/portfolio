// GitHub에서 목록을 가져와 saved/github.json에 적는다. 못 가져오면 적어 둔 것을 그대로 쓴다.
import { writeFile } from 'node:fs/promises';
import { fetchRepos, nextSaved, readSaved } from './github.ts';
import { OWNER, SAVED } from './paths.ts';

try {
  const repos = await fetchRepos(OWNER);
  const next = nextSaved(await readSaved(SAVED), repos, new Date().toISOString().slice(0, 10));
  if (next) await writeFile(SAVED, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`표시가 붙은 프로젝트 ${repos.length}개. ${next ? '새로 적음' : '바뀐 것 없음'}`);
} catch (error) {
  console.warn(`::warning::GitHub에서 가져오지 못해 마지막 내용을 씁니다. ${error}`);
}
