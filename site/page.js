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
  // 누른 곳은 사용자가 직접 움직이기 전까지 그대로 둔다. 짧은 장면은 화면 맨 위까지 못 올 수 있다.
  let chosen = false;

  /** @param {HTMLElement | undefined} now */
  const mark = (now) => {
    for (const link of links) {
      if (now && [now.id, now.dataset.era].includes(link.dataset.for)) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  // 기준선은 맨 위에서 화면 위쪽, 맨 아래에서 화면 아래쪽에 있다. 그래서 모든 프로젝트가 한 번은 걸린다.
  const follow = () => {
    if (chosen) return;
    const line = (innerHeight * scrollY) / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    mark(scrollY > 0 ? scenes.findLast((scene) => scene.getBoundingClientRect().top <= line) : undefined);
  };
  const release = () => (chosen = false);

  /** 바로 가기를 눌렀거나 주소로 바로 들어온 곳 */
  const choose = (hash = location.hash) => {
    const scene = scenes.find(({ id }) => `#${encodeURIComponent(id)}` === hash);
    chosen = scene !== undefined;
    if (scene) mark(scene);
    else follow();
  };

  for (const link of links) link.addEventListener('click', () => choose(link.getAttribute('href') ?? ''));
  for (const act of ['wheel', 'touchmove', 'pointerdown', 'keydown', 'scrollend']) addEventListener(act, release, { passive: true });
  addEventListener('scroll', follow, { passive: true });
  addEventListener('hashchange', () => choose());
  choose();
}

document.documentElement.classList.add('moving');
document.addEventListener('DOMContentLoaded', () => {
  moveOnce();
  markCurrent();
  for (const button of document.querySelectorAll('[data-demo]')) startDemo(/** @type {HTMLElement} */ (button));
});
