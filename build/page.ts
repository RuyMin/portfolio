import type { profile as Profile } from '../profile/profile.ts';
import { html, raw, type Html } from './html.ts';
import { BASE } from './paths.ts';
import type { Scene } from './scenes.ts';
import { ERAS, type Era } from './story.ts';

/** 이보다 많으면 점 대신 시기 이름을 보여준다. */
const DOTS_MAX = 12;
const HILLS = [
  'M0 20V8C14 0 30 0 48 9 68 19 86 17 100 9V20z',
  'M0 20V6C22 20 48 22 70 10 84 3 94 3 100 7V20z',
];
const DEMO_BUTTONS = { save: '둘 다 저장해 보기', call: '전화 걸어 보기' };
const DEMO_QUESTIONS = { save: '그때 푼 문제: 두 사람이 같은 계약을 동시에 고치면?', call: '' };
// 우리 주소에서 온 파일만 쓴다. 다른 곳의 코드는 브라우저가 막는다.
const POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'";

type Person = typeof Profile;

function layout(title: string, description: string, body: Html) {
  return html`<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${POLICY}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="icon" href="${BASE}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${BASE}font/font.css">
<link rel="stylesheet" href="${BASE}style.css">
<script src="${BASE}page.js"></script>
</head>
<body>
${body}
</body>
</html>
`.text;
}

const hill = (index: number, color: string) =>
  html`<svg class="hill ${color}" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="${HILLS[index % 2]}"/></svg>`;

function jumpMenu(scenes: Scene[]) {
  if (scenes.length <= DOTS_MAX) {
    return html`<nav class="jump dots" aria-label="프로젝트 바로 가기">${scenes.map(
      ({ id, title }) => html`<a href="#${encodeURIComponent(id)}" data-for="${id}" title="${title}" aria-label="${title}"></a>`,
    )}</nav>`;
  }
  const eras = [...new Set(scenes.map(({ era }) => era))];
  const first = (era: Era) => scenes.find((scene) => scene.era === era)!.id;
  return html`<nav class="jump eras" aria-label="시기 바로 가기">${eras.map(
    (era) => html`<a href="#${encodeURIComponent(first(era))}" data-for="${era}">${ERAS[era].short}</a>`,
  )}</nav>`;
}

function nameTag({ name, job }: Person, face: Html) {
  return html`<div class="name-tag"><div class="face">${face}</div><p><strong>${name}</strong><span>${job}</span></p></div>`;
}

function demo(kind: NonNullable<Scene['demo']>) {
  const question = DEMO_QUESTIONS[kind];
  return html`${question && html`<p class="question">${question}</p>`}
<button type="button" class="button" data-demo="${kind}">${DEMO_BUTTONS[kind]}</button>
<p class="says" aria-live="polite"></p>`;
}

const more = (rows: Scene['more']) =>
  html`<details><summary>더 보기</summary><dl>${rows.map(([name, text]) => html`<dt>${name}</dt><dd>${text}</dd>`)}</dl></details>`;

function sceneView(scene: Scene, index: number, next: string) {
  return html`<section class="scene ${scene.color} ${scene.auto && 'auto'}" id="${scene.id}" data-era="${scene.era}">
<div class="inside">
<div class="words">
<p class="when">${ERAS[scene.era].name}, ${scene.when}</p>
<h2>${scene.title}</h2>
${scene.summary && html`<p class="summary">${scene.summary}</p>`}
${scene.demo && demo(scene.demo)}
${scene.more.length > 0 && more(scene.more)}
${scene.url && html`<a class="link" href="${scene.url}" target="_blank" rel="noreferrer">GitHub에서 코드 보기</a>`}
</div>
<div class="art">${raw(scene.art)}</div>
</div>
${hill(index, next)}
</section>
`;
}

export function mainPage(person: Person, face: Html, hero: string, scenes: Scene[]) {
  return layout(
    `${person.name}, ${person.job}`,
    person.description,
    html`${jumpMenu(scenes)}
<header id="top">
<div class="inside">
${nameTag(person, face)}
<h1>${person.title.map((line, i) => html`${i > 0 && html`<br>`}${line}`)}</h1>
<div class="art">${raw(hero)}</div>
</div>
${hill(1, scenes[0]?.color ?? 'white')}
</header>
<main>
${scenes.map((scene, i) => sceneView(scene, i, scenes[i + 1]?.color ?? 'white'))}</main>
<footer><h2>여기서 시작했어요</h2><p>끝까지 봐 주셔서 고마워요.</p><a class="link" href="#top">맨 위로</a></footer>`,
  );
}

export function lostPage(person: Person, art: string) {
  return layout(
    `없는 페이지 - ${person.name}`,
    '없는 페이지입니다.',
    html`<main class="lost yellow">
<div class="art">${raw(art)}</div>
<h1>여기에는 아무것도 없어요</h1>
<p>주소가 바뀌었거나 없는 페이지예요.</p>
<a class="button" href="${BASE}">처음으로</a>
</main>`,
  );
}
