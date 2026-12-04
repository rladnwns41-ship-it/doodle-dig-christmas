# 눈덩이 대작전

크리스마스 기념 2D 실시간 눈싸움 웹게임. 눈을 굴려 큰 눈덩이를 만들수록 피해가 커져요.

## 조작
| PC | 모바일 | 동작 |
|---|---|---|
| WASD | 왼쪽 화면 드래그 | 이동 |
| 클릭 | 큰 버튼 톡 | 던지기 (탄 없으면 눈 뭉치기) |
| 클릭 꾹 / 스페이스 / 우클릭 | 큰 버튼 꾹 | 눈덩이 굴리기 → 떼면 발사 |
| E | 아이템 버튼 | 아이템 사용 |
| 1~4 | 감정 버튼 | 감정 표현 |
| Tab | - | 점수판 |

## 구조
```
index.html        화면 마크업
css/              base · lobby · overlay(결과/점수판/메뉴) · controls(HUD 버튼/터치)
js/boot.js        아틀라스·매니페스트 로드 후 아래 파일을 순서대로 실행
js/config.js      설정·상수·유틸        js/sim.js     이동·굴리기·던지기·아이템·판정
js/assets.js      스프라이트 준비        js/events.js  네트워크 이벤트 처리
js/audio.js       효과음·음악            js/bots.js    봇 AI·호스트(라운드·아이템)
js/snow.js        눈 지형               js/net.js     Firebase 동기화·위치 예측
js/map.js         맵·울타리·충돌         js/render.js  렌더링·HUD·카메라
js/state.js       게임 상태·파티클        js/ui.js      로비·점수판·결과
js/input.js       입력·조준 보조          js/main.js    게임 루프
assets/           atlas.png, manifest.json, sfx/*.mp3
```

## 배포 (Render)
1. Render 대시보드 → New → Blueprint → 이 저장소 선택 (`render.yaml` 사용)
   - 또는 New → Static Site, Build Command `echo ok`, Publish Directory `./`
2. Firebase 콘솔 → take-off-the-board → Realtime Database 생성 후 `database.rules.json` 내용을 규칙에 추가
3. 방 공유: `https://<배포주소>/?room=코드`

DB 주소는 기본 리전(미국·싱가포르·유럽)을 자동으로 찾아요. 다른 주소면 `?db=https://...` 로 지정.

## 크레딧
그래픽·효과음: [Kenney.nl](https://kenney.nl) (CC0) · 음악: 3xBlast "Happy synths loop" (CC0, OpenGameArt)
