"""
Local Message Injector — PC GUI server.

Queues inject actions from a desktop window; the phone plugin polls
GET /poll?device=<id>&since=<n> and injects them locally.

Endpoints (all require Authorization: Bearer <token> when a token is set):
  GET  /ping                              -> {"ok": true, ...}
  GET  /poll?device=<id>&since=<n>        -> {"actions": [...], "next": N, "reset": bool}
  POST /action  (JSON body = action)      -> {"ok": true, "id": N}

Action shape:
  {"channelId": "...", "userId": "...", "content": "...",
   "showEmbed": true, "imageUrl": "...", "device": ""}

Run:  python server.py
Needs Python 3.8+ with Tkinter (stdlib on python.org Windows/macOS builds).
"""

import json
import queue
import socket
import threading
import time
import tkinter as tk
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from tkinter import scrolledtext, ttk
from urllib.parse import parse_qs, urlparse

# ---- shared state -----------------------------------------------------------

LOCK = threading.Lock()
ACTIONS = []          # queued actions, pruned to MAX_QUEUE
NEXT_ID = 1
MAX_QUEUE = 500
MAX_PER_POLL = 50
LOGQ = queue.Queue()


def log(msg):
    LOGQ.put(time.strftime("%H:%M:%S ") + msg)


def queue_action(payload):
    global NEXT_ID
    rec = {
        "id": 0,
        "channelId": str(payload.get("channelId", "")).strip(),
        "userId": str(payload.get("userId", "")).strip(),
        "content": str(payload.get("content", "")),
        "showEmbed": bool(payload.get("showEmbed", True)),
        "imageUrl": str(payload.get("imageUrl", "")).strip(),
        "device": str(payload.get("device", "")).strip(),
        "ts": time.time(),
    }
    if not rec["channelId"]:
        raise ValueError("channelId is required")
    with LOCK:
        rec["id"] = NEXT_ID
        NEXT_ID += 1
        ACTIONS.append(rec)
        if len(ACTIONS) > MAX_QUEUE:
            del ACTIONS[: len(ACTIONS) - MAX_QUEUE]
    return rec


def poll_actions(device, since):
    """Return (actions, next_id, reset) for a device cursor."""
    with LOCK:
        next_id = NEXT_ID - 1
        if since > next_id:
            # Client's cursor is ahead of this server run (server restarted).
            return [], next_id, True
        out = [
            a
            for a in ACTIONS
            if a["id"] > since and (not a["device"] or a["device"] == device)
        ]
        out = out[:MAX_PER_POLL]
        return out, next_id, False


