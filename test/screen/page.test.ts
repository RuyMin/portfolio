import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { chromium, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { build } from '../../build/build.ts';
import { serve } from '../../build/serve.ts';
import { sevenProjects, repo, savedFile, tempFolder, WORDS } from '../helpers.ts';

const PHONE = { width: 375, height: 812 };
const PC = { width: 1280, height: 800 };
const LONG_NAME = 'a'.repeat(100);

let temp: Awaited<ReturnType<typeof tempFolder>>;
let browser: Browser;
let normal: { server: Server; url: string };
let few: { server: Server; url: string };
let many: { server: Server; url: string };

// 브라우저를 따로 내려받지 않고 윈도우의 Edge를 쓴다.
before(async () => {
  temp = await tempFolder();
  const [one, some, two] = ['normal', 'few', 'many'].map((name) => join(temp.dir, name)) as [string, string, string];
  const projects = await sevenProjects(temp.dir);
  await build(WORDS, { projects, dist: one, saved: await savedFile(temp.dir, []) });
  await build(WORDS, { projects, dist: some, saved: await savedFile(temp.dir, ['a', 'b', 'c', 'd', 'e'].map((name) => repo(name))) });
  const repos = [repo(LONG_NAME), ...Array.from({ length: 22 }, (_, i) => repo(`new-${i}`))];
  await build(WORDS, { projects, dist: two, saved: await savedFile(temp.dir, repos) });
  [normal, few, many, browser] = await Promise.all([serve(one), serve(some), serve(two), chromium.launch({ channel: 'msedge' })]);
});
after(async () => {
  await browser?.close();
  for (const { server } of [normal, few, many].filter(Boolean)) {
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
  await page.goto(url);
  await use(page);
  await context.close();
  return errors;
}
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const isMoving = (page: Page) => page.evaluate(() => document.getAnimations().length > 0);

describe('화면', { concurrency: 4 }, () => {
  test('A2 더 보기를 누르면 펼쳐지고 다시 누르면 접힌다', async () => {
    await open(normal.url, {}, async (page) => {
      const details = page.locator('#spam-call details');
      await details.locator('summary').click();
      assert.ok(await details.getByText('맡은 일').isVisible());
      await details.locator('summary').click();
      assert.ok(!(await details.getByText('맡은 일').isVisible()));
    });
    await open(many.url, {}, async (page) => assert.equal(await page.locator('.auto details').count(), 0));
  });

  test('A3 A4 누르는 그림은 끝까지 가고, 빠르게 두 번 눌러도 한 번만 한다', async () => {
    const errors = await open(normal.url, {}, async (page) => {
      for (const [id, last] of [['insurance', '바뀐 내용이 있어요'], ['spam-call', '스팸이에요']] as const) {
        const scene = page.locator(`#${id}`);
        await scene.evaluate((element) => {
          const seen: string[] = [];
          new MutationObserver(() => seen.push((element as HTMLElement).dataset.step!)).observe(element, { attributeFilter: ['data-step'] });
          Object.assign(window, { seen });
        });
        await scene.locator('.button').dblclick();
        await scene.locator('.says', { hasText: last }).waitFor();
        const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
        assert.equal(new Set(seen).size, seen.length, `${id}: ${seen}`);
      }
    });
    assert.deepEqual(errors, []);
  });

  test('A5 그림은 들어올 때 한 번만 움직인다', async () => {
    await open(normal.url, {}, async (page) => {
      const art = page.locator('#car-rental .art');
      const moving = () => art.evaluate((element) => element.getAnimations({ subtree: true }).length > 0);
      assert.ok(!(await art.evaluate((element) => element.classList.contains('seen'))));
      await art.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#car-rental .seen'));
      assert.ok(await moving());
      while (await moving()) await page.waitForTimeout(100);
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(300);
      await art.evaluate((element) => element.scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(200);
      assert.ok(!(await moving()));
    });
  });

  test('A5 움직임 줄이기를 켜면 움직이지 않고 모두 보인다', async () => {
    await open(normal.url, { reducedMotion: 'reduce' }, async (page) => {
      await page.locator('#car-rental').scrollIntoViewIfNeeded();
      await page.locator('#spam-call .button').click();
      assert.ok(!(await isMoving(page)));
      assert.equal(await page.locator('.pop').evaluateAll((all) => all.filter((e) => getComputedStyle(e).opacity !== '1').length), 0);
      await page.locator('#spam-call .says', { hasText: '스팸이에요' }).waitFor();
    });
  });

  test('JavaScript가 꺼져도 글과 그림이 모두 보인다', async () => {
    await open(normal.url, { javaScriptEnabled: false }, async (page) => {
      assert.ok(await page.locator('#parts-warehouse h2').isVisible());
      assert.equal(await page.locator('#parts-warehouse .pop').first().evaluate((e) => getComputedStyle(e).opacity), '1');
    });
  });

  describe('A6 바로 가기', { concurrency: 3 }, () => {
    const sizes = [PHONE, PC, { width: 768, height: 1024 }, { width: 1920, height: 950 }, { width: 1920, height: 1080 }, { width: 1080, height: 1800 }];
    const now = (page: Page) => page.locator('.jump [aria-current]').evaluateAll((links) => links.map((link) => (link as HTMLElement).dataset.for!));
    const idsOf = (page: Page) => page.locator('.jump a').evaluateAll((links) => links.map((link) => (link as HTMLElement).dataset.for!));
    const pause = (page: Page) => page.waitForTimeout(80);
    /** 장면이 화면에 보이는 만큼 */
    const shown = (page: Page, id: string) => page.evaluate((target) => {
      const { top, bottom, height } = document.getElementById(target)!.getBoundingClientRect();
      return (Math.min(bottom, innerHeight) - Math.max(top, 0)) / Math.min(height, innerHeight);
    }, id);

    for (const viewport of sizes) {
      const size = `${viewport.width}x${viewport.height}`;
      test(`${size}: 누른 점이 커지고, 조금 움직여도 그대로이고, 내리면 차례로 따라간다`, async () => {
        await open(few.url, { viewport, reducedMotion: 'reduce' }, async (page) => {
          const ids = await idsOf(page);
          await page.mouse.move(viewport.width / 2, viewport.height / 2);
          for (const id of ids) {
            await page.locator(`.jump [data-for="${id}"]`).click();
            await pause(page);
            assert.deepEqual(await now(page), [id]);
            await page.mouse.wheel(0, -20);
            await pause(page);
            if ((await shown(page, id)) >= 0.5) assert.deepEqual(await now(page), [id], `${id}에서 조금 움직임`);
          }
          await page.getByRole('link', { name: '맨 위로' }).click();
          await pause(page);
          assert.ok(['', ids[0]].includes((await now(page)).join()), '맨 위');

          const seen = new Set<string>();
          const steps = Math.ceil((await page.evaluate(() => document.body.scrollHeight)) / 100);
          for (let i = 0; i < steps; i++) {
            await page.mouse.wheel(0, 100);
            await page.waitForTimeout(20);
            for (const id of await now(page)) {
              seen.add(id);
              assert.ok((await shown(page, id)) >= 0.5, `${id}가 반도 안 보이는데 켜짐`);
            }
          }
          assert.deepEqual([...seen], ids, '내리기');
        });
      });
    }

    test('주소로 바로 들어오거나, 뒤로 가거나, 다른 곳을 보다 새로고침해도 맞는 점이 커진다', async () => {
      await open(`${normal.url}#car-rental`, { reducedMotion: 'reduce' }, async (page) => {
        const isNow = async (id: string) => {
          await page.locator(`.jump [data-for="${id}"][aria-current]`).waitFor();
          await page.waitForTimeout(300);
          assert.deepEqual(await now(page), [id]);
        };
        await isNow('car-rental');
        await page.locator('.jump [data-for="insurance"]').click();
        await isNow('insurance');
        await page.goBack();
        await isNow('car-rental');
        await page.mouse.move(400, 400);
        await page.mouse.wheel(0, await page.evaluate(() => document.getElementById('insurance')!.getBoundingClientRect().top));
        await isNow('insurance');
        for (let i = 0; i < 3; i++) {
          await page.reload();
          await isNow('insurance');
        }
      });
    });
  });

  test('A7 휴대폰 막대에 가린 글도 조금 더 내리면 보인다', async () => {
    await open(many.url, { viewport: PHONE, reducedMotion: 'reduce' }, async (page) => {
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const last = (await page.getByRole('link', { name: '맨 위로' }).boundingBox())!;
      const jump = (await page.locator('.jump').boundingBox())!;
      assert.ok(last.y + last.height <= jump.y);
    });
  });

  test('느린 인터넷에서 주소로 바로 들어와도 그 프로젝트의 맨 위에서 멈춘다', async () => {
    const context = await browser.newContext({ viewport: PHONE });
    const page = await context.newPage();
    await page.route('**/*.woff2', async (route) => {
      await new Promise((done) => setTimeout(done, 600));
      await route.continue();
    });
    await page.goto(`${normal.url}#parts-design`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const top = await page.locator('#parts-design').evaluate((scene) => scene.getBoundingClientRect().top);
    assert.ok(Math.abs(top) < 2, String(top));

    // 스크롤 막대를 끌면 다른 신호 없이 자리만 바뀐다. 되돌려 놓지 않는다.
    await page.waitForTimeout(1000);
    await page.evaluate(() => scrollBy({ top: 500, behavior: 'instant' }));
    await page.waitForTimeout(300);
    const moved = await page.locator('#parts-design').evaluate((scene) => scene.getBoundingClientRect().top);
    assert.ok(Math.abs(moved + 500) < 2, String(moved));
    await context.close();
  });

  test('눕힌 휴대폰에서도 점 12개가 화면 안에 있다', async () => {
    await open(few.url, { viewport: { width: 812, height: 375 } }, async (page) => {
      const box = (await page.locator('.dots').boundingBox())!;
      assert.ok(box.y >= 0 && box.y + box.height <= 375);
    });
  });

  test('A7 A13 30개여도, 이름이 100자여도 옆으로 밀리지 않고 바로 가기가 화면 안에 있다', async () => {
    for (const viewport of [PHONE, PC]) {
      await open(many.url, { viewport }, async (page) => {
        assert.equal(await page.locator('.scene').count(), 30);
        assert.equal(await sideways(page), 0);
        await page.getByRole('link', { name: '일본' }).click();
        await page.locator('.jump [data-for="japan"][aria-current]').waitFor();
        const jump = (await page.locator('.jump').boundingBox())!;
        assert.ok(jump.x >= 0 && jump.x + jump.width <= viewport.width);
        if (viewport === PC) return;
        // 휴대폰에서는 아래에 있어 글의 옆을 가리지 않는다.
        assert.ok(jump.y > viewport.height - 80);
      });
      await open(normal.url, { viewport }, async (page) => {
        assert.equal(await sideways(page), 0);
        const words = await page.locator('.words').evaluateAll((all) => Math.max(...all.map((e) => e.getBoundingClientRect().right)));
        if (viewport === PHONE) assert.ok(words <= (await page.locator('.jump').boundingBox())!.x);
      });
    }
  });

  test('A12 없는 주소는 깊어도 안내가 나오고 처음으로 갈 수 있다', async () => {
    await open(`${normal.url}projects/old/page`, {}, async (page) => {
      assert.ok(await page.getByText('여기에는 아무것도 없어요').isVisible());
      await page.getByRole('link', { name: '처음으로' }).click();
      assert.equal(page.url(), normal.url);
    });
  });

  test('A13 키보드만으로 바로 가기부터 끝까지 모두 누를 수 있다', async () => {
    await open(normal.url, { reducedMotion: 'reduce' }, async (page) => {
      const targets = await page.locator('a, button, summary').count();
      const visited: string[] = [];
      for (let i = 0; i < targets; i++) {
        await page.keyboard.press('Tab');
        visited.push(await page.evaluate(() => {
          const now = document.activeElement!;
          const line = getComputedStyle(now).outlineStyle;
          return `${[...document.querySelectorAll('a, button, summary')].indexOf(now)} ${line}`;
        }));
      }
      assert.deepEqual(visited, Array.from({ length: targets }, (_, i) => `${i} solid`));

      await page.locator('#insurance summary').focus();
      await page.keyboard.press('Enter');
      assert.ok(await page.locator('#insurance dl').isVisible());
      await page.locator('#insurance .button').focus();
      await page.keyboard.press('Space');
      await page.locator('#insurance .says', { hasText: '바뀐 내용' }).waitFor();
    });
  });

  test('A14 느린 휴대폰 인터넷에서 3초 안에 첫 화면이 보인다', async (t) => {
    const context = await browser.newContext({ viewport: PHONE });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send('Network.enable');
    await session.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 94_000 });
    await page.goto(normal.url);
    const shown = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]!.startTime);
    await page.evaluate(() => document.fonts.ready);
    const all = await page.evaluate(() => performance.now());
    t.diagnostic(`첫 화면 ${Math.round(shown)}ms, 글꼴까지 ${Math.round(all)}ms`);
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
