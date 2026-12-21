#!/usr/bin/env python3
"""One continuous take: a visible cursor plays CAR 13 start to ending.
Real mouse movement and clicks only — wrong dial snaps a cable, then the
room is read properly, Eli is splinted, both keys are spent in the gate."""
import os, json, math
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE="file://"+os.path.join(ROOT,"game","index.html")
CLICK_JS="""(id)=>{const bs=CAR13.buttons();for(let i=bs.length-1;i>=0;i--){const b=bs[i];if(b.id!==id)continue;
let x=b.x+b.w/2,y=b.y+b.h/2;if(b.scene){const a=CAR13.G.tilt*Math.PI/180,dx=x-640,dy=y-400;
x=640+dx*Math.cos(a)-dy*Math.sin(a);y=400+dx*Math.sin(a)+dy*Math.cos(a);}return{x,y};}return null;}"""
pos=[640,400]
def move(pg,x,y,ms=650):
    pg.mouse.move(x,y,steps=16)
    pos[0],pos[1]=x,y
def click(pg,bid,pause=750,ms=650):
    pg.wait_for_timeout(60); p=pg.evaluate(CLICK_JS,bid)
    assert p, f"no button {bid} "+json.dumps(state(pg))
    move(pg,p["x"],p["y"],ms); pg.wait_for_timeout(180)
    pg.mouse.down(); pg.wait_for_timeout(90); pg.mouse.up()
    pg.wait_for_timeout(pause)
def state(pg):
    return pg.evaluate("""()=>{const s=CAR13.G.s;return{screen:CAR13.G.screen,overlay:CAR13.G.overlay,
    cables:s.cables,locks:s.locks,eli:s.eli,ending:s.ending,items:s.items,consumed:s.consumed}}""")
with sync_playwright() as p:
    exe=os.path.expanduser("~/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome")
    b=p.chromium.launch(executable_path=exe,args=["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"])
    ctx=b.new_context(viewport={"width":1280,"height":800},record_video_dir=os.path.join(ROOT,"video","raw"),record_video_size={"width":1280,"height":800})
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(700)
    pg.evaluate("""()=>{const d=document.createElement('div');d.id='cur';
      d.style.cssText='position:fixed;z-index:99;width:26px;height:26px;pointer-events:none;left:640px;top:400px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.7))';
      d.innerHTML='<svg viewBox="0 0 26 26"><path d="M4 2 L22 13 L13 15 L17 24 L12 26 L8 17 L4 21 Z" fill="#fff" stroke="#111" stroke-width="1.6"/></svg>';
      document.body.appendChild(d);
      addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px';});
      addEventListener('mousedown',()=>{d.style.transform='scale(.78)'});
      addEventListener('mouseup',()=>{d.style.transform='scale(1)'});}""")
    pg.wait_for_timeout(1400)
    click(pg,"enter",550)
    click(pg,"hot-suitcase",450)          # wrench
    click(pg,"hot-uv",450)                # violet UV torch
    click(pg,"hot-crown",400); click(pg,"hot-bell",400); click(pg,"hot-carpet",450)
    click(pg,"hot-dial",500)
    for stop,d in [(0,4),(1,8),(2,7)]:    # one guess: anchor 7
        click(pg,f"stop-{stop}",350,250); click(pg,f"dial-{d}",450,250)
    click(pg,"test-latch",1200)           # cable snaps, car tilts
    print("after wrong dial",state(pg))
    click(pg,"hot-dial",450)
    click(pg,"stop-2",350,250); click(pg,"dial-1",600,250)
    click(pg,"test-latch",700)
    click(pg,"dec-trace",550)
    click(pg,"hot-suitcase",650)         # yellow 1
    click(pg,"hot-mirror",700)           # violet UV 9
    click(pg,"hot-panel",550)
    for d in (4,7,1,8): click(pg,f"key-{d}",360,250)
    click(pg,"key-enter",1700)  # red WRONG CODE banner, cable snaps, panel closes
    pg.wait_for_function("CAR13.G.overlay===null",timeout=180000); print("after wrong keypad",state(pg))
    click(pg,"hot-panel",550)
    for d in (4,7,1,9): click(pg,f"key-{d}",360,250)
    pg.wait_for_timeout(400); click(pg,"key-enter",750)
    click(pg,"dec-stabilize",550)
    click(pg,"hot-eli",650); click(pg,"rescue",800)   # splint
    click(pg,"hot-gate",650)             # lock 3
    click(pg,"key-left",450); click(pg,"key-right",650) # keys spent
    print("lock3",state(pg))
    click(pg,"lever-lobby",300)
    pg.wait_for_function("CAR13.G.screen==='ending'",timeout=180000)
    pg.wait_for_timeout(3200)
    print("END",json.dumps(state(pg)),"ERRORS",errs)
    ctx.close(); b.close()
