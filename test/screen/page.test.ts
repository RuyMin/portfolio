import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { chromium, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { build } from '../../build/build.ts';
import { serve } from '../../build/serve.ts';
import { career } from '../../content/career.ts';
import { made } from '../../content/made.ts';
import { skills } from '../../content/profile.ts';
import { repo, sample, sampleImages, savedFile, tempFolder, WORDS } from '../helpers.ts';

const PHONE = { width: 375, height: 812 };
const PC = { width: 1280, height: 800 };
const LONG = 'a'.repeat(100);

let temp: Awaited<ReturnType<typeof tempFolder>>;
let browser: Browser;
let normal: { server: Server; url: string };
let many: { server: Server; url: string };

// 브라우저를 따로 내려받지 않고 윈도우의 Edge를 쓴다.
before(async () => {
  temp = await tempFolder();
  const [one, two] = [join(temp.dir, 'normal'), join(temp.dir, 'many')];
  await build(WORDS, { dist: one, saved: await savedFile(temp.dir, []) });
  await build(WORDS, {
    dist: two,
    images: await sampleImages(temp.dir),
    made: [sample, { ...sample, title: LONG, summary: LONG }],
    career: [...career, { start: '2015-01', end: '2015-02', title: LONG, summary: LONG }],
    saved: await savedFile(temp.dir, [repo(LONG, { summary: LONG }), ...Array.from({ length: 29 }, (_, i) => repo(`new-${i}`))]),
  });
  [normal, many, browser] = await Promise.all([serve(one), serve(two), chromium.launch({ channel: 'msedge' })]);
});
after(async () => {
  await browser?.close();
  for (const { server } of [normal, many].filter(Boolean)) {
    server.close();
    server.closeAllConnections();
  }
  await temp.remove();
});

async function open(url: string, options: BrowserContextOptions = {}, use: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ viewport: PC, ...options });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(url, { waitUntil: 'networkidle' });
  await use(page);
  await context.close();
  return errors;
}
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

describe('화면', { concurrency: 4 }, () => {
  test('만든 것, 보유 기술, 회사에서 한 일이 차례로 모두 나오고 그림이 다 열린다', async () => {
    for (const viewport of [PC, PHONE]) {
      const errors = await open(normal.url, { viewport }, async (page) => {
        assert.deepEqual(await page.locator('h2').allTextContents(), [...made.map(({ title }) => title), '보유 기술', '회사에서 한 일']);
        assert.equal(await page.locator('.skills dd').count(), skills.flatMap(([, names]) => names).length);
        assert.equal(await page.locator('.rows li').count(), career.length);
        // 아래 그림은 가까이 가야 받는다.
        for (const image of await page.locator('img').all()) await image.scrollIntoViewIfNeeded();
        await page.waitForLoadState('networkidle');
        assert.equal(await page.evaluate(() => [...document.images].filter((image) => !image.naturalWidth).length), 0);
        const shown = await page.locator('.hero img').evaluateAll((all) => all.map((image) => (image as HTMLImageElement).currentSrc.split(/[/?]/).at(-2)));
        assert.deepEqual(shown, made.map(({ screen }) => (viewport === PHONE ? screen.narrow : screen.wide)));
        assert.ok(await page.evaluate(() => document.fonts.check('17px "Pretendard Variable"', '가')));
      });
      assert.deepEqual(errors, []);
    }
  });

  test('첫 화면에 이름, 만든 것의 이름, 그 화면이 보인다', async () => {
    for (const viewport of [PC, PHONE]) {
      await open(normal.url, { viewport }, async (page) => {
        const { y } = (await page.locator('.hero img').first().boundingBox())!;
        assert.ok(y < viewport.height * 0.6, String(y));
      });
    }
  });

  test('30개여도, 띄어쓰기 없는 이름이 100자여도 옆으로 밀리지 않는다', async () => {
    for (const width of [320, 375, 761, 1024, 1280, 1920]) {
      await open(many.url, { viewport: { width, height: 800 } }, async (page) => {
        assert.equal(await sideways(page), 0, String(width));
        const cut = await page.locator('h1, h2, h3, p, dt, dd, li span').evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length);
        assert.equal(cut, 0, `${width}: 넘친 글 ${cut}`);
      });
    }
  });

  test('글자를 두 배로 키워도 옆으로 밀리지 않는다', async () => {
    await open(normal.url, { viewport: { width: 640, height: 400 } }, async (page) => assert.equal(await sideways(page), 0));
  });

  test('키보드만으로 모든 링크를 차례로 고를 수 있고 고른 곳이 보인다', async () => {
    await open(many.url, {}, async (page) => {
      const count = await page.locator('a').count();
      const visited: string[] = [];
      for (let i = 0; i < count; i++) {
        await page.keyboard.press('Tab');
        visited.push(await page.evaluate(() => `${[...document.links].indexOf(document.activeElement as HTMLAnchorElement)} ${getComputedStyle(document.activeElement!).outlineStyle}`));
      }
      assert.deepEqual(visited, Array.from({ length: count }, (_, i) => `${i} solid`));
    });
  });

  test('없는 주소는 깊어도 안내가 나오고 처음으로 갈 수 있다', async () => {
    await open(`${normal.url}projects/old/page`, {}, async (page) => {
      assert.equal(await page.title(), '없는 페이지 - 민순홍');
      await page.getByRole('link', { name: '처음으로' }).click();
      assert.equal(page.url(), normal.url);
    });
  });

  test('느린 휴대폰 인터넷에서 3초 안에 첫 화면이 보인다', async (t) => {
    const context = await browser.newContext({ viewport: PHONE });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send('Network.enable');
    await session.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 94_000 });
    await page.goto(normal.url);
    const shown = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]!.startTime);
    await page.evaluate(() => document.fonts.ready);
    t.diagnostic(`첫 화면 ${Math.round(shown)}ms, 모두 ${Math.round(await page.evaluate(() => performance.now()))}ms`);
    assert.ok(shown < 3000);
    await context.close();
  });

  test('우리 주소가 아닌 곳에는 아무것도 요청하지 않는다', async () => {
    const context = await browser.newContext({ viewport: PC });
    const page = await context.newPage();
    const outside: string[] = [];
    page.on('request', (request) => request.url().startsWith(normal.url) || outside.push(request.url()));
    await page.goto(normal.url, { waitUntil: 'networkidle' });
    assert.deepEqual(outside, []);
    await context.close();
  });
});
