<p align="center">
  <img src="assets/icon.png" width="80" alt="위볼리 아이콘">
</p>

<h1 align="center">위볼리 WeVolley</h1>

<p align="center">
  배구 경기 영상을 분석하고 클럽과 훈련을 관리하는 앱입니다.<br>
  코드 하나로 Android, iOS, 웹을 함께 만듭니다.
</p>

<p align="center">
  <a href="https://play.google.com/store/apps/details?id=com.wevolley.app"><img src="https://img.shields.io/badge/Google_Play-17181A?style=for-the-badge&logo=googleplay&logoColor=C8F135" alt="Google Play"></a>
  <a href="https://apps.apple.com/kr/app/%EC%9C%84%EB%B3%BC%EB%A6%AC-wevolley/id6805284166"><img src="https://img.shields.io/badge/App_Store-17181A?style=for-the-badge&logo=appstore&logoColor=C8F135" alt="App Store"></a>
  <a href="https://wevolley.weaveplay.app"><img src="https://img.shields.io/badge/Web-17181A?style=for-the-badge&logo=googlechrome&logoColor=C8F135" alt="웹"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK_58-C8F135?style=flat-square&logo=expo&logoColor=white&labelColor=17181A" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/React_Native-0.88-C8F135?style=flat-square&logo=react&logoColor=white&labelColor=17181A" alt="React Native 0.88">
  <img src="https://img.shields.io/badge/TypeScript-5.9-C8F135?style=flat-square&logo=typescript&logoColor=white&labelColor=17181A" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Supabase-self--hosted-C8F135?style=flat-square&logo=supabase&logoColor=white&labelColor=17181A" alt="Supabase self-hosted">
  <img src="https://img.shields.io/badge/TanStack_Query-5-C8F135?style=flat-square&logo=reactquery&logoColor=white&labelColor=17181A" alt="TanStack Query 5">
  <img src="https://img.shields.io/badge/AWS-Seoul-C8F135?style=flat-square&labelColor=17181A" alt="AWS Seoul">
</p>

> 소개용 저장소입니다. 앱 코드는 비공개 저장소에 있고 일부를 [code/](code/)에 발췌했습니다. 화면과 설명은 위볼리 2.0 기준입니다.

<p align="center">
  <img src="assets/numbers.png" width="100%" alt="가입자 550, 클럽과 학원 정보 309, 화면 130개 이상, 테이블 120개 이상">
</p>

## 배경

배구 클럽에서는 경기를 스마트폰으로 찍어 둡니다. 그런데 한 시간짜리 영상에서 내가 나온 장면을 찾으려면 처음부터 다시 돌려 봐야 합니다. 클럽 모집 정보는 흩어져 있고 운영진은 일정과 출석, 회비를 따로 챙깁니다.

위볼리는 경기 영상을 플레이 구간(서브부터 득점까지)으로 나눠 필요한 장면만 보게 하고 그 기록을 훈련과 클럽 활동으로 잇습니다.

## 화면

| 플레이 구간 | 내 플레이 | 하이라이트 | 클럽 |
|:---:|:---:|:---:|:---:|
| <img src="assets/screens/plays.png" width="200" alt="경기 영상 아래에 플레이 구간 목록이 시간순으로 나오는 화면"> | <img src="assets/screens/my-plays.png" width="200" alt="내가 나온 플레이와 리시브, 공격, 블로킹 횟수를 모은 화면"> | <img src="assets/screens/highlight.png" width="200" alt="고른 장면에 슬로모션, 공 궤적, 색, 효과를 고르는 화면"> | <img src="assets/screens/club.png" width="200" alt="클럽 정보, 회원, 회비, 신청, 일정을 관리하는 화면"> |
| 영상을 플레이 구간별로 나눔 | 내가 나온 장면과 기록 | 공 궤적과 효과를 넣어 저장 | 일정, 회원, 회비 관리 |

## 주요 기능

- **영상**: 경기 영상을 플레이 구간으로 나누고 내가 나온 장면을 모아 봅니다. 고른 장면에 공 궤적, 슬로모션, 자막을 넣어 하이라이트로 저장합니다.
- **훈련과 기록**: 단계별 훈련 프로그램을 따라 하고 운동과 경기를 날짜별 일지로 남깁니다.
- **클럽 찾기**: 지도, 지역, 이름으로 클럽과 게스트 모집 일정을 찾고 게스트로 신청합니다.
- **클럽 운영**: 일정과 참석 투표, 회원, 회비 장부, 공지를 관리합니다.
- **소통**: 클럽 채팅과 알림을 제공합니다.
- **공유**: 클럽, 일정, 영상 링크를 로그인 없이 엽니다.
- **다국어**: 한국어, 영어, 일본어, 중국어(간체)를 지원합니다.

## 저장소 구성

| 위치 | 내용 |
|---|---|
| [`code/`](code/) | 비공개 저장소에서 발췌한 코드와 파일별 설명 |
| [`code/scripts/`](code/scripts/) | 마이그레이션 잠금, 앱 업데이트 배포, 조회 실패 처리 점검 |
| [`code/tests/`](code/tests/) | 데이터베이스 권한, 마이그레이션, 함수 재정의 검사 |
| [`code/.eslintrc.js`](code/.eslintrc.js) | 플랫폼마다 다르게 동작하는 코드를 막는 lint 규칙 |
| `assets/` | 화면 캡처와 구조도 |

## 아키텍처

<p align="center">
  <img src="assets/architecture.png" width="100%" alt="Android, iOS, 웹 앱이 AWS 서울에서 직접 운영하는 오픈소스 Supabase(Postgres, 인증, 실시간, Edge Functions)와 S3, CloudFront를 씁니다. 기본 분석은 폰에서, 정밀 분석은 GPU 서버에서 하고, 검사와 배포, 백업은 GitHub Actions와 EAS가 맡습니다">
