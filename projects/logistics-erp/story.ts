import type { Story } from '../../build/story.ts';

export default {
  era: 'seoul',
  color: 'mint',
  title: '물류 회사의 새 ERP',
  summary: '쓰던 회사 시스템을 새것으로 옮기는 일이었어요. 한국, 멕시코, 러시아의 서로 다른 세금계산서를 한곳에 담았어요.',
  start: '2022-07',
  end: '2023-01',
  more: [
    ['맡은 일', '세 나라의 세금계산서와 직원 출장 화면, SAP와 자료를 주고받는 기능을 만들었어요.'],
    ['어려웠던 점', '같은 세금계산서라도 나라마다 세금 규칙이 달랐어요. 국내외 담당자와 숫자가 맞는지 함께 확인했어요.'],
    ['배운 점', '모두 같은 부분과 나라마다 다른 부분을 처음에 나눠 두는 것이 중요해요.'],
    ['기간과 기술', '2022.07 ~ 2023.01 · Java, Spring Boot, JavaScript, MySQL, SAP RFC'],
  ],
} satisfies Story;
