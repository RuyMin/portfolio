import type { Story } from '../../build/story.ts';

export default {
  era: 'lab',
  color: 'sky',
  title: 'project-board',
  summary: '내 PC에 흩어진 프로젝트를 한눈에 보는 화면. AI와 함께 처음부터 끝까지 만든 첫 결과물이에요.',
  start: '2026-12',
  more: [
    ['맡은 일', '무엇을 만들지 정하고, 화면을 보고 고르는 일. 코드는 AI가 썼어요.'],
    ['어려웠던 점', 'AI가 만든 것을 그대로 믿을 수는 없었어요. 만들지 않은 다른 AI에게 점검을 맡겼더니 결함 13개가 나왔고, 모두 고쳤어요.'],
    ['기간과 기술', '2026.12 · TypeScript, Vue, Node.js'],
  ],
} satisfies Story;
