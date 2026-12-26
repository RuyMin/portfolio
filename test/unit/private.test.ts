import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPrivate } from '../../build/private.ts';
import { WORDS } from '../helpers.ts';

// 이 파일도 검사받으므로 예시를 나눠 적는다.
const samples: [string, string][] = [
  ['전화번호', ['010', '1234', '5678'].join('-')],
  ['전화번호', ['010', '1234', '5678'].join('')],
  ['전화번호', ['+82 10', '1234', '5678'].join('-')],
  ['전화번호', ['010', '1234', '5678'].join(' - ')],
  ['전화번호', ['02', '123', '4567'].join('-')],
  ['메일 주소', ['someone', 'example.com'].join('@')],
  ['집 주소', ['어느로', '12길'].join('')],
  ['집 주소', ['어느로', '123'].join(' ')],
  ['집 주소', ['어느길', '12-3'].join(' ')],
  ['금액', ['5천만', '원'].join(' ')],
  ['금액', ['1,000', '만원'].join('')],
  ['받는 돈', ['연', '봉'].join('')],
  ['그만둔 이유', ['퇴', '사'].join('')],
  ['그만둔 이유', ['퇴', '직'].join('')],
  ['나이나 태어난 해', ['90', '년생'].join('')],
  ['나이나 태어난 해', ['생년월', '일 1990.01.02'].join('')],
  ['나이나 태어난 해', ['35', '세입니다'].join('')],
  ['나이나 태어난 해', ['1990', '년생'].join('')],
];

test('A11 개인정보의 종류를 찾아낸다', () => {
  for (const [kind, text] of samples) assert.deepEqual(findPrivate(`앞 ${text} 뒤`, WORDS), [kind], text);
});

test('A11 가리기로 한 이름은 대문자, 띄어쓰기, 줄바꿈, 풀어 쓴 한글이어도 찾고, 그 이름을 말하지 않는다', () => {
  for (const text of ['SecretCorp의 일', 'secret corp', '비밀 회사', '비밀\n회사', '비밀회사'.normalize('NFD')]) {
    assert.deepEqual(findPrivate(text, WORDS), ['가리기로 한 이름'], text);
  }
});

test('괜찮은 글은 막지 않는다', () => {
  for (const text of [
    '2016.07 ~ 2016.10 · Java, 개발자 4명, 12세대, 20세기',
    'actions/checkout@v7 1+me@users.noreply.github.com noreply@anthropic.com',
    '앞으로 3개, 새 길 2곳, 프로젝트로 30개까지, 차례로 2번',
    'M60 270a180 180 0 0 1 360 0z',
  ]) assert.deepEqual(findPrivate(text, WORDS), [], text);
});
