import type { Story } from '../../build/story.ts';

export default {
  era: 'lab',
  color: 'yellow',
  title: '주식 신호 봇',
  summary: '흩어진 종목 정보를 모아 텔레그램으로 보내 주는 개인 프로젝트예요.',
  start: '2026-05',
  repo: 'stock-signal_v2',
  more: [
    ['맡은 일', '기획부터 개발, 배포까지 혼자 했어요.'],
    ['어려웠던 점', 'AI의 답은 물을 때마다 조금씩 달랐어요. 마지막 분류는 AI에게 맡기지 않고 점수로 정하게 했어요.'],
    ['기간과 기술', '2026.05 · Python, FastAPI, Kafka, PostgreSQL, Docker'],
  ],
} satisfies Story;
