'use strict';
// Run from any directory. The page and its engine work offline.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),localFile=path.join(root,'ai_advisor_lab_showcase.html');
const file=fs.existsSync(localFile)?localFile:path.join(root,'index.html');
const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),url=pathToFileURL(file).href;
let count=0,desktopHeight=0,lowestContrast=Infinity;
function check(value,label){assert.ok(value,label);count++}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scripts=[...html.matchAll(/<script id="(.*?)">([\s\S]*?)<\/script>/g)];
check(same(scripts.map(s=>s[1]),['engine','instrument','interface']),'Three offline scripts');
check(createHash('sha256').update(scripts[0][0]).digest('hex')==='15a6fd1fce918f74e52928eb16b01158825979f5aeed6a788a27942840059f7f','Original f15c992 Machine and evidence engine');
const L=vm.runInNewContext(scripts[0][2]+'\nEvidenceLab');
const retired=/\.telemetry\b|console-instruments|focus-hud|hero-story-preview|story-rail|id=["']faults|inlet-feed/;
const noise=/D\d{4}|\b(?:SEEK|LOCKED|STAMP|LATCH|INBOUND|SPECTROGRAPH|GATE|READHEAD|PARSE|GUARD)\b|N5\s*\/\s*RETURN|正向寻道|反向寻道|已刻录|三层差速|\d+°每格/i;
check(!retired.test(html),'Retired panels, selectors and renderers removed from source');
check(createHash('sha256').update(scripts[1][0]).digest('hex')==='886415bbfc40d1569929237c6dc7730c62d636b7a868c380659a6188bed9c50b','Complete original f15c992 Instrument renderer');
check(!/<script[^>]+src=|<link[^>]+href=["']https?:|@import\b/.test(html),'Self-contained entry point');
const defaults = L.defaults();
const verdicts = params => L.modules.map((m, i) => m.checks.map((c, a) => L.evaluate(i, a, params[i])));
const baseline = verdicts(defaults);
check(same(L.sources.map(s => s.id), Array.from({length:12}, (_,i) => 'S'+L.pad(i+1))), 'Source addresses.');
check(same(L.nodes.map(n => n.id), ['N1','N2','N3','N4','N5']), 'Node order.');
check(L.modules.length === 8 && L.slots.length === 40 && L.slots.filter(s => s.a < 0).length === 8, 'Ring topology.');
check(new Set(L.modules.flatMap(m => m.checks.flatMap(c => c.ids))).size === 12, 'All sources participate.');
const passedIn = row => row.filter(r => r.status === 'VERIFIED').length;
for(const row of baseline) check(row.length === 4 && passedIn(row) === 3, 'Each baseline module closes 3/4.');
const all = baseline.flat();
check(all.length === 32 && passedIn(all) === 24 && all.filter(r => r.status === 'FLAGGED').length === 8, 'Column totals 24 + 8 = 32.');
check(baseline.reduce((n,row)=>n+passedIn(row),0) === passedIn(all), 'Horizontal and vertical totals reconcile.');

  const expectedSources=['F40 签发价盘与版本目录','渠道政策与返利口径通告','客户订单与四渠道经营总账','11 月销售与退货核销明细','砾川合同与专版变更卷','F40 技术备案与试验原页','12 月冲刺措施与采购历史账','车间排程与运输时效表','客户授信与实收定金台账','成本底表与外发字段清单','授权人与业务纠偏规则卡','流程办结与维护工时账'];
  const expectedRoles=['销售商务','渠道财务','跟单法务','经营分析','印前品控','供应链计划','商务内勤','数字化运营'];
  const expectedTitles=['回封正式报价邮件','拉一张月度返利对账表','找出侧标图，拟好换版通知','反推四季度毛利冲刺表','从试验原页摘出箱稿参数','查完排产，回客户一条微信','查清长账期的提单条件','导对客样张，算个人维护净账'];
  check(same(L.sources.map(s=>s.name),expectedSources)&&same(L.modules.map(m=>m.role),expectedRoles)&&same(L.modules.map(m=>m.title),expectedTitles),'V2 ledger, role and task names');
  const expectedSets=['01 02 05','02 03 04','03 05 11','02 03 07 10','05 06 11','03 05 08 11','03 05 09 11','01 10 12'];
  const corrections=[{clean:true},{claim:24},{signed:true},{transfer:300,raise:3,saving:1.75},{staticOnly:true},{approvedDay:'15'},{prepay:34},{pack:'joint'}];
  const params=(m,changes={})=>({...defaults[m],...changes});
  const records=(m,changes)=>L.getRecords(L.sourceSet(m),params(m,changes));
  const finalState=(m,changes)=>L.evaluate(m,3,params(m,changes)).status;
  for(const [i,row] of baseline.entries()){
    check(same(row.map(r=>r.status),['VERIFIED','VERIFIED','VERIFIED','FLAGGED']),'Fourth check identifies the specific risk in '+L.modules[i].id);
    check(same(L.sourceSet(i),expectedSets[i].split(' ').map(n=>'S'+n)),'Source contract '+L.modules[i].id);
    const edited=L.defaults();Object.assign(edited[i],corrections[i]);const results=verdicts(edited);
    check(passedIn(results.flat())===25&&results[i][3].status==='VERIFIED'&&results.every((r,k)=>k===i||same(r,baseline[k])),'Only corrected task changes '+i);
  }
  const book=L.fetchSource('S03',{});
  check(book.annualSales===24000&&same(book.channels.map(c=>c.sales),[2400,1500,1200,900])&&same(book.channels.map(c=>c.gp),[576,450,468,198]),'Four-channel quarter and annual ledger');
  const base=L.margin(records(3)),full=L.margin(records(3,corrections[3])),raised=L.margin(records(3,{raise:3}));
  check(base.base===6000&&base.gp===1692&&base.rate===28.2&&base.gap===108&&base.annualized===108,'Quarterly baseline');
  check(full.mix===45&&full.price===30&&full.pack===42&&full.gp===1809&&full.revenue===6030&&full.rate===30&&full.gap===0,'Three levers close numerator and denominator');
  check(raised.required===117&&raised.gap===87&&raised.gp===1722&&raised.revenue===6030,'Price changes the denominator before computing the target');
  check(L.evaluate(3,2,params(3,{strip:false})).status==='FLAGGED'&&L.margin(records(3,{strip:false})).gp===1692,'Submitted history can be flagged without inflating the clean report');
  check(L.margin(records(3,{transfer:299,raise:3,saving:1.75})).rateText==='29.9975'&&finalState(3,{transfer:299,raise:3,saving:1.75})==='FLAGGED','Roundoff in the displayed percentage cannot pass the real target');
  const q=L.quote(records(0));
  check(q.delta===20&&q.total===400&&q.unit===40&&q.active==='P3'&&same(q.outdated,['P2']),'P2 misquote difference');
  const r=L.rebate(records(1));
  check(r.due===24&&r.claim===36&&r.delta===12&&same(r.rows.map(x=>x.due),[24,0,0])&&r.rows[2].order==='DD-088','Rebate exclusions and client reconciliation');
  check(!L.signed(records(2))&&records(2).S05.id==='DD-127'&&L.signed(records(2,corrections[2])),'Change page requires customer seal');
  check(L.badTerms(records(4))===2&&records(4).S06.kg===30&&L.badTerms(records(4,corrections[4]))===0,'Both print placements match the static loading test');
  check(L.schedule(records(5)).earliest===14&&finalState(5,{day:13,approvedDay:'14'})==='FLAGGED'&&finalState(5,{day:14,approvedDay:'14'})==='VERIFIED'&&finalState(5,{day:14})==='FLAGGED'&&finalState(5,{day:18})==='VERIFIED','Physical transport and written authorization are independent');
  const c=L.credit(records(6)),paid=L.credit(records(6,corrections[6]));
  check(c.tax===452&&c.available===300&&c.paid===135.6&&c.balance===316.4&&c.used===1016.4&&c.room===-16.4&&c.whole===34&&paid.room===1.68,'Credit exposure uses tax-inclusive balance');
  check(defaults[6].received===true&&defaults[6].prepay===30&&!c.cleared,'Baseline 30% is received with insufficient credit');
  for(const [percent,received,status] of [[34,false,'FLAGGED'],[100,false,'FLAGGED'],[29,true,'FLAGGED'],[33,true,'FLAGGED'],[34,true,'VERIFIED']]){
    const p={prepay:percent,received},d=L.credit(records(6,p));
    check(finalState(6,p)===status&&d.paid===(received?d.deposit:0),'Credit requires receipt, minimum deposit and capacity '+percent+'/'+received);
  }
  const moved=records(5,{day:16,approvedDay:'15'});
  check(moved.S11.letter.day===15&&moved.S08.requested===16&&!L.schedule(moved).authorized&&finalState(5,{day:16,approvedDay:'15'})==='FLAGGED','Changing the requested date cannot move the archive date');
  check(L.evaluate(3,3,params(3,corrections[3])).measurement.text.includes('当前无缓冲余量')&&L.deliverable(3,params(3,corrections[3])).at(-1).text.includes('300 万 / 3% / 1.75 元'),'At-target margin depends on all three December ceilings');
  check(L.evaluate(7,3,params(7,corrections[7])).measurement.text=== '本样本净省 36 分钟，出现正收益，可继续小范围验证'&&L.deliverable(7,params(7,corrections[7])).at(-1).text.includes('本样本净省 36 分钟，出现正收益，可继续小范围验证'),'A positive pilot supports further small-scale validation');
  const sample=L.sample(records(7)),single=L.labor(records(7)),joint=L.labor(records(7,corrections[7]));
  check(Object.keys(sample).length===3&&!/31\.2|签批人|底价/.test(JSON.stringify(sample))&&records(7).S10.cost===31.2,'Public sample projection');
  check(L.deliverable(7,params(7)).at(-1).text.includes('36×12 - 480 = -48 分钟')&&L.deliverable(7,params(7,corrections[7])).at(-1).text.includes('44×12 - 492 = +36 分钟'),'Personal maintenance outputs contain both exact net-time equations');
  check(single.jobs===36&&single.gross===432&&single.cost===480&&single.net===-48&&joint.jobs===44&&joint.gross===528&&joint.cost===492&&joint.net===36,'Deduplicated ticket and maintenance reconciliation');
const order=[0,2,4,6,5,1,3,7];
const titles=['移出 P2 旧附件，避免少报 20 万','申报多计 12.00 万','先催签，车间沿用原版','毛利缺口 108.00 万','两处动载均须改为静载','改期先核批复，原约保底','需再补付 16.40 万','维护后净多花 48 分钟'];
const bases=['11月起 P3 每套40元','常规净额 800 万，返利 3%','变更补充页须有双方签章','以提价后的收入核对 30%','试验原页只支持静载 30 kg','末批 12 日完工，运输两天','含税 452 万，可用额度 300 万','按去重办结量扣维护工时'];
const runtime=[root,path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')];
const {chromium}=require(require.resolve('playwright',{paths:runtime}));
const PNG=require(require.resolve('pngjs',{paths:runtime})).PNG;
function luminance(rgb){return rgb.slice(0,3).map(v=>v/255).map(t=>t<=.04045?t/12.92:((t+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}

// Observe the original canvas calls in CSS coordinates, including rotated engravings.
function watchCanvas(){
  const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText;
  window.glyphs=[];
  proto.clearRect=function(...args){if(this.canvas.id==='optic')window.glyphs=[];return clear.apply(this,args)};
  proto.fillText=function(value,x,y,maxWidth){
    if(this.canvas.id==='optic'){
      const m=this.measureText(value),scale=Math.min(1,(maxWidth??Infinity)/(m.width||1));
      const xs=[x-m.actualBoundingBoxLeft*scale,x+m.actualBoundingBoxRight*scale];
      const ys=[y-m.actualBoundingBoxAscent,y+m.actualBoundingBoxDescent],matrix=this.getTransform();
      const points=xs.flatMap(x=>ys.map(y=>matrix.transformPoint({x,y})));
      const dpr=this.canvas.width/this.canvas.clientWidth;
      window.glyphs.push({text:value,color:this.fillStyle,l:Math.min(...points.map(p=>p.x))/dpr,r:Math.max(...points.map(p=>p.x))/dpr,
        t:Math.min(...points.map(p=>p.y))/dpr,b:Math.max(...points.map(p=>p.y))/dpr});
      if(window.maskOpticalText)return;
    }
    return fill.apply(this,arguments);
  };
}


async function reviewScreen(page,label){
  await page.evaluate(()=>{scrollTo({top:0,behavior:'instant'});document.getAnimations().filter(a=>Number.isFinite(a.effect.getComputedTiming().endTime)).forEach(a=>a.finish())});
  const paused=await page.evaluate(()=>{const was=wheel.engine.paused;wheel.engine.paused=true;return was});
  const {boxes,width,height,overflow}=await page.evaluate(()=>{
    const boxes=[],walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    const ink=document.createElement("canvas").getContext("2d");
    function add(el,rects,text,color){
      if(!text.trim()||el.closest('script,style,option,title')||!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})||el.closest('details:not([open])')&&!el.closest('summary'))return;
      for(const rect of rects){
        let l=rect.left,r=rect.right,t=rect.top+scrollY,b=rect.bottom+scrollY;
        // DOM Range includes the font's vertical padding. Compare ink at its baseline.
        if(!(el instanceof SVGElement)&&!el.matches('input,select')){
          const css=getComputedStyle(el);ink.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
          const metric=ink.measureText(text.trim());
          const baseline=(t+b+metric.fontBoundingBoxAscent-metric.fontBoundingBoxDescent)/2;
          t=baseline-metric.actualBoundingBoxAscent;b=baseline+metric.actualBoundingBoxDescent;
        }
        for(let parent=el.parentElement;parent;parent=parent.parentElement){
          const style=getComputedStyle(parent),box=parent.getBoundingClientRect();
          if(/auto|scroll|hidden|clip/.test(style.overflowX)){l=Math.max(l,box.left);r=Math.min(r,box.right)}
          if(/auto|scroll|hidden|clip/.test(style.overflowY)){t=Math.max(t,box.top+scrollY);b=Math.min(b,box.bottom+scrollY)}
        }
        if(r-l>1&&b-t>1)boxes.push({l,r,t,b,text:text.trim().slice(0,32),color});
      }
    }
    while(walk.nextNode()){
      const n=walk.currentNode,el=n.parentElement;
      if(!n.data.trim()||el.closest('script,style'))continue;
      const range=document.createRange();range.selectNodeContents(n);
      add(el,range.getClientRects(),n.data,el instanceof SVGElement?getComputedStyle(el).fill:getComputedStyle(el).color);
    }
    for(const el of document.querySelectorAll('input[placeholder],select')){
      const isSelect=el.tagName==='SELECT',rect=el.getBoundingClientRect(),text=isSelect?el.selectedOptions[0].text:el.value||el.placeholder;
      add(el,[rect],text,getComputedStyle(el,!isSelect&&!el.value?'::placeholder':null).color);
    }
    // Measure canvas Chinese against the composited paint under the same lettering.
    const plane=wheel.canvas.getBoundingClientRect();
    wheel.draw();
    for(const g of window.glyphs.filter(g=>/[\u3400-\u9fff]/.test(g.text))){
      const l=Math.max(0,g.l),r=Math.min(plane.width,g.r),t=Math.max(0,g.t),b=Math.min(plane.height,g.b);
      if(l<r&&t<b)boxes.push({...g,l:l+plane.left,r:r+plane.left,t:t+plane.top+scrollY,b:b+plane.top+scrollY,canvas:true});
    }
    return {boxes,width:innerWidth,height:document.documentElement.scrollHeight,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  check(overflow<=0,'No horizontal overflow '+label);
  const clashes=[];
  const sorted=[...boxes].sort((a,b)=>a.t-b.t);
  for(let i=0;i<sorted.length;i++){
    const a=sorted[i];
    for(let j=i+1;j<sorted.length&&sorted[j].t<a.b-2;j++){
      const b=sorted[j];
      if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>2&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>3)clashes.push([a.text,b.text]);
    }
  }
  check(!clashes.length,'Text collisions '+label+': '+JSON.stringify(clashes.slice(0,5)));
  // Read the actual painted background behind Chinese glyphs, including state badges and SVG.
  const mask=await page.addStyleTag({content:'* ,*::placeholder{-webkit-text-fill-color:transparent!important}svg text{visibility:hidden!important}'});
  await page.evaluate(()=>{window.maskOpticalText=true;wheel.draw()});
  const session=await page.context().newCDPSession(page),tiles=[],size=2048;
  try{
    for(let y=0;y<height;y+=size){
      const {data}=await session.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,fromSurface:true,clip:{x:0,y,width,height:Math.min(size,height-y),scale:1}});
      tiles.push(PNG.sync.read(Buffer.from(data,'base64')));
    }
  }finally{await mask.evaluate(e=>e.remove());await page.evaluate(was=>{window.maskOpticalText=false;wheel.engine.paused=was;wheel.draw()},paused);await session.detach()}
  const fails=[];let hits=0;
  for(const row of boxes.filter(b=>/[\u3400-\u9fff]/.test(b.text))){
    const rgb=row.color.startsWith('#')?row.color.slice(1).match(/../g).map(hex=>parseInt(hex,16)):row.color.match(/[\d.]+/g).map(Number);
    for(const u of [.2,.5,.8]){
      const x=Math.floor(row.l+(row.r-row.l)*u),y=Math.floor((row.t+row.b)/2);
      if(x<0||x>=width||y<0||y>=height)continue;
      const tile=tiles[Math.floor(y/size)],off=4*((y%size)*width+x);
      const ratio=contrast(rgb,Array.from(tile.data.subarray(off,off+3)));
      lowestContrast=Math.min(ratio,lowestContrast);if(ratio<7)fails.push(row.text+' '+ratio.toFixed(2)+' @'+x+','+y+' on '+Array.from(tile.data.subarray(off,off+3)));hits++;
    }
  }
  check(hits>=90&&!fails.length,'Chinese 7:1 '+label+' '+fails.slice(0,6).join(' / '));
  check(!noise.test(await page.locator('#experiments').innerText()),'No visible machine noise '+label);
}
async function lensFrames(page,label){
  await page.locator('#viewport').scrollIntoViewIfNeeded();await page.mouse.move(0,0);
  const result=await page.evaluate(async()=>{
    const w=window.wheel,e=w.engine,lens=document.querySelector('#readout-lens'),errors=[],documents=new Set(),angles=new Set();
    let marks=0;
    for(let frame=0;frame<128;frame++){
      await new Promise(requestAnimationFrame);
      const box=lens.getBoundingClientRect(),canvas=w.canvas.getBoundingClientRect();
      const inscriptions=window.glyphs.filter(g=>/^[SM]\d{2}/.test(g.text)&&!/^M\d{2}$/.test(g.text));
      marks+=inscriptions.length;documents.add(e.job.doc);angles.add(e.outer);
      if(inscriptions.some(g=>g.l<box.right-canvas.left&&g.r>box.left-canvas.left&&g.t<box.bottom-canvas.top&&g.b>box.top-canvas.top))errors.push('engraving behind readout');
      if(lens.scrollWidth>lens.clientWidth+1||!lens.innerText.includes(e.job.doc)||!lens.innerText.includes(e.job.key))errors.push('wrong/clipped receipt');
      const lines=Array.from(lens.children,c=>c.getBoundingClientRect());
      if(lines.some((line,i)=>line.bottom>box.bottom||i&&lines[i-1].bottom>line.top+1))errors.push('reading lines overlap');
      if(innerWidth===390?box.top<canvas.bottom||Math.abs(box.width-canvas.width)>1:Math.abs(box.width-360)>1||box.left<canvas.left||box.right>canvas.right)errors.push('readout position');
    }
    return {marks,angles:angles.size,errors:errors.slice(0,3),documents:documents.size};
  });
  check(result.marks>=128&&result.angles>1&&result.documents>=1&&!result.errors.length,'128 live frames of lens/engraving clearance '+label+' '+JSON.stringify(result));
}

// Collect only heads the renderer actually painted and compare the framebuffer with and
// without photons at the same light time. This includes clipping, shutter and tail pixels.
function opticalSample(){
  const w=window.wheel,e=w.engine,heads=[],packets=[],paint=w.paintPhoton,dot=w.dot,packet=w.packet;
  let photon=null;
  w.paintPhoton=function(p){photon=p;try{return paint.call(this,p)}finally{photon=null}};
  w.dot=function(x,y,r,tone,...rest){
    if(photon?.route==='pass'&&x>=w.prismX&&x<w.W&&y>0&&y<w.fieldH)heads.push({id:photon.doc+'/'+photon.i,x,y,kind:photon.kind,m:photon.m});
    return dot.call(this,x,y,r,tone,...rest);
  };
  w.packet=function(path,t,tone,...rest){
    if(photon?.route==='return')packets.push({correct:path===w.paths.return,tone});
    return packet.call(this,path,t,tone,...rest);
  };
  const read=()=>w.g.getImageData(0,0,w.canvas.width,w.canvas.height).data;
  let downstream=0,returnPixels=0,visibleHeads=[];
  try{
    w.draw();const lit=read();w.paintPhoton=()=>{};w.draw();const dark=read();
    const changed=(i)=>Math.max(...[0,1,2,3].map(k=>Math.abs(lit[i+k]-dark[i+k])))>3;
    const width=w.canvas.width,height=w.canvas.height;
    for(let i=0;i<lit.length;i+=4){
      if(!changed(i))continue;
      const x=i/4%width/w.scale,y=Math.floor(i/4/width)/w.scale;
      if(x>w.prismX+12)downstream++;
      if(x<=w.prismX&&y>w.cy)returnPixels++;
    }
    visibleHeads=heads.filter(p=>{
      const x=Math.floor(p.x*w.scale),y=Math.floor(p.y*w.scale);
      for(let j=Math.max(0,y-2);j<Math.min(height,y+3);j++)
        for(let k=Math.max(0,x-2);k<Math.min(width,x+3);k++)if(changed((j*width+k)*4))return true;
      return false;
    });
  }finally{w.paintPhoton=paint;w.dot=dot;w.packet=packet;w.draw()}
  const halo=getComputedStyle(w.canvas.parentElement,'::before');
  return {headPositions:visibleHeads,packets,downstream,returnPixels,flag:w.c.flag,route:e.route,
    time:e.lightTime,doc:e.job.doc,glow:[halo.backgroundImage,halo.animationName,halo.getPropertyValue('--gate-warm').trim()]};
}
async function opticsChecks(page){
  const wheel=page.locator('#optic'),view=page.locator('#viewport'),lens=page.locator('#readout-lens');
  await view.scrollIntoViewIfNeeded();await page.mouse.move(0,0);
  const topology=await page.evaluate(()=>{
    const w=window.wheel;
    return {radius:w.R,cx:w.cx,nodes:w.chips.length,rings:[EvidenceLab.innerCells.length,EvidenceLab.middleCells.length,EvidenceLab.slots.length],
      circuits:Object.keys(w.paths),lanes:new Set(Array.from({length:8},(_,m)=>w.laneOffset(m))).size};
  });
  check(topology.radius===920&&topology.cx<0&&topology.nodes===5&&same(topology.rings,[24,24,40])&&topology.lanes===8&&
    ['inlet','parse','fetch','source','rule','judge','stamp','return'].every(k=>topology.circuits.includes(k)),'Original eccentric R=920 wheel, three ring counts, five nodes, addressed rails and eight lanes');
  const first=await page.evaluate(opticalSample);await page.waitForTimeout(530);const next=await page.evaluate(opticalSample);
  const headPositions=new Map(first.headPositions.map(p=>[p.id,p.x]));
  const speeds=next.headPositions.filter(p=>headPositions.has(p.id)).map(p=>(p.x-headPositions.get(p.id))*1000/(next.time-first.time));
  const mean=speeds.reduce((a,b)=>a+b,0)/speeds.length,sd=Math.sqrt(speeds.reduce((n,v)=>n+(v-mean)**2,0)/speeds.length);
  check(first.headPositions.length>=24&&new Set(first.headPositions.map(p=>p.m)).size===8&&new Set(first.headPositions.map(p=>p.kind)).size===3&&
    first.downstream>24&&speeds.length>=24&&speeds.every(v=>v>0)&&sd>2.5,'Visible opening cores and distinct measured forward velocities');
  check(first.glow[0].includes('radial-gradient')&&first.glow[1]==='prism-breath','Single breathing prism light');
  console.log('Opening · '+first.headPositions.length+' painted cores · 8 lanes · speed SD '+sd.toFixed(2)+' px/s');
  await lens.hover();
  const held=await page.evaluate(()=>({doc:wheel.engine.job.doc,elapsed:wheel.engine.elapsed,text:document.querySelector('#readout-lens').innerText,light:wheel.engine.lightTime}));
  const before=await page.evaluate(opticalSample);await page.waitForTimeout(5000);const after=await page.evaluate(opticalSample);
  const stable=await page.evaluate(held=>wheel.engine.reading&&wheel.engine.job.doc===held.doc&&wheel.engine.elapsed===held.elapsed&&
    document.querySelector('#readout-lens').innerText===held.text&&wheel.engine.lightTime>held.light,held);
  check(stable&&held.text.includes('HOLD · 悬停细读')&&after.headPositions.some(p=>before.headPositions.some(q=>q.id===p.id&&p.x>q.x+2)),'Lens holds this receipt for 5000 ms while its painted stars travel');
  await page.mouse.move(0,0);
  const capsules=page.locator('[data-question]');
  await page.locator('#pause').click();
  for(let m=0;m<8;m++){
    await page.mouse.move(0,0);await page.waitForFunction(()=>Math.abs(wheel.hoverOffset)<.002);
    await capsules.nth(m).hover();
    await page.waitForFunction(m=>wheel.hoverModule===m&&Math.abs(wheel.hoverOffset)>.025,m);
    const preview=await page.evaluate(m=>{
      const w=window.wheel,lines=[],line=w.line;
      w.line=function(points,color,width,alpha){if(points.length===2&&points[0][0]===w.prismX+8&&points[1][0]===w.W&&color===w.c.accent)lines.push(points[0][1]);return line.call(this,points,color,width,alpha)};
      try{w.draw()}finally{w.line=line}
      return w.hoverOffset*w.hoverBias>0&&Math.abs(w.hoverOffset)<=Math.abs(w.hoverBias)+.00001&&lines.length===1&&lines[0]===w.cy+w.laneOffset(m);
    },m);
    check(preview,'Critically damped pre-rotation and exactly the matching illuminated lane '+m);
    await capsules.nth(m).click();
    check(await page.locator('#task-stage').getAttribute('data-task')===L.modules[m].id&&await page.evaluate(m=>wheel.engine.focus.m===m,m),'Capsule seeks and selects the same task '+m);
  }
  await page.locator('#pause').click();await page.locator('#scan-all').click();
  await page.mouse.move(0,0);
  for(const rate of [.5,1,2]){
    await page.locator('[data-rate="'+rate+'"]').click();
    const observed=await page.evaluate(async()=>{
      await new Promise(requestAnimationFrame);const start=performance.now(),t=wheel.engine.t;
      await new Promise(resolve=>setTimeout(resolve,450));await new Promise(requestAnimationFrame);
      return (wheel.engine.t-t)/(performance.now()-start);
    });
    check(Math.abs(observed-rate)<rate*.22,'Measured patrol cadence at '+rate+'×: '+observed.toFixed(2));
  }
  await page.locator('[data-rate="1"]').click();await page.locator('#pause').click();await page.locator('#tab-0').click();await view.scrollIntoViewIfNeeded();
  // Seat the final, initially flagged check using the real wheel control (0 -> 3).
  const point=await wheel.evaluate(c=>{const r=c.getBoundingClientRect();return {x:r.left+wheel.gateX-32,y:r.top+wheel.cy-110}});
  await page.mouse.move(point.x,point.y);await page.mouse.wheel(0,-105);
  await page.waitForFunction(()=>wheel.engine.focus?.single&&wheel.engine.job.a===3);
  async function atGate(route){
    await page.waitForFunction(route=>{
      const e=wheel.engine;
      if(e.route!==route||e.fraction<.833||e.fraction>.91)return false;
      if(!e.paused)document.querySelector('#pause').click();
      return e.paused;
    },route,{timeout:10000,polling:'raf'});
    return page.evaluate(opticalSample);
  }
  const stopped=await atGate('return');
  check(stopped.downstream===0&&stopped.headPositions.length===0&&stopped.returnPixels>0&&stopped.packets.length>0&&
    stopped.packets.every(p=>p.correct&&p.tone===stopped.flag)&&stopped.glow[2]!=='0%','Closed shutter: zero downstream photon pixels, amber reflection travels on N5 return');
  await page.locator('#condition-0-clean').check();await view.scrollIntoViewIfNeeded();await page.locator('#pause').click();
  const passed=await atGate('pass');
  check(passed.headPositions.length>0&&passed.downstream>0&&!passed.packets.length,'Confirmed receipt opens the shutter and emits a visible spectrum');
  console.log('Shutter · '+stopped.downstream+' downstream pixels when blocked · '+stopped.returnPixels+' return pixels · '+passed.downstream+' downstream pixels when open');
}

async function stateMatches(page,m,p){
  const snapshot=await page.locator('#task-stage').evaluate(stage=>({
    id:stage.dataset.task,optic:wheel.engine.job.m,preset:document.querySelector('[data-question][aria-pressed=true]')?.dataset.question,docs:stage.querySelectorAll('#active-delivery').length,
    panels:document.querySelectorAll('[role=tabpanel]').length,visible:document.querySelectorAll('[role=tabpanel]:not([hidden])').length,
    selected:document.querySelector('[aria-selected=true]')?.id,chart:stage.querySelector('svg').getAttribute('aria-label'),
    bodies:[...stage.querySelectorAll('.doc-section')].map(s=>({heading:s.querySelector('h3').textContent,text:[...s.querySelectorAll('p')].map(p=>p.textContent).join('\n'),rows:[...s.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>c.textContent))})),
    controls:[...stage.querySelectorAll('.controls [data-key]')].map(e=>[e.dataset.key,e.type==='checkbox'?e.checked:e.type==='range'?e.valueAsNumber:e.value]),
    statuses:[...stage.querySelectorAll('.source-detail tbody tr')].map(r=>r.dataset.state),sources:stage.querySelector('.fields').textContent,rules:stage.querySelector('.rules').textContent
  }));
  const mod=L.modules[m],parts=L.deliverable(m,p);
  check(snapshot.id===mod.id&&snapshot.optic===m&&snapshot.preset===String(m)&&snapshot.panels===1&&snapshot.visible===1&&snapshot.docs===1&&snapshot.selected==='tab-'+m,'Exactly one mounted and selected '+mod.id);
  check(same(Object.fromEntries(snapshot.controls),p)&&snapshot.chart&&same(snapshot.statuses,mod.checks.map((_,a)=>L.evaluate(m,a,p).status)),'Live controls, chart and four verdicts '+mod.id);
  check(parts.length===snapshot.bodies.length&&parts.every((part,i)=>{const seen=snapshot.bodies[i];return part.heading===seen.heading&&(part.rows?same([part.columns,...part.rows].map(row=>row.map(String)),seen.rows):part.text===seen.text)}),'Rendered complete work product compared to engine '+mod.id);
  check(L.sourceSet(m).every(id=>snapshot.sources.includes(id))&&mod.checks.every(c=>snapshot.rules.includes(c.logic)),'Original fields and rule references '+mod.id);
}
async function interactionChecks(page){
  const stage=page.locator('#task-stage'),q=page.locator('#question-input');
  const pick=m=>page.locator('#tab-'+m).click(),field=(m,k)=>page.locator('#condition-'+m+'-'+k);
  const submit=async text=>{await q.fill(text);await q.press('Enter')};
  const draft=()=>page.locator('#active-delivery').innerText();
  const flagged=async()=>check(await stage.getAttribute('data-state')==='hold'&&(await stage.locator('.badge').innerText()).includes('待确认')&&await stage.locator('.source-detail tbody tr').last().getAttribute('data-state')==='FLAGGED','Conservative document and matching fourth check');
  for(const m of order){
    await stateMatches(page,m,defaults[m]);await stage.locator('.next').click();await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  }
  await stateMatches(page,0,defaults[0]);
  for(const m of order){
    await pick(m);
    const before=await stage.locator('svg').innerHTML(),prior=await draft();
    for(const [key,value] of Object.entries(corrections[m])){
      const el=field(m,key);if(typeof value==='boolean')await el.setChecked(value);
      else if(typeof value==='number')await el.fill(String(value));else await el.selectOption(value);
    }
    await stateMatches(page,m,{...defaults[m],...corrections[m]});
    check(before!==await stage.locator('svg').innerHTML()&&prior!==await draft()&&await stage.getAttribute('data-state')==='pass'&&await page.locator('#tab-'+m).getAttribute('data-ready')==='true','Editing updates chart, document, status dot '+m);
  }
  check(await page.locator('#passed').innerText()==='32'&&await page.locator('#flagged').innerText()==='00','All edits close the 32 checks');
  await page.reload();await pick(0);await field(0,'clean').check();await pick(7);
  check((await page.locator('#carry-note').innerText()).includes('已复用报价确认的 P3')&&await stage.getAttribute('data-state')==='hold','M01 manual confirmation reused independently by M08');
  await stateMatches(page,7,defaults[7]);
  await pick(0);await field(0,'clean').uncheck();await pick(7);
  check(!(await page.locator('#carry-note').innerText()).includes('已复用'),'Revoking confirmation retracts carry-over');
  await submit('只留 P3 报价附件');await pick(7);
  check(!(await page.locator('#carry-note').innerText()).includes('已复用'),'Typed hypothesis cannot stand in for personal confirmation');
  for(const input of ['侧标补充页未双签，给车间拟通知','没有双签','没签全','待客方签','补充页已双签','查主合同签章，补充页还没签全']){
    await pick(2);await field(2,'signed').check();await submit(input);await flagged();
    const text=await draft();check(!await field(2,'signed').isChecked()&&text.includes('按原有效版排产')&&text.includes('烦请授权代表签回'),'No signature inferred from '+input);
  }
  for(const input of ['客户计划预付34%，但还没到账，请查授信提单条件','拟预付 34%','预付 34% 尚未到账','口头预付 34%','预付款比例 34%，查账期特批，尚未到账','预付 34%']){
    await submit(input);await flagged();const text=await draft();
    check(!await field(6,'received').isChecked()&&await field(6,'prepay').inputValue()==='34'&&['拟预付 34%','153.68 万元','298.32 万元','1.68 万元','待财务确认到账'].every(x=>text.includes(x))&&!/已收\s*153|即可提单|可按特批提单/.test(text),'Planned deposit stays conditional '+input);
  }
  await field(6,'received').check();check((await draft()).includes('已收 153.68 万元')&&await stage.getAttribute('data-state')==='pass','Explicit verified receipt releases credit');
  await submit('到仓改为15日，已书面确认');await flagged();
  check(await field(5,'approvedDay').inputValue()==='none','Free text cannot create archived authorization');
  await field(5,'approvedDay').selectOption('15');
  check((await draft()).includes('按 12 月 15 日到仓更新订单'),'Written permission for 15th');
  await field(5,'day').fill('16');await flagged();
  check((await draft()).includes('现有书面授权仅批复 12 月 15 日，改为 16 日须重新书面确认')&&await field(5,'approvedDay').inputValue()==='15','Requested day cannot move the archive');
  await submit('到仓改为16日，尚未书面确认');await flagged();
  check(await field(5,'approvedDay').inputValue()==='none'&&(await draft()).includes('原约 18 日保底'),'No authorization carried between prompts');
  for(const input of ['为海川商贸二十万套 G50 起草报价邮件','星河家居报价','华东商贸报价','为星河起草报价','给云舟发报价','为青禾十万套 F40 起草报价邮件','客户名称远山，起草十万套 F40 报价邮件','给砾川商贸和海川商贸报价','F50 报价','DD-999 侧标换版','DD-088 报价','砾川二十万套报价','五万套报价','三万套报价','20万套报价','5万套报价','8万套报价','主合同 500 万元，拟侧标通知','砾川十万套 F40 报价，合同总额三百万元']){
    await submit(input);
    check((await page.locator('#question-status').innerText()).includes('超出当前模拟样本范围')&&await page.locator('#active-delivery,.doc-tools,.controls').count()===0&&await page.locator('#lens-title').innerText()==='本次输入未生成成稿','Blocked input produces no work product '+input);
  }
  for(const [input,m] of [['砾川商贸 DD-127 十万套 F40 报价',0],['砾川 100,000 套报价',0],['给砾川 10 万套 F40 起草报价邮件',0],['DD-088 XS-43 返利核销',1],['24万套常规包材降本',3]]){
    await submit(input);check(await stage.getAttribute('data-task')===L.modules[m].id&&await page.locator('#active-delivery').isVisible(),'Supported sample '+input);
  }
  for(const m of order){await page.locator('[data-question="'+m+'"]').click();check(await stage.getAttribute('data-task')===L.modules[m].id&&await page.evaluate(m=>wheel.engine.job.m===m,m),'Preset selects this receipt and panel '+m)}
  for(const m of [0,7]){
    await pick(m);const event=page.waitForEvent('download');await stage.locator('[data-action=file]').click();
    const dl=await event,body=fs.readFileSync(await dl.path(),'utf8');
    check(m===0?body.includes('400.00 万元')&&body.includes('40.00 元/套')&&body.includes('P3'):body.replace(/^\uFEFF/,'').split('\r\n')[0]===Object.keys(L.sample(records(7))).join(',')&&!/31\.2|底价|签批人|净账/.test(body),'Actual downloaded file '+m);
    await stage.locator('[data-action=copy]').click();
    await page.getByRole('button',{name:'已复制 ✓'}).waitFor();
    const copied=(await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n');
    const expected=L.deliverable(m,defaults[m]);check(copied===expected.map(p=>(expected.length>1?p.heading+'\n':'')+p.text).join('\n\n'),'Actual clipboard equals document '+m);
  }
  await pick(0);await page.locator('.doc-footer a').click();await page.locator('#pause').click();
  const before=await page.locator('#optic').evaluate(c=>c.toDataURL());await page.waitForTimeout(150);
  check(before===await page.locator('#optic').evaluate(c=>c.toDataURL()),'Pause freezes the instrument');await page.locator('#step').click();
  check(before!==await page.locator('#optic').evaluate(c=>c.toDataURL()),'Single step changes the instrument');
  await page.locator('#audit summary').click();await page.locator('#log li').first().waitFor();check((await page.locator('#log').innerText()).includes('任务')&&!noise.test(await page.locator('#log').innerText()),'Human session log');
}
async function main(){
  const browser=await chromium.launch(fs.existsSync(chromium.executablePath())?{}:{channel:'chrome'}),errors=[];
  try{
    for(const theme of ['space','day','gold'])for(const [width,height] of [[1600,1000],[390,844]]){
      const label=theme+'/'+width,context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write'],reducedMotion:'no-preference'});
      try{
        const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(watchCanvas);
        page.setDefaultTimeout(10000);await page.goto(url);await page.locator('#theme').selectOption(theme);
        const start=await page.evaluate(()=>({height:document.documentElement.scrollHeight,width:document.querySelector('main').getBoundingClientRect().width,details:[...document.querySelectorAll('details')].every(d=>!d.open),slots:document.querySelectorAll('[role=tab]').length,groups:document.querySelector('.hero-copy').childElementCount,scope:document.querySelector('#simulation-scope').checkVisibility(),intro:document.querySelector('.intro').offsetHeight}));
        if(width===1600){check(start.width===1220&&start.height<=3200&&start.intro<=61,'Desktop width, page height and two-line lead '+label);if(theme==='space')desktopHeight=start.height}
        check(start.details&&start.slots===8&&start.groups===6&&start.scope&&await page.locator('#passed').innerText()==='24'&&await page.locator('#flagged').innerText()==='08','Readable initial state '+label);
        const palette=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return ['--action','--good','--warn'].map(k=>s.getPropertyValue(k).trim().toUpperCase())});
        const hue=p=>{const [r,g,b]=p.match(/\w\w/g).map(x=>parseInt(x,16)/255),max=Math.max(r,g,b),c=max-Math.min(r,g,b);return ((max===r?(g-b)/c:max===g?(b-r)/c+2:(r-g)/c+4)*60+360)%360};
        const [blue,green,amber]=palette.map(hue);check(blue>185&&blue<230&&green>139&&green<175&&amber>25&&amber<55&&(theme!=='space'||same(palette,['#7DD3FC','#52D6A4','#F2BC6D'])),'Separated action, confirmed and pending colors '+label);
        const layout=await page.evaluate(()=>{
          const css=s=>getComputedStyle(document.querySelector(s)),rgb=s=>css(s).backgroundColor;
          const dot=css('#task-tabs i'),body=css('#active-delivery'),hero=css('h1');
          return {shell:css('main').maxWidth,paper:rgb('.document'),surfaces:['html','.entry','.process','.document'].map(rgb),
            text:['h1','.intro','.background'].map(s=>css(s).color),dot:[dot.width,dot.height],gap:css('#task-stage').columnGap,
            font:body.fontSize,leading:parseFloat(body.lineHeight),heading:parseFloat(hero.fontSize),
            layers:[...document.querySelectorAll('.layers dd,.reuse p')].map(el=>el.textContent.length)};
        });
        check(layout.shell==='1220px'&&same(layout.dot,['6px','6px'])&&layout.font==='16px'&&layout.leading>=28.7&&layout.heading>=44&&layout.heading<=50&&layout.layers.every(n=>n<=45)&&
          (width!==1600||layout.gap==='28px'),'Specified reading dimensions '+label);
        if(theme==='space')check(same(layout.surfaces,['rgb(9, 11, 16)','rgb(14, 18, 27)','rgb(19, 24, 36)','rgb(24, 32, 48)'])&&
          same(layout.text,['rgb(238, 243, 250)','rgb(214, 223, 236)','rgb(166, 180, 202)']),'Four actual surfaces and three text colors '+label);
        if(theme==='day')check(layout.paper==='rgb(255, 255, 255)','Day manuscript is white '+label);
        const geometry=await page.evaluate(()=>{
          const box=e=>e.getBoundingClientRect(),buttons=[...document.querySelectorAll('[data-question]')].map(box);
          const stage=box(document.querySelector('#task-stage')),left=box(document.querySelector('.process')),right=box(document.querySelector('.document'));
          return {cols:new Set(buttons.map(b=>b.left)).size,rows:new Set(buttons.map(b=>b.top)).size,
            neighbours:document.querySelector('#console').nextElementSibling.id==='experiments'&&document.querySelector('#experiments').nextElementSibling.id==='foundation',
            fit:innerWidth===1600?left.right<right.left&&Math.abs(left.top-right.top)<1:right.top>=left.bottom&&Math.abs(stage.width-right.width)<1};
        });
        check(geometry.cols===2&&geometry.rows===4&&geometry.neighbours&&geometry.fit,'Two by four presets and responsive single-task stage '+label);
        if(theme==='space'&&width===1600){
          await opticsChecks(page);await page.reload();await interactionChecks(page);await page.reload();
          // Seat and step each task's fourth check through the ordinary controls. Compare
          // the displayed receipt with the active slot and its original human-readable result.
          for(const m of order){
            const receipt=await page.evaluate(m=>{
              document.querySelector('#tab-'+m).click();
              document.querySelector('#optic').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}));
              const e=wheel.engine,seek=document.querySelector('#lens-status').innerText;
              for(let i=0;i<32&&!e.job.written;i++)document.querySelector('#step').click();
              return {a:e.job.a,seek,doc:e.job.doc,stamp:document.querySelector('#lens-doc').innerText,
                state:document.querySelector('#lens-status').innerText,title:document.querySelector('#lens-title').innerText,basis:document.querySelector('#lens-basis').innerText};
            },m);
            check(receipt.a===3&&receipt.seek.startsWith('正在寻道')&&receipt.stamp.includes(receipt.doc)&&receipt.state==='● 待本人确认'&&receipt.title===titles[m]&&receipt.basis===bases[m],'Coherent seek and settled lens receipt '+L.modules[m].id);
          }
        }
        await page.reload();await page.locator('#theme').selectOption(theme);
        for(const m of order){
          await page.locator('#tab-'+m).click();
          await stateMatches(page,m,defaults[m]);
          await reviewScreen(page,label+'/'+L.modules[m].id);
          await page.locator('.pitfall-detail summary').click();await page.locator('.source-detail summary').click();
          await reviewScreen(page,label+'/fields/'+L.modules[m].id);
        }
        await page.locator('#tab-0').click();await page.locator('#viewport').scrollIntoViewIfNeeded();
        await page.locator('#optic').dispatchEvent('click');await lensFrames(page,label);
        console.log('Verified '+label+' · default height '+start.height+' px');
      }finally{await context.close()}
    }
    check(!errors.length,'No browser exceptions: '+errors.join('\n'));
    console.log('PASS · '+count+' assertions · 1600×1000 default '+desktopHeight+' px · lowest measured Chinese contrast '+lowestContrast.toFixed(2)+':1');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
