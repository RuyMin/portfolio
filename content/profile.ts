export const profile = {
  name: '민순홍',
  job: '풀스택 개발자',
  description: '풀스택 개발자 민순홍이 직접 만든 것과 회사에서 한 일',
};

/** [갈래, 기술 이름] */
export const skills: [string, string[]][] = [
  ['백엔드', ['Java', 'Spring Boot', 'Spring Data JPA', 'MyBatis', 'Node.js', 'C#']],
  ['프론트엔드', ['Vue.js', 'JavaScript', 'TypeScript', 'jQuery', 'JSP']],
  ['데이터베이스', ['Oracle', 'DB2', 'MySQL', 'MariaDB', 'PostgreSQL', 'SQL']],
  ['연동·기타', ['REST API', 'gRPC', 'Kafka', 'SAP RFC', 'Excel VBA']],
  ['배포·운영', ['Docker', 'AWS', 'Jenkins', 'ELK']],
];
