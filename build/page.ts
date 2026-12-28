import { profile, skills } from '../content/profile.ts';
import { isPublic, othersOf, sortJobs, type Job, type Made } from './content.ts';
import type { Repo } from './github.ts';
import { html, type Html } from './html.ts';
import { BASE, OWNER } from './paths.ts';

// 우리 주소에서 온 파일만 쓴다. 코드는 하나도 돌리지 않는다.
const POLICY = "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'";
const GITHUB = `https://github.com/${OWNER}`;

const image = (name: string) => `${BASE}images/${name}`;
const dots = (day: string) => day.replaceAll('-', '.');
const outside = (url: string, text: string) => html`<a href="${url}" target="_blank" rel="noreferrer">${text}</a>`;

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
</head>
<body>
${body}
</body>
</html>
`.text;
}

const madeView = ({ repo, title, summary, screen, features, notes }: Made, open: boolean) => html`<article>
<div class="hero"><div class="inside">
<div class="intro"><h2>${title}</h2><div>
<p>${summary}</p>
<p class="code">${open ? outside(`${GITHUB}/${repo}`, 'GitHub에서 코드 보기') : '코드는 아직 공개하지 않았습니다.'}</p>
</div></div>
<picture><source media="(max-width: 760px)" srcset="${image(screen.narrow)}"><img src="${image(screen.wide)}" alt="${screen.alt}"></picture>
</div></div>
<div class="inside features">${features.map(
  (one) => html`<section><img src="${image(one.image)}" alt=""><h3>${one.title}</h3><p>${one.text}</p></section>`,
)}</div>
<dl class="inside notes">${notes.map(([name, text]) => html`<div><dt>${name}</dt><dd>${text}</dd></div>`)}</dl>
</article>
`;

const rows = (title: string, items: { when: string; name: string | Html; text: string }[]) => html`<section class="part"><div class="inside">
<h2>${title}</h2>
<ul class="rows">${items.map(({ when, name, text }) => html`<li><span>${when}</span><h3>${name}</h3><p>${text}</p></li>`)}</ul>
</div></section>
`;

export function mainPage(made: Made[], jobs: Job[], repos: Repo[]) {
  const others = othersOf(made, repos);
  return layout(
    `${profile.name}, ${profile.job}`,
    profile.description,
    html`<header class="inside"><h1>${profile.name}</h1><p>${profile.job}</p>${outside(GITHUB, 'GitHub')}</header>
<main>
${made.map((one) => madeView(one, isPublic(one, repos)))}
${others.length > 0 &&
    rows('그 밖에 만든 것', others.map(({ name, summary, pushed }) => ({ when: dots(pushed), name: outside(`${GITHUB}/${name}`, name), text: summary })))}
<section class="part"><div class="inside">
<h2>보유 기술</h2>
<dl class="skills">${skills.map(([kind, names]) => html`<div><dt>${kind}</dt>${names.map((name) => html`<dd>${name}</dd>`)}</div>`)}</dl>
</div></section>
${rows('회사에서 한 일', sortJobs(jobs).map(({ start, end, title, summary }) => ({ when: `${dots(start)}~${dots(end)}`, name: title, text: summary })))}
</main>`,
  );
}

export function lostPage() {
  return layout(
    `없는 페이지 - ${profile.name}`,
    '없는 페이지입니다.',
    html`<main class="inside lost">
<h1>없는 페이지입니다</h1>
<p>주소가 바뀌었거나 잘못 적힌 주소입니다.</p>
<p><a href="${BASE}">처음으로</a></p>
</main>`,
  );
}
