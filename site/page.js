// 움직임, 바로 가기 표시, 눌러 보는 그림. 이 파일이 없어도 글과 그림은 모두 보인다.

/** 누르면 차례로 바뀌는 모습. [그림의 모습, 다음까지 기다리는 시간, 할 말] */
/** @type {Record<string, [string, number, string?][]>} */
const DEMOS = {
  save: [
    ['start', 300, ''],
    ['first-saves', 600],
    ['first-saved', 900, '파란 옷 사람이 먼저 저장했어요.'],
    ['second-tries', 500],
    ['second-told', 0, '초록 옷 사람에게는 "바뀐 내용이 있어요"라고 알려요. 사라진 것은 없어요.'],
  ],
  call: [
    ['ringing', 850, '전화가 왔어요.'],
    ['checking', 1000, 'AI가 목소리를 살펴보는 중이에요.'],
    ['spam', 0, '스팸이에요. 받지 않아도 돼요.'],
  ],
};

const wait = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));

/** @param {HTMLElement} button */
function startDemo(button) {
  const scene = /** @type {HTMLElement} */ (button.closest('.scene'));
  const says = /** @type {HTMLElement} */ (scene.querySelector('.says'));
  const steps = DEMOS[button.dataset.demo ?? ''] ?? [];
  let playing = false;
  button.addEventListener('click', async () => {
    if (playing) return;
    playing = true;
    for (const [step, ms, words] of steps) {
      scene.dataset.step = step;
      if (words !== undefined) says.textContent = words;
      await wait(ms);
    }
    playing = false;
  });
}

function moveOnce() {
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('seen');
        watcher.unobserve(target);
      }
    },
    { threshold: 0.2 },
  );
  for (const art of document.querySelectorAll('.art')) watcher.observe(art);
}

function markCurrent() {
  const links = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('.jump a')]);
  const scenes = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('.scene')]);
  const header = /** @type {HTMLElement | null} */ (document.querySelector('header'));
  if (!header) return;

  /** @param {HTMLElement} now */
  const mark = (now) => {
    for (const link of links) {
      if ([now.id, now.dataset.era].includes(link.dataset.for)) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  /** 장면이 화면에 보이는 만큼. 다 보이거나 화면을 가득 채우면 1. @param {HTMLElement} part */
  const shownPart = (part) => {
    const { top, bottom, height } = part.getBoundingClientRect();
    return (Math.min(bottom, innerHeight) - Math.max(top, 0)) / Math.min(height, innerHeight);
  };
  /** 가장 온전히 보이는 곳. 같으면 위에서 볼 때는 위쪽, 끝에 가까울수록 아래쪽 것. */
  const findNow = () => {
    const eye = (innerHeight * scrollY) / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const away = (/** @type {HTMLElement} */ part) => {
      const { top, bottom } = part.getBoundingClientRect();
      return Math.max(top - eye, eye - bottom, 0);
    };
    return [header, ...scenes].reduce((best, part) => {
      const more = shownPart(part) - shownPart(best);
      return more > 0.01 || (more > -0.01 && away(part) < away(best)) ? part : best;
    });
  };

  // 누른 곳은 반 넘게 보이는 동안 그대로 둔다.
  /** @type {HTMLElement | undefined} */
  let chosen;
  let arriving = false;
  const follow = () => {
    if (chosen && (arriving || shownPart(chosen) >= 0.5)) return;
    chosen = undefined;
    mark(findNow());
  };
  const sceneOf = (/** @type {string} */ hash) => scenes.find(({ id }) => `#${encodeURIComponent(id)}` === hash);
  const choose = (/** @type {string} */ hash) => {
    chosen = sceneOf(hash);
    arriving = chosen !== undefined;
    if (chosen) mark(chosen);
    else follow();
  };

  for (const link of links) link.addEventListener('click', () => choose(link.getAttribute('href') ?? ''));
  let touched = false;
  for (const act of ['wheel', 'touchmove', 'pointerdown', 'keydown']) {
    addEventListener(act, () => {
      arriving = false;
      touched = true;
    }, { passive: true });
  }
  addEventListener('scrollend', () => (arriving = false));
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow, { passive: true });
  // 누른 것이 아니라 "뒤로"나 "맨 위로"로 바뀐 주소
  addEventListener('hashchange', () => {
    if (chosen !== sceneOf(location.hash)) choose('');
  });

  // 새로고침이나 "뒤로"는 보던 곳으로 돌아가므로 주소보다 화면을 믿는다.
  const [visit] = /** @type {PerformanceNavigationTiming[]} */ (performance.getEntriesByType('navigation'));
  choose(visit?.type === 'navigate' ? location.hash : '');
  // 글꼴이 늦게 오면 글의 높이가 바뀌어 자리가 어긋난다. 글꼴이 오고 움직임이 멈춘 뒤 한 번 더 맞춘다.
  const first = chosen;
  const settle = () => {
    if (first && !touched && document.readyState === 'complete' && document.fonts.status === 'loaded') {
      first.scrollIntoView({ behavior: 'instant' });
    }
  };
  addEventListener('load', async () => {
    await document.fonts.ready;
    settle();
    // 그 뒤에 움직이는 것은 사용자다.
    setTimeout(() => (touched = true), 1000);
  });
  addEventListener('scrollend', settle);
}

document.documentElement.classList.add('moving');
document.addEventListener('DOMContentLoaded', () => {
  moveOnce();
  markCurrent();
  for (const button of document.querySelectorAll('[data-demo]')) startDemo(/** @type {HTMLElement} */ (button));
});
