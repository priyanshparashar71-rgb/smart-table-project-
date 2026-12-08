import random
import time
from pathlib import Path
from typing import Optional
from fastapi import HTTPException, UploadFile

from app.config.settings import UPLOADS_DIR

ALLOWED_MIME_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5MB


async def save_menu_image(upload: UploadFile) -> str:
    """Validate and save an uploaded food image to `uploads/`, returning its URL path."""
    content_type = (upload.content_type or "").lower()
    if content_type not in ALLOWED_MIME_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG, WEBP, and GIF image files are allowed.",
        )

    data = await upload.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image size must be under 5MB.")

    orig_ext = Path(upload.filename or "").suffix.lower()
    safe_ext = orig_ext if orig_ext in ALLOWED_EXTS else ALLOWED_MIME_EXTENSIONS[content_type]
    unique_name = f"menu-{int(time.time() * 1000)}-{random.randint(100000, 999999)}{safe_ext}"

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    target_path = UPLOADS_DIR / unique_name
    target_path.write_bytes(data)

    return f"/uploads/{unique_name}"


def remove_local_upload_if_owned(image_path: Optional[str]) -> None:
    """Safely delete a previously uploaded file inside `uploads/`."""
    if not image_path or not isinstance(image_path, str):
        return
    if not image_path.startswith("/uploads/"):
        return
    filename = Path(image_path).name
    if not filename:
        return
    full_path = UPLOADS_DIR / filename
    try:
        if full_path.exists() and full_path.is_file():
            full_path.unlink()
    except OSError:
        pass
