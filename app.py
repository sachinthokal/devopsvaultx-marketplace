#!/usr/bin/env python3
"""
DevOpsVaultX Marketplace — Local Dev Server & Static `dist/` Builder.

Usage:
  python3 app.py              # Run local preview server at http://localhost:8080
  python3 app.py serve        # Run local preview server (supports --port 8080)
  python3 app.py build        # Validate and package production files into ./dist
"""

from __future__ import annotations

import argparse
import errno
import http.server
import json
import shutil
import socketserver
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
DIST_DIR = ROOT_DIR / "dist"
STATIC_ITEMS = ("index.html", "CNAME", "assets", "data")


class _HTMLValidator(HTMLParser):
    def error(self, message: str) -> None:
        raise ValueError(message)


def validate_site() -> None:
    """Validate products.json, CNAME, and index.html before serving or building."""
    products_file = ROOT_DIR / "data" / "products.json"
    data = json.loads(products_file.read_text(encoding="utf-8"))
    if not isinstance(data.get("config"), dict):
        raise ValueError("data/products.json missing 'config' object")
    products = data.get("products")
    if not isinstance(products, list) or not products:
        raise ValueError("data/products.json missing or empty 'products' array")
    for idx, item in enumerate(products):
        for key in ("id", "title", "category", "price", "billing"):
            if not item.get(key):
                raise ValueError(f"Product at index {idx} missing required key: {key}")

    cname_file = ROOT_DIR / "CNAME"
    cname = cname_file.read_text(encoding="utf-8").strip()
    if cname != "marketplace.devopsvaultx.com":
        raise ValueError(f"Unexpected CNAME value: {cname!r}")

    html_content = (ROOT_DIR / "index.html").read_text(encoding="utf-8")
    _HTMLValidator().feed(html_content)
    if "assets/app.js" not in html_content:
        raise ValueError("index.html must reference assets/app.js")


def build_dist() -> Path:
    """Build clean production static output in ./dist for GitHub Pages."""
    validate_site()

    if DIST_DIR.exists():
        shutil.rmtree(DIST_DIR)
    DIST_DIR.mkdir(parents=True, exist_ok=True)

    for name in STATIC_ITEMS:
        src = ROOT_DIR / name
        dst = DIST_DIR / name
        if not src.exists():
            raise FileNotFoundError(f"Required site asset not found: {src}")
        if src.is_dir():
            shutil.copytree(src, dst)
        else:
            shutil.copy2(src, dst)

    print(f"Built production site into: {DIST_DIR}")
    return DIST_DIR


class _NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()


def serve_local(host: str, port: int) -> None:
    """Start local static HTTP server, falling back to the next free port if busy."""
    validate_site()
    socketserver.TCPServer.allow_reuse_address = True

    httpd = None
    chosen_port = port
    for candidate in range(port, port + 20):
        try:
            httpd = socketserver.TCPServer((host, candidate), _NoCacheHandler)
            chosen_port = candidate
            break
        except OSError as exc:
            if exc.errno == errno.EADDRINUSE:
                continue
            raise

    if httpd is None:
        httpd = socketserver.TCPServer((host, 0), _NoCacheHandler)
        chosen_port = httpd.server_address[1]

    if chosen_port != port:
        print(f"Port {port} is already in use; using port {chosen_port} instead.")

    with httpd:
        print(f"DevOpsVaultX Marketplace running locally at: http://{host}:{chosen_port}")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


def main() -> int:
    parser = argparse.ArgumentParser(description="DevOpsVaultX Marketplace CLI")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8080, help="Port (default: 8080)")
    subparsers = parser.add_subparsers(dest="command")

    serve_parser = subparsers.add_parser("serve", help="Run local preview server")
    serve_parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    serve_parser.add_argument("--port", type=int, default=8080, help="Port (default: 8080)")

    subparsers.add_parser("build", help="Build production static files into ./dist")

    args = parser.parse_args()
    if args.command == "build":
        build_dist()
        return 0

    serve_local(args.host, args.port)
    return 0


if __name__ == "__main__":
    sys.exit(main())