class Handler(BaseHTTPRequestHandler):
    server_version = "LocalMsgInjector/1.0"

    def _send(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _authorized(self):
        token = self.server.auth_token
        if not token:
            return True
        return self.headers.get("Authorization", "") == "Bearer " + token

    def _deny(self):
        self._send(401, {"error": "unauthorized"})
        log("401 unauthorized from " + self.client_address[0])

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/ping":
            if not self._authorized():
                return self._deny()
            return self._send(200, {"ok": True, "server": "local-msg-injector", "time": time.time()})
        if parsed.path == "/poll":
            if not self._authorized():
                return self._deny()
            qs = parse_qs(parsed.query)
            device = (qs.get("device") or [""])[0]
            try:
                since = int((qs.get("since") or ["0"])[0])
            except ValueError:
                since = 0
            actions, next_id, reset = poll_actions(device, since)
            if actions:
                log("poll %s -> %d action(s)" % (device or "?", len(actions)))
            return self._send(200, {"actions": actions, "next": next_id, "reset": reset})
        self._send(404, {"error": "not found"})

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/action":
            return self._send(404, {"error": "not found"})
        if not self._authorized():
            return self._deny()
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 65536:
                raise ValueError("bad length")
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            rec = queue_action(payload)
        except Exception as e:
            return self._send(400, {"error": str(e)})
        log("POST /action -> #%d channel %s" % (rec["id"], rec["channelId"]))
        return self._send(200, {"ok": True, "id": rec["id"]})

    def log_message(self, fmt, *args):
        # Keep stderr quiet; the GUI log is the log.
        pass


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return "127.0.0.1"


# ---- GUI ---------------------------------------------------------------------

class App:
    def __init__(self, root):
        self.root = root
        root.title("Local Message Injector — PC Server")
        root.geometry("620x640")
        root.minsize(520, 560)

        frm = ttk.Frame(root, padding=12)
        frm.pack(fill="both", expand=True)

        ttk.Label(frm, text="Queue an action for the phone", font=("Segoe UI", 12, "bold")).pack(anchor="w")

        self.port_var = tk.StringVar(value="31337")
        self.token_var = tk.StringVar(value="")
        self.channel_var = tk.StringVar(value="")
        self.user_var = tk.StringVar(value="")
        self.image_var = tk.StringVar(value="")
        self.device_var = tk.StringVar(value="")
        self.embed_var = tk.BooleanVar(value=True)

        top = ttk.Frame(frm)
        top.pack(fill="x", pady=(8, 0))
        ttk.Label(top, text="Port").grid(row=0, column=0, sticky="w")
        ttk.Entry(top, textvariable=self.port_var, width=8).grid(row=0, column=1, sticky="w", padx=(6, 12))
        ttk.Label(top, text="Auth token (optional)").grid(row=0, column=2, sticky="w")
        ttk.Entry(top, textvariable=self.token_var, width=22, show="*").grid(row=0, column=3, sticky="ew", padx=(6, 0))
        top.columnconfigure(3, weight=1)

        self._field(frm, "Target Channel ID", self.channel_var)
        self._field(frm, "Target User ID (blank = as yourself)", self.user_var)

        cwrap = ttk.Frame(frm)
        cwrap.pack(fill="x", pady=(8, 0))
        ttk.Label(cwrap, text="Message content").pack(anchor="w")
        self.content_box = tk.Text(cwrap, height=3, wrap="word")
        self.content_box.pack(fill="x", pady=(2, 0))

        self._field(frm, "Embed image URL", self.image_var)

        row = ttk.Frame(frm)
        row.pack(fill="x", pady=(10, 0))
        ttk.Checkbutton(row, text="Show embed preview", variable=self.embed_var).pack(side="left")
        ttk.Label(row, text="Target device (blank = all):").pack(side="left", padx=(16, 4))
        ttk.Entry(row, textvariable=self.device_var, width=22).pack(side="left", fill="x", expand=True)

        ttk.Button(frm, text="Queue action", command=self.on_queue).pack(fill="x", pady=(12, 4))

        self.status_var = tk.StringVar(value="Not started")
        ttk.Label(frm, textvariable=self.status_var, foreground="#0a6").pack(anchor="w", pady=(6, 4))

        self.log = scrolledtext.ScrolledText(frm, height=16, state="disabled", wrap="word")
        self.log.pack(fill="both", expand=True, pady=(4, 0))

        self.server = None
        root.protocol("WM_DELETE_WINDOW", self.on_close)
        root.after(100, self.drain_log)
        self.start_server()

    def _field(self, parent, label, holder):
        wrap = ttk.Frame(parent)
        wrap.pack(fill="x", pady=(8, 0))
        ttk.Label(wrap, text=label).pack(anchor="w")
        ttk.Entry(wrap, textvariable=holder).pack(fill="x", pady=(2, 0))

    def start_server(self):
        try:
            port = int(self.port_var.get())
            if not (1 <= port <= 65535):
                raise ValueError
        except ValueError:
            self.status_var.set("Bad port")
            return
        token = self.token_var.get().strip()
        try:
            srv = ThreadingHTTPServer(("0.0.0.0", port), Handler)
        except OSError as e:
            self.status_var.set("Port %d busy: %s" % (port, e))
            return
        srv.auth_token = token
        srv.daemon_threads = True
        self.server = srv
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = "http://%s:%d" % (lan_ip(), port)
        self.url = url
        self.status_var.set("Listening on %s%s" % (url, " (token required)" if token else " (no token)"))
        log("server listening on %s:%d" % (lan_ip(), port))

    def on_queue(self):
        payload = {
            "channelId": self.channel_var.get().strip(),
            "userId": self.user_var.get().strip(),
            "content": self.content_box.get("1.0", "end-1c"),
            "showEmbed": self.embed_var.get(),
            "imageUrl": self.image_var.get().strip(),
            "device": self.device_var.get().strip(),
        }
        if not payload["channelId"]:
            log("queue refused: channel ID empty")
            return
        if not payload["content"].strip() and not payload["imageUrl"]:
            log("queue refused: nothing to send")
            return
        rec = queue_action(payload)
        log("queued #%d channel %s%s" % (
            rec["id"],
            rec["channelId"],
            (" device " + rec["device"]) if rec["device"] else "",
        ))

    def drain_log(self):
        while True:
            try:
                line = LOGQ.get_nowait()
            except queue.Empty:
                break
            self.log.configure(state="normal")
            self.log.insert("end", line + "\n")
            self.log.see("end")
            self.log.configure(state="disabled")
        self.root.after(150, self.drain_log)

    def on_close(self):
        if self.server:
            self.server.shutdown()
            self.server.server_close()
        self.root.destroy()


def main():
    root = tk.Tk()
    App(root)
    root.mainloop()


if __name__ == "__main__":
    main()
