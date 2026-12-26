# 포트폴리오

2016년부터 만들어 온 프로젝트를 모은 한 페이지. https://ruymin.github.io/portfolio/

## 바꾸는 법
- **새 프로젝트가 저절로 나오게 하기**: GitHub 저장소에 `portfolio`라는 topic을 붙인다. 다음 날 새벽에 나온다. 급하면 Actions에서 "포트폴리오 올리기"를 직접 실행한다.
- **글과 그림을 직접 쓰기**: `projects/<이름>/`에 `story.ts`와 `art.svg`를 넣는다. 저장소 이름과 같으면 하나로 합쳐진다. 바탕색(`color`)은 앞뒤 프로젝트와 다르게 고른다.
- **내 사진 넣기**: `profile/photo.jpg`를 넣는다(1MB까지, 촬영 정보를 지운 JPG).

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
