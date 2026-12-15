#!/usr/bin/env python3
"""End-to-end tests for Lumbung (Playwright + headless Chromium).

  python3 tests/e2e.py                 # tests the project this file lives in
  python3 tests/e2e.py <site_root>     # tests another copy
  python3 tests/e2e.py --shots DIR     # also saves screenshots of key states

Needs: python3 -m pip install playwright && python3 -m playwright install chromium
No test uses the network except the Google Fonts links (blocked fonts only change the typeface).
"""
import sys, os, re, json, threading, http.server, socketserver, functools, subprocess
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:]]
SHOTS = None
if '--shots' in args:
    i = args.index('--shots'); SHOTS = args[i + 1]; del args[i:i + 2]; os.makedirs(SHOTS, exist_ok=True)
ROOT = os.path.abspath(args[0]) if args else os.path.dirname(HERE)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
BASE = f'http://127.0.0.1:{srv.server_address[1]}/'
threading.Thread(target=srv.serve_forever, daemon=True).start()

PAGES = ['index.html', 'materials.html', 'playground.html', 'quiz.html', 'about.html']
ANSWERS = [1, 0, 2, 1, 2, 2, 1, 2, 0, 1, 1, 2]          # correct option index per quiz question (from the original quiz.js)
Q_MODULE = [1, 1, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8]
RESULTS = []
ALL_HOSTS = set()

def check(name, cond, detail=''):
    RESULTS.append((name, bool(cond), detail))
    print(('  PASS  ' if cond else '  FAIL  ') + name + ('' if cond else f'   -> {detail}'))
def group(t): print('\n== ' + t)
def shot(page, name):
    if SHOTS: page.screenshot(path=os.path.join(SHOTS, name + '.png'), full_page=False)

def new_page(browser, w=1440, h=900, mobile=False, reduced=False, locale='id-ID'):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, has_touch=mobile, is_mobile=mobile, locale=locale,
                              reduced_motion='reduce' if reduced else 'no-preference')
    ctx.set_default_timeout(6000)
    pg = ctx.new_page()
    pg.errors, pg.hosts = [], set()
    def on_console(m):
        if m.type == 'error' and 'Failed to load resource' not in m.text: pg.errors.append('console: ' + m.text)
    pg.on('console', on_console)
    pg.on('pageerror', lambda e: pg.errors.append('pageerror: ' + str(e)))
    pg.on('response', lambda r: pg.errors.append(f'HTTP {r.status} {r.url}') if r.url.startswith(BASE) and r.status >= 400 else None)
    def on_req(r):
        h = re.sub(r'^\w+://([^/:]+).*', r'\1', r.url)
        if r.url.startswith('http'): pg.hosts.add(h); ALL_HOSTS.add(h)
    pg.on('request', on_req)
    return pg

def go(pg, name, wait=200):
    pg.goto(BASE + name, wait_until='load'); pg.wait_for_timeout(wait)
def txt(pg, sel): return pg.locator(sel).first.inner_text().strip()
def n(pg, sel): return pg.locator(sel).count()
def ls(pg): return pg.evaluate("localStorage.getItem('db.completedModules')")
def set_progress(pg, ids):
    pg.evaluate(f"localStorage.setItem('db.completedModules', {json.dumps(json.dumps(ids))})"); pg.reload(wait_until='load'); pg.wait_for_timeout(150)
def focused(pg): return pg.evaluate("document.activeElement && (document.activeElement.id || document.activeElement.className || document.activeElement.tagName)")

# ---------------------------------------------------------------- 1. navigation
def t_navigation(b):
    group('Navigation: header, footer, links')
    labels = {'index.html': 'Beranda', 'materials.html': 'Materi', 'playground.html': 'Coba Langsung', 'quiz.html': 'Kuis', 'about.html': 'Tentang'}
    pg = new_page(b)
    for p in PAGES:
        go(pg, p)
        links = pg.locator('.site-header .nav-links > li:not(.nav-cta-li) a')
        check(f'{p}: five main nav links', links.count() == 5, links.count())
        cur = pg.locator('.site-header .nav-links a[aria-current="page"]')
        check(f'{p}: aria-current marks "{labels[p]}"', cur.count() == 1 and cur.inner_text().strip() == labels[p])
        check(f'{p}: footer has five links', n(pg, '.footer-nav a') == 5)
        check(f'{p}: lang="id" and a unique title', pg.evaluate("document.documentElement.lang") == 'id' and len(pg.title()) > 8)
    # every static internal link resolves (file exists; hash targets exist or are app routes)
    seen, bad = set(), []
    for p in PAGES:
        go(pg, p)
        for href in pg.eval_on_selector_all('a[href]', 'els => els.map(e => e.getAttribute("href"))'):
            if re.match(r'^(https?:|mailto:|tel:)', href): continue
            if (p, href) in seen: continue
            seen.add((p, href))
            path, _, frag = href.partition('#')
            target = path or p
            if not os.path.exists(os.path.join(ROOT, target)): bad.append((p, href, 'missing file')); continue
            if frag and not path:
                route = (p == 'materials.html' and (re.fullmatch(r'module-[1-8]', frag) or frag == 'journey')) or \
                        (p == 'playground.html' and frag in ('table-viewer', 'key-explorer', 'relationship-visualizer', 'sql-simulator'))
                if not route and not pg.evaluate("(f) => !!document.getElementById(f)", frag): bad.append((p, href, 'no such id'))
            elif frag:
                ok = (target == 'materials.html' and (re.fullmatch(r'module-[1-8]', frag) or frag == 'journey')) or \
                     (target == 'playground.html' and frag in ('table-viewer', 'key-explorer', 'relationship-visualizer', 'sql-simulator'))
                if not ok: bad.append((p, href, 'unknown fragment'))
    check(f'all {len(seen)} distinct internal links resolve', not bad, bad[:4])
    # skip link
    go(pg, 'index.html'); pg.keyboard.press('Tab')
    check('skip link is the first tab stop and becomes visible', pg.evaluate("document.activeElement.className") == 'skip-link' and pg.evaluate("document.activeElement.getBoundingClientRect().top") >= 0)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(100)
    check('skip link moves to #main', pg.evaluate("location.hash") == '#main')
    pg.context.close()

