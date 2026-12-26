import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPersonal, hasSecretWord, loadSecretWords } from '../../build/private.ts';
import { WORDS } from '../helpers.ts';

// 이 파일도 목록에 나오지 않게 예시를 나눠 적는다.
const samples: [string, string[]][] = [
  ['전화번호', ['Tel.010-', '1234-5678']],
  ['전화번호', ['82-10-', '1234-5678']],
  ['전화번호', ['02-', '123-4567']],
  ['메일', ['someone', '@example.com']],
  ['주소', ['어느로', ' 123']],
  ['돈', ['월', ' 300', '만']],
  ['그만둔 이유', ['권고사', '직']],
  ['나이나 태어난 해', ['1990', '년 1월 2일', '생']],
  ['나이나 태어난 해', ['1990', '.01.02 ', '출생']],
  ['나이나 태어난 해', ['36', '살']],
];

test('A11 개인정보처럼 보이는 것은 막지 않고 보여준다', () => {
  for (const [kind, parts] of samples) {
    const text = `앞 ${parts.join('')} 뒤`;
    assert.ok(!hasSecretWord(text, WORDS), text);
    assert.ok(findPersonal(text).some((one) => one.startsWith(kind)), text);
  }
});

test('A11 가리기로 한 이름은 대문자, 띄어쓰기, 줄바꿈, 숨은 글자, 풀어 쓴 한글이어도 막는다', () => {
  for (const text of ['SecretCorp의 일', 'secret corp', '비밀 회사', '비밀\n회사', '비밀\u200b회사', '비밀회사'.normalize('NFD')]) {
    assert.ok(hasSecretWord(text, WORDS), text);
  }
});

test('A11 두 글자 이름은 붙여 쓴 것만 막는다', () => {
  assert.ok(hasSecretWord('가나의 일', ['가나']));
  assert.ok(!hasSecretWord('내가 나선 일', ['가나']));
});

test('A11 가릴 이름 목록이 비었거나 없으면 멈춘다', async () => {
  const before = process.env.PRIVATE_WORDS;
  try {
    process.env.PRIVATE_WORDS = '';
    await assert.rejects(loadSecretWords('없는 파일'), /목록이 없어/);
    process.env.PRIVATE_WORDS = '# 설명\nSecretCorp\r\n\n';
    assert.deepEqual(await loadSecretWords('없는 파일'), ['secretcorp']);
  } finally {
    if (before === undefined) delete process.env.PRIVATE_WORDS;
    else process.env.PRIVATE_WORDS = before;
  }
});
