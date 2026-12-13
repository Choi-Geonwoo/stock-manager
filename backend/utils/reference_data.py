"""기준정보의 중복 코드 검사와 엑셀 일괄 등록을 처리한다."""

import pandas as pd

from database import database_connection
from utils.utils import clean_filter


def insert_unique_master_data(
    cur,
    *,
    key,
    code,
    name,
    useyn,
    count_query,
    insert_query,
):
    """중복 코드 검사와 저장을 수행하며, 키 생성·트랜잭션은 호출자가 담당한다."""
    cur.execute(count_query, (code,))

    if cur.fetchone()["count"] > 0:
        return {
            "result": "fail",
            "message": f"{code} 이미 존재",
        }

    # 기존 중복 판정에 원본 코드를 사용하고, 저장 직전에 입력값을 정리한다.
    cur.execute(
        insert_query,
        (
            key,
            clean_filter(code),
            clean_filter(name),
            clean_filter(useyn),
        ),
    )

    return {"result": "success"}


def import_reference_excel(file, model, columns, insert_row, *, compact_messages=False):
    """필수 열을 검증하고 행별 등록 결과를 집계한다."""
    # 은행과 국가 업로드 응답은 기존 화면에서 사용하는 메시지 형식을 유지한다.
    row_separator = " : " if compact_messages else ": "
    count_separator = ":" if compact_messages else ": "

    with database_connection() as (conn, cur):
        try:
            dataframe = pd.read_excel(file)
            for column in columns:
                if column not in dataframe.columns:
                    raise ValueError(f"{column} 컬럼이 없습니다.")

            success_count = 0
            errors = []
            for index, row in enumerate(dataframe.to_dict(orient="records")):
                try:
                    data = model(**{column: str(row[column]).strip() for column in columns})
                    result = insert_row(cur, data, suffix=str(index))
                    if result["result"] == "success":
                        success_count += 1
                    else:
                        errors.append(f"{index + 2}행{row_separator}{result['message']}")
                except Exception as row_error:
                    errors.append(f"{index + 2}행 오류{row_separator}{row_error}")

            conn.commit()
            return {
                "result": "success",
                "message": f"업로드 완료 (성공{count_separator}{success_count}, 실패{count_separator}{len(errors)})",
                "errors": errors,
            }
        except Exception as error:
            conn.rollback()
            return {"result": "error", "message": str(error)}
