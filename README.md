<p align="center">
  <img src="assets/icon.png" width="80" alt="위볼리 아이콘">
</p>

<h1 align="center">위볼리 WeVolley</h1>

<p align="center">
  배구 경기 영상 분석부터 훈련 기록, 클럽 운영까지 연결하는 플랫폼
</p>

<p align="center">
  <a href="https://play.google.com/store/apps/details?id=com.wevolley.app"><img src="https://img.shields.io/badge/Google_Play-24292F?style=flat-square&logo=googleplay&logoColor=white" alt="Google Play"></a>
  <a href="https://apps.apple.com/kr/app/%EC%9C%84%EB%B3%BC%EB%A6%AC-wevolley/id6805284166"><img src="https://img.shields.io/badge/App_Store-24292F?style=flat-square&logo=appstore&logoColor=white" alt="App Store"></a>
  <a href="https://wevolley.weaveplay.app"><img src="https://img.shields.io/badge/Web-24292F?style=flat-square&logo=googlechrome&logoColor=white" alt="웹"></a>
</p>

## 프로젝트 소개

배구 클럽에서는 경기를 스마트폰으로 촬영하지만, 긴 영상에서 자신의 플레이를 찾아 확인하기는 어렵습니다. 클럽 정보와 모집 일정은 여러 채널에 흩어져 있고 운영진은 참석과 회비를 별도로 관리합니다.

위볼리는 경기 영상을 플레이 구간으로 나누어 분석하고 그 결과를 개인 훈련과 클럽 활동으로 연결하는 앱입니다. Android, iOS, 웹을 하나의 코드베이스로 개발하며 한국어, 영어, 일본어, 중국어 간체를 지원합니다.

이 저장소에는 앱의 구성과 구현 방식을 정리한 문서와 앱에서 발췌한 [코드](code/)가 있습니다. 전체 소스는 비공개입니다. 화면은 위볼리 2.0 기준입니다.

## 주요 기능

| 기능 | 설명 |
|---|---|
| 경기 영상 분석 | 서브부터 득점까지의 플레이 구간을 자동으로 나누고 구간별로 서브, 리시브, 토스, 공격의 흐름을 표시합니다. |
| 하이라이트 제작 | 선택한 장면에 공 궤적, 슬로모션, 자막을 적용해 영상으로 저장합니다. |
| 훈련 프로그램 | 배구 기본기와 체력 훈련을 단계별로 제공하고 운동 기록을 날짜별 일지로 관리합니다. |
| 클럽 탐색 | 지도에서 클럽과 게스트 모집 일정을 검색하고 참가를 신청합니다. |
| 클럽 운영 | 회원, 일정, 참석, 회비, 공지를 관리하고 클럽 채팅을 제공합니다. |

| 경기 영상 분석 | 하이라이트 제작 | 훈련 프로그램 |
|:---:|:---:|:---:|
| <img src="assets/screens/analysis.png" width="250" alt="서브, 리시브, 토스, 공격의 흐름을 선으로 표시하고 그 아래에 플레이 구간을 시간순으로 나열한 화면"> | <img src="assets/screens/highlight.png" width="250" alt="하이라이트의 길이, 슬로모션, 공 궤적, 색, 효과를 고르는 편집 화면"> | <img src="assets/screens/training.png" width="250" alt="언더 리시브 훈련 프로그램의 소개와 단계 목록 화면"> |
| **클럽 탐색** | **클럽 운영** | **일정과 참석** |
| <img src="assets/screens/club-map.png" width="250" alt="지도에 클럽 위치가 표시되고 아래에 가까운 순서로 클럽이 나열된 화면"> | <img src="assets/screens/club.png" width="250" alt="클럽 정보, 회원, 공지, 회비, 일정 메뉴와 달력이 있는 클럽 관리 화면"> | <img src="assets/screens/event.png" width="250" alt="교류전 일정의 시간과 장소, 참석 인원, 참석 여부를 고르는 단추가 있는 화면"> |

