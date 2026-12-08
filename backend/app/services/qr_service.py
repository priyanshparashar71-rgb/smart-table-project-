import base64
import secrets
import zipfile
from io import BytesIO
from typing import Optional, Tuple
from fastapi import Request
from PIL import Image, ImageDraw, ImageFont
import qrcode

from app.config.database import get_db
from app.config.settings import settings


def _is_localhost(url: str) -> bool:
    lowered = url.lower()
    return "localhost" in lowered or "127.0.0.1" in lowered


def generate_unique_table_token(table_number: int) -> str:
    """Generate a collision-free, URL-safe unique public token for a restaurant table."""
    db = get_db()
    for _ in range(10):
        suffix = secrets.token_hex(4).upper()
        token = f"TBL-{table_number}-{suffix}"
        if db.tables.find_one({"tableToken": token}, {"_id": 1}) is None:
            return token
    return f"TBL-{table_number}-{secrets.token_hex(6).upper()}"


def resolve_frontend_base_url(
    explicit_url: Optional[str] = None,
    request: Optional[Request] = None,
) -> str:
    """
    Resolve the production or local frontend base URL.
    Prioritizes configured deployed URL (`restaurant_settings.deployedFrontendUrl`
    or non-localhost `FRONTEND_BASE_URL`) so production QR codes never embed localhost.
    """
    configured_deployed = ""
    try:
        db = get_db()
        doc = db.restaurant_settings.find_one({"key": "default"}, {"deployedFrontendUrl": 1})
        if doc and doc.get("deployedFrontendUrl"):
            configured_deployed = str(doc["deployedFrontendUrl"]).strip().rstrip("/")
    except Exception:
        pass

    env_base = (settings.FRONTEND_BASE_URL or settings.FRONTEND_URL or "").strip().rstrip("/")
    origin = (request.headers.get("origin") or "").strip().rstrip("/") if request else ""
    explicit = (explicit_url or "").strip().rstrip("/")

    candidates = []
    if configured_deployed:
        candidates.append(configured_deployed)
    if env_base and not _is_localhost(env_base):
        candidates.append(env_base)
    if explicit and not _is_localhost(explicit):
        candidates.append(explicit)
    if origin and not _is_localhost(origin):
        candidates.append(origin)
    if explicit:
        candidates.append(explicit)
    if origin:
        candidates.append(origin)
    if env_base:
        candidates.append(env_base)
    candidates.append("http://localhost:5173")

    for candidate in candidates:
        if candidate and (candidate.startswith("http://") or candidate.startswith("https://")):
            return candidate
    return "http://localhost:5173"


def _create_qr_pil_image(qr_url: str) -> Image.Image:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=12,
        border=3,
    )
    qr.add_data(qr_url)
    qr.make(fit=True)
    return qr.make_image(fill_color="#0F172A", back_color="#FFFFFF").convert("RGB")


def generate_table_qr(
    table_number: int,
    table_token: Optional[str] = None,
    frontend_base_url: Optional[str] = None,
    request: Optional[Request] = None,
) -> Tuple[str, str, str]:
    """
    Generate `(tableToken, qrCodeUrl, qrCodeDataUrl)` for a restaurant table.
    Preserves `table_token` when provided; generates a new unique one otherwise.
    """
    token = table_token or generate_unique_table_token(table_number)
    base_url = resolve_frontend_base_url(frontend_base_url, request)
    qr_code_url = f"{base_url}/table/{token}"

    img = _create_qr_pil_image(qr_code_url)
    buffer = BytesIO()
    img.save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    qr_code_data_url = f"data:image/png;base64,{encoded}"

    return token, qr_code_url, qr_code_data_url


def _load_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    font_candidates = (
        ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf", "DejaVuSans-Bold.ttf"]
        if bold
        else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf", "DejaVuSans.ttf"]
    )
    for path in font_candidates:
        try:
            return ImageFont.truetype(path, size=size)
        except OSError:
            continue
    return ImageFont.load_default()


def build_branded_qr_png(table_doc: dict, restaurant_name: str = "Smart Table QR Bistro") -> bytes:
    """
    Build a high-resolution, scannable branded PNG poster card for a restaurant table
    including the restaurant name, table number, location, and crisp black-on-white QR.
    """
    width, height = 680, 860
    card = Image.new("RGB", (width, height), color="#FAF6EE")
    draw = ImageDraw.Draw(card)

    # Outer gold border + inner ivory panel
    draw.rounded_rectangle(
        [(20, 20), (width - 20, height - 20)],
        radius=28,
        fill="#FFFDF9",
        outline="#C59B27",
        width=4,
    )

    font_brand = _load_font(28, bold=True)
    font_title = _load_font(44, bold=True)
    font_sub = _load_font(22, bold=False)
    font_footer = _load_font(20, bold=True)
    font_token = _load_font(16, bold=False)

    # Centered text helper
    def draw_centered(y: int, text: str, font: ImageFont.ImageFont, fill: str) -> None:
        bbox = draw.textbbox((0, 0), text, font=font)
        text_w = bbox[2] - bbox[0]
        draw.text(((width - text_w) // 2, y), text, font=font, fill=fill)

    draw_centered(54, restaurant_name[:34], font_brand, "#9A6F07")
    draw.line([(120, 102), (width - 120, 102)], fill="#E6D9BE", width=2)

    table_num = table_doc.get("tableNumber", "")
    location = table_doc.get("location") or "Main Hall"
    token = table_doc.get("tableToken") or str(table_num)
    qr_url = table_doc.get("qrCodeUrl") or f"{resolve_frontend_base_url()}/table/{token}"

    draw_centered(124, f"Table #{table_num}", font_title, "#231B14")
    draw_centered(182, f"{location} • Scan to View Menu & Order", font_sub, "#6B5B4B")

    # Crisp white QR frame for reliable mobile scanning
    qr_img = _create_qr_pil_image(qr_url).resize((440, 440), Image.Resampling.NEAREST)
    qr_box_x = (width - 480) // 2
    qr_box_y = 236
    draw.rounded_rectangle(
        [(qr_box_x, qr_box_y), (qr_box_x + 480, qr_box_y + 480)],
        radius=20,
        fill="#FFFFFF",
        outline="#E6D9BE",
        width=2,
    )
    card.paste(qr_img, ((width - 440) // 2, qr_box_y + 20))

    draw_centered(744, "Point your phone camera at the QR code", font_footer, "#231B14")
    draw_centered(782, f"ID: {token}", font_token, "#8A7968")

    out = BytesIO()
    card.save(out, format="PNG", optimize=True)
    return out.getvalue()


def build_bulk_qr_zip(tables: list[dict], restaurant_name: str = "Smart Table QR Bistro") -> bytes:
    """Package branded PNG QR posters for all tables into an in-memory ZIP archive."""
    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for tbl in tables:
            png_bytes = build_branded_qr_png(tbl, restaurant_name=restaurant_name)
            filename = f"Table-{tbl.get('tableNumber', 'X')}-QR.png"
            zf.writestr(filename, png_bytes)
    return zip_buffer.getvalue()
