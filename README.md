# 포트폴리오

직접 만든 것과 회사에서 한 일을 모은 한 페이지. https://ruymin.github.io/portfolio/

## 바꾸는 법
- **새 프로젝트가 저절로 나오게 하기**: GitHub 저장소에 `portfolio`라는 topic을 붙인다. 다음 날 아침까지 "그 밖에 만든 것"에 나온다. 급하면 Actions에서 "포트폴리오 올리기"를 직접 실행한다.
- **만든 것을 크게 소개하기**: `content/made.ts`에 적고 그림을 `content/images/`에 둔다. `repo`와 같은 이름의 저장소에 `portfolio` topic을 붙이면 코드 링크가 저절로 생긴다.
- **회사에서 한 일**: `content/career.ts`에 한 줄을 더한다.
- **소개와 보유 기술**: `content/profile.ts`를 고친다.

## 앞 버전
움직이는 그림이 있던 첫 버전은 `color-hill` 표시(tag)로 남겨 두었다.

## 가릴 이름
공개하면 안 되는 이름은 이 저장소에 적지 않는다. GitHub의 비밀 칸(Actions secret) `PRIVATE_WORDS`에 한 줄에 하나씩 넣는다. 비어 있으면 새 화면을 올리지 않고 멈춘다.

## 내 PC에서
```
npm ci --ignore-scripts
npm start            # 만들고 열어 보기
npm test             # 작은 시험
npm run test:screen  # Edge로 화면 시험
npm run guard        # 올리기 전 개인정보 검사. "한 번 볼 것"은 막지 않으니 읽고 정한다
```