## 시스템 구성

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-dark.svg">
  <img src="assets/architecture-light.svg" width="100%" alt="Android, iOS, 웹 앱이 기기에서 플레이 구간과 공 궤적을 분석하고, AWS 서울의 S3와 CloudFront로 영상을, Supabase로 데이터를 주고받는다. 정밀 분석은 GPU 서버가 맡고, 테스트와 배포, 알림, 오류 수집에는 GitHub Actions, EAS, Expo Push, Sentry를 사용한다">
</picture>
</p>

- **클라이언트**: Expo Router 기반 단일 코드베이스입니다. 지도와 영상 처리처럼 플랫폼별 구현이 필요한 모듈만 `.native`와 `.web` 파일로 분리합니다.
- **영상 분석**: 플레이 구간과 공 궤적은 Core ML과 LiteRT 모델로 기기에서 분석합니다. 선수와 기술은 GPU 서버에서 식별합니다.
- **영상 업로드**: 파일을 조각으로 나누어 S3에 직접 전송합니다. 연결이 끊기면 남은 조각부터 이어서 전송합니다.
- **접근 제어**: 클라이언트가 Supabase를 통해 데이터베이스에 직접 접근하므로 모든 테이블에 행 단위 보안(RLS)을 적용합니다.
- **알림**: 데이터베이스 트리거가 Edge Function을 호출해 Expo Push로 알림을 발송합니다.
- **테스트와 배포**: 병합 전에 단위, 데이터베이스 통합, 웹 E2E 테스트를 실행합니다. 앱은 EAS Build와 OTA로, 웹은 GitHub Actions로 배포합니다.

## 공개 코드

운영 중 발생할 수 있는 오류를 병합과 배포 전에 차단하는 테스트와 스크립트입니다. 파일별 설명은 [`code/README.md`](code/README.md)에 있습니다.

| 파일 | 역할 |
|---|---|
| [`applied-migrations-lock.test.ts`](code/tests/applied-migrations-lock.test.ts) | 운영에 반영한 마이그레이션이 수정되었는지 검사 |
| [`fn-redefinition-guard.test.ts`](code/tests/fn-redefinition-guard.test.ts) | 데이터베이스 함수를 재정의할 때 기존 검사나 권한 설정이 누락되었는지 검사 |
| [`db-state.test.ts`](code/tests/integration/db-state.test.ts) | RLS가 적용되지 않은 테이블과 쓰기 권한이 열린 뷰 검사 |
| [`check-query-error-handling.sh`](code/scripts/check-query-error-handling.sh) | 조회 실패 화면이 누락된 코드 탐색 |
| [`ota.mjs`](code/scripts/ota.mjs) | OTA 업데이트 전 테스트, 네이티브 변경, 미반영 마이그레이션 확인 |
| [`.eslintrc.js`](code/.eslintrc.js) | 특정 플랫폼에서 동작하지 않는 코드 제한 |

## 기술 스택

| 영역 | 기술 |
|---|---|
| 클라이언트 | Expo SDK 58, React Native 0.88, React 19, TypeScript 5.9, Expo Router, NativeWind, Reanimated |
| 데이터 | TanStack Query, supabase-js, Lingui |
| 온디바이스 | Core ML, LiteRT, Swift, Kotlin |
| 백엔드 | Supabase, PostgreSQL, Edge Functions(Deno) |
| 인프라 | AWS EC2, S3, CloudFront, Docker Compose |
| 지도 | MapLibre, OpenStreetMap |
| 품질 | Jest, Playwright, ESLint, Sentry, GitHub Actions |

## 관련 저장소와 글

- [volleyball-vision](https://github.com/hadan-HwH/volleyball-vision): 위볼리의 경기 영상 분석 모델
- [영상 AI를 폰으로 옮기며](https://blog.sub-co.com/posts/wevolley-on-device-ai/): 온디바이스 분석 구현 과정
- [위볼리 지도를 오픈소스로](https://blog.sub-co.com/posts/wevolley-open-map/): 지도 구축 과정
- [인프라 이주기](https://blog.sub-co.com/posts/wevolley-infra-migration/): AWS 서울 이전 과정
- [2.0 UI/UX 개편](https://blog.sub-co.com/posts/wevolley-v2-uiux/): 화면 구조와 디자인 개편 과정
