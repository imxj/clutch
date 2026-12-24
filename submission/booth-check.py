"""Exercise ten accelerated rounds using two recorded input scripts and fresh storage.
From clutch/ run python3 submission/booth-check.py chromium or webkit. Serve on port 19457.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, json, sys
engine = sys.argv[1]
out = Path(__file__).parent / "evidence"
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = getattr(pw,engine).launch(headless=True)
    try:
        page=browser.new_page(viewport={"width":1440,"height":810})
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.add_init_script("window.manualAnimation=true")
        page.goto("http://127.0.0.1:19457/")
        page.wait_for_function("window.loaded",timeout=6000)
        # Only load the two input generators. Leave the video overlay disabled.
        page.add_script_tag(content=Path("tools/demo-path.js").read_text().split("// Only loaded")[0])
        page.context.set_offline(True)
        results=[]
        for j in range(10):
            page.fill('input',f'FAN{j+1:02}')
            row=page.evaluate("""(j)=>{
              const path=demoHands(j%2===1).pts;
              const base=now;
              ptr={x:402,y:520,down:false};
              down();frame(base+10);
              const fresh=state==='count' && run.score===0 && run.combo===0 &&
                 run.track===0 && run.shots===0 && run.events.length===0 && run.path.length===0;
              const rival=ghost.name;
              for(let k=0;k<path.length;k++){
                ptr=path[k];
                now=base+3000+k*1000/30;
                update();
                if(ptr.down && !path[k-1]?.down)down();
                if(k%10===0)frame(now);
              }
              frame(base+48001);
              return {name:run.name,rival,fresh,screen:state,score:run.score,shots:run.shots,
                trace:run.path.length,champion:table.champ?.name,board:table.ranks.length}
            }""", j)
            results.append(row)
            if j<2 and engine=='chromium':
                src=page.evaluate("canvas.toDataURL('image/png')")
                (out/f'round{j+1}.png').write_bytes(base64.b64decode(src.split(',')[1]))
            mode=['next','timeout','ranks','ranks-timeout','next'][j%5]
            row['handoff']=mode
            state,nickname,cleared=page.evaluate("""(mode)=>{
              const click=(x,y)=>{ptr={x,y,down:false};down();frame(now+17)};
              if(mode.startsWith('ranks'))click(540,728);
              if(mode.endsWith('timeout')){
                const oldState=state;
                frame(since+11999);
                if(state!==oldState)throw Error("Early handoff");
                frame(since+12000);
              } else if(mode==='ranks')click(205,732);
              else click(743,729);
              return [state,nameBox.value,run===null && ghost===null && showGhost && !ptr.down];
            }""", mode)
            row['return_screen'],row['prefilled_name']=state,nickname
            assert row['fresh'] and row['screen']=='results' and state=='menu',row
            assert not nickname and cleared,row
            assert row['score']==(5896 if j%2==0 else 6079),row
            assert row['shots']==34 and row['board']==min(j+1,8),row
            assert row['rival']==('KITSUNE' if j==0 else 'FAN01' if j==1 else 'FAN02'),row
        assert not errors,errors
        report={'engine':engine,'version':browser.version,'clock':'accelerated, 30 inputs/s and one render per 10 inputs. Offline after initial load.','rounds':results}
        (out/f'{engine}.json').write_text(json.dumps(report,indent=2)+'\n')
        print(engine,len(results),'PASS',results[0],results[-1])
    finally:browser.close()
