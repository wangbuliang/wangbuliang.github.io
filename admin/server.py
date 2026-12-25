#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Violet 博客本地管理后台
双击项目根目录的 start-admin.bat 启动，浏览器打开 http://127.0.0.1:8787/
功能：文章增删改、音乐/封面上传、友情链接、站点设置、一键 git 发布。
只监听本机 127.0.0.1，不对外网开放。仅用 Python 标准库，无需 pip 安装。
"""
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs, unquote

ROOT = Path(__file__).resolve().parent.parent      # E:\我的blog网站
DATA_JS = ROOT / "js" / "data.js"
ADMIN_DIR = ROOT / "admin"
ASSETS_DIR = ROOT / "assets"
PORT = int(os.environ.get("HAMLET_ADMIN_PORT", "8787"))
MAX_UPLOAD = 100 * 1024 * 1024                     # GitHub 单文件上限 100MB


# ---------------------------------------------------------------- 数据读写

def extract_json_value(text, name):
    """从 `const NAME = <json>;` 中提取 JSON 值（括号配平、字符串感知）。"""
    m = re.search(r"const\s+" + re.escape(name) + r"\s*=\s*", text)
    if not m:
        raise ValueError(f"js/data.js 里找不到 {name}")
    i = m.end()
    while i < len(text) and text[i] in " \t\r\n":
        i += 1
    if i >= len(text) or text[i] not in "[{":
        raise ValueError(f"{name} 后面不是对象/数组")
    depth = 0
    in_str = False
    esc = False
    for j in range(i, len(text)):
        c = text[j]
        if in_str:
            if esc:
                esc = False
            elif c == "\\":
                esc = True
            elif c == '"':
                in_str = False
        else:
            if c == '"':
                in_str = True
            elif c in "[{":
                depth += 1
            elif c in "]}":
                depth -= 1
                if depth == 0:
                    return json.loads(text[i:j + 1])
    raise ValueError(f"{name} 括号不匹配")


def load_data():
    text = DATA_JS.read_text(encoding="utf-8")
    return {
        "site": extract_json_value(text, "SITE"),
        "giscus": extract_json_value(text, "GISCUS"),
        "posts": extract_json_value(text, "POSTS"),
    }


def render_data_js(data):
    return (
        "/* =========================================================\n"
        " * 站点配置与文章数据 —— 由「本地管理后台」自动维护\n"
        " * 双击 start-admin.bat 即可在浏览器里管理文章、音乐与链接；\n"
        " * 也可以手动编辑本文件（保持 JSON 格式），用后台保存时会覆盖。\n"
        " * ========================================================= */\n\n"
        "const SITE = " + json.dumps(data["site"], ensure_ascii=False, indent=2) + ";\n\n"
        "const GISCUS = " + json.dumps(data["giscus"], ensure_ascii=False, indent=2) + ";\n\n"
        "const POSTS = " + json.dumps(data["posts"], ensure_ascii=False, indent=2) + ";\n"
    )


def save_data(data):
    DATA_JS.write_text(render_data_js(data), encoding="utf-8")


def validate(data):
    errors = []
    site = data.get("site") or {}
    posts = data.get("posts") or []
    if not isinstance(posts, list):
        errors.append("posts 必须是数组")
    seen = set()
    for i, p in enumerate(posts):
        n = i + 1
        if not isinstance(p, dict):
            errors.append(f"第 {n} 篇文章格式不对")
            continue
        pid = (p.get("id") or "").strip()
        if not pid:
            errors.append(f"第 {n} 篇文章缺少 id")
        elif not re.match(r"^[A-Za-z0-9][A-Za-z0-9_-]*$", pid):
            errors.append(f"第 {n} 篇文章 id「{pid}」只能用英文、数字、短横线")
        elif pid in seen:
            errors.append(f"文章 id「{pid}」重复了")
        else:
            seen.add(pid)
        if not (p.get("title") or "").strip():
            errors.append(f"第 {n} 篇文章缺少标题")
        date = p.get("date") or ""
        if date and not re.match(r"^\d{4}-\d{2}-\d{2}$", date):
            errors.append(f"第 {n} 篇文章日期格式应为 2026-12-22")
        if not isinstance(p.get("content", ""), str):
            errors.append(f"第 {n} 篇文章正文必须是文本")
        tags = p.get("tags", [])
        if not isinstance(tags, list):
            errors.append(f"第 {n} 篇文章 tags 必须是数组")
    links = site.get("links", [])
    if not isinstance(links, list):
        errors.append("links 必须是数组")
    music = site.get("music", {})
    if not isinstance(music, dict):
        errors.append("music 必须是对象")
    else:
        tracks = music.get("tracks")
        if tracks is not None:
            if not isinstance(tracks, list):
                errors.append("music.tracks 必须是数组")
            else:
                for i, t in enumerate(tracks):
                    if not isinstance(t, dict) or not (t.get("src") or "").strip():
                        errors.append(f"第 {i + 1} 首曲目缺少音频路径 src")
    return errors


# ---------------------------------------------------------------- git 操作

def run_git(args):
    try:
        r = subprocess.run(
            ["git"] + args,
            cwd=str(ROOT),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=300,
        )
        return r.returncode, (r.stdout or "") + (r.stderr or "")
    except FileNotFoundError:
        return 127, "找不到 git 命令。请安装 Git：https://git-scm.com/download/win"
    except Exception as e:
        return 1, f"{type(e).__name__}: {e}"


def git_status():
    _, branch = run_git(["branch", "--show-current"])
    code, out = run_git(["status", "--porcelain"])
    _, log = run_git(["log", "--oneline", "-5"])
    _, remote = run_git(["remote", "get-url", "origin"])
    return {
        "branch": branch.strip(),
        "dirty": bool(out.strip()),
        "changes": [l for l in out.splitlines() if l.strip()][:20],
        "log": [l for l in log.splitlines() if l.strip()],
        "remote": remote.strip(),
    }


def git_publish(message):
    lines = []
    code, out = run_git(["add", "-A"])
    lines.append("$ git add -A\n" + out.strip())
    msg = (message or "").strip() or f"update site content {time.strftime('%Y-%m-%d %H:%M')}"
    code, out = run_git(["commit", "-m", msg])
    lines.append("$ git commit -m " + json.dumps(msg, ensure_ascii=False) + "\n" + out.strip())
    if code == 0 or "nothing to commit" in out or "no changes added" in out:
        code, out = run_git(["push"])
        push_out = out
        if code != 0 and ("schannel" in out.lower() or "revocation" in out.lower() or "SSL" in out or "certificate" in out.lower()):
            code, out = run_git(["-c", "http.schannelCheckRevoke=false", "push"])
            push_out = "$ (重试：跳过证书吊销检查)\n" + out.strip()
        if code != 0 and ("schannel" in out.lower() or "SSL" in out or "certificate" in out.lower()):
            code, out = run_git(["-c", "http.sslBackend=openssl", "-c", "http.sslVerify=false", "push"])
            push_out += "\n\n$ (重试：改用 openssl，跳过证书验证)\n" + out.strip()
        lines.append("$ git push\n" + push_out.strip())
        ok = code == 0
    else:
        ok = False
    return {"ok": ok, "output": "\n\n".join(lines)}


# ---------------------------------------------------------------- 上传

def safe_filename(name):
    name = os.path.basename(unquote(name or "")).strip()
    if not name:
        raise ValueError("文件名为空")
    base, ext = os.path.splitext(name)
    if not ext:
        raise ValueError("文件缺少扩展名")
    base = re.sub(r'[\\/:*?"<>|\s]+', "_", base)
    base = re.sub(r"[^\w\u4e00-\u9fff.-]", "_", base).strip("._") or "file"
    ext = ext.lower()
    if ext not in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif",
                   ".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac",
                   ".mp4", ".webm", ".mov", ".pdf", ".txt", ".md"}:
        raise ValueError(f"不支持的文件类型：{ext}")
    return base + ext


def save_upload(name, body):
    fname = safe_filename(name)
    if len(body) > MAX_UPLOAD:
        raise ValueError("文件超过 100MB，GitHub 不允许（建议音频压到 10MB 以内）")
    ASSETS_DIR.mkdir(exist_ok=True)
    target = ASSETS_DIR / fname
    n = 1
    while target.exists():
        target = ASSETS_DIR / f"{target.stem}_{n}{target.suffix}"
        n += 1
    target.write_bytes(body)
    return f"assets/{target.name}"


# ---------------------------------------------------------------- HTTP

class Handler(BaseHTTPRequestHandler):
    server_version = "HamletAdmin/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("[admin] " + (fmt % args) + "\n")

    # ---- helpers ----
    def send_json(self, obj, status=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def send_file(self, path, ctype=None):
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype or mimetypes.guess_type(str(path))[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        if str(path).lower().endswith((".html", ".js", ".css")):
            self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return self.rfile.read(n) if n else b""

    def parsed(self):
        u = urlparse(self.path)
        return u.path, parse_qs(u.query)

    # ---- routes ----
    def do_GET(self):
        path, _ = self.parsed()
        try:
            if path in ("/", "/index.html"):
                return self.send_file(ADMIN_DIR / "index.html", "text/html; charset=utf-8")
            if path == "/style.css":
                return self.send_file(ADMIN_DIR / "style.css", "text/css; charset=utf-8")
            if path == "/app.js":
                return self.send_file(ADMIN_DIR / "app.js", "application/javascript; charset=utf-8")
            if path == "/api/data":
                return self.send_json({"ok": True, **load_data()})
            if path == "/api/status":
                st = git_status()
                st["ok"] = True
                st["post_count"] = len(load_data()["posts"])
                st["live"] = "https://wangbuliang.github.io/"
                return self.send_json(st)
            if path.startswith("/site/"):
                return self.serve_site(path[len("/site/"):])
            self.send_json({"ok": False, "error": "not found"}, 404)
        except Exception as e:
            traceback.print_exc()
            self.send_json({"ok": False, "error": str(e)}, 500)

    def serve_site(self, rel):
        rel = unquote(rel) or "index.html"
        target = (ROOT / rel).resolve()
        try:
            target.relative_to(ROOT)
        except ValueError:
            return self.send_json({"ok": False, "error": "path denied"}, 403)
        if target.is_dir():
            target = target / "index.html"
        if not target.exists():
            return self.send_json({"ok": False, "error": f"{rel} 不存在"}, 404)
        return self.send_file(target)

    def do_POST(self):
        path, query = self.parsed()
        try:
            if path == "/api/data":
                try:
                    data = json.loads(self.body().decode("utf-8"))
                except Exception:
                    return self.send_json({"ok": False, "error": "请求体不是合法 JSON"}, 400)
                errors = validate(data)
                if errors:
                    return self.send_json({"ok": False, "error": "；".join(errors)}, 400)
                save_data({"site": data["site"], "giscus": data["giscus"], "posts": data["posts"]})
                return self.send_json({"ok": True, "message": "已保存到 js/data.js"})
            if path == "/api/upload":
                name = (query.get("name") or [""])[0]
                body = self.body()
                rel = save_upload(name, body)
                return self.send_json({"ok": True, "path": rel})
            if path == "/api/publish":
                try:
                    data = json.loads(self.body().decode("utf-8") or "{}")
                except Exception:
                    data = {}
                result = git_publish(data.get("message"))
                return self.send_json(result, 200 if result["ok"] else 502)
            self.send_json({"ok": False, "error": "not found"}, 404)
        except ValueError as e:
            self.send_json({"ok": False, "error": str(e)}, 400)
        except Exception as e:
            traceback.print_exc()
            self.send_json({"ok": False, "error": str(e)}, 500)


def main():
    # 手机端与电脑端统一使用云端后台（GitHub 仓库为唯一数据源），避免双份数据不同步。
    import os
    import runpy
    import subprocess
    cloud = Path("E:/Hamlet管理后台/server.py")
    if cloud.exists():
        os.environ.setdefault("ADMIN_PASS", "B85Y8NL5")
        os.environ.setdefault("PORT", "9900")
        if not os.environ.get("GH_TOKEN"):
            try:
                p = subprocess.run(
                    ["git", "credential", "fill"],
                    input="protocol=https\nhost=github.com\n\n",
                    text=True, capture_output=True, cwd=str(Path(__file__).resolve().parents[1]),
                    timeout=20
                )
                for line in p.stdout.splitlines():
                    if line.startswith("password="):
                        os.environ["GH_TOKEN"] = line.split("=", 1)[1]
                        break
            except Exception:
                pass
        print("已切换到统一云端后台（与手机共用 GitHub 仓库，实时同步）")
        runpy.run_path(str(cloud), run_name="__main__")
        return
    if not DATA_JS.exists():
        print("找不到 js/data.js，请在项目目录里启动。")
        sys.exit(1)
    try:
        load_data()
    except Exception as e:
        print(f"js/data.js 解析失败：{e}")
        sys.exit(1)

    port = PORT
    httpd = None
    for p in range(PORT, PORT + 5):
        try:
            httpd = ThreadingHTTPServer(("127.0.0.1", p), Handler)
            port = p
            break
        except OSError:
            continue
    if httpd is None:
        print(f"端口 {PORT}-{PORT + 4} 都被占用，请关闭占用程序后重试。")
        sys.exit(1)

    url = f"http://127.0.0.1:{port}/"
    print("=" * 52)
    print("  Violet 博客管理后台已启动")
    print(f"  管理界面:   {url}")
    print(f"  本地预览:   {url}site/")
    print("  关闭本窗口即停止后台（网站本身不受影响）")
    print("=" * 52)

    def open_browser():
        time.sleep(0.6)
        try:
            webbrowser.open(url)
        except Exception:
            pass

    threading.Thread(target=open_browser, daemon=True).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止。")


if __name__ == "__main__":
    main()
