"""Read-only FX CALL API diagnostic. Reads ONLY EXPO_PUBLIC_BACKEND_URL.
No credentials, code, cookies or account data are sent; .env files are never edited.
"""
import argparse
import json
import os
from pathlib import Path
import re
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


def configured_backend(root):
    value = None
    source = None
    for name in ('.env', '.env.development', '.env.local', '.env.development.local'):
        file = Path(root) / 'frontend' / name
        if not file.is_file():
            continue
        for line in file.read_text(encoding='utf-8-sig').splitlines():
            match = re.match(r'^\s*(?:export\s+)?EXPO_PUBLIC_BACKEND_URL\s*=\s*(.*?)\s*$', line)
            if match:
                raw = match[1]
                if raw.startswith(('"', "'")):
                    quote = raw[0]
                    end = raw.find(quote, 1)
                    raw = raw[1:end] if end >= 1 else raw[1:]
                else:
                    raw = re.split(r'\s+#', raw, maxsplit=1)[0].strip()
                value, source = raw, 'frontend/' + name
    if os.environ.get('EXPO_PUBLIC_BACKEND_URL'):
        value, source = os.environ['EXPO_PUBLIC_BACKEND_URL'], 'variable de la terminal'
    value = (value or '').strip().rstrip('/')
    if not value:
        raise ValueError('No está configurada EXPO_PUBLIC_BACKEND_URL. No se modificó ningún .env.')
    parsed = urlsplit(value)
    if parsed.scheme not in ('http', 'https') or not parsed.netloc:
        raise ValueError('EXPO_PUBLIC_BACKEND_URL debe ser una URL absoluta http(s). No se modificó ningún archivo.')
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError('La URL de backend no debe incluir credenciales, consultas ni fragmentos. No se mostrará su contenido.')
    return value if value.lower().endswith('/api') else value + '/api', source


def inspect_endpoint(url):
    request = Request(url, headers={'Accept': 'application/json', 'User-Agent': 'FXCALL-ReadOnly-Diagnostic/1'})
    try:
        response = urlopen(request, timeout=8)
    except HTTPError as error:
        response = error
    except (URLError, TimeoutError, OSError) as error:
        return {'status': None, 'kind': 'unreachable', 'error': type(error).__name__}
    with response:
        status = response.status
        content_type = response.headers.get('Content-Type', '')
        text = response.read(65536).decode('utf-8', errors='replace')
    try:
        data = json.loads(text)
    except ValueError:
        return {'status': status, 'kind': 'html' if text.lstrip().startswith('<') or 'text/html' in content_type else 'not-json'}
    return {'status': status, 'kind': 'json', 'data': data}


def diagnose(root, inspect=inspect_endpoint):
    print('\n--- DIAGNÓSTICO DE CONEXIÓN (solo lectura) ---')
    try:
        base, source = configured_backend(root)
    except ValueError as error:
        print(error)
        return False
    print('Configuración leída desde:', source)
    print('API configurada:', base)
    valid_root = False
    valid_auth = False
    updated = False
    for suffix, label in (('/', 'API'), ('/auth/me', 'Ruta de acceso')):
        result = inspect(base + suffix)
        print(f'{label}: HTTP {result["status"] or "sin conexión"} · {result["kind"]}')
        if suffix == '/':
            data = result.get('data')
            valid_root = result['status'] == 200 and isinstance(data, dict) and data.get('service') == 'FX CALL'
            updated = valid_root and data.get('account_contract') == 2
        else:
            valid_auth = result['status'] == 401 and result['kind'] == 'json'
        if result['kind'] == 'html':
            print('→ Llega una página HTML, no la API. Revisa la URL pública y el enrutamiento /api del servidor.')
        elif result['kind'] == 'unreachable':
            print('→ No se pudo alcanzar el backend. Revisa que esté ejecutándose y que la URL sea accesible.')
    if valid_root and valid_auth:
        print('La API responde desde Python. Esto no comprueba aún CORS ni el acceso desde el navegador/teléfono.')
        if updated:
            print('Backend con contrato de cuentas v2: detectado.')
        else:
            print('BACKEND ANTERIOR: falta actualizar/reiniciar el backend al que apunta esta URL.')
        print('Si Expo ya estaba abierto, reinícialo para que cargue la configuración y el código actuales.')
    else:
        print('CONEXIÓN PENDIENTE: comparte este diagnóstico. No se cambiaron direcciones ni credenciales automáticamente.')
    return bool(valid_root and valid_auth and updated)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project', default='.', help='Raíz que contiene frontend y backend.')
    args = parser.parse_args()
    return 0 if diagnose(Path(args.project).expanduser().resolve()) else 2


if __name__ == '__main__':
    raise SystemExit(main())
