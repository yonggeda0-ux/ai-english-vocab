import subprocess, time, urllib.request, os, re, sys, signal, threading

PORT = 8802
LOG_DIR = r'C:\Users\cheng\Documents\ai-english-vocab\.backup\pre-refactor-20260704'
os.makedirs(LOG_DIR, exist_ok=True)

# Start server using a fresh subprocess (not detached - keep it alive via this parent)
log = open(os.path.join(LOG_DIR, 'server_inline.log'), 'wb')
err = open(os.path.join(LOG_DIR, 'server_inline-err.log'), 'wb')
CREATE_NEW_PROCESS_GROUP = 0x00000200
server = subprocess.Popen(
    [r'C:\Python314\python.exe', '-u', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
    cwd=r'C:\Users\cheng\Documents\ai-english-vocab',
    stdout=log, stderr=err, stdin=subprocess.DEVNULL,
    creationflags=CREATE_NEW_PROCESS_GROUP,
    close_fds=True
)
print('server pid:', server.pid, flush=True)
time.sleep(3)

try:
    r = urllib.request.urlopen('http://127.0.0.1:' + str(PORT) + '/tests.html', timeout=5)
    print('server: OK', r.status, 'len=', len(r.read()), flush=True)
except Exception as e:
    print('server: FAIL', e, flush=True)
    server.terminate()
    sys.exit(1)

chrome_dir = os.path.join(os.environ['TEMP'], 'chrome-inline-' + str(PORT) + '-' + str(int(time.time())))
os.makedirs(chrome_dir, exist_ok=True)
dump_path = r'C:\Users\cheng\Documents\ai-english-vocab\.tmp\dump_inline.html'
if os.path.exists(dump_path): os.remove(dump_path)

print('starting chrome', flush=True)
try:
    r = subprocess.run([
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
        '--user-data-dir=' + chrome_dir,
        '--proxy-server=direct://', '--proxy-bypass-list=*',
        '--disk-cache-size=1', '--disable-application-cache',
        '--virtual-time-budget=8000',
        '--dump-dom', 'http://127.0.0.1:' + str(PORT) + '/tests.html'
    ], stdout=open(dump_path, 'wb'), stderr=subprocess.DEVNULL, timeout=25)
    print('chrome exit:', r.returncode, flush=True)
except subprocess.TimeoutExpired:
    print('chrome TIMED OUT', flush=True)
    subprocess.run(['taskkill', '/F', '/IM', 'chrome.exe'], capture_output=True)
print('dump size:', os.path.getsize(dump_path), flush=True)

server.terminate()
server.wait(timeout=5)

s = open(dump_path, 'r', encoding='utf-8').read()
m = re.search(r'<pre id="debug-info">(.*?)</pre>', s, re.S)
print('DEBUG:')
print(m.group(1).strip()[:2000] if m else '(none)')
print('---')
rows = re.findall(r'\[(OK|FAIL)\] ([^<\n]+)(?:<div class="details">([^<]*)</div>)?', s)
for row in rows:
    print(row[0], row[1][:120], '|', (row[2] or '')[:100])
pass_n = sum(1 for row in rows if row[0] == 'OK')
fail_n = sum(1 for row in rows if row[0] == 'FAIL')
print('\nPass=' + str(pass_n) + ' Fail=' + str(fail_n) + ' Total=' + str(len(rows)))
