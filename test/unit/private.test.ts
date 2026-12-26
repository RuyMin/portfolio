import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findDoubtful, findPrivate } from '../../build/private.ts';
import { WORDS } from '../helpers.ts';

// 이 파일도 검사받으므로 예시를 나눠 적는다.
const certain: [string, string[]][] = [
  ['전화번호', ['010-', '1234-5678']],
  ['전화번호', ['010', '12345678']],
  ['전화번호', ['010 - ', '1234 - 5678']],
  ['전화번호', ['02-', '123-4567']],
  ['전화번호', ['0507-', '1234-5678']],
  ['전화번호', ['+82 ', '10-1234-5678']],
  ['전화번호', ['+82 (0)', '10-1234-5678']],
  ['전화번호', ['090-', '1234-5678']],
  ['전화번호', ['+81 ', '90-1234-5678']],
  ['전화번호', ['０１０', '-1234-5678']],
  ['주민등록번호', ['900102-', '1234567']],
  ['메일 주소', ['someone', '@example.com']],
];
const doubtful: [string, string[]][] = [
  ['주소', ['어느로', ' 123']],
  ['주소', ['어느동', ' 123-4']],
  ['주소', ['101동', ' 1203호']],
  ['돈', ['50,000,000', '원']],
  ['돈', ['월', '급 300만']],
  ['그만둔 이유', ['퇴', '사']],
  ['나이나 태어난 해', ['1990', '년 출생']],
  ['나이나 태어난 해', ['36', '살']],
  ['나이나 태어난 해', ['생', '일은 1월']],
];

test('A11 분명한 개인정보는 막는다', () => {
  for (const [kind, parts] of certain) assert.deepEqual(findPrivate(`앞 ${parts.join('')} 뒤`, WORDS), [kind], parts.join('|'));
});

test('A11 헷갈리는 것은 막지 않고 사람에게 보여준다', () => {
  for (const [kind, parts] of doubtful) {
    const text = `앞 ${parts.join('')} 뒤`;
    assert.deepEqual(findPrivate(text, WORDS), [], text);
    assert.ok(findDoubtful(text)[0]?.startsWith(kind), text);
  }
});

test('A11 가리기로 한 이름은 대문자, 띄어쓰기, 줄바꿈, 숨은 글자, 풀어 쓴 한글이어도 찾고, 그 이름을 말하지 않는다', () => {
  for (const text of ['SecretCorp의 일', 'secret corp', '비밀 회사', '비밀\n회사', '비밀\u200b회사', '비밀회사'.normalize('NFD')]) {
    assert.deepEqual(findPrivate(text, WORDS), ['가리기로 한 이름'], text);
  }
});

test('A8 괜찮은 글은 막지 않는다', () => {
  for (const text of [
    '가로 1920, 세로 1080 화면',
    '추가로 2022.07부터, 비용 1만 원',
    '30세 미만, 12세대, 20세기',
    ['퇴', '직연금 계산기'].join(''),
    '2016.07 ~ 2016.10 · Java, 개발자 4명',
    'actions/checkout@v7 1+me@users.noreply.github.com noreply@anthropic.com',
    'M60 270a180 180 0 0 1 360 0z',
    '2026-12-26T01:02:03 +0900 1798257724',
  ]) assert.deepEqual(findPrivate(text, WORDS), [], text);
});
