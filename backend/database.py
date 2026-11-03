"""PostgreSQL 연결과 SQL 실행 로그 기능을 제공한다."""

import os
from datetime import datetime

import psycopg2
from psycopg2.extras import RealDictCursor


def load_env_file():
    """프로젝트 루트의 환경 변수를 읽어 현재 프로세스에 설정한다."""
    env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")

    if not os.path.exists(env_path):
        return

    with open(env_path, "r", encoding="utf-8") as env_file:
        for raw_line in env_file:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue

            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")

            if key and not os.getenv(key):
                os.environ[key] = value


load_env_file()


def log(message):
    """밀리초 타임스탬프를 붙여 데이터베이스 로그를 출력한다."""
    now = datetime.now()
    timestamp = (
        f"({now.strftime('%Y%m%d_%H%M%S')}"
        f"_{str(now.microsecond)[:3]}"
        f")"
    )
    print(f"[{timestamp}] {message}")


class LoggingCursor(RealDictCursor):
    """SQL 실행과 조회 결과를 기록하는 딕셔너리 커서."""

    def execute(self, query, vars=None):
        """실행 SQL과 매개변수를 기록한 뒤 쿼리를 실행한다."""
        clean_sql = " ".join(str(query).split())

        log(f"[SQL] {clean_sql}")

        if vars:
            log(f"[PARAM] {vars}")

        return super().execute(query, vars)

    def fetchone(self):
        """단일 조회 결과를 기록하고 반환한다."""
        result = super().fetchone()
        log(f"[RESULT] {result}")
        return result

    def fetchall(self):
        """전체 조회 결과를 기록하고 반환한다."""
        result = super().fetchall()
        log(f"[RESULT] {result}")
        return result

def get_conn():
    """로그 커서를 사용하는 PostgreSQL 연결을 생성한다."""
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "5432")),
        dbname=os.getenv("DB_NAME", "devdb"),
        user=os.getenv("DB_USER", "dev"),
        password=os.getenv("DB_PASSWORD", "dev1234"),
        cursor_factory=LoggingCursor
    )