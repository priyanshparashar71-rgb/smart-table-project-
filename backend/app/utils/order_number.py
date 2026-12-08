import secrets
from datetime import datetime


def generate_order_number() -> str:
    """Generate a readable, unique order number such as ORD-20261204-A3F91."""
    now = datetime.now()
    date_part = now.strftime("%Y%m%d")
    hex_suffix = secrets.token_hex(2).upper()
    ms_digit = f"{now.microsecond // 1000:03d}"[-1]
    return f"ORD-{date_part}-{hex_suffix}{ms_digit}"
