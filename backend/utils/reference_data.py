"""기준정보의 중복 코드 검사와 등록 기능을 제공한다."""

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

    # 중복 조회는 원본 코드로 하고, 저장 시 기존 입력 정리 규칙을 적용한다.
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
