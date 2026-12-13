# Stock Manager

주식 자산 관리 프로젝트입니다.

## 구성

- Frontend: React + Vite
- Backend: FastAPI
- Database: PostgreSQL

## 백엔드 구조

```text
backend/
├── main.py                  FastAPI 앱과 라우터 등록
├── database.py              PostgreSQL 연결과 실행 로그
├── schemas.py               API 요청·응답 스키마
├── domains/
│   ├── bank/                은행·증권 기준정보
│   ├── nation/              국가 기준정보
│   ├── item_category/       항목·상품 카테고리
│   ├── market/              종목·시세·수집 스케줄·공시
│   ├── trade/               거래내역
│   ├── dividend/            배당 내역과 첨부 파일
│   ├── calendar/            배당 달력
│   └── portfolio/           잔고와 기관별 자산 입력
├── utils/                   여러 기능이 공유하는 코드
├── db_init/                 PostgreSQL·SQLite 테이블 초기화 스크립트
├── migrations/              적용 대상이 있는 기존 DB의 변경 SQL
└── tests/                   자동 테스트
```

각 기능의 라우터, 서비스, SQL은 같은 패키지에서 관리합니다. 전체 앱이 사용하는 미들웨어와 DB 연결, 요청·응답 스키마는 `backend/`에 둡니다. 초기화 스크립트는 `backend/`에서 모듈로 실행합니다. PostgreSQL은 `python -m db_init.create_tables`를 사용합니다. 레거시 SQLite를 초기화할 때만 `python -m db_init.create_tables_sqlite`를 사용하며, 이 명령은 `backend/stock.db`를 대상으로 합니다. 기존 DB에 마이그레이션을 적용하기 전에는 SQL의 변경 대상과 백업 상태를 확인합니다.

## 프런트엔드 자산 관리 폴더

```text
frontend/src/
└── features/
    └── portfolio/
        ├── balance/        잔고 화면, 훅, API 호출
        └── asset-input/    기관별 자산 입력 화면, 훅, API 호출, 스타일
```

프런트엔드 주소는 `/balance`와 `/asset-input`이며, 백엔드 API 경로는 `/balance`와 `/user-institution-inputs`입니다.

## 실행

Python 3.12, Node.js 24, PostgreSQL을 준비합니다. PostgreSQL에 데이터베이스와 접속 계정을 만든 뒤 루트의 `.env.example`을 `.env`로 복사하고 `DB_*` 값을 설정합니다. 빈 데이터베이스를 초기화하려면 해당 계정에 테이블 생성 권한이 필요합니다.

### 백엔드 (PowerShell)

프로젝트 루트에서 실행합니다.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m db_init.create_tables
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

macOS와 Linux에서는 위 명령의 `.\.venv\Scripts\python.exe` 대신 `.venv/bin/python`을 사용합니다. API 문서는 [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)에서 확인할 수 있습니다.

### 프런트엔드

별도 터미널에서 프로젝트 루트 기준으로 실행합니다.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

