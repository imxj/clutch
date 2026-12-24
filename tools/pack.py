from base64 import b64encode
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=(root/'index.html').read_text()
for js in ('engine','sound','game'):
    s=s.replace(f'<script src="{js}.js"></script>','<script>\n'+(root/f'{js}.js').read_text()+'\n</script>')
for asset in ('head.ttf','barlow.ttf','ghost.svg'):
    mime='image/svg+xml' if asset.endswith('svg') else 'font/ttf'
    s=s.replace('assets/'+asset,'data:'+mime+';base64,'+b64encode((root/'assets'/asset).read_bytes()).decode())
s+='\n<!--\n'+(root/'assets/Barlow-OFL.txt').read_text()+'\n-->\n'
(root/'Clutch.html').write_text(s)
