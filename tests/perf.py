#!/usr/bin/env python3
"""Lightweight performance probe (Chromium DevTools Protocol): FCP, LCP, CLS, long tasks, requests.
CPU is slowed 4x to imitate a mid-range phone. Fonts from Google are unreachable offline, so font-swap shifts are NOT measured.
  python3 tests/perf.py [site_root]"""
import sys, os, json, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); BASE = f'http://127.0.0.1:{srv.server_address[1]}/'
threading.Thread(target=srv.serve_forever, daemon=True).start()
OBS = """() => { window.__m = { cls: 0, lcp: 0, long: 0, longCount: 0 };
  new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__m.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver(l => l.getEntries().forEach(e => { window.__m.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => l.getEntries().forEach(e => { window.__m.long += Math.max(0, e.duration - 50); window.__m.longCount++; })).observe({ type: 'longtask', buffered: true }); }"""
rows = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for page, tail in [('index.html', ''), ('materials.html', ''), ('materials.html', '#module-7'), ('playground.html', ''), ('quiz.html', ''), ('about.html', '')]:
        for w, h, mobile in [(390, 844, True), (1440, 900, False)]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, is_mobile=mobile, has_touch=mobile)
            pg = ctx.new_page(); pg.add_init_script('(' + OBS + ')()')
            cdp = ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
            nbytes = [0]; reqs = [0]
            cdp.send('Network.enable')
            cdp.on('Network.loadingFinished', lambda e, nb=nbytes: nb.__setitem__(0, nb[0] + e.get('encodedDataLength', 0)))
            cdp.on('Network.requestWillBeSent', lambda e, r=reqs: r.__setitem__(0, r[0] + 1) if e['request']['url'].startswith(BASE) else None)
            pg.goto(BASE + page + tail, wait_until='load'); pg.wait_for_timeout(2600)
            m = pg.evaluate("window.__m"); fcp = pg.evaluate("(performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0")
            rows.append((page + tail, f'{w}px', round(fcp), round(m['lcp']), round(m['cls'], 3), round(m['long']), reqs[0]))
            ctx.close()
    b.close()
srv.shutdown()
print(f"{'page':22}{'view':8}{'FCP ms':>8}{'LCP ms':>8}{'CLS':>8}{'TBT ms':>8}{'local reqs':>11}")
for r in rows: print(f'{r[0]:22}{r[1]:8}{r[2]:>8}{r[3]:>8}{r[4]:>8}{r[5]:>8}{r[6]:>11}')
print('\nTargets (Core Web Vitals "good"): LCP <= 2500, CLS <= 0.1, total blocking time small. CPU 4x slower, local disk, no network latency.')
