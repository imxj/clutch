"""Exercise real pointer controls in fresh browser contexts."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
  b = getattr(pw,sys.argv[1]).launch(headless=True)
  try:
    p=b.new_page(viewport={"width":1152,"height":648})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(sys.argv[2] if len(sys.argv)>2 else 'http://127.0.0.1:19457')
    p.wait_for_function('window.loaded',timeout=5000)
    assert p.input_value('input')==''
    p.fill('input','RIN')
    def click(x,y):
      p.wait_for_timeout(120)
      p.mouse.click(.8*x,.8*y)
    def wait(s):p.wait_for_function(s,timeout=6500)
    click(431,524)
    wait("state==='play'&&t>100")
    x,y=p.evaluate('[wave(t).x,wave(t).y]')
    click(x,y)
    wait('run.hits===1')
    p.keyboard.press("Escape")
    wait("state==='pause'")
    p.keyboard.press("Escape")
    wait("state==='play'")
    p.evaluate("since=now-15300")
    wait('t>15000')
    x,y=p.evaluate('[tracking(t+40).x,tracking(t+40).y]')
    p.mouse.move(x*.8,y*.8);p.mouse.down()
    for i in range(14):
      x,y=p.evaluate('[tracking(t+45).x,tracking(t+45).y]')
      p.mouse.move(x*.8,y*.8);p.wait_for_timeout(21)
    p.mouse.up()
    wait("run.track>0")
    p.evaluate("since=now-30200")
    wait("t>30000")
    x,y=p.evaluate('[wave(t).traps[0].x,wave(t).traps[0].y]')
    click(x,y)
    wait('run.baits===1')
    p.evaluate('since=now-44950')
    wait("state==='results'")
    print(p.evaluate('[run.name,run.score,run.track,run.hits,run.baits]'),flush=True)
    with p.expect_download(timeout=3500) as dl:
      click(956,720)
    assert dl.value.path().read_bytes()[:4]==b'\x89PNG'
    click(528,729)
    wait("state==='ranks' && table.ranks.length===1")
    click(466,737)
    wait("state==='results'")
    click(224,717)
    print(p.evaluate("[state,ghost?.name,run?.score,table.champ?.name]"))
    wait("state==='count'&&ghost.name==='RIN'&&run.name==='RIN'&&run.score===0")
    p.keyboard.press("Escape")
    wait("state==='menu'")
    assert p.input_value('input')==''
    p.evaluate("localStorage.setItem(key+'name','LEGACY')")
    p.reload()
    wait("window.loaded && table.champ?.name==='RIN'")
    assert p.input_value('input')==''
    with p.expect_popup(timeout=5000) as opened:click(1100,50)
    monitor=opened.value
    monitor.wait_for_function('window.loaded && spectatorState?.state==="menu"',timeout=5000)
    p.keyboard.press('Enter')
    monitor.wait_for_function('spectatorState?.state==="play" && run.path.length>0',timeout=5500)
    assert not errors,errors
    print('PASS',sys.argv[1],p.url,flush=True)
  finally:
    if 'errors' in locals() and errors: print(errors)
    b.close()
