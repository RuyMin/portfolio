import type { Story } from '../../build/story.ts';

export default {
  era: 'japan',
  color: 'green',
  title: '자동차 부품 설계 시스템',
  summary: '엑셀 칸마다 흩어진 자동차 부품 계산을 하나의 시스템으로 옮겼어요. 프로젝트 리더를 맡았어요.',
  start: '2018-01',
  end: '2020-10',
  more: [
    ['맡은 일', '프로젝트 리더 겸 개발. 일정, 일 나누기, 코드 살피기, 배포까지 맡았어요.'],
    ['어려웠던 점', '일본 고객의 요구를 직접 듣고, 한국 개발자와 일본 고객 사이를 이어야 했어요.'],
    ['배운 점', '엑셀 모양을 그대로 옮기기보다, 일이 어떻게 흘러가는지 먼저 이해해야 해요.'],
    ['기간과 기술', '2018.01 ~ 2020.10 · Java, C#, Oracle, Excel VBA'],
  ],
} satisfies Story;