macOS와 Linux에서는 `npm.cmd` 대신 `npm`을 사용합니다. 브라우저에서 [http://localhost:5173](http://localhost:5173)에 접속합니다.

VS Code에서 `.vscode/tasks.json`이 있는 프로젝트 루트(`stock-manager`)를 폴더로 엽니다. 의존성 설치와 DB 초기화를 마친 뒤 `Ctrl+Shift+P` → `작업: 작업 실행` (`Tasks: Run Task`)을 선택합니다. `실행할 작업 선택` 목록에서 `dev: all`을 선택합니다.

`실행할 빌드 작업 선택` 화면은 `작업: 빌드 작업 실행` (`Tasks: Run Build Task`, 기본 단축키 `Ctrl+Shift+B`)으로 열린 목록입니다. 이 화면에서는 `Esc`를 누르고 명령 팔레트에서 `작업: 작업 실행`을 다시 선택합니다.

- `dev: all` — 백엔드와 프런트엔드 개발 서버를 함께 실행
- `backend: dev` / `frontend: dev` — 개발 서버를 개별 실행
- `frontend: build` — 프런트엔드 배포용 빌드 생성

작업 목록 첫 화면에서 전체 작업을 보려면 VS Code 작업 영역 설정에서 `task.quickOpen.showAll`을 켭니다. Windows에서 PostgreSQL이 WSL에 설치되어 있다면 WSL 터미널을 열어 둔 상태로 `backend: dev` 또는 `dev: all`을 실행합니다.

## 환경 설정

루트 디렉터리에 `.env` 파일을 만들고 `.env.example`을 참고해 DB와 실행 환경을 설정합니다. `.env`와 `기본설정.md`는 로컬 전용 파일로 GitHub에 업로드하지 않습니다.

업로드 경로는 `UPLOAD_DIR` 환경 변수로 설정합니다. 이 경로에 저장된 파일은 API의 `/uploads` URL로 미리보기할 수 있습니다. Windows에서는 기존 `E:\Temp\uploads` 폴더가 있으면 해당 경로를 사용하고, 없으면 `backend/uploads`를 사용합니다. WSL 기본 경로는 `/mnt/c/Temp/uploads`이며 Linux 기본 경로는 `/tmp/stock-manager/uploads`입니다.

## Docker Compose로 실행

Docker와 Compose가 설치된 환경에서 프로젝트 루트로 이동해 실행합니다.

```sh
docker compose up --build -d
docker compose ps -a
```

브라우저에서 [http://localhost:8080](http://localhost:8080)에 접속합니다. API 문서는 [http://localhost:8080/api/docs](http://localhost:8080/api/docs)에서 확인합니다. PostgreSQL이 준비되면 초기화 컨테이너가 테이블을 준비하고, 이어서 FastAPI와 프런트엔드가 시작합니다. `db-init`의 정상 상태는 종료 코드 `0`입니다.

Compose는 기존 로컬 DB와 별도의 PostgreSQL 18 인스턴스를 사용합니다. 프런트엔드만 호스트의 루프백 주소에 공개하고, DB와 API는 컨테이너 네트워크에서 연결합니다. 루트 `.env`에서 선택적으로 `DOCKER_WEB_PORT`, `DOCKER_DB_PASSWORD`, `API_KEY_OPEN_DART`를 설정합니다. DB 비밀번호는 볼륨 최초 생성 전에 정합니다.

PostgreSQL 데이터와 첨부 파일은 각각 `postgres-data`, `uploads` 볼륨에 저장합니다. `docker compose down`으로 컨테이너를 내린 뒤에도 볼륨의 데이터는 유지됩니다. 시작 상태는 `docker compose logs db-init backend`로 확인합니다.

## Supabase PostgreSQL 연결 및 배포

1. Supabase 프로젝트의 **Connect** 화면에서 PostgreSQL 연결 정보를 확인합니다. 백엔드 호스트가 직접 연결에 필요한 네트워크를 지원하면 Direct connection을 사용하고, IPv4만 사용할 수 있는 장기 실행 서버는 Session pooler 정보를 사용합니다.
2. 백엔드 환경에 연결 정보의 호스트, 포트, DB 이름, 사용자, 비밀번호를 각각 `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`로 설정합니다. Session pooler는 화면에 표시되는 프로젝트 식별자가 포함된 사용자명을 사용합니다. 프로젝트의 CA 인증서를 내려받아 `DB_SSLMODE=verify-full`과 `DB_SSLROOTCERT=<인증서 경로>`를 설정합니다.
3. 신규 DB에서는 `backend/`에서 백엔드 설치 단계의 `python -m db_init.create_tables`를 실행합니다. 기존 DB를 옮길 때는 원본을 백업한 뒤 테스트용 대상 DB에서 데이터와 스키마를 복원하고 초기화 스크립트를 실행합니다. 기존 UUID를 비롯한 식별자와 참조 관계를 유지하고, 종목·거래·배당 건수와 주요 잔고를 원본과 대조합니다. 배당 첨부 파일은 DB와 별도로 복원합니다.
4. FastAPI는 `backend` 디렉터리를 작업 경로로 하여 `python -m uvicorn main:app --host 0.0.0.0 --port 8000`으로 실행합니다. `UPLOAD_DIR`을 영속 볼륨에 둡니다. DB 접속 정보와 외부 API 키는 백엔드 환경에 설정합니다. 현재 API는 개인용 구성이므로 접근 제한이 적용된 환경에 배포하고, Supabase Data API를 사용하지 않는 전용 프로젝트라면 Data API를 비활성화합니다.
5. 프런트엔드는 `VITE_API_BASE_URL`에 배포된 HTTPS API 주소를 지정한 뒤 `npm ci`와 `npm run build`를 실행합니다. `frontend/dist`를 정적 호스팅에 배포하고 앱 경로를 `index.html`로 연결하는 SPA fallback을 설정합니다. 백엔드 `CORS_ORIGINS`에는 프런트엔드의 실제 HTTPS origin을 지정합니다.
6. 배포 후 종목 목록, 거래·배당 목록, 첨부 파일, 잔고, 자산 입력을 확인합니다. 데이터 대조에 실패하면 쓰기 전환을 보류하고 이전 앱과 DB 연결을 유지합니다. 전환 후 기록이 추가된 경우 해당 변경을 별도로 보존한 뒤 복구합니다.

[Supabase PostgreSQL 연결 안내](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Vite 정적 배포 안내](https://vite.dev/guide/static-deploy)

## 보유 종목 평가

- 잔고는 삭제되지 않은 거래의 매수 수량에서 매도 수량을 뺀 값이며, 1주 이상 보유한 종목을 표시합니다.
- 취득원가는 기관별로 오래된 매수분부터 매도했다고 가정하고, 남은 매수분의 거래금액을 잔여 수량에 비례해 합산합니다. 거래금액은 종목 시장 통화의 총액으로 해석합니다. 별도 수수료 필드가 없으므로 거래금액에 기록된 수수료만 포함됩니다.
- 평가액은 마지막으로 저장된 시세에 보유 수량을 곱합니다. 평가손익은 시세와 취득원가의 통화가 일치할 때 계산합니다. 원화 환산에는 마지막으로 저장된 해당 통화의 원화 환율을 사용하며, 상세 화면에 시세와 환율 수집 시각을 표시합니다.

## 검증

- 백엔드 디렉터리에서 가상환경의 Python으로 `python -m unittest discover -s tests`를 실행합니다.
- 프런트엔드 디렉터리에서 `npm run lint`와 `npm run build`를 각각 실행합니다.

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


# cd D:\project\stock-manager\backend
# .\.venv-win\Scripts\python.exe -m uvicorn main:app --reload --port 8001

# cd D:\project\stock-manager\frontend
# npm.cmd run dev