</p>

## 엔지니어링

### 한 코드로 Android, iOS, 웹

- Expo Router 화면 130여 개를 세 플랫폼이 함께 씁니다. 웹은 react-native-web으로 그립니다.
- 지도처럼 플랫폼마다 달라야 하는 부분만 `*.native.tsx`, `*.web.tsx` 파일로 나눕니다.
- 한쪽 플랫폼에서만 깨지는 코드는 ESLint 규칙으로 막습니다. 네이티브에서 사라지는 함수형 `style`, 웹에서 아무것도 띄우지 않는 `Alert.alert`가 그 예입니다. → [`.eslintrc.js`](code/.eslintrc.js)
- 화면 문구는 Lingui로 관리합니다.

### 영상 분석

- 플레이 구간과 공 궤적은 폰에서 분석합니다. 모델은 Core ML(iOS)과 LiteRT(Android)로 앱에 넣었습니다.
- 공을 친 선수와 기술까지 구분하는 정밀 분석은 GPU 서버에서 합니다. 서버는 작업이 있을 때만 켜집니다.
- 큰 영상은 조각으로 나눠 S3에 바로 올립니다. 연결이 끊기면 올라간 조각을 확인하고 나머지만 이어서 올립니다.
- 분석 모델은 [volleyball-vision](https://github.com/hadan-HwH/volleyball-vision)에서 소개합니다.

### 데이터와 권한

- 앱은 supabase-js로 데이터베이스를 직접 쓰고 권한은 데이터베이스가 행 단위(RLS)로 검사합니다. 테이블 120여 개 모두 RLS를 켰고 빠진 테이블이 있으면 통합 테스트가 실패합니다. → [`db-state.test.ts`](code/tests/integration/db-state.test.ts)
- 운영에 반영한 마이그레이션은 SHA-256으로 잠급니다. 고치거나 사이에 새 파일을 끼우면 테스트가 실패합니다. → [`applied-migrations-lock.test.ts`](code/tests/applied-migrations-lock.test.ts), [`migrations-lock.mjs`](code/scripts/migrations-lock.mjs)
- 데이터베이스 함수를 다시 정의할 때 기존 검사나 권한 설정이 빠지면 테스트가 실패합니다. → [`fn-redefinition-guard.test.ts`](code/tests/fn-redefinition-guard.test.ts), [`sql-functions.ts`](code/tests/helpers/sql-functions.ts)
- 화면은 조합만 하고 조회와 변경은 도메인별 훅이 맡습니다. 변경은 화면에 먼저 반영하고 실패하면 되돌립니다.
- 조회 실패 화면이 빠진 곳은 스크립트가 찾습니다. → [`check-query-error-handling.sh`](code/scripts/check-query-error-handling.sh)

### 공유 링크와 알림

- 공유 링크는 로그인 없이 웹으로 열리고 거기서 앱이나 스토어로 이동합니다. 메신저 미리보기는 Edge Function(`share-page`)이 만듭니다.
- 링크가 끊기지 않았는지는 매주 GitHub Actions로 점검합니다.
- 알림은 데이터베이스 트리거가 Edge Function(`send-push`)을 불러 Expo Push로 보냅니다.

### 배포와 품질

- 앱은 EAS로 빌드하고 JS만 바뀐 변경은 OTA로 배포합니다. 테스트 실패, 네이티브 변경, 반영되지 않은 마이그레이션, 로컬 주소가 있으면 배포를 멈춥니다. → [`ota.mjs`](code/scripts/ota.mjs)
- 웹은 GitHub Actions가 S3와 CloudFront에 배포합니다.
- 커밋 전에는 lint와 타입을 검사하고 병합 전에는 테스트 파일 400여 개와 웹 E2E(Playwright), 데이터베이스 통합 테스트를 실행합니다.
- lint 경고는 10개까지만 허용하고 줄어들면 한도도 함께 낮춥니다.

### 인프라

- AWS 서울에서 오픈소스 Supabase를 직접 운영합니다. PostgreSQL, S3 API, Docker 같은 표준만 써서 특정 클라우드에 묶이지 않습니다.
- 데이터베이스는 매일 백업하고 암호화한 사본을 클라우드 밖에도 둡니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 앱 | Expo SDK 58, Expo Router, React Native 0.88, React 19, TypeScript 5.9, NativeWind 4, Reanimated 4, FlashList 2, Lingui 5 |
| 온디바이스 AI | Core ML(iOS), LiteRT(Android), Swift와 Kotlin 네이티브 모듈 |
| 데이터 | TanStack Query 5, supabase-js |
| 백엔드 | 오픈소스 Supabase: PostgreSQL, RLS, Realtime, Edge Functions(Deno), pg_cron, pg_net |
| 인프라 | AWS 서울(EC2, S3, CloudFront), Docker Compose, GitHub Actions, EAS Build, EAS Update |
| 지도 | MapLibre, OpenStreetMap |
| 품질 | ESLint, Prettier, Jest, Playwright, Sentry |

## 관련 저장소와 글

- [volleyball-vision](https://github.com/hadan-HwH/volleyball-vision): 경기 영상을 분석하는 AI
- [기술 블로그](https://blog.sub-co.com): [인프라 이주기](https://blog.sub-co.com/posts/wevolley-infra-migration/), [영상 AI를 폰으로 옮기며](https://blog.sub-co.com/posts/wevolley-on-device-ai/), [위볼리 지도를 오픈소스로](https://blog.sub-co.com/posts/wevolley-open-map/), [2.0 UI/UX 개편](https://blog.sub-co.com/posts/wevolley-v2-uiux/)
