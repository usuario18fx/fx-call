"""Pure account identity helpers; usernames never replace required email ownership."""
import re

USERNAME = re.compile(r"^[a-z0-9][a-z0-9_]{2,23}$")
EMAIL = re.compile(r"^[^@\s]{1,64}@[^@\s]+\.[^@\s]+$")


def normalize_username(value):
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Username debe ser texto.")
    value = value.strip().lower()
    if not value:
        return None
    if not USERNAME.fullmatch(value):
        raise ValueError("Username: 3–24 letras, números o guion bajo, sin espacios.")
    return value


def normalize_identifier(value):
    if not isinstance(value, str):
        raise ValueError("Username o email debe ser texto.")
    value = value.strip().lower()
    if len(value) > 254:
        raise ValueError("Username o email demasiado largo.")
    if "@" in value:
        if not EMAIL.fullmatch(value):
            raise ValueError("Introduce un email completo.")
        return value
    username = normalize_username(value)
    if not username:
        raise ValueError("Introduce tu username o email.")
    return username


def identity_query(value):
    value = normalize_identifier(value)
    return {"email" if "@" in value else "username": value}


def mask_email(email):
    local, domain = email.rsplit("@", 1)
    return local[:min(3, max(1, len(local) - 1))] + "*******@" + domain
