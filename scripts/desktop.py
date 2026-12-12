"""Windowed Windows launcher for the loopback editor."""
import argparse
import ctypes
from ctypes import wintypes
import os
from pathlib import Path
import sys
import threading
import tkinter as tk
from tkinter import messagebox

from studio_ai import LocalStudio


def start_server(port):
    # A stable origin lets the same browser find its existing drafts.
    try:
        return LocalStudio(port)
    except OSError:
        return LocalStudio(0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        messagebox.showerror("智能体文档工坊", "端口号无效。")
        return

    # A second double-click reopens the running editor, not another draft origin.
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.CreateEventW.argtypes = (ctypes.c_void_p, wintypes.BOOL, wintypes.BOOL, wintypes.LPCWSTR)
    kernel.CreateEventW.restype = wintypes.HANDLE
    kernel.SetEvent.argtypes = kernel.CloseHandle.argtypes = (wintypes.HANDLE,)
    kernel.WaitForSingleObject.argtypes = (wintypes.HANDLE, wintypes.DWORD)
    event = kernel.CreateEventW(None, False, False, f"Local\\AgentDocsStudio-Open-{args.port}")
    if not event:
        messagebox.showerror("智能体文档工坊", "无法创建本机会话。")
        return
    try:
        if ctypes.get_last_error() == 183:  # ERROR_ALREADY_EXISTS
            kernel.SetEvent(event)
            return
        try:
            server = start_server(args.port)
        except OSError:
            messagebox.showerror("智能体文档工坊", "无法启动本机服务。请检查本机回环网络是否可用。")
            return
        with server:
            thread = threading.Thread(target=server.serve_forever, args=(0.1,), daemon=True)
            thread.start()
            try:
                controller(server, args, lambda: kernel.WaitForSingleObject(event, 0) == 0)
            finally:
                server.shutdown()
                thread.join()
    finally:
        kernel.CloseHandle(event)


def controller(server, args, reopen):
    ctypes.windll.user32.SetProcessDPIAware()
    root = tk.Tk()
    root.title(f"智能体文档工坊 · {server.host}")
    root.resizable(False, False)
    root.configure(background="white", padx=26, pady=22)
    if getattr(sys, "frozen", False):
        root.iconbitmap(str(Path(__file__).with_name("studio.ico")))
    address = server.origin + "/"

    def open_editor():
        try:
            os.startfile(address)
        except OSError:
            messagebox.showwarning("无法打开默认浏览器", f"请在浏览器中访问：\n{address}", parent=root)

    def poll():
        if reopen():
            root.deiconify()
            root.lift()
            if not args.no_browser:
                open_editor()
        root.after(350, poll)

    font = "Microsoft YaHei UI"
    tk.Label(root, text="智能体文档工坊", font=(font, 15, "bold"), bg="white",
             fg="#152e34").pack(anchor="w")
    tk.Label(root, text=f"本机服务运行中   {address}", font=(font, 10),
             bg="white", fg="#076858").pack(anchor="w", pady=(8, 6))
    if args.port != server.server_port:
        tk.Label(root, text=f"端口 {args.port} 已占用，临时地址不共享原草稿。",
                 font=(font, 9), bg="white", fg="#974b10").pack(anchor="w")
    tk.Label(root, text="可最小化此窗口。关闭窗口会停止本机服务。",
             font=(font, 10), bg="white", fg="#49595e").pack(anchor="w")
    actions = tk.Frame(root, bg="white")
    actions.pack(fill="x", pady=(20, 0))
    for text, action, color, bg in [("打开编辑器", open_editor, "white", "#076858"),
                                    ("退出程序", root.destroy, "#152e34", "#eaf0ef")]:
        tk.Button(actions, text=text, command=action, bg=bg, fg=color, relief="flat",
                  cursor="hand2", padx=15, pady=6, font=(font, 10)).pack(side="left", padx=(0, 10))
    if not args.no_browser:
        root.after(100, open_editor)
    poll()
    root.mainloop()


if __name__ == "__main__":
    main()
