# 코드 발췌

비공개 앱 저장소에서 발췌한 테스트와 스크립트입니다. 앱의 구성은 [저장소 README](../README.md)에 있습니다. 마이그레이션과 앱 모듈은 포함하지 않아 이 폴더만으로는 실행되지 않습니다.

## 마이그레이션 잠금

운영 데이터베이스에 반영한 마이그레이션 파일이 나중에 수정되지 않도록 검사합니다.

- [`tests/applied-migrations-lock.test.ts`](tests/applied-migrations-lock.test.ts): 이미 반영한 마이그레이션을 수정하거나 반영한 번호 사이에 새 파일을 추가하면 실패합니다. 번호가 중복된 파일도 검사합니다.
- [`scripts/migrations-lock.mjs`](scripts/migrations-lock.mjs): 주석을 제외한 SQL의 SHA-256 해시로 잠금 파일을 만들고 대조합니다. 잠금 번호는 낮출 수 없습니다.

## 함수 재정의 검사

데이터베이스 함수를 재정의할 때 기존 검사나 권한 설정이 누락되었는지 확인합니다.

- [`tests/fn-redefinition-guard.test.ts`](tests/fn-redefinition-guard.test.ts): 직전 정의에 있던 줄이 누락되면 실패합니다. 의도적으로 제거한 줄은 `-- fn-drop-ok: 함수: 이유` 형식으로 사유를 남겨야 통과합니다. 과거에 발생한 사고 네 건을 검출하는지도 확인합니다.
- [`tests/helpers/sql-functions.ts`](tests/helpers/sql-functions.ts): 마이그레이션을 문장 단위로 나누어 함수의 정의를 순서대로 모으고 본문과 `SECURITY DEFINER`, `SET` 설정을 직전 정의와 비교합니다.

## 데이터베이스 권한 검사

- [`tests/integration/db-state.test.ts`](tests/integration/db-state.test.ts): 로컬 데이터베이스의 시스템 카탈로그를 조회해 RLS가 적용되지 않은 테이블, `search_path`를 고정하지 않은 `SECURITY DEFINER` 함수, 쓰기 권한이 열린 뷰, 계정 삭제를 막는 외래 키를 찾습니다. 원본 테스트의 일부입니다.

## 조회 실패 처리 검사

- [`scripts/check-query-error-handling.sh`](scripts/check-query-error-handling.sh): 데이터를 불러오지 못했을 때 오류를 표시하지 않고 빈 값으로 처리하는 코드를 찾아 알립니다. 의도한 처리라면 `degrade-ok` 주석으로 사유를 남깁니다.

## OTA 업데이트

- [`scripts/ota.mjs`](scripts/ota.mjs): 앱 업데이트를 배포하기 전에 lint, 타입, 테스트, 네이티브 코드 변경, 운영에 반영하지 않은 마이그레이션, 번들에 포함된 로컬 주소를 확인합니다. 하나라도 통과하지 못하면 배포를 중단합니다. 운영 서버에 접속하는 코드는 제외했습니다.

## lint 규칙

- [`.eslintrc.js`](.eslintrc.js): 네이티브에서 적용되지 않는 함수형 `style`, 웹에서 표시되지 않는 `Alert.alert`, 날짜가 하루 어긋날 수 있는 `toISOString()` 문자열 자르기를 오류로 처리합니다.
