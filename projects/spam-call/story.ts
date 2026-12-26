import type { Story } from '../../build/story.ts';

export default {
  era: 'seoul',
  color: 'coral',
  title: '스팸 전화를 가리는 AI 서비스',
  summary: '전화가 스팸인지 AI가 가리는 연구였어요. 서버를 껐다 켜도 걸려 온 통화가 사라지지 않는 것까지 확인했어요.',
  start: '2020-12',
  end: '2022-06',
  demo: 'call',
  more: [
    ['맡은 일', '서버 개발. 통화를 차례로 처리하는 Kafka와, 흐름을 보는 ELK를 직접 설치했어요.'],
    ['어려웠던 점', '통화가 들어오는 대로 AI에게 넘기면서, 서버가 꺼져도 잃지 않아야 했어요.'],
    ['지금 다시 한다면', '서버가 한 대뿐이라 그 서버가 고장 나면 방법이 없었어요. 여러 대로 나누고 싶어요.'],
    ['기간과 기술', '2020.12 ~ 2022.06 · Java, Spring Boot, Kafka, gRPC, ELK, Docker, AWS'],
  ],
} satisfies Story;
