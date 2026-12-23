<p align="center">
  <img src="assets/hero.png" width="100%" alt="위볼리. 폰으로 찍은 배구 경기, AI가 정리합니다. 한 시간 경기를 플레이별로 나누고 내 장면으로 하이라이트를 만듭니다">
</p>

<h1 align="center">위볼리 WeVolley</h1>

<p align="center">
  스마트폰으로 찍은 배구 경기를 AI로 분석하는 앱입니다.<br>
  기획, 디자인, 개발, AI 모델 학습, 인프라 운영까지 혼자 합니다.
</p>

<p align="center">
  <a href="https://play.google.com/store/apps/details?id=com.wevolley.app"><img src="https://img.shields.io/badge/Google_Play-17181A?style=for-the-badge&logo=googleplay&logoColor=C8F135" alt="Google Play"></a>
  <a href="https://apps.apple.com/kr/app/%EC%9C%84%EB%B3%BC%EB%A6%AC-wevolley/id6805284166"><img src="https://img.shields.io/badge/App_Store-17181A?style=for-the-badge&logo=appstore&logoColor=C8F135" alt="App Store"></a>
  <a href="https://wevolley.weaveplay.app"><img src="https://img.shields.io/badge/Web-17181A?style=for-the-badge&logo=googlechrome&logoColor=C8F135" alt="웹"></a>
  <a href="https://blog.sub-co.com"><img src="https://img.shields.io/badge/Tech_Blog-17181A?style=for-the-badge&logo=rss&logoColor=C8F135" alt="기술 블로그"></a>
</p>

<p align="center">
  <a href="#배경">배경</a> |
  <a href="#화면">화면</a> |
  <a href="#기술적-과제와-해결">기술적 과제와 해결</a> |
  <a href="#아키텍처">아키텍처</a> |
  <a href="#품질-관리">품질 관리</a> |
  <a href="#기술-스택">기술 스택</a> |
  <a href="#관련-글과-저장소">관련 글</a>
</p>

> 소개용 저장소입니다. 앱 코드는 비공개이고 일부를 [code/](code/)에 발췌했습니다. 화면과 설명은 위볼리 2.0 기준입니다.

<p align="center">
  <img src="assets/numbers.png" width="100%" alt="회원 550명, 온디바이스 AI 정확도 98.1%(서버 분석과 비교), AWS 이전 22분, 조회 응답 33ms(옮기기 전 105ms)">
</p>

## 개요

| 항목 | 내용 |
|---|---|
| 서비스 | Android, iOS, 웹. 회원 550명, 클럽과 학원 정보 309곳 |
| 역할 | 기획, 디자인, 앱과 서버 개발, AI 모델 학습, 인프라 운영(1인) |
| 핵심 기능 | 경기 영상 분석, 하이라이트 제작, 훈련 기록, 클럽 운영 |
| 주요 기술 | React Native(Expo), TypeScript, PostgreSQL(Supabase), AWS, PyTorch, Core ML, LiteRT |

## 배경

배구 클럽에서는 경기를 스마트폰으로 찍어 둡니다. 그런데 한 시간짜리 영상에서 내가 나온 장면을 찾으려면 처음부터 다시 돌려 봐야 합니다. 클럽 모집 정보는 흩어져 있고 운영진은 일정과 출석, 회비를 따로 챙깁니다.

위볼리는 경기 영상을 플레이 구간(서브부터 득점까지)으로 나눠 필요한 장면만 보게 하고 그 기록을 훈련과 클럽 활동으로 잇습니다.

## 화면

| 플레이 구간 | 내 플레이 | 하이라이트 | 클럽 |
|:---:|:---:|:---:|:---:|
| <img src="assets/screens/plays.png" width="200" alt="경기 영상 아래에 플레이 구간 목록이 시간순으로 나오는 화면"> | <img src="assets/screens/my-plays.png" width="200" alt="내가 나온 플레이와 리시브, 공격, 블로킹 횟수를 모은 화면"> | <img src="assets/screens/highlight.png" width="200" alt="고른 장면에 슬로모션, 공 궤적, 색, 효과를 고르는 화면"> | <img src="assets/screens/club.png" width="200" alt="클럽 정보, 회원, 회비, 신청, 일정을 관리하는 화면"> |
| 영상을 플레이 구간별로 나눔 | 내가 나온 장면과 기록 | 공 궤적과 효과를 넣어 저장 | 일정, 회원, 회비 관리 |

