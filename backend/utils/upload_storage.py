"""업로드 파일의 공통 저장 경로를 제공한다."""

import os
from pathlib import Path


def get_upload_directory() -> Path:
    """환경 설정 또는 운영체제별 기본값에서 업로드 경로를 반환한다."""
    configured_directory = os.getenv("UPLOAD_DIR")
    if configured_directory:
        return Path(configured_directory).expanduser()

    if os.name == "nt":
        legacy_directory = Path(r"E:\Temp\uploads")
        if legacy_directory.is_dir():
            return legacy_directory
        return Path(__file__).resolve().parents[1] / "uploads"

    if os.getenv("WSL_DISTRO_NAME") and Path("/mnt/c").is_dir():
        return Path("/mnt/c/Temp/uploads")

    return Path("/tmp/stock-manager/uploads")


UPLOAD_DIRECTORY = get_upload_directory()
