import { writeFile } from 'node:fs/promises';
import { fetchRepos, koreanDay, nextSaved, readSaved, withoutPrivate } from './github.ts';
import { OWNER } from './paths.ts';
import { loadSecretWords } from './private.ts';

/** GitHub에서 목록을 가져와 적어 둔다. 못 가져오면 적어 둔 것을 그대로 두고, 한 일을 말로 돌려준다. */
export async function refresh(path: string, get: typeof fetch = fetch, loadWords = loadSecretWords): Promise<string> {
  try {
    const words = await loadWords();
    const found = await fetchRepos(OWNER, get);
    const safe = withoutPrivate(found, words);
    const next = nextSaved(await readSaved(path), safe, koreanDay(Date.now()));
    if (next) await writeFile(path, `${JSON.stringify(next, null, 2)}\n`);
    const left = found.length - safe.length;
    if (left) return `::warning::가릴 것이 들어 있어 뺀 프로젝트가 ${left}개 있습니다.`;
    return `표시가 붙은 프로젝트 ${safe.length}개. ${next ? '새로 적음' : '바뀐 것 없음'}`;
  } catch (error) {
    return `::warning::새로 가져오지 못해 마지막 내용을 씁니다. ${error}`;
  }
}
