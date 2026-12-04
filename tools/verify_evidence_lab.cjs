'use strict';
// Run from any directory. The page and its engine work offline.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),localFile=path.join(root,'ai_advisor_lab_showcase.html');
const file=fs.existsSync(localFile)?localFile:path.join(root,'index.html');
const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),url=pathToFileURL(file).href;
let count=0,desktopHeight=0,lowestContrast=Infinity,lowestReaderContrast=Infinity;
function check(value,label){assert.ok(value,label);count++}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scripts=[...html.matchAll(/<script id="(.*?)">([\s\S]*?)<\/script>/g)];
check(same(scripts.map(s=>s[1]),['engine','instrument','interface']),'Three offline scripts');
const L=vm.runInNewContext(scripts[0][2]+'\nEvidenceLab');
const retired=/\.telemetry\b|console-instruments|focus-hud|hero-story-preview|story-rail|id=["']faults|inlet-feed/;
const noise=/D\d{4}|\b(?:SEEK|LOCKED|STAMP|LATCH|INBOUND|SPECTROGRAPH|GATE|READHEAD|PARSE|GUARD)\b|N5\s*\/\s*RETURN|正向寻道|反向寻道|已刻录|三层差速|\d+°每格/i;
check(!retired.test(html),'Retired panels, selectors and renderers removed from source');
const forbidden=/汤好喝|白象|2607|85g|面饼|赠量15g|5\+1|东北非促销|SPU|SKU|CP转列|陪跑|不离职|铁打的大脑|流水的兵|1人=5岗|私信|引流|野生AI|报价套餐|口播词卡|私域|卖课|不卖 AI 课|转型 PPT|画饼|背大锅|社死|车轱辘|吃灰外挂|打死不改|普通 AI 初稿|已存规则|SimSun|STZhongsong|宋体/i;
check(!forbidden.test(html),'Zero forbidden vocabulary hits in the entire offline page');
check(!/<script[^>]+src=|<link[^>]+href=["'](?:https?:)?\/\/|url\(\s*["']?(?:https?:)?\/\/|@import\b/i.test(html),'Self-contained entry point');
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
  check(baseline[0][0].measurement.text==='DD-127 · 12 月待交定制（F40 专版）'&&
    L.modules[0].scene.includes('DD-127，另核生效 P3 价盘')&&L.modules[1].scene.includes('DD-088（XS-43），按政策排除定制销售'),'Both custom orders retain distinct pricing and exclusion rules');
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
// Repeated addresses and distant addresses both seat on the deterministic lock event.
const motor=new L.Machine();
for(const m of [0,0,6,3,7,1,5,2,4])for(const a of [0,1,2,3]){
  motor.focusModule(m,a);
  for(const [ring,drive] of Object.entries(motor.drive)){
    const pitch=ring==='outer'?L.PITCH:L.TAU/24,cell=motor.job.cells[ring];
    const aligned=Math.abs(L.wrap(drive.start+cell*pitch))<1e-9;
    check(Math.abs(drive.delta)<=Math.PI*1.15+1e-9&&(!aligned||Math.abs(drive.delta)<1e-9),'Bounded motor travel '+ring);
  }
  motor.advance(motor.cycle*.38);
  check(Object.entries(motor.job.cells).every(([ring,cell])=>Math.abs(L.wrap(motor[ring]+cell*(ring==='outer'?L.PITCH:L.TAU/24)))<1e-9),'All three tracks seat exactly at 0.38');
}
const commissioning=new L.Machine();commissioning.seed();
const recent=commissioning.slotVerifiedAt.map((t,i)=>commissioning.t-t<11000?i:-1).filter(i=>i>=0);
check(commissioning.job.key==='M01.01'&&commissioning.job.doc==='D0033'&&commissioning.fraction===.8&&
  commissioning.ledger.filter(r=>r?.status==='VERIFIED').length===24&&commissioning.ledger.filter(r=>r?.status==='FLAGGED').length===8&&
  same(recent,[L.slotOf(0,0),L.slotOf(7,0),L.slotOf(7,1),L.slotOf(7,2)]),'32 real baseline writes and a live M01 verification, with recent M08 receipts');
check(commissioning.photons.every(p=>Number.isFinite(p.departure)&&
  Array.from({length:36},(_,k)=>L.fibreOffset(k,commissioning.radius)).some(offset=>Math.abs(offset-p.spreadAngle)<1e-9)&&
  commissioning.log.some(row=>row.doc===p.doc&&row.stage==='WRITE'&&row.message.startsWith('VERIFIED')))&&
  [commissioning.job.doc,commissioning.completed[L.slotOf(7,2)].doc].every(doc=>commissioning.photons.some(p=>p.doc===doc)),'Opening photons originate from real verified receipts');
const focusMotor=new L.Machine();focusMotor.seed();
for(const m of [3,6]){
  const slots=[0,1,2,3].map(a=>L.slotOf(m,a)),saved=slots.map(s=>focusMotor.ledger[s]);
  focusMotor.focusModule(m);focusMotor.advance(focusMotor.cycle*.5);
  check(slots.every((s,i)=>focusMotor.ledger[s]===saved[i]),'Revisiting unchanged receipts keeps the resting sheaves for '+L.modules[m].id);
}
focusMotor.params[0].clean=true;focusMotor.focusModule(0,3);
check(focusMotor.ledger[L.slotOf(0,0)]?.status==='VERIFIED'&&focusMotor.ledger[L.slotOf(0,3)]===null,'Editing the quote directory withdraws its stale receipt while retaining the unchanged order check');
const runtime=[path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node'),root];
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
      window.glyphs.push({text:value,color:this.fillStyle,rotated:Math.abs(matrix.b)>.00001, l:Math.min(...points.map(p=>p.x))/dpr,r:Math.max(...points.map(p=>p.x))/dpr,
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
      const lens=!!el.closest('#readout-lens');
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
        if(r-l>1&&b-t>1)boxes.push({l,r,t,b,text:text.trim().slice(0,32),color,lens});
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
      lowestContrast=Math.min(ratio,lowestContrast);
      if(row.lens||row.canvas)lowestReaderContrast=Math.min(lowestReaderContrast,ratio);
      if(ratio<(row.lens||row.canvas?7.5:7))fails.push(row.text+' '+ratio.toFixed(2)+' @'+x+','+y+' on '+Array.from(tile.data.subarray(off,off+3)));hits++;
    }
  }
  check(hits>=90&&!fails.length,'Chinese 7:1 '+label+' '+fails.slice(0,6).join(' / '));
  check(!noise.test(await page.locator('#experiments').innerText()),'No visible machine noise '+label);
}
async function lensFrames(page,label){
  await page.locator('#viewport').scrollIntoViewIfNeeded();await page.mouse.move(0,0);
  const result=await page.evaluate(async()=>{
    const w=window.wheel,e=w.engine,lens=w.lensElement,errors=new Set(),angles=new Set();
    let marks=0;
    const intersects=(a,b)=>Math.min(a.r,b.r)>Math.max(a.l,b.l)+.1&&Math.min(a.b,b.b)>Math.max(a.t,b.t)+.1;
    for(let frame=0;frame<128;frame++){
      await new Promise(requestAnimationFrame);
      const box=lens.getBoundingClientRect(),canvas=w.canvas.getBoundingClientRect(),view=w.canvas.parentElement.getBoundingClientRect();
      const local={l:box.left-canvas.left,r:box.right-canvas.left,t:box.top-canvas.top,b:box.bottom-canvas.top};
      const glyphs=window.glyphs.filter(g=>g.r>0&&g.l<w.W&&g.t<w.H&&g.b>0)
        .map(g=>({...g,l:Math.max(0,g.l),r:Math.min(w.W,g.r),t:Math.max(0,g.t),b:Math.min(w.H,g.b)}));
      const engravings=glyphs.filter(g=>g.rotated||g.text.includes('//'));
      marks+=engravings.length;angles.add(e.outer);
      if(glyphs.some(g=>intersects(g,local)))errors.add('canvas glyph beneath receipt');
      for(const [i,g] of glyphs.entries())if(glyphs.slice(i+1).some(h=>intersects(g,h)))errors.add('canvas glyph collision: '+g.text);
      if(lens.scrollWidth>lens.clientWidth+1||lens.dataset.doc!==e.job.doc||lens.dataset.key!==e.job.key||!lens.querySelector('#lens-doc').textContent.endsWith(' · 第 '+(e.job.a+1)+'/4 项'))errors.add('clipped or stale receipt');
      const rows=Array.from(lens.children,c=>c.getBoundingClientRect());
      if(rows.some((row,i)=>row.bottom>box.bottom||i&&rows[i-1].bottom>row.top+1))errors.add('overlapping receipt rows');
      if(box.left<view.left-.2||box.top<view.top-.2||box.right>view.right+.2||box.bottom>view.bottom+.2)errors.add('receipt outside viewport');
      if(innerWidth<740?box.top<canvas.bottom||Math.abs(box.width-canvas.width)>1:
        Math.abs(box.width-236)>1||Math.abs(box.top-canvas.top-12)>1||Math.abs(view.right-box.right-14)>1)errors.add('wrong readout position');
    }
    return {marks,angles:angles.size,errors:[...errors].slice(0,4)};
  });
  check(result.marks>=128&&result.angles>1&&!result.errors.length,'128 frames of receipt and glyph clearance '+label+' '+JSON.stringify(result));
}

// Isolate each optical route against the actual framebuffer at the same timestamp.
function opticalSample(){
  const w=window.wheel,e=w.engine,heads=[],packets=[],paint=w.paintPhoton,dot=w.dot;
  const view=w.canvas.getBoundingClientRect(),lens=w.lensElement.getBoundingClientRect();
  const visible=(x,y)=>x+view.left<lens.left||x+view.left>lens.right||y+view.top<lens.top||y+view.top>lens.bottom;
  let photon=null,show=null,showDoc=null;
  w.paintPhoton=function(p){
    if(show&&show!==p.route)return;
    if(showDoc&&p.route==='pass'&&p.doc===showDoc)return;
    photon=p;try{paint.call(this,p)}finally{photon=null}
  };
  w.dot=function(x,y,r,tone){
    if(photon&&!show&&!showDoc&&x>=0&&x<w.W&&y>=0&&y<w.H&&visible(x,y)){
      const id=photon.doc+'/'+photon.i;
      if(photon.route==='pass'&&x>w.gateX)heads.push({id,x,y,kind:photon.kind,m:photon.m,slot:photon.slot});
      if(photon.route==='return')packets.push({id,x,y,tone});
    }
    dot.call(this,x,y,r,tone);
  };
  // Compare photon routes over the very same background pixels. Re-rasterizing
  // the cached field on each draw can vary a few edge pixels even while paused.
  const drawBundles=w.drawBundles;
  let background;
  w.drawBundles=function(){
    if(!background){
      drawBundles.call(this);
      background=this.g.getImageData(0,0,this.canvas.width,this.canvas.height);
    }
    this.g.putImageData(background,0,0);
  };
  const read=()=>w.g.getImageData(0,0,w.canvas.width,w.canvas.height).data;
  let downstream=0,docDownstream=0,returnPixels=0,returnLeak=0,amberPixels=0,visibleHeads=[];
  try{
    w.draw();const lit=read();show='return';w.draw();const noPass=read();
    show=null;showDoc=e.job.doc;w.draw();const noDocPass=read();showDoc=null;
    show='pass';w.draw();const noReturn=read();
    const changed=(i,other)=>Math.abs(lit[i]*lit[i+3]/255-other[i]*other[i+3]/255)>4||
      Math.abs(lit[i+1]*lit[i+3]/255-other[i+1]*other[i+3]/255)>4||
      Math.abs(lit[i+2]*lit[i+3]/255-other[i+2]*other[i+3]/255)>4||
      Math.abs(lit[i+3]-other[i+3])>4;
    const width=w.canvas.width,height=w.canvas.height;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=4*(y*width+x);
      if(x>(w.gateX+8)*w.scale&&changed(i,noPass))downstream++;
      if(x>(w.gateX+8)*w.scale&&changed(i,noDocPass))docDownstream++;
      if(x>(w.gateX+8)*w.scale&&changed(i,noReturn))returnLeak++;
      if(x<=w.gateX*w.scale&&changed(i,noReturn)){
        returnPixels++;if(lit[i]>lit[i+1]*1.08&&lit[i+1]>lit[i+2]*1.14)amberPixels++;
      }
    }
    visibleHeads=heads.filter(p=>{
      const x=Math.floor(p.x*w.scale),y=Math.floor(p.y*w.scale);
      for(let j=Math.max(0,y-2);j<Math.min(height,y+3);j++)
        for(let k=Math.max(0,x-2);k<Math.min(width,x+3);k++)if(changed((j*width+k)*4,noPass))return true;
      return false;
    });
  }finally{w.drawBundles=drawBundles;w.paintPhoton=paint;w.dot=dot;w.draw()}
  const halo=getComputedStyle(w.canvas.parentElement,'::before'),slot=e.job.slot;
  return {headPositions:visibleHeads,packets,downstream,docDownstream,returnPixels,returnLeak,amberPixels,flag:w.c.flag,route:e.route,slot,
    burst:e.slotBursts[slot],time:e.lightTime,doc:e.job.doc,key:e.job.key,
    passCount:e.photons.filter(p=>p.route==='pass').length,
    docPassCount:e.photons.filter(p=>p.route==='pass'&&p.doc===e.job.doc).length,
    glow:[halo.backgroundImage,halo.animationName,halo.getPropertyValue('--gate-warm').trim()]};
}

// Compare paths submitted to Canvas with independently projected slot geometry.
function raySample(){
  const w=window.wheel,draw=w.line,paths=[];
  w.line=function(points,color,width,alpha){
    paths.push({points,color,width,alpha});return draw.call(this,points,color,width,alpha)
  };
  try{w.drawStreams()}finally{w.line=draw;w.draw()}
  const rotation=w.engine.outer+w.hoverOffset,close=(a,b)=>Math.abs(a-b)<.001;
  const visible=w.rays.map(ray=>{
    const st=w.rayState(ray),a=st.a,x=w.cx+(w.R+1.5)*Math.cos(a),y=w.cy+(w.R+1.5)*Math.sin(a);
    const stroke=paths.find(p=>close(p.points[0][0],x)&&close(p.points[0][1],y));
    if(!stroke)return {ok:Math.abs(a)>=.68};
    const [ex,ey]=stroke.points[1],dx=ex-x,dy=ey-y;
    const outAngle=a+(ray.fan||0)*(Math.hypot(dx,dy)/Math.max(1,w.W-w.gateX));
    return {ok:close(EvidenceLab.wrap(Math.atan2(dy,dx)-outAngle),0)&&stroke.width===ray.width&&stroke.width>=.40&&stroke.width<=1.45,
      slot:ray.slot,reach:Math.hypot(dx,dy),idle:w.engine.ledger[ray.slot]?.status==='VERIFIED'?ray.idleReach:ray.stub,
      marked:st.marked&&stroke.alpha>=.45,
      inFrame:y>0&&y<w.H};
  });
  return {allAnchored:visible.every(r=>r.ok),rays:visible.filter(r=>r.inFrame)};
}
async function topologyChecks(page,width){
  const data=await page.evaluate(()=>{
    const w=wheel,mesh=w.chords,serialized=JSON.stringify(mesh),wasPaused=w.engine.paused;w.engine.paused=true;
    const snapState=[w.engine.t,w.engine.lightTime,w.engine.outer,w.engine.inner,w.engine.middle];
    w.draw();const before=w.g.getImageData(0,0,w.canvas.width,w.canvas.height).data;
    w.draw();const after=w.g.getImageData(0,0,w.canvas.width,w.canvas.height).data;
    let diffPixels=0;
    for(let i=0;i<before.length;i+=4){
      const da=Math.abs(before[i+3]-after[i+3]);
      if(da>4||Math.abs(before[i]*before[i+3]/255-after[i]*after[i+3]/255)>40||
        Math.abs(before[i+1]*before[i+3]/255-after[i+1]*after[i+3]/255)>40||
        Math.abs(before[i+2]*before[i+3]/255-after[i+2]*after[i+3]/255)>40)diffPixels++;
    }
    const frozen=diffPixels<=Math.round(before.length/4*.001)&&snapState.every((v,k)=>v===[w.engine.t,w.engine.lightTime,w.engine.outer,w.engine.inner,w.engine.middle][k]);
    w.engine.paused=wasPaused;
    const cached=w.chords===mesh;w.setup();
    return {W:w.W,R:w.R,cx:w.cx,left:w.coreX,right:w.W-w.gateX,drum:w.drumW,rings:w.tracks.map(t=>t.cells.length),
      web:mesh.length,spatial:mesh.every(c=>c.points.length>=11&&c.points.every(p=>p.length===3&&p.every(Number.isFinite))),
      frozen,cached,repeat:serialized===JSON.stringify(w.chords),sources:w.sources.map(s=>s.id),nodes:w.chips.map(n=>n.id),
      enclosed:w.sources.every(s=>s.x>=12&&s.x<w.limb(s.y)&&s.y>0&&s.y<w.H),
      clearPills:w.chips.every(n=>{
        w.g.save();w.g.font='500 '+(w.compact?10:11)+'px '+w.type.sans;
        const end=n.x+18+w.g.measureText(n.id+' '+n.name).width;w.g.restore();
        const clearance=([x,y])=>Math.hypot(Math.max(n.x+8-x,x-end,0),Math.max(Math.abs(y-n.y)-9,0));
        return w.sources.every(s=>clearance([s.x,s.y])>4&&
          w.ribbon(w.collectorCurve(s),0,1).every(p=>clearance(p)>(w.compact?2:8)));
      }),
      rays:w.rays.length,bySlot:EvidenceLab.slots.every(({a},i)=>{
        const rays=w.rays.filter(r=>r.slot===i);
        if(a<0)return rays.length===4&&rays.every(r=>r.idleReach>=4&&r.idleReach<=11&&w.rayState(r).alpha<=.04);
        const layers=new Set(rays.map(r=>r.layer));
        return rays.length===72&&layers.size===5&&rays.every(r=>Math.abs(r.drumAngle-i*EvidenceLab.PITCH)<=.38*EvidenceLab.PITCH&&
          r.profile>=.14&&r.profile<=1&&r.width>=.40&&r.width<=1.45);
      }),
      distinctCards:w.tracks.every(t=>t.cards.every((cards,i)=>{
        const outer=t.name==='outer',cell=t.cells[i];
        if(outer&&cell.a<0)return cards.length===1&&cards[0].archetype==='IDX';
        return cards.length>=1&&cards.every(c=>c.sprite&&c.sprite.width>0&&c.archetype!=='IDX');
      }))&&new Set(w.tracks.flatMap(t=>t.cards.flat().map(c=>c.archetype))).size>=8,
      layers:[mesh.filter(c=>c.far).length,mesh.filter(c=>!c.far&&!c.source).length,mesh.filter(c=>c.source).length],
      clusters:new Set(mesh.filter(c=>c.source).map(c=>c.source)).size,
      types:[...new Set(w.tracks.flatMap(t=>t.cards.flat().map(c=>c.type)))].sort()};
  });
  check(data.cx<0&&data.R>=560&&(width===1600?data.left>=440&&data.right>=720&&data.drum>=160&&data.drum<=200:data.left>100)&&
    data.drum===Math.round(Math.max(92,Math.min(200,data.W*(data.W<700?.21:.136))))&&same(data.rings,[24,24,40]),'Responsive web, cropped drum and output spans '+JSON.stringify(data).slice(0,112));
  check(data.web===820&&same(data.layers,[280,310,230])&&data.clusters===12&&same(data.types,['AUDIT','CALC','DOC','GATE','IDX','REF','RULE'])&&data.spatial&&data.frozen&&data.cached&&data.repeat&&data.enclosed&&
    same(data.sources,L.sources.map(s=>s.id))&&same(data.nodes,L.nodes.map(n=>n.id)),'Repeatable spatial chords, twelve sources and five anchors '+JSON.stringify(data));
  check(data.clearPills,'Source squares and collector curves clear all five pills at '+width+' px');
  check(data.distinctCards,'Drum cells render diverse offscreen micro-textures without rigid equal panels');
  const inks=await page.evaluate(()=>{
    const lens=wheel.lensElement,css=getComputedStyle(lens),rgb=c=>c.match(/[\d.]+/g).slice(0,3).map(Number);
    const bg=rgb(css.backgroundColor),probe=document.createElement('span');lens.append(probe);
    try{return ['--ink','--body','--muted','--flag','--ok','--link'].map(token=>{
      probe.style.color='var('+token+')';return [rgb(getComputedStyle(probe).color),bg];
    })}finally{probe.remove()}
  });
  check(inks.every(([fg,bg])=>contrast(fg,bg)>=7.5),'Receipt and node inks, including held and confirmed states, exceed 7.5:1 on the solid reader surface');
  const webLight=await page.evaluate(()=>{
    // Observe the alpha actually submitted for each visible cached chord.
    const w=Object.create(wheel),e=w.engine=new EvidenceLab.Machine();
    e.setField(w.W-w.gateX);e.focusModule(0,0);
    const ctx=document.createElement('canvas').getContext('2d'),strokes=[];w.g=ctx;
    ctx.stroke=()=>strokes.push(ctx.globalAlpha);
    const visible=w.chords.filter(c=>c.visible.length);
    return [.02,.19,.36,.74].every((f,i)=>{
      e.elapsed=f*e.cycle;strokes.length=0;w.drawWeb();
      const wake=[0,.16,.32,.32][i];
      return strokes.length===visible.length&&visible.every((c,k)=>{
        const addressed=e.job.check.ids.includes(c.source);
        const expected=c.alpha+(addressed?(c.highlight?wake*1.35:wake*.72):0);
        return Math.abs(strokes[k]-expected)<1e-6;
      });
    });
  });
  check(webLight,'Only addressed source constellations progressively brighten through the reservation');
  const actual=await page.evaluate(raySample);
  check(data.rays===2336&&data.bySlot&&actual.allAnchored&&actual.rays.length>=24,'Five-layer grouped radial filaments per check and dark divider gaps');
}
// Draw each actual slot at the read head and measure the submitted root-to-tip strokes.
function restingSheaves(){
  const w=Object.create(wheel),e=w.engine=new EvidenceLab.Machine();
  e.setField(w.W-w.gateX);e.seed();e.t+=12000;e.lightTime+=12000;w.hoverOffset=0;w.hoverModule=null;
  let min=Infinity,max=0,longestStub=0,allStaggered=true,restingInk=true;
  for(const [slot,cell] of EvidenceLab.slots.entries()){
    if(cell.a<0)continue;
    e.outer=-slot*EvidenceLab.PITCH;
    const paths=[];w.arc=()=>{};w.line=(points,color,width,alpha)=>paths.push({points,color,alpha});
    w.drawStreams();
    const reaches=w.rays.filter(r=>r.slot===slot).map(ray=>{
      const st=w.rayState(ray),[x,y]=w.xy(w.R+1.5,st.a);
      const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.001;
      const body=paths.find(s=>near(s.points[0],[x,y]));
      const reach=Math.hypot(body.points[1][0]-x,body.points[1][1]-y);
      if(e.ledger[slot].status==='FLAGGED'){
        restingInk&&=body.alpha<=.065&&w.burst(slot)===0;
      }else{
        restingInk&&=body.alpha>=.03&&body.alpha<=.95;
      }
      return reach;
    });
    if(e.ledger[slot].status==='FLAGGED')longestStub=Math.max(longestStub,...reaches);
    else{
      min=Math.min(min,...reaches);max=Math.max(max,...reaches);
      allStaggered&&=Math.min(...reaches)<Math.max(...reaches)*.55;
    }
  }
  return {min,max,longestStub,allStaggered,restingInk};
}
// Advance into the next real seek, then paint the same particle at a known age.
// The pixel head must project from its emitted bearing even as the drum moves.
function inertialDeparture(){
  const w=Object.create(wheel),e=w.engine=new EvidenceLab.Machine();
  e.setField(w.W-w.gateX);e.seed();w.hoverOffset=.085;
  const p=e.photons.find(p=>p.doc===e.job.doc&&p.kind==='star');
  const bearing=p.departure,outer=e.outer;
  e.advance(e.cycle*.32);
  let head=null;w.line=()=>{};w.dot=(x,y)=>{head=[x,y]};w.paintPhoton(p);
  const a=EvidenceLab.wrap(bearing+p.spreadAngle),d=EvidenceLab.flightDistance(p,(e.lightTime-p.start)/1000);
  const expected=w.xy(w.R+2+d,a);
  return e.job.key==='M01.02'&&Math.abs(e.outer-outer)>.01&&Number.isFinite(bearing)&&p.departure===bearing&&head&&Math.hypot(head[0]-expected[0],head[1]-expected[1])<.001;
}
async function opticsChecks(page){
  const wheel=page.locator('#optic'),view=page.locator('#viewport'),lens=page.locator('#readout-lens');
  await view.scrollIntoViewIfNeeded();await page.mouse.move(0,0);
  const archived=await page.evaluate(()=>({t:wheel.engine.t,outer:wheel.engine.outer}));
  await wheel.dispatchEvent('keydown',{key:'ArrowRight'});
  await page.waitForFunction(start=>wheel.engine.manual&&wheel.engine.dial&&Math.abs(wheel.engine.outer-start.outer)>.001,archived);
  await page.waitForFunction(()=>wheel.engine.manual&&wheel.engine.paused&&!wheel.engine.dial);
  check(await page.evaluate(start=>wheel.engine.job.key==='M01.02'&&Math.abs(wheel.engine.t-start.t)<150&&
    Math.abs(EvidenceLab.wrap(wheel.engine.outer+wheel.engine.job.slot*EvidenceLab.PITCH))<1e-9,archived),'Handwheel glides to the adjacent archived receipt and parks');
  await page.reload();
  const spring=await page.evaluate(()=>{
    const sample=steps=>{
      const probe=Object.create(wheel);probe.engine={outer:0};probe.hoverOffset=0;probe.hoverVelocity=0;probe.anticipate(2);
      let previous=Infinity,monotone=true;
      for(const ms of steps){probe.updateHover(ms);const error=Math.abs(probe.hoverOffset-probe.hoverBias);
        if(error>previous||probe.hoverOffset*probe.hoverBias<0)monotone=false;previous=error}
      return {x:probe.hoverOffset,v:probe.hoverVelocity,monotone};
    };
    return [sample([160]),sample(Array(10).fill(16))];
  });
  check(spring.every(s=>s.monotone)&&Math.abs(spring[0].x-spring[1].x)<1e-9&&Math.abs(spring[0].v-spring[1].v)<1e-9,'Monotone spring response is independent of frame partition');
  const rest=await page.evaluate(restingSheaves);
  check(rest.restingInk&&rest.allStaggered&&rest.max>=320&&rest.min<rest.max*.55&&rest.longestStub>=12&&rest.longestStub<=36,'Measured staggered resting layers and quiet shuttered stubs '+JSON.stringify(rest));
  const trail=await page.evaluate(()=>{
    const w=Object.create(wheel),e=w.engine=new EvidenceLab.Machine();
    e.setField(w.W-w.gateX);e.seed();w.hoverModule=null;
    const slot=EvidenceLab.slotOf(7,2),ray=w.rays.find(r=>r.slot===slot&&r.layer==='crest');
    const stamped=e.slotVerifiedAt[slot],samples=[];
    for(const age of [0,5500,11000,14000]){
      e.t=stamped+age;const {reach,alpha}=w.rayState(ray);
      samples.push([reach-ray.idleReach,alpha-ray.strength]);
    }
    e.t=stamped+5500;e.paused=true;const before=w.rayState(ray);e.tick(1000);
    return {samples,extension:.18*e.span*ray.envelope,frozen:before.reach===w.rayState(ray).reach&&e.t===stamped+5500};
  });
  check(trail.frozen&&trail.samples.every(([reach,alpha],i)=>
    Math.abs(reach-trail.extension*[1,.5,0,0][i])<.001&&Math.abs(alpha-.14*[1,.5,0,0][i])<.001),'Verified neighbouring sheaf decays for 11 seconds of logical time and freezes on pause');
  check(await page.evaluate(inertialDeparture),'Detached photon retains its emission bearing during the next real seek');
  check(await page.evaluate(()=>{
    const w=wheel,e=w.engine,lens=w.lensElement;
    for(const a of [2,3]){
      e.focusModule(2,a);e.paused=true;w.draw();
      const synced=()=>lens.dataset.doc===e.job.doc&&lens.dataset.key===e.job.key;
      if(!synced()||lens.dataset.state!=='seek'||document.querySelector('#lens-title').textContent!==e.job.check.name)return false;
      while(!e.job.written){e.step();w.draw()}
      if(!e.paused||!synced()||lens.dataset.state!==(a===2?'pass':'hold'))return false;
    }
    return true;
  }),'Programmatic focus and paused single-step draws immediately synchronize the receipt');
  await page.reload();
  // Capture comparable instants of the live opening check, independent of screenshot cost.
  await page.evaluate(()=>{wheel.engine.paused=true});
  const first=await page.evaluate(opticalSample);
  await page.evaluate(()=>{wheel.engine.advance(240);wheel.draw()});
  const next=await page.evaluate(opticalSample);
  const headPositions=new Map(first.headPositions.map(p=>[p.id,p]));
  const geometry=await page.evaluate(()=>({cx:wheel.cx,cy:wheel.cy}));
  const speeds=next.headPositions.filter(p=>headPositions.has(p.id)).map(p=>(p.x-headPositions.get(p.id).x)*1000/(next.time-first.time));
  const mean=speeds.reduce((a,b)=>a+b,0)/speeds.length,sd=Math.sqrt(speeds.reduce((n,v)=>n+(v-mean)**2,0)/speeds.length);
  check(next.headPositions.filter(p=>headPositions.has(p.id)).every(p=>{
    const prev=headPositions.get(p.id),radius=q=>Math.hypot(q.x-geometry.cx,q.y-geometry.cy);
    return radius(p)>radius(prev);
  }),'Painted opening heads have positive radial velocity');
  check(first.headPositions.length>=24&&first.headPositions.every(p=>[0,7].includes(p.m))&&first.headPositions.some(p=>p.m===0)&&new Set(first.headPositions.map(p=>p.kind)).size===3&&
    first.downstream>24&&speeds.length>=12&&speeds.every(v=>v>0)&&sd>2.5,'Visible opening cores and distinct measured forward velocities');
  check(first.glow[0].includes('radial-gradient')&&first.glow[1]==='prism-breath','Single breathing prism light');
  console.log('Opening · '+first.headPositions.length+' painted cores from recent receipts · speed SD '+sd.toFixed(2)+' px/s');
  await lens.hover();await page.evaluate(()=>{wheel.engine.paused=false});
  const held=await page.evaluate(()=>({doc:wheel.engine.job.doc,elapsed:wheel.engine.elapsed,angles:[wheel.engine.inner,wheel.engine.middle,wheel.engine.outer,wheel.hoverOffset],text:document.querySelector('#readout-lens').innerText,light:wheel.engine.lightTime}));
  const before=await page.evaluate(opticalSample);await page.waitForTimeout(5000);const after=await page.evaluate(opticalSample);
  const stable=await page.evaluate(held=>wheel.engine.reading&&wheel.engine.job.doc===held.doc&&wheel.engine.elapsed===held.elapsed&&
    [wheel.engine.inner,wheel.engine.middle,wheel.engine.outer,wheel.hoverOffset].every((v,i)=>v===held.angles[i])&&document.querySelector('#readout-lens').innerText===held.text&&wheel.engine.lightTime-held.light>=4950,held);
  check(stable&&held.text.includes('HOLD · 悬停细读')&&after.headPositions.some(p=>before.headPositions.some(q=>q.id===p.id&&p.x>q.x+2)),'Lens holds this receipt for 5000 ms while its painted stars travel');
  await page.mouse.move(0,0);
  const capsules=page.locator('[data-question]');
  for(let m=0;m<8;m++){
    await page.mouse.move(0,0);await page.waitForFunction(()=>Math.abs(wheel.hoverOffset)<.002);
    await capsules.nth(m).hover();
    await page.waitForFunction(m=>wheel.hoverModule===m&&Math.abs(wheel.hoverOffset)>.025&&
      Math.abs(EvidenceLab.wrap(wheel.engine.outer+wheel.hoverOffset+(5*m+2.5)*EvidenceLab.PITCH))<.13,m);
    const preview=await page.evaluate(raySample),highlighted=preview.rays.filter(r=>r.marked);
    check(preview.allAnchored&&highlighted.length>=10&&preview.rays.every(r=>r.marked===(r.slot>5*m&&r.slot<5*m+5))&&
      highlighted.every(r=>r.reach>r.idle),'Spring anticipation brings only the selected module’s illuminated radial cards into view '+m);
    await capsules.nth(m).click();
    check(await page.locator('#task-stage').getAttribute('data-task')===L.modules[m].id&&await page.evaluate(m=>wheel.engine.focus.m===m,m),'Capsule seeks and selects the same task '+m);
  }
  await page.locator('#pause').click();await page.locator('#scan-all').click();
  await page.mouse.move(0,0);
  await page.locator('.depth-tools summary').click();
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
  const point=await wheel.evaluate(c=>{const r=c.getBoundingClientRect();return {x:r.left+wheel.gateX+.4*(wheel.W-wheel.gateX),y:r.top+wheel.cy+50}});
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
  await page.evaluate(()=>{wheel.engine.lightTime+=35});
  let inward;
  try{inward=await page.evaluate(opticalSample)}finally{await page.evaluate(()=>{wheel.engine.lightTime-=35;wheel.draw()})}
  check(inward.packets.some(p=>stopped.packets.some(q=>p.id===q.id&&p.x<q.x-1)),'Amber packet heads travel inward along the return bundle');
  check(stopped.key==='M01.04'&&stopped.docPassCount===0&&stopped.docDownstream===0&&stopped.returnLeak===0&&stopped.returnPixels>0&&stopped.amberPixels>0&&stopped.packets.length>0&&
    stopped.packets.every(p=>p.tone===stopped.flag)&&stopped.glow[2]!=='0%','Closed shutter: zero new downstream photon pixels for blocked check, amber reflection travels on N5 return');
  const continuity=await page.evaluate(()=>{
    const w=Object.create(wheel),e=w.engine=new EvidenceLab.Machine();
    e.setField(w.W-w.gateX);e.focusModule(0,0);e.advance(e.cycle*.78);
    const prior=e.photons.filter(p=>p.route==='pass');
    e.focusModule(0,3);e.advance(e.cycle*.78);
    const stillLive=prior.filter(p=>p.end>e.lightTime).length;
    const survivedPrior=e.photons.filter(p=>p.route==='pass'&&p.doc!==e.job.doc&&p.end>e.lightTime).length;
    const blockedEmitted=e.photons.filter(p=>p.route==='pass'&&p.doc===e.job.doc).length;
    return {stillLive,survivedPrior,blockedEmitted};
  });
  check(continuity.stillLive>0&&continuity.survivedPrior===continuity.stillLive&&continuity.blockedEmitted===0,'Prior valid pass photons survive a subsequent FLAGGED write and blocked check emits 0 pass photons');
  await page.locator('#condition-0-clean').check();await view.scrollIntoViewIfNeeded();await page.locator('#pause').click();
  const passed=await atGate('pass');
  const emission=await page.evaluate(()=>{
    const w=wheel,e=w.engine,packet=e.photons.filter(p=>p.doc===e.job.doc);
    const expected=p=>{
      const a=EvidenceLab.wrap(p.departure+p.spreadAngle);
      const [sx,sy]=w.xy(w.R+2,a),d=EvidenceLab.flightDistance(p,(e.lightTime-p.start)/1000);
      return {id:p.doc+'/'+p.i,x:sx+d*Math.cos(a),y:sy+d*Math.sin(a)};
    };
    return packet.map(expected);
  });
  check(emission.length>=28&&emission.length<=36&&passed.headPositions.every(p=>emission.some(q=>q.id===p.id&&Math.hypot(q.x-p.x,q.y-p.y)<.001)),'Painted live heads follow the verified outer cell at their measured flight distance');
  const rays=(await page.evaluate(raySample)).rays.filter(r=>r.slot===passed.slot);
  const current=passed.headPositions.filter(p=>p.id.startsWith(passed.doc+'/'));
  check(passed.key==='M01.04'&&current.length>0&&current.every(p=>p.slot===passed.slot)&&
    passed.downstream>0&&passed.returnPixels===0&&!passed.packets.length,'Correcting M01.04 emits visible same-slot dashes with zero return pixels');
  check(rays.length===72&&rays.every(r=>r.reach>r.idle)&&Number.isFinite(passed.burst),'All 72 filaments extend behind the same verified slot');
  const envelope=await page.evaluate(()=>{
    const w=wheel,e=w.engine,slot=e.job.slot,rays=w.rays.filter(r=>r.slot===slot);
    const now=e.lightTime,start=e.slotBursts[slot],line=w.line,arc=w.arc;
    const at=dt=>{
      e.lightTime=start+dt;
      const strokes=[];w.line=(points,color,width,alpha)=>strokes.push({points,color,alpha});w.arc=()=>{};
      w.drawStreams();
      return rays.map(ray=>{
        const st=w.rayState(ray),[x,y]=w.xy(w.R+1.5,st.a);
        const {points:[,end]}=strokes.find(s=>Math.hypot(s.points[0][0]-x,s.points[0][1]-y)<.001);
        const reach=Math.hypot(end[0]-x,end[1]-y);
        const pulseW=ray.layer==='far'?.08:ray.layer==='mid'?.24:ray.layer==='main'?.58:ray.layer==='near'?.88:1;
        return {reach,extension:ray.extension*pulseW};
      });
    };
    try{return [0,120,240,480,720,1250,1400].map(at)}
    finally{e.lightTime=now;w.line=line;w.arc=arc;w.draw()}
  });
  check(envelope[0].every((base,k)=>{
    const delta=envelope.map(row=>row[k].reach-base.reach);
    return delta[1]>0&&delta[1]<delta[2]&&Math.abs(delta[2]-base.extension)<.001&&
      delta[2]===delta[3]&&delta[4]>0&&delta[4]<delta[3]&&delta[5]===0&&delta[6]===0;
  }),'All 72 measured filaments rise, hold, and finish their burst at 1.25 s');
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
  await page.locator('[data-question="0"]').click();
  check(await page.evaluate(()=>{
    scrollTo(0,0);return document.querySelector('#question-status').checkVisibility()&&
      document.querySelector('#console').getBoundingClientRect().bottom<=975;
  }),'A submitted task and its visible draft link also fit the first screen');
  const jumps=page.locator('.reuse [data-jump]');
  check(same(await jumps.evaluateAll(bs=>bs.map(b=>+b.dataset.jump)),[0,7,1,0,7]),'All five case backlinks');
  for(const link of await jumps.all()){
    const m=Number(await link.getAttribute('data-jump'));await link.click();
    check(await page.evaluate(m=>{
      const top=document.querySelector('#experiments').getBoundingClientRect().top;
      return document.activeElement.id==='tab-'+m&&document.activeElement.getAttribute('aria-selected')==='true'&&
        document.querySelector('#task-stage').dataset.task===EvidenceLab.modules[m].id&&top>=0&&top<50;
    },m),'Reuse link selects, focuses and scrolls to '+L.modules[m].id);
  }
  for(const [m,id] of [[1,'DD-088'],[2,'DD-127']]){
    await pick(m);const fields=await stage.locator('.fields').textContent();
    check(new RegExp(id+'[^；]*定制').test(fields),'Order channel carried into source details '+id);
  }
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
  check(await page.locator('#passed').innerText()==='32'&&await page.locator('#flagged').innerText()==='0','All edits close the 32 checks');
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
  const event=await page.evaluate(()=>({target:wheel.engine.events[0][0],elapsed:wheel.engine.elapsed,t:wheel.engine.t}));
  const before=await page.locator('#optic').evaluate(c=>c.toDataURL());await page.waitForTimeout(150);
  check(before===await page.locator('#optic').evaluate(c=>c.toDataURL()),'Pause freezes the instrument');await page.locator('.depth-tools summary').click();await page.locator('#step').click();
  check(before!==await page.locator('#optic').evaluate(c=>c.toDataURL())&&await page.evaluate(s=>wheel.engine.paused&&Math.abs(wheel.engine.t-s.t-(s.target-s.elapsed))<1e-7,event),'Single step advances exactly to the next event and freezes');
  await page.locator('#audit summary').click();await page.locator('#log li').first().waitFor();check((await page.locator('#log').innerText()).includes('任务')&&!noise.test(await page.locator('#log').innerText()),'Human session log');
}
async function main(){
  const browser=await chromium.launch(fs.existsSync(chromium.executablePath())?{}:{
    channel:fs.existsSync(path.join(process.env['ProgramFiles(x86)']||'','Microsoft/Edge/Application/msedge.exe'))?'msedge':'chrome'
  }),errors=[];
  try{
    for(const theme of ['space','day','gold'])for(const [width,height] of [[1600,1000],[390,844]]){
      const label=theme+'/'+width,context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write'],reducedMotion:'no-preference'});
      try{
        const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(watchCanvas);
        page.setDefaultTimeout(10000);await page.goto(url);await page.locator('#theme').selectOption(theme);
        const start=await page.evaluate(()=>{
          scrollTo(0,0);
          const el=s=>document.querySelector(s),box=s=>el(s).getBoundingClientRect(),style=s=>getComputedStyle(el(s));
          return {height:document.documentElement.scrollHeight,width:box('main').width,
            details:[...document.querySelectorAll('details')].every(d=>!d.open),slots:el('#task-tabs').childElementCount,
            groups:el('.hero-copy').childElementCount,scope:el('#simulation-scope').innerText,
            intro:box('.intro').height,heading:box('h1').height,singleLine:parseFloat(style('h1').lineHeight),
            mast:box('.mast').height,view:box('#viewport').width,optic:box('#optic').height,bottom:box('#console').bottom,
            stacked:box('.hero-copy').bottom<=box('#viewport').top&&box('#viewport').bottom<=box('.console-dock').top,
            scopeOnscreen:box('#simulation-scope').top>=0&&box('#simulation-scope').bottom<=innerHeight,
            first:scrollY===0,stats:el('.status-row').innerText.replace(/\s+/g,' '),
            eyebrows:[...document.querySelectorAll('.eyebrow')].map(n=>n.textContent),
            presets:[...document.querySelectorAll('[data-question]')].map(n=>n.innerText),
            background:el('#experiments .background').textContent};
        });
        if(width===1600){
          check(start.width===1220&&start.height<=3200&&start.intro<=61&&start.heading<=start.singleLine+1,'Desktop width, page height and single-line heading '+label);
          check(start.first&&start.mast>=54&&start.mast<=60&&start.bottom<=975&&start.view===1536&&start.optic===(theme==='space'?660:590),'Full-width stage and complete dock on screen one '+JSON.stringify(start));
          if(theme==='space')desktopHeight=start.height;
        }else check(start.optic===340,'Mobile optical height');
        check(start.stacked&&start.details&&start.slots===8&&start.groups===2&&start.scopeOnscreen&&start.scope==='离线演示沙盘 · 使用页内虚构业务样本，未连接真实 AI 或外部知识库'&&await page.locator('#passed').innerText()==='24'&&await page.locator('#flagged').innerText()==='8','Readable initial state '+label);
        check(['12 份示例资料','项检查通过','项待处理','共 32 项检查'].every(t=>start.stats.includes(t))&&!start.stats.includes('24 条规则')&&
          same(start.eyebrows,['01 / 知识飞轮','02 / 八件实务沙盘','03 / 积累与复用'])&&
          same(start.presets,['正式报价','返利核销','侧标换版','毛利反推','箱稿参数','交期回复','授信提单','样张与复盘'])&&
          await page.locator('#question-form button').innerText()==='核对这个问题 ↵','Human-facing section titles, preset names, statistics and submit action '+label);
        check(start.background.includes('同一客户，两笔 400 万元订单')&&/DD-088（[^）]*定制/.test(start.background)&&/DD-127（[^）]*定制/.test(start.background)&&
          (await page.locator('#foundation').innerText()).includes('保留资料与待确认判断'),'Two separate custom orders and confirmed-reuse language '+label);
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
        check(layout.shell==='1220px'&&same(layout.dot,['6px','6px'])&&layout.font==='16px'&&layout.leading>=28.7&&layout.heading>=30&&layout.heading<=38&&layout.layers.every(n=>n<=45)&&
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
        check(geometry.cols===(width===1600?8:2)&&geometry.rows===(width===1600?1:4)&&geometry.neighbours&&geometry.fit,'Responsive preset grid and single-task stage '+label);
        await topologyChecks(page,width);
        check(!await page.locator('#step').isVisible(),'Secondary transport closed on load '+label);
        await page.locator('.depth-tools summary').click();
        check(await page.locator('#step').isVisible()&&await page.locator('[data-rate="2"]').isVisible(),'Expanded inline secondary controls '+label);
        await reviewScreen(page,label+'/open-controls');
        await page.locator('.depth-tools summary').click();
        if(theme==='space'&&width===1600){
          await page.reload();await opticsChecks(page);await page.reload();await interactionChecks(page);await page.reload();
          // Seat and step each task's fourth check through the ordinary controls. Compare
          // the displayed receipt with the active slot and its original human-readable result.
          await page.locator('.depth-tools summary').click();
          for(const m of order){
            const receipt=await page.evaluate(m=>{
              document.querySelector('#tab-'+m).click();
              document.querySelector('#optic').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}));
              const e=wheel.engine,seek=document.querySelector('#lens-status').innerText;
              for(let i=0;i<32&&!e.job.written;i++)document.querySelector('#step').click();
              return {a:e.job.a,seek,doc:e.job.doc,key:e.job.key,stored:{...wheel.lensElement.dataset},stamp:document.querySelector('#lens-doc').innerText,
                state:document.querySelector('#lens-status').innerText,title:document.querySelector('#lens-title').innerText,basis:document.querySelector('#lens-basis').innerText};
            },m);
            check(receipt.a===3&&receipt.seek.startsWith('正在寻道')&&receipt.stored.doc===receipt.doc&&receipt.stored.key===receipt.key&&receipt.stamp===(await page.locator('[data-question="'+m+'"]').innerText())+' · 第 4/4 项'&&receipt.state==='● 待本人确认'&&receipt.title===titles[m]&&receipt.basis===bases[m],'Coherent seek and settled lens receipt '+L.modules[m].id);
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
    const tablet=await browser.newPage({reducedMotion:'reduce'});
    try{
      await tablet.goto(url);
      for(const width of [740,1099,1100]){
        await tablet.setViewportSize({width,height:1000});
        const geometry=await tablet.evaluate(()=>{
          const cols=getComputedStyle(document.querySelector('.presets')).gridTemplateColumns.split(' ').length;
          return {cols,optic:wheel.canvas.clientHeight,overflow:document.documentElement.scrollWidth-innerWidth};
        });
        check(geometry.cols===(width<1100?4:8)&&geometry.optic===(width<1100?460:660)&&geometry.overflow===0,'Responsive stage breakpoint '+width);
      }
    }finally{await tablet.close()}
    check(!errors.length,'No browser exceptions: '+errors.join('\n'));
    console.log('PASS · '+count+' assertions · 1600×1000 default '+desktopHeight+' px · lowest measured Chinese contrast '+lowestContrast.toFixed(2)+':1 · lens/canvas '+lowestReaderContrast.toFixed(2)+':1');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
