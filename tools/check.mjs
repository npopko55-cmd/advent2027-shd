// node tools/check.mjs — свой сервер и Chrome, 19 ширин 320–1920, сценарии, снимки в shots/
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 5421, DBG = 9891, base = process.argv[2] || `http://127.0.0.1:${PORT}/index.html`;
const srv = spawn('python3', ['-m','http.server',String(PORT),'--bind','127.0.0.1','--directory',root], {stdio:'ignore'});
const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new','--remote-debugging-port='+DBG,'--user-data-dir='+mkdtempSync(join(tmpdir(),'adv')),'--autoplay-policy=no-user-gesture-required','--hide-scrollbars','--host-resolver-rules=MAP mc.yandex.ru 127.0.0.1,MAP my.walk-walk.ru 127.0.0.1','about:blank'], {stdio:'ignore'});
const bye = c => { ch.kill(); srv.kill(); process.exit(c); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let t; for (let i=0;i<100;i++) { try { t = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json(); if (t.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(t.find(x=>x.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend={}, errs=[];
ws.onmessage = e => { const m=JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } if (m.method==='Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description); };
const send = (method,params={}) => new Promise(r => { pend[++id]=r; ws.send(JSON.stringify({id,method,params})); });
const ev = async x => { const r = await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true}); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
const go = async (q,w,h) => { await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<700}); await send('Page.navigate',{url:base+q}); await sleep(1500); await ev('document.fonts.ready.then(()=>1)'); await ev(`Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{})}))`); };
let bad=0; const ok=(c,n,x='')=>{ if(!c) bad++; if(!c||!n.startsWith('w')) console.log(c?'ok  ':'FAIL',n,JSON.stringify(x)); };
await send('Runtime.enable'); await send('Page.enable');
const W = [1920,1536,1440,1366,1280,1100,1024,980,900,820,768,700,640,599,480,414,390,360,320];
for (const w of W) {
  const h = w<700?800:900; await go('',w,h);
  const r = await ev(`(()=>{const vw=innerWidth,o=[];for(const e of document.querySelectorAll('.adv *')){if(e.closest('[hidden],.tape,.deco,.flake,.advbox__garland,.advbox__bolt,.hero__panel'))continue;const b=e.getBoundingClientRect();if(b.width&&(b.right>vw+1||b.left<-1))o.push((e.className.baseVal??e.className)||e.tagName)}
   const clip=[...document.querySelectorAll('.adv h1,.adv h2,.adv .btn,.adv .win__s,.adv .win__k,.adv .row__price,.adv .pill,.adv .inside li')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth).map(e=>e.className+':'+e.textContent.slice(0,24));
   const winclip=[...document.querySelectorAll('.win--open')].filter(w=>{const a=w.getBoundingClientRect(),t=w.querySelector('.win__txt').getBoundingClientRect(),d=w.querySelector('.win__d').getBoundingClientRect(),k=w.querySelector('.win__k').getBoundingClientRect();return t.top<a.top-1||t.bottom>a.bottom+1||(k.right>d.left&&k.top<d.bottom)}).map(w=>w.className);
   const tv=document.querySelector('.tv__screen').getBoundingClientRect();
   const pr=[...document.querySelectorAll('.row')].map(r=>{const p=r.querySelector('.row__price').getBoundingClientRect(),b=r.querySelector('.btn').getBoundingClientRect(),n=r.querySelector('.row__name').getBoundingClientRect();return (p.right>b.left+1&&p.bottom>b.top&&p.top<b.bottom)||(n.right>p.left+1&&n.bottom>p.top+1&&n.top<p.bottom-1)}).filter(Boolean).length;
   return {sw:document.documentElement.scrollWidth,o:[...new Set(o)].slice(0,6),clip,winclip,pr,tvw:Math.round(tv.width),h1:Math.round(document.querySelector('.hero__title').getBoundingClientRect().bottom),broken:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src.slice(-30))}})()`);
  ok(r.sw<=w,'w'+w+' горизонтальный скролл',r.sw); ok(!r.o.length,'w'+w+' за краем',r.o); ok(!r.clip.length,'w'+w+' обрезан текст',r.clip); ok(!r.winclip.length,'w'+w+' текст окошка не влез',r.winclip); ok(!r.pr,'w'+w+' строки цен налезают',r.pr); ok(!r.broken.length,'w'+w+' картинки',r.broken); ok(r.tvw>=180,'w'+w+' телевизор',r.tvw);
  if ([1440,390].includes(w)) {
    const m=await send('Page.getLayoutMetrics'); const s=await send('Page.captureScreenshot',{format:'jpeg',quality:82,captureBeyondViewport:true,clip:{x:0,y:0,width:w,height:m.cssContentSize.height,scale:1}}); writeFileSync(join(root,'shots',w+'.jpg'),Buffer.from(s.data,'base64'));
  }
  if ([1024,768,1280,599,320].includes(w)) { const m=await send('Page.getLayoutMetrics'); const s=await send('Page.captureScreenshot',{format:'jpeg',quality:70,captureBeyondViewport:true,clip:{x:0,y:0,width:w,height:m.cssContentSize.height,scale:1}}); writeFileSync(join(root,'shots','w'+w+'.jpg'),Buffer.from(s.data,'base64')); }
}
console.log(W.length+' ширин проверены, ошибок', bad);
await go('?utm_source=vk&utm_content=advent_test',390,800);
await ev(`window.__g=[];window.ym=(id,m,g,p)=>__g.push([id,g,(p&&p.term)||''])`);
ok(await ev(`(()=>{const v=document.querySelector('.tv__video');return v.readyState>=2})()`),'видео в телевизоре грузится');
await ev(`document.querySelector('.club-open').click()`); await sleep(600);
ok(await ev(`!document.getElementById('clubDlg').hidden`),'попап клуба открылся');
{const s=await send('Page.captureScreenshot',{format:'jpeg',quality:80}); writeFileSync(join(root,'shots','popup-390.jpg'),Buffer.from(s.data,'base64'));}
await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`); ok(await ev(`document.getElementById('clubDlg').hidden`),'Escape закрывает попап');
const n = await ev(`document.querySelectorAll('.pay-open').length`);
for (let i=0;i<n;i++) { await ev(`document.querySelectorAll('.pay-open')[${i}].click()`); await sleep(400);
  const r=await ev(`(()=>{const b=document.querySelectorAll('.pay-open')[${i}];return {id:b.dataset.id,open:!document.getElementById('payDlg').hidden,stub:!document.getElementById('payStub').hidden,w:b.dataset.widget,script:!!document.querySelector('.pay__slot:not([hidden]) script[src*="id='+b.dataset.widget+'"]'),t:document.getElementById('payDlgT').textContent}})()`);
  ok(r.open&&(r.w?r.script&&!r.stub:r.stub),'оплата '+r.id,r.t);
  await ev(`document.querySelector('#payDlg .dlg__x').click()`); ok(await ev(`document.getElementById('payDlg').hidden`),'крестик закрывает'); }
ok((await ev(`__g.length`))===n+1,'цели Метрики',await ev(`JSON.stringify(__g)`));
await go('',390,800); ok((await ev('location.search')).includes('utm_content=advent_test'),'метки вернулись при повторном заходе');
await go('',1440,900); await ev(`document.querySelector('.club-open').click()`); await sleep(600);
{const s=await send('Page.captureScreenshot',{format:'jpeg',quality:80}); writeFileSync(join(root,'shots','popup-1440.jpg'),Buffer.from(s.data,'base64'));}
ok(!errs.length,'ошибки JS',errs); console.log(bad?'ПРОВАЛЕНО '+bad:'ВСЁ ЗЕЛЁНОЕ'); bye(bad?1:0);
