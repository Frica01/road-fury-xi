"""Shared Origin guard; missing Origin permits native smoke/test clients."""
from urllib.parse import urlsplit

def same_site_origin(origin, host):
    if origin is None: return True
    if not origin or not host: return False
    try:
        parsed=urlsplit(origin)
        return (parsed.scheme in ('http','https') and parsed.netloc.lower()==host.lower()
                and parsed.username is None and parsed.password is None
                and not parsed.path and not parsed.query and not parsed.fragment)
    except (ValueError, UnicodeError):
        return False
