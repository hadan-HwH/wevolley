# 코드 발췌

비공개 앱 저장소에서 [README](../README.md)의 설명을 뒷받침하는 파일만 골라 옮겼습니다. 폴더 구조는 원래 저장소를 따랐습니다. 마이그레이션과 앱 모듈은 옮기지 않아서 이 폴더만으로는 실행되지 않습니다.

## 마이그레이션 잠금

운영에 반영한 데이터베이스 변경 파일이 나중에 바뀌지 않게 막습니다.

- [`tests/applied-migrations-lock.test.ts`](tests/applied-migrations-lock.test.ts): 운영에 반영한 마이그레이션을 고치거나 그 사이에 새 파일을 끼우면 실패합니다. 번호가 겹치는 파일도 막습니다.
- [`scripts/migrations-lock.mjs`](scripts/migrations-lock.mjs): 주석을 뺀 SQL의 SHA-256으로 잠금 파일을 만들고 검사합니다. 잠금 번호는 내려가지 않습니다.

## 함수 재정의 검사

데이터베이스 함수를 다시 정의할 때 기존 검사나 권한 설정이 빠지지 않게 막습니다.

- [`tests/fn-redefinition-guard.test.ts`](tests/fn-redefinition-guard.test.ts): 다시 정의한 함수에서 직전 정의의 줄이 빠지면 실패합니다. 일부러 뺀 줄은 `-- fn-drop-ok: 함수: 이유`를 적어야 통과합니다. 실제로 있었던 사고 네 건을 잡는지도 확인합니다.
- [`tests/helpers/sql-functions.ts`](tests/helpers/sql-functions.ts): 마이그레이션을 문장 단위로 나눠 함수 정의를 순서대로 쌓고, 본문 줄과 `SECURITY DEFINER`, `SET`을 직전 정의와 비교합니다.

## 데이터베이스 권한

- [`tests/integration/db-state.test.ts`](tests/integration/db-state.test.ts): 로컬 데이터베이스의 시스템 카탈로그를 직접 읽습니다. RLS가 꺼진 테이블, `search_path`를 고정하지 않은 `SECURITY DEFINER` 함수, 쓰기가 열린 뷰, 계정 삭제를 막는 외래 키가 있으면 실패합니다. 원본 테스트 중 일부만 옮겼습니다.

## 조회 실패 처리

- [`scripts/check-query-error-handling.sh`](scripts/check-query-error-handling.sh): 조회 결과를 빈 값으로 받아 넘기는 곳 중 `isError` 처리도, `degrade-ok` 사유도 없는 줄을 찾아 알립니다.

## 앱 업데이트(OTA)

- [`scripts/ota.mjs`](scripts/ota.mjs): 심사 없이 나가는 업데이트를 올리기 전에 lint, 타입, 테스트, 네이티브 변경, 운영에 반영되지 않은 마이그레이션, 번들에 섞인 로컬 주소를 검사하고 하나라도 걸리면 멈춥니다. 운영 서버에 접속하는 부분은 뺐습니다.

## lint 규칙

- [`.eslintrc.js`](.eslintrc.js): 네이티브에서 사라지는 함수형 `style`, 웹에서 아무것도 띄우지 않는 `Alert.alert`, 날짜를 하루 밀리게 하는 `toISOString()` 자르기를 lint 오류로 막습니다.
