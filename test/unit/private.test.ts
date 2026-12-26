import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPrivate } from '../../build/private.ts';

// 이 파일도 검사받으므로 예시를 나눠 적는다.
const samples: [string, string][] = [
  ['전화번호', ['010', '1234', '5678'].join('-')],
  ['전화번호', ['010', '1234', '5678'].join('')],
  ['메일 주소', ['someone', 'example.com'].join('@')],
  ['집 주소', ['어느로', '12길'].join('')],
  ['금액', ['1,000', '만원'].join('')],
  ['받는 돈', ['연', '봉'].join('')],
  ['그만둔 이유', ['퇴', '사'].join('')],
  ['나이나 태어난 해', ['1990', '년생'].join('')],
];

test('A11 개인정보의 종류를 찾아낸다', () => {
  for (const [kind, text] of samples) assert.deepEqual(findPrivate(`앞 ${text} 뒤`), [kind]);
});

test('A11 가리기로 한 이름은 대소문자가 달라도 찾고, 찾은 이름을 말하지 않는다', () => {
  assert.deepEqual(findPrivate('SecretCorp의 일', ['secretcorp']), ['가리기로 한 이름']);
});

test('괜찮은 글은 막지 않는다', () => {
  assert.deepEqual(findPrivate('2016.07 ~ 2016.10 · Java, 개발자 4명, actions/checkout@v7 1+me@users.noreply.github.com noreply@anthropic.com', ['secretcorp']), []);
});