def t_mobile_nav(b):
    group('Mobile navigation')
    pg = new_page(b, 390, 844, mobile=True); go(pg, 'index.html')
    toggle, menu = pg.locator('.nav-toggle'), pg.locator('#primary-nav')
    check('menu is closed at first', not menu.is_visible() and toggle.get_attribute('aria-expanded') == 'false')
    toggle.click(); pg.wait_for_timeout(100)
    check('toggle opens the menu (aria-expanded, label)', menu.is_visible() and toggle.get_attribute('aria-expanded') == 'true' and toggle.get_attribute('aria-label') == 'Tutup menu')
    shot(pg, 'mobile-menu-open')
    h = pg.evaluate("[...document.querySelectorAll('#primary-nav a')].map(a => a.getBoundingClientRect().height)")
    check('menu links are at least 44px tall', min(h) >= 44, min(h))
    check('menu shows the continue button', menu.locator('.btn').count() == 1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    check('Escape closes the menu and returns focus to the toggle', not menu.is_visible() and pg.evaluate("document.activeElement.className") == 'nav-toggle')
    toggle.click(); pg.mouse.click(200, 600); pg.wait_for_timeout(100)
    check('clicking outside closes the menu', not menu.is_visible())
    toggle.click(); menu.locator('a', has_text='Kuis').click(); pg.wait_for_url('**/quiz.html')
    check('choosing a link navigates', pg.url.endswith('quiz.html'))
    toggle = pg.locator('.nav-toggle'); toggle.click(); pg.set_viewport_size({'width': 1200, 'height': 800}); pg.wait_for_timeout(150)
    check('growing past the breakpoint resets the menu and hides the toggle', not toggle.is_visible() and pg.locator('.nav-links').is_visible())
    check('no console errors', not pg.errors, pg.errors[:2])
    pg.context.close()
    d = new_page(b, 1440, 900); go(d, 'index.html')
    check('desktop: links inline, toggle hidden, header button visible', not d.locator('.nav-toggle').is_visible() and d.locator('.nav-actions .nav-cta').is_visible())
    d.context.close()

# ---------------------------------------------------------------- 2. search
def t_search(b):
    group('Site search')
    pg = new_page(b); go(pg, 'index.html')
    pg.locator('[data-search-open]').click(); pg.wait_for_timeout(150)
    dlg = pg.locator('dialog.search-dialog')
    check('opens as a modal dialog with focus in the field', dlg.evaluate('d => d.open') and pg.evaluate("document.activeElement.type") == 'search')
    check('empty query lists quick links', n(pg, '.search-results a') == 8)
    inp = dlg.locator('input')
    inp.fill('primary key'); pg.wait_for_timeout(80)
    first = pg.locator('.search-results a').first
    check('"primary key" ranks Modul 04 first', '04 Primary Key dan Foreign Key' in first.inner_text(), first.inner_text()[:60])
    inp.fill('kuis'); check('"kuis" finds the quiz', any('Kuis' in t for t in pg.locator('.search-results strong').all_inner_texts()))
    inp.fill('zzzxqj'); check('no match shows a helpful message', 'Tidak ada hasil' in txt(pg, '.search-empty'))
    inp.fill('referential'); pg.wait_for_timeout(900)           # lesson text loads on demand (module-content.js)
    hit = pg.locator('.search-results li', has_text='Isi modul')
    check('lesson text is searchable ("referential" -> Modul 04, tagged "Isi modul")', hit.count() >= 1 and '04' in hit.first.inner_text(), pg.locator('.search-results').inner_text()[:120])
    inp.fill('manipulation'); pg.wait_for_timeout(100)
    check('another body-only word finds Modul 07', '07' in txt(pg, '.search-results li'))
    inp.fill('sql'); pg.wait_for_timeout(80)
    inp.press('ArrowDown')
    check('ArrowDown moves focus into the results', pg.evaluate("document.activeElement.tagName") == 'A')
    pg.keyboard.press('ArrowDown'); pg.keyboard.press('ArrowUp'); pg.keyboard.press('ArrowUp')
    check('ArrowUp from the first result returns to the field', pg.evaluate("document.activeElement.type") == 'search')
    shot(pg, 'search-dialog')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    check('Escape closes the dialog and returns focus to the trigger', not dlg.evaluate('d => d.open') and pg.evaluate("document.activeElement.hasAttribute('data-search-open')"))
    pg.locator('[data-search-open]').click(); dlg.locator('input').fill('kuis'); dlg.locator('input').press('Enter'); pg.wait_for_url('**/quiz.html')
    check('Enter opens the first result', pg.url.endswith('quiz.html'))
    # search from the materials page must route inside the single-page reader
    go(pg, 'materials.html'); pg.locator('[data-search-open]').click(); pg.locator('dialog.search-dialog input').fill('relasi antartabel')
    pg.locator('.search-results a', has_text='Relasi Antartabel').first.click(); pg.wait_for_timeout(200)
    check('result links open modules inside materials.html', pg.evaluate("location.hash") == '#module-5' and 'Relasi Antartabel' in txt(pg, 'h1.module-title'))
    check('no console errors', not pg.errors, pg.errors[:2])
    pg.context.close()

# ---------------------------------------------------------------- 3. home
def t_home(b):
    group('Home page')
    pg = new_page(b); go(pg, 'index.html')
    check('hero: record row highlighted by default', n(pg, '[data-specimen] td.is-hl') == 4 and pg.locator('[data-mode="record"]').get_attribute('aria-pressed') == 'true')
    pg.locator('[data-mode="field"]').click()
    check('"Kolom = field" highlights a whole column', n(pg, '[data-specimen] td.is-hl') == 3 and n(pg, '[data-specimen] th.is-hl') == 1 and 'Kolom = field' in txt(pg, '[data-specimen-note]'))
    pg.locator('[data-mode="value"]').click()
    check('"Sel = value" highlights one cell', n(pg, '[data-specimen] td.is-hl') == 1 and 'Sel = value' in txt(pg, '[data-specimen-note]'))
    pg.locator('[data-specimen] th', has_text='age').click()
    check('clicking a header picks that field', pg.locator('[data-mode="field"]').get_attribute('aria-pressed') == 'true' and 'age' in txt(pg, '[data-specimen-note]'))
    pg.wait_for_timeout(2000)
    check('intro animation flag is removed after it plays', pg.locator('[data-specimen]').get_attribute('data-intro') is None)
    # mini SQL
    check('mini query runs on load', 'Berhasil' in txt(pg, '[data-mini-msg]') and n(pg, '[data-mini-result] tbody tr') == 2)
    ta = pg.locator('[data-mini-input]'); ta.fill('SELECT * FROM students;'); pg.locator('[data-mini-run]').click()
    check('mini query: changed query returns all 6 records', n(pg, '[data-mini-result] tbody tr') == 6)
    ta.fill('SELEC * FROM students'); ta.press('Control+Enter')
    check('mini query: Ctrl+Enter runs; syntax error is explained', 'Error' in txt(pg, '[data-mini-msg]') and pg.locator('[data-mini-result]').is_hidden())
    # quiz preview
    opts = pg.locator('[data-quiz-preview] .option')
    opts.nth(0).click()
    check('quiz preview: wrong answer -> feedback, correct one marked, link to Modul 04',
          'Belum tepat' in txt(pg, '[data-quiz-preview] .feedback') and opts.nth(1).get_attribute('class').count('is-correct') == 1 and n(pg, '[data-quiz-preview] .feedback a[href$="module-4"]') == 1)
    opts.nth(2).click(force=True)
    check('quiz preview: only the first answer counts', opts.nth(2).get_attribute('class') == 'option' and not pg.locator('[data-preview-next]').is_hidden())
    # continue buttons follow progress
    set_progress(pg, [1, 2, 3])
    check('hero + header buttons say "Lanjut ... modul 4" and link there',
          'Lanjut dari modul 4' in txt(pg, '.hero [data-continue]') and pg.locator('.nav-actions .nav-cta').inner_text().strip() == 'Lanjut modul 4' and pg.locator('.hero [data-continue]').get_attribute('href') == 'materials.html#module-4')
    set_progress(pg, [1, 2, 3, 4, 5, 6, 7, 8])
    check('all modules done -> buttons point to the quiz', pg.locator('.hero [data-continue]').get_attribute('href') == 'quiz.html' and 'Kerjakan kuis' in txt(pg, '.hero [data-continue]'))
    set_progress(pg, [])
    check('no progress -> original labels', txt(pg, '.hero [data-continue]') == 'Mulai dari modul 1')
    check('no console errors', not pg.errors, pg.errors[:2])
    pg.context.close()

# ---------------------------------------------------------------- 4. materials
def t_materials(b):
    group('Materials: list, reader, progress')
    pg = new_page(b); go(pg, 'materials.html')
    check('list: three parts, eight module cards, one h1', n(pg, '.part') == 3 and n(pg, '#module-grid .module-card') == 8 and n(pg, 'h1:visible') == 1)
    check('list: progress starts at 0 of 8', txt(pg, '#journey-count') == '0 dari 8 modul selesai' and pg.locator('#journey-bar').get_attribute('aria-valuenow') == '0')
    check('list: "Hapus progres" is hidden while there is nothing to reset', pg.locator('#journey-reset').is_hidden())
    check('list: first card says where to start', 'Mulai di sini' in txt(pg, '.module-card.is-next'))
    shot(pg, 'materials-list')
    pg.locator('.module-card').first.click(); pg.wait_for_timeout(250)
    check('card opens #module-1 with title and updated document title', pg.evaluate('location.hash') == '#module-1' and 'Mengenal Database' in txt(pg, 'h1.module-title') and pg.title().startswith('01 Mengenal Database'))
    check('reader: list hidden, one h1, no h3/h4 left in the lesson', pg.locator('#list-view').is_hidden() and n(pg, 'h1:visible') == 1 and n(pg, '#module-article h3') == 0)
    check('reader: eight steps, current one marked', n(pg, '.module-steps a') == 8 and n(pg, '.module-steps a[aria-current="true"]') == 1)
    check('reader: kicker, objectives, example, figure, practice question', 'Modul 01 dari 8' in txt(pg, '.module-kicker') and n(pg, '.objectives li') >= 2 and n(pg, '.example') == 1 and n(pg, '.figure') == 1 and n(pg, '.practice .option') >= 3)
    toc = pg.locator('.module-toc button')
    check('reader: "on this module" list is visible beside the lesson on desktop', toc.count() >= 3 and toc.first.is_visible())
    toc.nth(1).click(); pg.wait_for_timeout(500)
    check('reader: choosing a section scrolls to it and moves focus there', pg.evaluate("document.activeElement.tagName") == 'H2' and pg.evaluate("window.scrollY") > 100)
    shot(pg, 'reader-desktop')
    ans = pg.evaluate("DB.CONTENT[1].quiz.answer"); wrong = 0 if ans != 0 else 1
    opts = pg.locator('.practice .option')
    opts.nth(wrong).click()
    check('practice: a wrong pick gives feedback and stays retryable', 'Belum tepat' in txt(pg, '.practice .feedback') and opts.nth(wrong).get_attribute('aria-disabled') == 'true' and opts.nth(ans).get_attribute('aria-disabled') is None)
    opts.nth(ans).click()
    check('practice: the right pick locks the question', 'Benar' in txt(pg, '.practice .feedback') and all(opts.nth(i).get_attribute('aria-disabled') == 'true' for i in range(opts.count())))
    # mark done
    pg.locator('#mark-done').click(); pg.wait_for_timeout(150)
    check('mark done: button state, storage, tick, announcement', 'Selesai' in txt(pg, '#mark-done') and pg.locator('#mark-done').get_attribute('aria-pressed') == 'true' and json.loads(ls(pg)) == [1] and n(pg, '.module-steps .tick') == 1 and 'ditandai selesai' in pg.locator('body > p.sr-only[role="status"]').first.inner_text())
    check('mark done: header button now continues at module 2', pg.locator('.nav-actions .nav-cta').inner_text().strip() == 'Lanjut modul 2')
    pg.reload(wait_until='load'); pg.wait_for_timeout(200)
    check('progress survives a reload', pg.locator('#mark-done').get_attribute('aria-pressed') == 'true')
    pg.locator('.back-link').click(); pg.wait_for_timeout(200)
    check('list reflects progress: 1 of 8, card "Selesai", meter, continue + reset', txt(pg, '#journey-count') == '1 dari 8 modul selesai' and 'Selesai' in txt(pg, '.module-card.is-done .status') and pg.locator('#journey-bar span').first.get_attribute('class') == 'is-done' and 'Lanjut: Modul 02' in txt(pg, '#journey-continue') and pg.locator('#journey-reset').is_visible())
    shot(pg, 'materials-list-progress')
    # undo
    pg.locator('.module-card').first.click(); pg.locator('#mark-done').click(); pg.wait_for_timeout(100)
    check('mark done can be undone', json.loads(ls(pg)) == [] and pg.locator('#mark-done').get_attribute('aria-pressed') == 'false')
    # prev / next
    go(pg, 'materials.html#module-3'); pg.reload(); pg.wait_for_timeout(200)
    navs = pg.locator('.module-nav a')
    check('prev/next links point to modules 2 and 4', navs.nth(0).get_attribute('href') == '#module-2' and navs.nth(1).get_attribute('href') == '#module-4')
    navs.nth(1).click(); pg.wait_for_timeout(200)
    check('next opens module 4', pg.evaluate('location.hash') == '#module-4' and 'Primary Key' in txt(pg, 'h1.module-title'))
    pg.go_back(); pg.wait_for_timeout(200)
    check('browser Back returns to module 3', pg.evaluate('location.hash') == '#module-3')
    go(pg, 'materials.html#module-1'); pg.reload(); pg.wait_for_timeout(200)
    check('first module has no previous link', n(pg, '.module-nav a[href="#module-0"]') == 0 and n(pg, '.module-nav a') == 1)
    go(pg, 'materials.html#module-8'); pg.reload(); pg.wait_for_timeout(200)
    last = pg.locator('.module-nav a').last
    check('last module offers the quiz instead of "next"', last.get_attribute('href') == 'quiz.html' and 'Kerjakan kuis' in last.inner_text())
    go(pg, 'materials.html#module-99'); pg.reload(); pg.wait_for_timeout(200)
    check('unknown module number falls back to the list', pg.locator('#list-view').is_visible())
    go(pg, 'materials.html#journey'); pg.reload(); pg.wait_for_timeout(400)
    check('#journey shows the progress card', pg.locator('#list-view').is_visible() and pg.evaluate("document.getElementById('journey').getBoundingClientRect().top") < 400)
    # all eight lessons
    expected_h2 = [3, 3, 4, 2, 3, 3, 5, 5]
    ok_all, notes = True, []
    for i in range(1, 9):
        pg.evaluate(f"location.hash = '#module-{i}'"); pg.wait_for_timeout(180)
        h2 = n(pg, '.prose h2'); words = len(txt(pg, '#module-article').split())
        good = n(pg, 'h1.module-title') == 1 and h2 == expected_h2[i - 1] and words > 150 and (i < 7 or n(pg, '.code-block .kw') > 0)
        if not good: ok_all = False; notes.append((i, h2, words))
    check('all eight modules render (title, sections, text; SQL highlighted in 7 and 8)', ok_all, notes)
    # reset flow with the custom dialog
    set_progress(pg, [1, 2]); go(pg, 'materials.html')
    pg.evaluate("localStorage.setItem('db.quizBest', '9')")
    pg.locator('#journey-reset').click(); pg.wait_for_timeout(150)
    dlg = pg.locator('dialog.confirm-dialog')
    check('reset opens a confirmation dialog with focus on "Batal"', dlg.evaluate('d => d.open') and pg.evaluate("document.activeElement.textContent") == 'Batal')
    shot(pg, 'confirm-dialog')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
    check('Escape keeps the progress', not n(pg, 'dialog.confirm-dialog') and json.loads(ls(pg)) == [1, 2])
    pg.locator('#journey-reset').click(); pg.locator('dialog.confirm-dialog [data-cancel]').click(); pg.wait_for_timeout(100)
    check('"Batal" keeps the progress', json.loads(ls(pg)) == [1, 2])
    pg.locator('#journey-reset').click(); pg.locator('dialog.confirm-dialog [data-ok]').click(); pg.wait_for_timeout(150)
    check('confirming clears progress and moves focus to the continue button', json.loads(ls(pg)) == [] and txt(pg, '#journey-count') == '0 dari 8 modul selesai' and pg.evaluate("document.activeElement.id") == 'journey-continue')
    check('quiz best score is not touched by the reset', pg.evaluate("localStorage.getItem('db.quizBest')") == '9')
    # old / corrupt / blocked storage
    pg.evaluate("localStorage.setItem('db.completedModules', '[1,3,\"x\",99,3,2.5]')"); pg.reload(); pg.wait_for_timeout(150)
    check('stored data from older versions is accepted; junk values are ignored', txt(pg, '#journey-count') == '2 dari 8 modul selesai')
    pg.evaluate("localStorage.setItem('db.completedModules', 'not json')"); pg.reload(); pg.wait_for_timeout(150)
    check('corrupt data does not break the page', txt(pg, '#journey-count') == '0 dari 8 modul selesai' and not pg.errors, pg.errors[:2])
    check('no console errors across the reader', not pg.errors, pg.errors[:3])
    pg.context.close()
    # blocked storage (private mode style)
    ctx = b.new_context(); ctx.add_init_script("Storage.prototype.setItem = function(){ throw new Error('blocked'); }; Storage.prototype.getItem = function(){ throw new Error('blocked'); }")
    q = ctx.new_page(); errs = []; q.on('pageerror', lambda e: errs.append(str(e))); q.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
    q.goto(BASE + 'materials.html#module-2'); q.wait_for_timeout(250); q.locator('#mark-done').click(); q.wait_for_timeout(120)
    check('storage blocked: marking done still works in memory, no errors', q.locator('#mark-done').get_attribute('aria-pressed') == 'true' and not errs, errs[:2])
    ctx.close()
    # phone layout of the reader
    m = new_page(b, 390, 844, mobile=True); go(m, 'materials.html#module-4'); m.reload(); m.wait_for_timeout(250)
    check('phone: step chips scroll sideways, section list hidden, page does not overflow',
          m.locator('.module-steps').evaluate("e => getComputedStyle(e).overflowX") == 'auto' and not m.locator('.module-toc').is_visible() and m.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
    shot(m, 'reader-mobile')
    check('phone: current step chip is scrolled into view', m.evaluate("(() => { const r = document.querySelector('.module-steps a[aria-current]').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 })()"))
    m.context.close()

# ---------------------------------------------------------------- 5. playground
def t_playground(b):
    group('Playground: tool switcher')
    pg = new_page(b); go(pg, 'playground.html')
    tabs = pg.locator('[data-tool]')
    check('four tabs; first selected; one visible panel; roving tabindex', tabs.count() == 4 and tabs.nth(0).get_attribute('aria-selected') == 'true' and n(pg, '[role=tabpanel]:visible') == 1 and tabs.nth(1).get_attribute('tabindex') == '-1')
    tabs.nth(0).focus(); pg.keyboard.press('ArrowRight')
    check('ArrowRight selects and focuses the next tab', tabs.nth(1).get_attribute('aria-selected') == 'true' and pg.evaluate("document.activeElement.id") == 'tab-key-explorer' and pg.locator('#panel-key-explorer').is_visible())
    pg.keyboard.press('End'); check('End -> last tab', pg.evaluate("document.activeElement.id") == 'tab-sql-simulator')
    pg.keyboard.press('Home'); check('Home -> first tab', pg.evaluate("document.activeElement.id") == 'tab-table-viewer')
    pg.keyboard.press('ArrowLeft'); check('ArrowLeft wraps to the last tab', pg.evaluate("document.activeElement.id") == 'tab-sql-simulator')
    tabs.nth(2).click(); check('click updates the URL hash', pg.evaluate('location.hash') == '#relationship-visualizer')
    pg.evaluate("location.hash = '#key-explorer'"); pg.wait_for_timeout(250)
    check('changing the hash opens that tool', pg.locator('#panel-key-explorer').is_visible())
    go(pg, 'playground.html#sql-simulator'); pg.reload(); pg.wait_for_timeout(250)
    check('deep link opens SQL Query Simulator', tabs.nth(3).get_attribute('aria-selected') == 'true' and pg.locator('#panel-sql-simulator').is_visible())
    pg.context.close()

    group('Playground: Table Viewer')
    pg = new_page(b); go(pg, 'playground.html')
    check('six records, four fields', n(pg, '#tv-table tbody tr') == 6 and txt(pg, '#tv-count') == 'students: 4 field, 6 record')
    pg.locator('#tv-table .th-btn[data-field="name"]').click()
    check('field click: explanation, type, all six values, focus kept', 'Field "name"' in txt(pg, '#tv-note') and 'teks' in txt(pg, '#tv-visual') and n(pg, '#tv-visual .value-list li') == 6 and pg.evaluate("document.activeElement.dataset.field") == 'name')
    pg.locator('#tv-table tbody tr').nth(2).locator('td').nth(1).click()
    check('record click: key/value card for that record', 'Record dengan id 3' in txt(pg, '#tv-note') and n(pg, '#tv-visual .kv dt') == 4 and 'Citra' in txt(pg, '#tv-visual') and n(pg, '#tv-table tr[aria-current="true"]') == 1)
    pg.locator('.cell-btn[data-id="5"]').focus(); pg.keyboard.press('Enter')
    check('keyboard: Enter on the id selects the record and focus stays', 'id 5' in txt(pg, '#tv-note') and pg.evaluate("document.activeElement.dataset.id") == '5')
    pg.locator('#tv-name').fill(''); pg.locator('#tv-form button[type=submit]').click()
    check('empty name is rejected and focused', 'Error' in txt(pg, '#tv-msg') and pg.evaluate("document.activeElement.id") == 'tv-name')
    pg.locator('#tv-name').fill('Fajar'); pg.locator('#tv-age').fill('5'); pg.locator('#tv-form button[type=submit]').click()
    check('age outside 10-25 is rejected', 'antara 10 dan 25' in txt(pg, '#tv-msg'))
    pg.locator('#tv-class').select_option('X MM'); pg.locator('#tv-age').fill('17'); pg.locator('#tv-form button[type=submit]').click()
    check('valid record is added with the next id and selected', n(pg, '#tv-table tbody tr') == 7 and 'id 7' in txt(pg, '#tv-msg') and 'Fajar' in txt(pg, '#tv-visual') and pg.locator('#tv-age').input_value() == '16')
    shot(pg, 'tool-table-viewer')
    pg.locator('#tv-table .btn-del[aria-label^="Hapus record id 7"]').click()
    check('delete removes the record, reports it, focus stays in the tool', n(pg, '#tv-table tbody tr') == 6 and 'id 7' in txt(pg, '#tv-msg') and pg.evaluate("!!document.activeElement.closest('#panel-table-viewer')"))
    for _ in range(6): pg.locator('#tv-table .btn-del').first.click()
    check('empty table explains what to do', 'Tabel kosong' in txt(pg, '#tv-table tbody') and 'record' in txt(pg, '#tv-count'))
    pg.locator('#tv-reset').click()
    check('reset restores the six original records', n(pg, '#tv-table tbody tr') == 6 and 'dikembalikan' in txt(pg, '#tv-msg'))
    check('no console errors', not pg.errors, pg.errors[:2])
    pg.context.close()

    group('Playground: Key Explorer')
    pg = new_page(b); go(pg, 'playground.html#key-explorer'); pg.reload(); pg.wait_for_timeout(250)
    check('starts with no mode, explanatory note, original defaults 105 / 2', 'Pilih salah satu mode' in txt(pg, '#ke-note') and n(pg, '[data-ke-mode][aria-pressed="true"]') == 0 and pg.locator('#ke-sid').input_value() == '105' and pg.locator('#ke-cid').input_value() == '2')
    pg.locator('[data-ke-mode="pk"]').click()
    check('PK mode marks both primary keys', n(pg, '#ke-classes td.is-hl') == 3 and n(pg, '#ke-students td.is-hl') == 4 and 'Primary Key' in txt(pg, '#ke-note'))
    pg.locator('[data-ke-mode="fk"]').click()
    check('FK mode marks the class_id column of students', n(pg, '#ke-students td.is-hl-rose') == 4 and 'Foreign Key' in txt(pg, '#ke-note'))
    pg.locator('[data-ke-mode="link"]').click()
    check('relation mode spells out the link ("1 → X RPL") and marks the class row', '1 → X RPL' in txt(pg, '#ke-students') and n(pg, '#ke-classes tr.is-hl') == 1 and 'Andi' in txt(pg, '#ke-note'))
    pg.locator('#ke-students tbody tr').nth(1).locator('td').nth(1).click()
    check('picking another student follows the key (Budi -> X TKJ)', 'Budi' in txt(pg, '#ke-note') and 'X TKJ' in txt(pg, '#ke-note') and '2 → X TKJ' in txt(pg, '#ke-students'))
    pg.locator('#ke-sid').fill('101'); pg.locator('#ke-name').fill('Tes'); pg.locator('#ke-cid').fill('1'); pg.locator('#ke-form button[type=submit]').click()
    check('duplicate Primary Key is rejected', 'Primary Key 101 sudah ada' in txt(pg, '#ke-msg'))
    pg.locator('#ke-sid').fill('110'); pg.locator('#ke-cid').fill('9'); pg.locator('#ke-form button[type=submit]').click()
    check('Foreign Key to a missing class is rejected (referential integrity)', 'class_id 9 tidak ada' in txt(pg, '#ke-msg'))
    pg.locator('#ke-name').fill(''); pg.locator('#ke-cid').fill('1'); pg.locator('#ke-form button[type=submit]').click()
    check('name is required', 'name wajib' in txt(pg, '#ke-msg'))
    pg.locator('#ke-sid').fill('105'); pg.locator('#ke-name').fill('Fajar'); pg.locator('#ke-cid').fill('2'); pg.locator('#ke-form button[type=submit]').click()
    check('valid insert is accepted; next free id suggested', 'Diterima' in txt(pg, '#ke-msg') and n(pg, '#ke-students tbody tr') == 5 and pg.locator('#ke-sid').input_value() == '106')
    shot(pg, 'tool-key-explorer')
    pg.locator('#ke-reset').click()
    check('reset restores data, defaults and mode', n(pg, '#ke-students tbody tr') == 4 and pg.locator('#ke-sid').input_value() == '105' and n(pg, '[data-ke-mode][aria-pressed="true"]') == 0)
    check('no console errors', not pg.errors, pg.errors[:2])
    pg.context.close()

    group('Playground: Relationship Visualizer')
    pg = new_page(b); go(pg, 'playground.html#relationship-visualizer'); pg.reload(); pg.wait_for_timeout(300)
    check('starts on One-to-Many: 3 + 5 records, 5 links, notation 1 : N', pg.locator('[data-rel="one-to-many"]').get_attribute('aria-pressed') == 'true' and n(pg, '.rel-node') == 8 and n(pg, '.rel-link') == 5 and '1 : N' in txt(pg, '#rv-info'))
    check('wide layout on desktop (viewBox 560)', pg.locator('.rel-svg').get_attribute('viewBox').startswith('0 0 560'))
    pg.locator('.rel-node').first.hover()
    check('hover lights the two links of "X RPL" and names the students', n(pg, '.rel-link.on') == 2 and 'X RPL terhubung ke: Andi, Citra.' in txt(pg, '#rv-now'), txt(pg, '#rv-now'))
    pg.mouse.move(5, 5)
    check('moving away clears the highlight', n(pg, '.rel-link.on') == 0)
    pg.locator('.rel-node').first.click(); pg.mouse.move(5, 5)
    check('click pins the selection (works for touch too)', n(pg, '.rel-link.on') == 2 and pg.locator('.rel-node').first.get_attribute('aria-pressed') == 'true')
    pg.keyboard.press('Escape')
    check('Escape unpins', n(pg, '.rel-link.on') == 0)
    pg.locator('.rel-node').nth(4).focus()
    check('keyboard focus shows the connections', n(pg, '.rel-link.on') >= 1)
    pg.locator('[data-rel="many-to-many"]').click()
    check('Many-to-Many: 6 links and the junction table with 6 pairs', n(pg, '.rel-link') == 6 and pg.locator('#rv-junction').is_visible() and n(pg, '#rv-junction-table tbody tr') == 6 and 'M : N' in txt(pg, '#rv-info'))
    shot(pg, 'tool-relationships')
    pg.locator('[data-rel="one-to-one"]').click()
    check('One-to-One: 3 links, junction hidden', n(pg, '.rel-link') == 3 and pg.locator('#rv-junction').is_hidden())
    pg.set_viewport_size({'width': 380, 'height': 800}); pg.wait_for_timeout(300)
    check('shrinking the window redraws a narrow layout (viewBox 320), labels stay readable', pg.locator('.rel-svg').get_attribute('viewBox').startswith('0 0 320'))
    pg.context.close()
    m = new_page(b, 390, 844, mobile=True); go(m, 'playground.html#relationship-visualizer'); m.reload(); m.wait_for_timeout(300)
    scale = m.evaluate("(() => { const s = document.querySelector('.rel-svg'); return s.getBoundingClientRect().width / s.viewBox.baseVal.width })()")
    check('phone: diagram text is not shrunk below ~11px (scale >= 0.85)', scale >= 0.85, round(scale, 2))
    shot(m, 'tool-relationships-mobile'); m.context.close()

    group('Playground: SQL Query Simulator')
    pg = new_page(b); go(pg, 'playground.html#sql-simulator'); pg.reload(); pg.wait_for_timeout(300)
    check('default query runs on load: 6 records and a plain-language breakdown', n(pg, '#sql-result tbody tr') == 6 and 'Berhasil' in txt(pg, '#sql-msg') and n(pg, '.explain-row') == 2)
    pg.locator('[data-example="where"]').click()
    check('example chip fills the editor, resets results, marks itself pressed', "WHERE class = 'X RPL'" in pg.locator('#sql-input').input_value() and 'Contoh dimuat' in txt(pg, '#sql-msg') and pg.locator('#sql-result').is_hidden() and pg.locator('[data-example="where"]').get_attribute('aria-pressed') == 'true')
    pg.locator('#sql-run').click()
    check('WHERE returns only X RPL students and explains WHERE', n(pg, '#sql-result tbody tr') == 2 and 'X RPL' in txt(pg, '#sql-result tbody') and n(pg, '.explain-row') == 3)
    pg.locator('[data-example="order"]').click(); pg.locator('#sql-input').press('Control+Enter')
    ages = [int(x) for x in pg.locator('#sql-result tbody tr td:nth-child(4)').all_inner_texts()]
    check('Ctrl+Enter runs; ORDER BY age DESC is sorted', ages == sorted(ages, reverse=True) and 'ORDER BY' in txt(pg, '.explain'))
    pg.locator('[data-example="insert"]').click(); pg.locator('#sql-run').click()
    check('INSERT: 7 records, new row highlighted, note says so, result table hidden', n(pg, '#sql-table tbody tr') == 7 and n(pg, '#sql-table tr.is-new') == 1 and 'Record baru' in txt(pg, '#sql-diff') and pg.locator('#sql-result').is_hidden())
    pg.locator('[data-example="update"]').click(); pg.locator('#sql-run').click()
    check('UPDATE: changed row highlighted', n(pg, '#sql-table tr.is-changed') == 1 and 'XI RPL' in txt(pg, '#sql-table tr.is-changed') and n(pg, '#sql-table tr.is-new') == 0)
    pg.locator('[data-example="delete"]').click(); pg.locator('#sql-run').click()
    check('DELETE: row gone, note names it', n(pg, '#sql-table tbody tr') == 6 and 'id 3' in txt(pg, '#sql-diff'))
    shot(pg, 'tool-sql')
    pg.locator('#sql-input').fill('UPDATE students SET age = 17;'); pg.locator('#sql-run').click()
    check('UPDATE without WHERE: every record changes, warning row in the breakdown', n(pg, '.explain-row.is-warn') == 1 and n(pg, '#sql-table tr.is-changed') >= 5)
    before = txt(pg, '#sql-table')
    pg.locator('#sql-input').fill('SELEC * FROM students'); pg.locator('#sql-run').click()
    check('syntax error: explained in Indonesian, data untouched, breakdown hidden', 'Error' in txt(pg, '#sql-msg') and pg.locator('#sql-explain').is_hidden() and txt(pg, '#sql-table') == before)
    pg.locator('#sql-reset').click()
    check('Reset Data restores six original records and clears highlights', n(pg, '#sql-table tbody tr') == 6 and n(pg, '#sql-table tr.is-new, #sql-table tr.is-changed') == 0 and 'kondisi awal' in txt(pg, '#sql-msg'))
    check('no console errors', not pg.errors, pg.errors[:2])
    pg.context.close()

# ---------------------------------------------------------------- 6. quiz
def finish_quiz(pg, picks):
    for i, k in enumerate(picks):
        pg.locator('.option').nth(k).click()
        pg.locator('[data-next]').click()
    pg.wait_for_timeout(150)

def t_quiz(b):
    group('Quiz')
    pg = new_page(b); go(pg, 'quiz.html')
    check('question 1 of 12 with four lettered options and a 12-segment progress bar', 'Soal 1 dari 12' in txt(pg, '.quiz-count') and n(pg, '#quiz-meter span') == 12 and n(pg, '.option') == 4 and txt(pg, '.option-key') == 'A')
    check('navigation buttons start disabled', pg.locator('[data-next]').is_disabled() and pg.locator('[data-prev]').is_disabled())
    wrong = (ANSWERS[0] + 1) % 4
    pg.locator('.option').nth(wrong).click()
    check('wrong answer: feedback, right option marked, link to its module, rose segment', 'Belum tepat' in txt(pg, '.feedback') and pg.locator('.option').nth(ANSWERS[0]).get_attribute('class').count('is-correct') == 1 and n(pg, '.feedback a[href="materials.html#module-1"]') == 1 and 'is-bad' in pg.locator('#quiz-meter span').first.get_attribute('class'))
    check('answered question is locked and focus moves to "Berikutnya"', pg.evaluate("document.activeElement.hasAttribute('data-next')") and not pg.locator('[data-next]').is_disabled())
    pg.locator('.option').nth(ANSWERS[0]).click(force=True)
    check('a second click on the same question is ignored', 'Belum tepat' in txt(pg, '.feedback'))
    shot(pg, 'quiz-wrong')
    pg.locator('[data-next]').click()
    check('next question: "Soal 2 dari 12", question text focused, previous enabled', 'Soal 2 dari 12' in txt(pg, '.quiz-count') and pg.evaluate("document.activeElement.id") == 'q-title' and not pg.locator('[data-prev]').is_disabled())
    pg.locator('[data-prev]').click()
    check('Sebelumnya shows the earlier answer exactly as left', n(pg, '.option.is-wrong') == 1 and n(pg, '.option.is-correct') == 1 and not pg.locator('[data-next]').is_disabled())
    # keyboard
    pg.reload(); pg.wait_for_timeout(150)
    pg.keyboard.press('2')
    check('pressing a digit key picks that option (Q1 answer is B)', 'Benar' in txt(pg, '.feedback'), txt(pg, '.feedback'))
    pg.keyboard.press('Enter')
    check('Enter on the focused "Berikutnya" advances', 'Soal 2 dari 12' in txt(pg, '.quiz-count'))
    # perfect run
    pg.reload(); pg.wait_for_timeout(150)
    for i, k in enumerate(ANSWERS):
        pg.locator('.option').nth(k).click()
        if i == 11: check('last question offers "Lihat hasil"', 'Lihat hasil' in txt(pg, '[data-next]'))
        pg.locator('[data-next]').click()
    pg.wait_for_timeout(150)
    check('12/12: score, best score saved, praise, no review filter needed', txt(pg, '.score-num').replace('\n', '').startswith('12') and pg.evaluate("localStorage.getItem('db.quizBest')") == '12' and 'Luar biasa' in txt(pg, '.score-box') and n(pg, '[data-filter]') == 0 and n(pg, '.review li.is-ok') == 12)
    check('results: score is focused and "all correct" nudges to the playground', pg.evaluate("document.activeElement.id") == 'score-num' and n(pg, '.weak a[href*="playground.html"]') == 1)
    shot(pg, 'quiz-results-perfect')
    pg.locator('[data-restart]').click()
    check('restart returns to question 1 with a clean slate', 'Soal 1 dari 12' in txt(pg, '.quiz-count') and n(pg, '.option.is-correct, .option.is-wrong') == 0)
    # every answer wrong
    finish_quiz(pg, [(a + 1) % 4 for a in ANSWERS])
    check('0/12: encouragement, best score stays 12, every module listed for review', txt(pg, '.score-num').replace('\n', '').startswith('0') and 'Terus berlatih' in txt(pg, '.score-box') and 'terbaikmu di browser ini: 12 / 12' in txt(pg, '.score-box') and n(pg, '.weak a') == 8)
    check('review lists all 12 questions, each linked to its module', n(pg, '.review li.is-no') == 12 and n(pg, '.review li a[href^="materials.html#module-"]') == 12)
    # mixed: 8 right, 4 wrong (questions 9-12 -> modules 5,6,7,8)
    pg.locator('[data-restart]').click()
    finish_quiz(pg, [a if i < 8 else (a + 1) % 4 for i, a in enumerate(ANSWERS)])
    check('8/12: middle message, weak modules are exactly those of the missed questions', txt(pg, '.score-num').replace('\n', '').startswith('8') and 'Bagus' in txt(pg, '.score-box') and sorted(re.findall(r'module-(\d)', ' '.join(pg.locator('.weak a').evaluate_all('els => els.map(e => e.href)')))) == ['5', '6', '7', '8'])
    pg.locator('[data-filter="wrong"]').click()
    check('filter "Yang salah" keeps only the 4 missed questions', n(pg, '.review li:not([hidden])') == 4 and pg.locator('[data-filter="wrong"]').get_attribute('aria-pressed') == 'true')
    pg.locator('[data-filter="all"]').click()
    check('filter "Semua soal" shows all 12 again', n(pg, '.review li:not([hidden])') == 12)
    shot(pg, 'quiz-results-mixed')
    # a lower score never replaces a better one; a higher one does
    pg.evaluate("localStorage.setItem('db.quizBest', '5')"); pg.locator('[data-restart]').click()
    finish_quiz(pg, [a if i < 7 else (a + 1) % 4 for i, a in enumerate(ANSWERS)])
    check('a better score (7 > 5) replaces the stored best', pg.evaluate("localStorage.getItem('db.quizBest')") == '7')
    check('no console errors', not pg.errors, pg.errors[:2])
    pg.context.close()
    m = new_page(b, 390, 844, mobile=True); go(m, 'quiz.html')
    h = m.evaluate("[...document.querySelectorAll('.option, [data-next], [data-prev]')].map(e => e.getBoundingClientRect().height)")
    check('phone: answers and buttons are at least 44px tall; no sideways scroll', min(h) >= 44 and m.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), min(h))
    shot(m, 'quiz-mobile'); m.context.close()

# ---------------------------------------------------------------- 7. accessibility and preferences
CONTRAST_JS = r"""
() => {
  const parse = c => { let m = c.match(/^rgba?\(([^)]+)\)$/); if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    m = c.match(/^color\(srgb ([^)]+)\)$/); if (m) { const p = m[1].split(/[\s\/]+/).filter(Boolean).map(parseFloat); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; }
    return null; };
  const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const lum = c => .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b);
  const mix = (fg, bg, a) => ({ r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) });
  const backdrop = el => { const layers = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
    let base = { r: 255, g: 255, b: 255 }; for (let i = layers.length - 1; i >= 0; i--) base = mix(layers[i], base, layers[i].a); return base; };
  const opacityOf = el => { let o = 1; for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
  const out = [], seen = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode, el = t.parentElement;
    if (!t.textContent.trim() || !el || seen.has(el)) continue; seen.add(el);
    if (el.closest('.sr-only, [hidden], [disabled], script, style, noscript, svg')) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.visibility === 'hidden' || cs.display === 'none' || !r.width || !r.height) continue;
    const bg = backdrop(el), c = parse(cs.color), fg = mix(c, bg, c.a * opacityOf(el));
    const a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const size = parseFloat(cs.fontSize), large = size >= 24 || (parseInt(cs.fontWeight) >= 700 && size >= 18.66), need = large ? 3 : 4.5;
    if (ratio < need) out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${t.textContent.trim().slice(0, 22)}" ${ratio.toFixed(2)}<${need}`);
  }
  return out;
}
"""

def contrast(pg, label):
    pg.wait_for_timeout(350)          # let colour transitions finish: measure the settled state
    bad = pg.evaluate(CONTRAST_JS)
    check(f'contrast (WCAG AA) {label}', not bad, bad[:4])

def t_a11y(b):
    group('Accessibility: structure, focus, contrast, motion')
    pg = new_page(b)
    for p in PAGES:
        go(pg, p, 300)
        lv = pg.evaluate("[...document.querySelectorAll('h1,h2,h3,h4')].filter(h => h.getClientRects().length).map(h => +h.tagName[1])")
        skips = sum(1 for i in range(1, len(lv)) if lv[i] - lv[i - 1] > 1)
        check(f'{p}: one h1, headings never skip a level', lv.count(1) == 1 and skips == 0, lv)
        check(f'{p}: landmarks (header, nav, main, footer) and images with alt + size', n(pg, 'header.site-header') == 1 and n(pg, 'main#main') == 1 and n(pg, 'footer.site-footer') == 1 and pg.evaluate("[...document.images].every(i => i.hasAttribute('alt') && i.getAttribute('width') && i.getAttribute('height'))"))
        unnamed = pg.evaluate("[...document.querySelectorAll('input,select,textarea,button,a[href]')].filter(e => !(e.getAttribute('aria-label') || (e.labels && e.labels.length) || e.textContent.trim() || e.getAttribute('aria-labelledby'))).map(e => e.outerHTML.slice(0, 60))")
        check(f'{p}: every control has an accessible name', not unnamed, unnamed[:2])
    # keyboard focus is always visible
    for p in PAGES:
        go(pg, p, 250); bad = []
        for _ in range(45):
            pg.keyboard.press('Tab')
            info = pg.evaluate("""() => { const e = document.activeElement; if (!e || e === document.body) return null; if (e.closest('svg')) return {skip: true};
                const cs = getComputedStyle(e); return { name: e.tagName + '.' + String(e.className).split(' ')[0], ok: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || cs.boxShadow !== 'none', hidden: e.getClientRects().length === 0 } }""")
            if info and not info.get('skip') and (not info['ok'] or info['hidden']): bad.append(info['name'] + (' (not rendered)' if info['hidden'] else ''))
        check(f'{p}: first 45 Tab stops all show a focus ring and are rendered', not bad, bad[:3])
    pg.context.close()

    # contrast in many states
    pg = new_page(b)
    for p in PAGES: go(pg, p, 450); contrast(pg, p)
    go(pg, 'materials.html#module-4'); pg.reload(); pg.wait_for_timeout(250); contrast(pg, 'reader, module 4')
    go(pg, 'materials.html#module-7'); pg.reload(); pg.wait_for_timeout(250); contrast(pg, 'reader, module 7 (code blocks)')
    for tool in ['table-viewer', 'key-explorer', 'relationship-visualizer', 'sql-simulator']:
        go(pg, 'playground.html#' + tool); pg.reload(); pg.wait_for_timeout(250)
        if tool == 'table-viewer': pg.locator('#tv-table tbody tr').nth(1).locator('td').nth(1).click()
        if tool == 'key-explorer': pg.locator('[data-ke-mode="link"]').click(); pg.locator('#ke-sid').fill('101'); pg.locator('#ke-form button[type=submit]').click()
        if tool == 'relationship-visualizer': pg.locator('.rel-node').first.hover()
        if tool == 'sql-simulator': pg.locator('[data-example="update"]').click(); pg.locator('#sql-run').click(); pg.locator('#sql-input').fill('DELETE FROM students;'); pg.locator('#sql-run').click()
        contrast(pg, 'playground / ' + tool)
    go(pg, 'quiz.html'); pg.locator('.option').nth(0).click(); contrast(pg, 'quiz, answered')
    go(pg, 'quiz.html', 200); finish_quiz(pg, [(a + 1) % 4 for a in ANSWERS]); contrast(pg, 'quiz results')
    go(pg, 'index.html', 2200); pg.locator('[data-quiz-preview] .option').first.click(); contrast(pg, 'home, after interactions')
    pg.locator('[data-search-open]').click(); pg.locator('dialog.search-dialog input').fill('sql'); contrast(pg, 'search dialog')
    pg.context.close()
    m = new_page(b, 390, 844, mobile=True); go(m, 'index.html', 2200); m.locator('.nav-toggle').click(); contrast(m, 'mobile menu open'); m.context.close()

    # reduced motion
    r = new_page(b, reduced=True); go(r, 'index.html', 300)
    vals = r.evaluate("""() => ({ scroll: getComputedStyle(document.documentElement).scrollBehavior,
        btn: parseFloat(getComputedStyle(document.querySelector('.btn')).transitionDuration),
        anim: parseFloat(getComputedStyle(document.querySelector('.specimen tbody tr')).animationDuration) })""")
    check('prefers-reduced-motion: no smooth scroll, no transitions, no entrance animation', vals['scroll'] == 'auto' and vals['btn'] <= .001 and vals['anim'] <= .001, vals)
    r.context.close()
    r = new_page(b); go(r, 'index.html', 100)
    vals = r.evaluate("""() => ({ scroll: getComputedStyle(document.documentElement).scrollBehavior, anim: parseFloat(getComputedStyle(document.querySelector('.specimen tbody tr')).animationDuration) })""")
    check('default motion: smooth anchor scrolling and the hero entrance animation are on', vals['scroll'] == 'smooth' and vals['anim'] > .2, vals)
    r.context.close()

# ---------------------------------------------------------------- 8. responsive layout in many states
def t_responsive(b):
    group('Responsive: no sideways scroll in any state, 320 to 1440px')
    states = [('home', 'index.html', None), ('about', 'about.html', None), ('materials list', 'materials.html', None), ('reader 7 (code)', 'materials.html#module-7', None),
              ('reader 8 (tables)', 'materials.html#module-8', None), ('reader 5 (diagram)', 'materials.html#module-5', None), ('reader 6 (ERD)', 'materials.html#module-6', None),
              ('quiz question', 'quiz.html', None), ('tool: table viewer', 'playground.html#table-viewer', None), ('tool: key explorer', 'playground.html#key-explorer', None),
              ('tool: relationships (M:N)', 'playground.html#relationship-visualizer', 'mn'), ('tool: sql', 'playground.html#sql-simulator', 'sql')]
    for w, h in [(320, 640), (390, 844), (768, 1024), (1024, 768), (1440, 900)]:
        pg = new_page(b, w, h, mobile=w < 800); bad = []
        for name, url, act in states:
            go(pg, url, 120); pg.reload(wait_until='load'); pg.wait_for_timeout(250)
            if act == 'mn': pg.locator('[data-rel="many-to-many"]').click()
            if act == 'sql': pg.locator('#sql-input').fill("SELECT * FROM students WHERE name LIKE '%a%' ORDER BY age DESC;"); pg.locator('#sql-run').click()
            sw = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
            if sw > 1: bad.append((name, sw))
        # quiz results
        go(pg, 'quiz.html', 150); finish_quiz(pg, [(a + 1) % 4 for a in ANSWERS])
        if pg.evaluate("document.documentElement.scrollWidth - innerWidth") > 1: bad.append(('quiz results', 'overflow'))
        check(f'{w}px: {len(states) + 1} page states fit the viewport', not bad, bad)
        if w == 390:
            go(pg, 'playground.html#sql-simulator'); pg.reload(); pg.wait_for_timeout(250); shot(pg, 'tool-sql-mobile')
            go(pg, 'index.html', 2300); shot(pg, 'home-mobile-top')
        pg.context.close()

# ---------------------------------------------------------------- 9. project-level checks
def t_project(b):
    group('Project: consistency, tokens, requests, file:// use')
    def read(f): return open(os.path.join(ROOT, f), encoding='utf-8').read()
    heads, foots = {}, {}
    for p in PAGES:
        s = read(p)
        hdr = re.search(r'<header class="site-header">.*?</header>', s, re.S).group(0)
        heads[p] = re.sub(r' aria-current="page"', '', hdr)
        foots[p] = re.search(r'<footer.*?</footer>', s, re.S).group(0)
    check('header markup is identical on all five pages (apart from aria-current)', len(set(heads.values())) == 1)
    check('footer markup is identical on all five pages', len(set(foots.values())) == 1)
    links = {p: re.findall(r'<link[^>]+(?:stylesheet|icon)[^>]*>', read(p)) for p in PAGES}
    check('every page loads the same fonts, icon and three stylesheets', len({tuple(v) for v in links.values()}) == 1 and len(links['index.html']) == 5)
    scripts = {p: re.findall(r'src="js/([^"]+)"', read(p)) for p in PAGES}
    check('scripts per page are as designed (home loads the engine but not the playground UI)', scripts['index.html'] == ['main.js', 'sql-engine.js', 'home.js'] and scripts['materials.html'] == ['main.js', 'module-content.js', 'materials.js'] and scripts['playground.html'] == ['main.js', 'sql-engine.js', 'playground.js'] and scripts['quiz.html'] == ['main.js', 'quiz.js'] and scripts['about.html'] == ['main.js'])
    check('no stray closing tags (the original homepage had an extra </div>)', all(len(re.findall(r'<div\b', read(p))) == len(re.findall(r'</div>', read(p))) for p in PAGES), [(p, len(re.findall(r'<div\b', read(p))), len(re.findall(r'</div>', read(p)))) for p in PAGES])
    css = read('css/style.css') + read('css/components.css') + read('css/responsive.css')
    check('CSS has no !important except the reduced-motion and hidden guards', len(re.findall(r'!important', css)) <= 7, len(re.findall(r'!important', css)))
    # unreferenced selectors / assets
    orig = ['icons/book.svg', 'icons/chart.svg', 'icons/check.svg', 'icons/favicon.svg', 'icons/search.svg', 'icons/target.svg', 'icons/tool-code.svg', 'icons/tool-key.svg',
            'icons/tool-relations.svg', 'icons/tool-table.svg', 'icons/tools.svg', 'images/about-iso.svg', 'images/book.svg', 'images/clipboard.svg', 'images/db-stack.svg',
            'images/hero-database.svg', 'images/laptop.svg']
    missing = [f for f in orig if not os.path.exists(os.path.join(ROOT, 'assets', f))]
    check('all 17 original SVG assets are still present', not missing, missing)
    # token fallbacks equal the color-mix() values
    pg = new_page(b); go(pg, 'index.html')
    fb = dict(re.findall(r'--([\w-]+):\s*(#[0-9a-f]{6}|rgba\([^)]+\));', re.search(r'@supports not.*?\n\}\n', read('css/style.css'), re.S).group(0)))
    res = pg.evaluate("""(fb) => {
        const parse = c => { let m = c.match(/^rgba?\\(([^)]+)\\)$/); if (m) { const p = m[1].split(/[\\s,\\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
            m = c.match(/^color\\(srgb ([^)]+)\\)$/); if (m) { const p = m[1].split(/[\\s\\/]+/).filter(Boolean).map(parseFloat); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; } return null; };
        const probe = document.createElement('div'); document.body.appendChild(probe);
        const read = n => { probe.style.color = `var(--${n})`; return parse(getComputedStyle(probe).color); };
        const mixed = {}; Object.keys(fb).forEach(n => mixed[n] = read(n));
        Object.keys(fb).forEach(n => document.documentElement.style.setProperty('--' + n, fb[n]));
        const off = []; Object.keys(fb).forEach(n => { const a = mixed[n], c = read(n); if (!a || !c || [0, 1, 2].some(i => Math.abs(a[i] - c[i]) > 1.5) || Math.abs(a[3] - c[3]) > .02) off.push(n + ' ' + JSON.stringify([a, c])); });
        return off; }""", fb)
    off = res
    check(f'static fallbacks match color-mix() for all {len(fb)} derived tokens', not off and len(fb) >= 12, off)
    pg.context.close()
    # file:// (the README says "open index.html")
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}); q = ctx.new_page(); errs = []
    q.on('pageerror', lambda e: errs.append(str(e))); q.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
    q.goto('file://' + os.path.join(ROOT, 'index.html')); q.wait_for_timeout(300)
    ok1 = q.locator('[data-mini-result] tbody tr').count() == 2
    q.locator('[data-search-open]').click(); q.locator('dialog.search-dialog input').fill('referential'); q.wait_for_timeout(900)
    ok2 = 'Isi modul' in q.locator('.search-results').inner_text()
    q.goto('file://' + os.path.join(ROOT, 'materials.html') + '#module-2'); q.wait_for_timeout(300)
    ok3 = 'DBMS' in q.locator('h1.module-title').inner_text()
    q.goto('file://' + os.path.join(ROOT, 'playground.html') + '#sql-simulator'); q.wait_for_timeout(300)
    ok4 = q.locator('#sql-result tbody tr').count() == 6
    check('works opened straight from disk (file://): query box, lesson search, reader, SQL tool', ok1 and ok2 and ok3 and ok4 and not errs, (ok1, ok2, ok3, ok4, errs[:2]))
    ctx.close()
    check('the only external hosts contacted are Google Fonts', ALL_HOSTS <= {'127.0.0.1', 'fonts.googleapis.com', 'fonts.gstatic.com'}, sorted(ALL_HOSTS))

# ---------------------------------------------------------------- run
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        for t in (t_navigation, t_mobile_nav, t_search, t_home, t_materials, t_playground, t_quiz, t_a11y, t_responsive, t_project):
            try: t(b)
            except Exception as e:
                check(f'{t.__name__} ran to completion', False, f'{type(e).__name__}: {str(e).splitlines()[0][:200]}')
        b.close()
    srv.shutdown()
    failed = [r for r in RESULTS if not r[1]]
    print(f'\n{len(RESULTS) - len(failed)} passed, {len(failed)} failed, {len(RESULTS)} checks')
    for name, _, d in failed: print('  FAILED:', name, '->', d)
    sys.exit(1 if failed else 0)
