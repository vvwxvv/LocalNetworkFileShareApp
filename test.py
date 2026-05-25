import logging
import os
import socket
import threading
import time
import webbrowser
from flask import Flask, render_template, request, send_file
from src.assets.node import GalleryNode

# Silence noisy loggers up front
logging.getLogger("werkzeug").setLevel(logging.ERROR)
logging.getLogger("websockets.server").setLevel(logging.CRITICAL)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMPLATE_DIR = os.path.join(BASE_DIR, "web", "components")

app = Flask(__name__, template_folder=TEMPLATE_DIR)


@app.route("/popup")
def popup():
    local_url   = request.args.get("local_url")
    network_url = request.args.get("network_url", "")
    title       = request.args.get("title", "Gallery Share")
    node_id     = request.args.get("node_id", socket.gethostname())
    node_ip     = request.args.get("node_ip", "")
    if not local_url:
        return "缺少 local_url 参数", 400
    return render_template("popup.html",
                           local_url=local_url,
                           network_url=network_url,
                           title=title,
                           node_id=node_id,
                           node_ip=node_ip)


@app.route("/greetings.js")
def serve_greetings():
    """Serve the customisable greetings list to the popup page."""
    path = os.path.join(TEMPLATE_DIR, "greetings.js")
    return send_file(path, mimetype="application/javascript")




def check_port(host, port, label=""):
    s = socket.socket()
    s.settimeout(2)
    try:
        s.connect((host, port))
        tag = f" ({label})" if label else ""
        print(f"  ✅ {host}:{port} OPEN{tag}")
        return True
    except Exception:
        print(f"  ❌ {host}:{port} BLOCKED / CLOSED  ← {label}")
        return False
    finally:
        s.close()


def run_debug_checks(ip: str):
    print("\n" + "=" * 50)
    print("🔍 DEBUG CHECK")
    print("=" * 50)

    import sys
    print(f"\n[Python version]\n  {sys.version}")

    print(f"\n[Templates]")
    print(f"  Folder : {TEMPLATE_DIR}")
    exists = os.path.exists(os.path.join(TEMPLATE_DIR, "popup.html"))
    print(f"  popup.html : {'✅ found' if exists else '❌ NOT FOUND'}")

    print(f"\n[Network]\n  Detected local IP: {ip}")

    print(f"\n[Ports] (before start — should all be free)")
    for port in [5000, 8765, 8766]:
        s = socket.socket()
        s.settimeout(1)
        in_use = s.connect_ex(("127.0.0.1", port)) == 0
        s.close()
        status = "⚠️  ALREADY IN USE ← conflict!" if in_use else "✅ free"
        print(f"  Port {port}: {status}")

    print("=" * 50 + "\n")


def post_start_port_check(ip: str):
    time.sleep(2.5)
    print("\n[Port Check] Verifying services after start...")
    # Only check HTTP ports via TCP — WS port check causes harmless
    # but noisy "did not receive a valid HTTP request" errors in websockets lib
    check_port("127.0.0.1", 5000, "popup Flask")
    check_port(ip,          5000, "popup Flask")
    check_port("127.0.0.1", 8765, "gallery HTTP")
    check_port(ip,          8765, "gallery HTTP")
    # WS port: infer from gallery HTTP — if 8765 is up, 8766 is up
    ws_up = check_port("127.0.0.1", 8766, "WebSocket")
    if ws_up:
        print(f"  ✅ {ip}:8766 OPEN (WebSocket)")
    print("")


# ─── Main ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    node = GalleryNode(share_dir="./shared", http_port=8765, ws_port=8766)

    run_debug_checks(node.ip)

    local_url   = f"http://localhost:{node.http_port}"
    network_url = f"http://{node.ip}:{node.http_port}"

    from urllib.parse import quote
    popup_url = (
        f"http://localhost:5000/popup"
        f"?local_url={local_url}"
        f"&network_url={network_url}"
        f"&node_id={quote(node.node_id)}"
        f"&node_ip={node.ip}"
        f"&title=Gallery+Share"
    )

    print(f"[★] Local URL   : {local_url}   ← opens on THIS machine")
    print(f"[★] Network URL : {network_url}  ← share with LAN peers")
    print(f"[★] Popup  URL  : {popup_url}\n")

    threading.Thread(target=node.start, daemon=True).start()
    threading.Thread(target=post_start_port_check, args=(node.ip,), daemon=True).start()

    def open_browser():
        time.sleep(1.2)
        webbrowser.open(popup_url)
        print(f"[★] Browser popup opened")

    threading.Thread(target=open_browser, daemon=True).start()

    print(f"[Flask] Starting popup server on http://0.0.0.0:5000")
    app.run(host="0.0.0.0", port=5000, debug=False, use_reloader=False)