### 주요 기능

- **영상 분석**: 경기 영상을 플레이 구간으로 나누고 공의 궤적을 찾습니다. 기본 분석은 폰에서, 공을 친 선수와 기술까지 구분하는 정밀 분석은 GPU 서버에서 합니다.
- **하이라이트**: 고른 장면에 공 궤적, 슬로모션, 자막을 넣어 영상으로 저장합니다.
- **훈련과 기록**: 단계별 훈련 프로그램을 따라 하고 운동과 경기를 날짜별 일지로 남깁니다.
- **클럽**: 지도에서 클럽과 게스트 모집 일정을 찾습니다. 운영진은 일정과 참석, 회원, 회비, 공지를 관리합니다.
- **공유**: 클럽, 일정, 영상 링크를 로그인 없이 엽니다.
- **다국어**: 한국어, 영어, 일본어, 중국어(간체)를 지원합니다.

## 기술적 과제와 해결

### 1. 서버 없이 폰에서 영상 분석, 서버 대비 정확도 98.1%

<p align="center">
  <img src="assets/on-device-ai.png" width="100%" alt="서버 GPU에서 쓰던 모델을 폰에 맞게 변환했습니다. 정확도는 서버 분석과 비교해 98.1%, 한 시간 영상 분석은 갤럭시 S23에서 약 10분, 기본 분석의 서버 GPU 비용은 0원">
</p>

