# 코드 발췌

비공개 앱 저장소에서 [README](../README.md) '엔지니어링' 절의 주장을 뒷받침하는 파일만 골라 옮겼다. 경로는 원래 구조를 줄여 살렸다. 마이그레이션과 앱 모듈이 없어서 이 폴더만으로는 돌지 않는다.

## 마이그레이션 잠금

- [`tests/applied-migrations-lock.test.ts`](tests/applied-migrations-lock.test.ts): prod에 올라간 마이그레이션을 고치거나 그 사이에 새 파일을 끼우면 실패한다. 번호가 겹치는 파일도 막는다.
- [`scripts/migrations-lock.mjs`](scripts/migrations-lock.mjs): 주석을 뺀 SQL의 sha256으로 잠금 파일을 만들고 검사한다. 잠금 번호는 내려가지 않는다.

## 함수 재정의 검사

- [`tests/fn-redefinition-guard.test.ts`](tests/fn-redefinition-guard.test.ts): 함수를 다시 정의한 마이그레이션에서 직전 정의의 줄이 빠지면 실패한다. 일부러 뺀 줄은 `-- fn-drop-ok: 함수: 이유`가 있어야 통과한다. 실제로 있었던 사고 넷을 잡는지도 확인한다.
- [`tests/helpers/sql-functions.ts`](tests/helpers/sql-functions.ts): 마이그레이션을 문장 단위로 나눠 함수 정의를 순서대로 다시 쌓고, 본문 줄과 `SECURITY DEFINER`, `SET`을 직전 정의와 비교한다.

## DB 권한

- [`tests/integration/db-state.test.ts`](tests/integration/db-state.test.ts): 로컬 DB의 시스템 카탈로그를 직접 읽어, RLS가 꺼진 테이블, `search_path`를 고정하지 않은 `SECURITY DEFINER` 함수, 쓰기가 열린 뷰, 계정 삭제를 막는 FK가 있으면 실패한다. 원본 테스트 중 일부만 옮겼다.

## 쿼리 실패 분류

- [`scripts/check-query-error-handling.sh`](scripts/check-query-error-handling.sh): 쿼리 결과를 빈 값으로 받아 넘기는 곳 중 `isError` 처리도 `degrade-ok` 사유도 없는 줄을 찾아 알린다.

## OTA 배포

- [`scripts/ota.mjs`](scripts/ota.mjs): JS만 바뀐 배포 전에 lint, 타입, 테스트, 네이티브 변경, prod에 안 올라간 마이그레이션, 번들에 섞인 로컬 URL을 검사하고 하나라도 걸리면 멈춘다. 운영 서버에 접속하는 부분은 뺐다.

## ESLint 규칙

- [`.eslintrc.js`](.eslintrc.js): 네이티브에서 사라지는 함수형 `style`, 웹에서 아무것도 띄우지 않는 `Alert.alert`, 날짜를 하루 밀리게 하는 `toISOString()` 자르기를 lint 에러로 막는다.
