import type { Made } from '../build/content.ts';

/** 직접 만든 것. 위에서부터 차례로 크게 나온다. 그림은 content/images/에 둔다. */
export const made: Made[] = [
  {
    repo: 'project-board',
    title: 'project-board',
    summary: '여러 프로젝트가 어디까지 진행됐는지 한 화면에서 보는 PC용 도구입니다.',
    // 사진 속 프로젝트 이름은 예시로 지은 것이다.
    screen: { wide: 'board.png', narrow: 'board-narrow.png', alt: 'project-board에서 프로젝트 하나를 연 화면' },
    features: [
      { title: '내 차례인 일', text: '내 답을 기다리는 프로젝트를 맨 위에 노란색으로 보여줍니다.', image: 'board-turn.png' },
      { title: '지금 단계', text: '아이디어부터 운영까지 12단계 중 어디까지 왔는지 한눈에 보여줍니다.', image: 'board-stage.png' },
      { title: '작업 기록과 문서', text: '폴더를 뒤지지 않아도 날짜별 기록과 기획서를 바로 읽을 수 있습니다.', image: 'board-docs.png' },
    ],
    notes: [
      ['맡은 일', '무엇을 만들지 정하고 화면 디자인을 골랐습니다. 코드는 AI로 작성했습니다.'],
      ['신경 쓴 점', 'AI가 만든 결과를 그대로 믿지 않았습니다. 다른 AI에게 점검을 맡겨 결함 13개를 찾았고, 모두 고쳤습니다.'],
      ['사용한 기술', 'TypeScript, Vue.js, Node.js'],
    ],
  },
];
