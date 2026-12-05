# Stock Manager

주식 자산 관리 프로젝트입니다.

## 구성

- Frontend: React + Vite
- Backend: FastAPI
- Database: PostgreSQL

## 백엔드 계층

- `backend/routers/`: HTTP 경로, 요청 파라미터·스키마, 응답 연결
- `backend/services/`: 도메인 업무 처리와 DB·외부 API 호출
- `backend/sql/`: 기존 SQL 쿼리 정의

## 실행

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
uvicorn main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## 환경 설정

루트 디렉터리에 `.env` 파일을 만들고 `.env.example`을 참고해 DB와 실행 환경을 설정합니다. `.env`와 `기본설정.md`는 로컬 전용 파일로 GitHub에 업로드하지 않습니다.

업로드 경로는 `UPLOAD_DIR` 환경 변수로 설정합니다. 기본 경로는 Windows에서 `C:\Temp\uploads`, WSL에서 `/mnt/c/Temp/uploads`, Linux에서 `/tmp/stock-manager/uploads`입니다.

## 공통 개발 규칙

- 프론트엔드와 백엔드의 성공 응답은 `result: "success"`와 `message`를 사용합니다.
- 오류 응답은 `result: "error"`와 사용자에게 표시 가능한 `message`를 사용합니다.
- 프론트엔드 HTTP 오류는 `axiosInstance`가 Axios 오류를 정규화하며, UI는 `getApiErrorMessage()`로 사용자 메시지를 추출합니다.
- 백엔드의 미처리 예외는 상세 원인을 노출하지 않고 공통 500 응답을 반환합니다.
- 런타임 로그는 `print` 대신 Python `logging`을 사용합니다.
- 프론트엔드에서는 `console.log`와 `console.debug`를 사용하지 않습니다. 오류 로그는 `console.error`, 경고는 `console.warn`만 사용합니다.
- 입력값 정규화, 날짜, 통화 포맷은 프론트엔드의 공통 유틸과 백엔드의 공통 유틸을 사용합니다.

## OpenDART 공시 재무·배당 조회

- 프론트엔드의 `공시 재무·배당` 메뉴에서 국내 6자리 종목코드의 사업·분기·반기 보고서를 조회합니다.
- 루트 `.env`에 `API_KEY_OPEN_DART=<발급받은 인증키>`를 설정합니다. 인증키는 백엔드에서만 사용하며 브라우저 응답에 포함하지 않습니다.
- 종목 코드 목록은 OpenDART 기업 고유번호 API에서 프로세스 메모리에 캐시하며, 조회 결과는 저장하지 않습니다.
- 배당 내역은 `alotMatter.json`, 주요 재무 계정은 `fnlttSinglAcnt.json`에서 조회합니다. 제공 기간과 데이터는 OpenDART 보고서 기준을 따릅니다.
- API 안내: [배당에 관한 사항](https://opendart.fss.or.kr/guide/detail.do?apiGrpCd=DS002&apiId=2019005), [단일회사 주요계정](https://opendart.fss.or.kr/guide/detail.do?apiGrpCd=DS003&apiId=2019016)