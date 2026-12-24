from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os, webbrowser, urllib.request, pathlib
os.chdir(pathlib.Path(__file__).resolve().parents[1])
def app(port):
    return f'http://127.0.0.1:{port}/'
for port in range(19457,19468):
    try:
        server=ThreadingHTTPServer(('127.0.0.1',port),SimpleHTTPRequestHandler)
        break
    except OSError:
        try:
            if b'CLUTCH' in urllib.request.urlopen(app(port),timeout=0.5).read(500):
                webbrowser.open(app(port))
                raise SystemExit
        except OSError:
            pass
else:
    raise SystemExit("Try opening index.html directly.")
print('Clutch is running at',app(port),flush=True)
webbrowser.open(app(port))
server.serve_forever()