- **어려움**: 분석을 받으려면 수 GB짜리 경기 원본을 서버에 먼저 올려야 했습니다. 이용이 늘수록 GPU와 저장 공간 비용도 함께 늘어나는 구조였습니다.
- **해결**: 학습한 모델을 Core ML(iOS)과 LiteRT(Android)로 변환해 앱에 넣었습니다. 폰에서 측정해 보니 속도를 막은 것은 모델이 아니라 영상을 풀고 줄이는 과정이었습니다. 이 과정을 폰에 맞게 다시 만들었습니다.
- **결과**: 정확도는 서버 분석과 비교해 98.1%입니다. 갤럭시 S23에서 한 시간 영상을 약 10분에 분석하고 서버 GPU 비용은 들지 않습니다.
- **글**: [영상 AI를 폰으로 옮기며](https://blog.sub-co.com/posts/wevolley-on-device-ai/)

### 2. 배구 전용 AI 모델 학습, 플레이 구간 84%, 공을 친 순간 85% 탐지

- **어려움**: 공을 친 순간은 60fps 영상에서도 한두 프레임에만 남습니다. 범용 AI로도 찾을 수 있었지만 비용을 8분의 1로 줄인 방식으로도 한 시간 경기에 약 10만 원이 들었습니다.
- **해결**: 경기 영상으로 학습 데이터를 만들고 전용 모델을 학습했습니다. 정확도는 사람이 검수한 경기와 비교해 측정합니다.
- **결과**: 네 경기에서 플레이 구간의 84%, 공을 친 순간의 85%를 찾았습니다. 공을 친 선수를 맞힌 비율은 66%에서 82%로 올랐습니다.
- **저장소와 글**: [volleyball-vision](https://github.com/hadan-HwH/volleyball-vision), [AI 모델링을 직접 하기로 결심한 이유](https://blog.sub-co.com/posts/wevolley-ai-modeling/)

### 3. 22분 만에 AWS로 이전, 조회 응답 3배 개선

<p align="center">
  <img src="assets/aws-migration.png" width="100%" alt="쓰기 중단 0분, 새 서버에 복원 7분, 웹 전환 12분, 앱 전환 22분. 같은 조회의 응답은 105ms에서 33ms로 줄었습니다">
</p>

- **어려움**: 관리형 서비스는 영상 전송량과 회원 수에 따라 요금이 늘어납니다. 영상 기능을 열면 가장 빨리 커질 비용이었습니다.
- **해결**: 클라우드 여섯 곳을 같은 구성으로 비교해 정했습니다. 오픈소스 Supabase를 직접 운영하고 PostgreSQL, S3 호환 저장소, Docker 같은 표준만 써서 벤더 종속을 피했습니다. 복원 과정은 스크립트로 만들어 미리 연습했고, 회원이 다시 로그인하지 않도록 로그인 서명 키를 유지했습니다.
- **결과**: 쓰기를 멈춘 지 22분 만에 웹과 앱을 새 서버로 전환했습니다. 같은 조회의 응답은 105ms에서 33ms로 빨라졌습니다.
- **글**: [인프라 이주기](https://blog.sub-co.com/posts/wevolley-infra-migration/), [백엔드를 옮긴 22분](https://blog.sub-co.com/posts/wevolley-infra-migration-2/)

### 4. 앱 코드 35% 감소, 일지 여는 시간 1.57초에서 0.07초로 단축

- **어려움**: 기능이 늘면서 화면이 복잡해졌고 일지 하나를 여는 데 1.57초가 걸렸습니다.
- **해결**: 핵심 기능을 세 가지로 좁히고 나머지를 걷어 냈습니다. 서버 응답을 기다리지 않고 화면에 먼저 반영하는 낙관적 업데이트를 적용했습니다.
- **결과**: 앱 코드가 35% 줄었고 일지를 여는 시간은 0.07초가 됐습니다(모바일 네트워크 지연을 가정한 측정).
- **글**: [위볼리 디자인 회고](https://blog.sub-co.com/posts/wevolley-design-retro/)

### 5. 코드 하나로 Android, iOS, 웹 운영

- **어려움**: 같은 코드가 플랫폼마다 다르게 동작했습니다. 웹에서는 보이는 스타일이 폰에서 사라지고, 폰에서 뜨는 알림창이 웹에서는 뜨지 않았습니다.
- **해결**: 겪은 문제를 lint 규칙과 테스트로 만들어 같은 코드가 다시 들어오지 못하게 했습니다([`.eslintrc.js`](code/.eslintrc.js)). 지도처럼 플랫폼마다 달라야 하는 부분만 파일을 나눴습니다.
- **결과**: 화면 130여 개를 세 플랫폼이 함께 쓰고 4개 언어로 제공합니다.

### 6. 데이터베이스 변경 실수를 테스트로 차단

- **어려움**: 앱이 데이터베이스에 직접 접근하는 구조라, 권한 규칙 하나가 빠지면 다른 회원의 정보가 보일 수 있습니다. 운영에 반영한 변경 파일을 나중에 고치면 서버마다 상태가 달라집니다.
- **해결**: 사람이 기억하는 대신 테스트가 막도록 했습니다.

| 막는 실수 | 코드 |
|---|---|
| 권한 규칙(RLS)이 꺼진 테이블 | [`db-state.test.ts`](code/tests/integration/db-state.test.ts) |
| 운영에 반영한 마이그레이션을 고치거나 사이에 끼워 넣기 | [`applied-migrations-lock.test.ts`](code/tests/applied-migrations-lock.test.ts), [`migrations-lock.mjs`](code/scripts/migrations-lock.mjs) |
| 함수를 다시 정의하면서 기존 검사나 권한 설정을 빠뜨리기 | [`fn-redefinition-guard.test.ts`](code/tests/fn-redefinition-guard.test.ts), [`sql-functions.ts`](code/tests/helpers/sql-functions.ts) |

- **결과**: 테이블 120여 개 전부에 권한 규칙을 적용했고, 빠뜨린 변경은 병합 전에 드러납니다.

## 아키텍처

<p align="center">
  <img src="assets/architecture.png" width="100%" alt="Android, iOS, 웹 앱이 AWS 서울에서 직접 운영하는 오픈소스 Supabase(Postgres, 인증, 실시간, Edge Functions)와 S3, CloudFront를 씁니다. 기본 분석은 폰에서, 정밀 분석은 GPU 서버에서 하고, 검사와 배포, 백업은 GitHub Actions와 EAS가 맡습니다">
</p>

- 앱은 데이터베이스와 실시간 기능을 직접 쓰고, 권한은 데이터베이스가 행 단위로 검사합니다.
- 큰 영상은 조각으로 나눠 저장소에 바로 올립니다. 연결이 끊기면 올라간 조각을 확인하고 나머지만 이어서 올립니다.
- GPU 서버는 작업이 있을 때만 켜집니다. 서버에 상태를 남기지 않아 다른 GPU 서버로 바꿀 수 있습니다.
- 공유 링크는 로그인 없이 웹 화면으로 열리고 거기서 앱이나 스토어로 이동합니다. 메신저 미리보기는 Edge Functions가 만듭니다.

## 품질 관리

| 시점 | 확인하는 것 |
|---|---|
| 커밋 전 | 바뀐 파일의 lint, 전체 타입 검사 |
| 병합 전 | lint, 타입, 테스트 등 자동 검사 7종, 데이터베이스 통합 테스트, 웹 E2E(Playwright) |
| 앱 업데이트 전 | 테스트 실패, 네이티브 변경, 반영되지 않은 마이그레이션, 로컬 주소가 있으면 중단([`ota.mjs`](code/scripts/ota.mjs)) |
| 운영 중 | 오류 수집(Sentry), 데이터베이스 매일 백업, 클라우드 밖 암호화 사본 |

- 테스트 파일은 400여 개입니다. 버그를 고칠 때는 같은 버그를 잡는 테스트를 함께 추가합니다.
- 조회가 실패했을 때의 화면을 빠뜨린 곳은 스크립트가 찾아 알립니다([`check-query-error-handling.sh`](code/scripts/check-query-error-handling.sh)).
- lint 경고는 10개까지만 허용하고, 줄어들면 한도도 함께 낮춥니다.

## 기술 스택

| 영역 | 기술 |
|---|---|
| 앱 | React Native 0.88, Expo SDK 58, Expo Router, React 19, TypeScript 5.9, NativeWind, Reanimated, FlashList |
| 온디바이스 AI | Core ML(iOS), LiteRT(Android), Swift와 Kotlin 네이티브 모듈 |
| 데이터 | TanStack Query 5, supabase-js |
| 백엔드 | 오픈소스 Supabase 직접 운영: PostgreSQL, RLS, Realtime, Edge Functions(Deno), pg_cron |
| 인프라 | AWS 서울(EC2, S3, CloudFront), Docker Compose, GitHub Actions, EAS Build, EAS Update |
| 지도, 번역 | MapLibre, OpenStreetMap, Lingui |
| 품질 | Jest, Playwright, ESLint, Sentry |

## 관련 글과 저장소

| 주제 | 링크 |
|---|---|
| 영상 AI | [volleyball-vision](https://github.com/hadan-HwH/volleyball-vision), [AI 모델링을 직접 하기로 결심한 이유](https://blog.sub-co.com/posts/wevolley-ai-modeling/), [영상 AI를 폰으로 옮기며](https://blog.sub-co.com/posts/wevolley-on-device-ai/) |
| 인프라 | [인프라 이주기](https://blog.sub-co.com/posts/wevolley-infra-migration/), [백엔드를 옮긴 22분](https://blog.sub-co.com/posts/wevolley-infra-migration-2/), [운영 파이프라인, 전과 후](https://blog.sub-co.com/posts/wevolley-infra-migration-3/) |
| 기획과 디자인 | [위볼리 디자인 회고](https://blog.sub-co.com/posts/wevolley-design-retro/), [2.0 UI/UX 개편](https://blog.sub-co.com/posts/wevolley-v2-uiux/) |
| 지도 | [위볼리 지도를 오픈소스로](https://blog.sub-co.com/posts/wevolley-open-map/) |
| QA | [구현과 QA를 한 번에](https://blog.sub-co.com/posts/wevolley-qa-process/) |
