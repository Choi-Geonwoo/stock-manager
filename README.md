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