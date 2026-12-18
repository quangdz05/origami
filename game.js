'use strict';
const $=s=>document.querySelector(s), board=$('#board'), instruction=$('#instruction');
const icon=d=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1" fill="none"><path d="'+d+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
let level,index,layers,historyStack,drag,sound=true,audio,completed=[],goal,mask,remaining,guide,won,advice;
const oldNames=['Mèo con','Cún đốm','Chim cánh cụt','Cáo đỏ','Thỏ ngọc','Gấu trúc'];
const resultPanel=$('#result');
let records={},resultTimer;
let hasPlayed=false,learned=false;
const hintCount=()=>Math.max(0,2-(records[level.name]?.used||0));
function record(changes){
 records[level.name]={...records[level.name],...changes};
 try{localStorage.origamiRecords=JSON.stringify(records)}catch{}
}
function starCount(folds,par){return Math.max(1,3-Math.max(0,folds-par))}
function stars(count){
 return [0,1,2].map(i=>{
  const earned=i<count;
  return '<svg aria-hidden="true" viewBox="0 0 52 52" class="'+(earned?'earned':'')+'" style="--i:'+i+'"><path d="M26 3 33 17 49 20 37 31 40 48 26 40 12 48 15 31 3 20 19 17Z" stroke-linejoin="round" stroke-width="3" fill="'+(earned?'#ffda55':'#e0e6e9')+'" stroke="'+(earned?'#e99e1e':'#b6c5cf')+'"/></svg>';
 }).join('');
}
function showResult(folds){
 const par=level.steps.length,count=starCount(folds,par);
 record({best:Math.max(count,records[level.name]?.best||0)});
 $('#resultName').textContent=level.name+' · '+difficulty(level);
 $('#verdict').textContent=['','Hoàn thành!','Gấp rất đẹp!','Hoàn hảo!'][count];
 $('#rating').innerHTML=stars(count);
 $('#rating').setAttribute('aria-label',count+' trên 3 sao');
 $('#stats').textContent=folds+' nếp gấp · Mục tiêu '+par+' nếp';
 const next=nextIndex();
 const need=next<levels.length?required(next)-totalStars():0;
 $('#nextGoal').textContent='★ '+totalStars()+' / '+levels.length*3+(need>0?' · Cần thêm '+need+' sao':next===levels.length?' · Đã qua hết các màn!':'');
 $('#forward').textContent=nextLabel();
 resultTimer=setTimeout(()=>{
  if(won&&!$('dialog[open]'))resultPanel.showModal();
 },reduced.matches?0:460);
}
$('#again').onclick=()=>openLevel(index);
$('#seePaper').onclick=()=>resultPanel.close();
$('#forward').onclick=()=>{resultPanel.close();instruction.click()};
try{
 records=JSON.parse(localStorage.origamiRecords||'{}')||{};
 completed=JSON.parse(localStorage.origamiNames||'null')??JSON.parse(localStorage.origamiWin||'[]').map(i=>oldNames[i]);
 sound=localStorage.origamiSound!=='off';
 hasPlayed=localStorage.origamiStarted==='yes'||completed.length>0;
 learned=hasPlayed||localStorage.origamiLearned==='yes';
}catch{}
const difficulty=l=>l.challenge?'Thử thách '+(l.steps.length-3):l.steps.length<=2?'Dễ':l.steps.length<=(l.outline?3:4)?'Vừa':l.steps.length<=(l.outline?4:5)?'Khó':'Rất khó';
const serial=i=>i>=frameStart?i-frameStart+1:i+1;
const passed=l=>!!records[l.name]?.best||completed.includes(l.name);
const totalStars=()=>levels.reduce((n,l)=>n+(records[l.name]?.best||0),0);
function required(i){
 const l=levels[i];
 if(l.challenge)return 80+16*(l.steps.length-4);
 return (l.outline?[0,16,32,56]:[0,8,20,32])[['Dễ','Vừa','Khó','Rất khó'].indexOf(difficulty(l))];
}
function firstGap(i){
 const start=i>=frameStart?frameStart:0;
 for(let j=start;j<i;j++)if(!passed(levels[j]))return j;
 return -1;
}
function unlocked(i){
 return !!levels[i]&&firstGap(i)<0&&totalStars()>=required(i);
}
function nextIndex(){
 if(index+1<levels.length)return index+1;
 const missing=levels.findIndex(l=>!passed(l));
 return missing<0?levels.length:missing;
}
function nextLabel(){
 const i=nextIndex();
 return unlocked(i)?'Màn tiếp theo →':i===levels.length?'Chọn màn chơi':'Kiếm thêm sao';
}
function refreshTotal(){
 const total=totalStars(),max=levels.length*3;
 for(const el of [$('#total'),$('#menuStars'),$('#homeStars')]){
  el.innerHTML='<span aria-hidden="true">★</span>'+total+'<small> / '+max+'</small>';
  el.setAttribute('aria-label',total+' trên '+max+' sao');
 }
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
let selected=-1,flipped=false,settling=0,turning=null,grid=true;
try{grid=localStorage.origamiGrid!=='off'}catch{}
$('#grid').setAttribute('aria-pressed',grid);
$('#grid').onclick=()=>{
 grid=!grid;
 $('#grid').setAttribute('aria-pressed',grid);
 try{localStorage.origamiGrid=grid?'on':'off'}catch{}
 stopMotion();draw();
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let inputFrame=0,pendingPointer=null,lastMatchTime=-Infinity,lastPreview=null;
function cancelInput(){
 cancelAnimationFrame(inputFrame);inputFrame=0;pendingPointer=null;
 board.classList.remove('dragging');lastPreview=null;
}
function stopMotion(){
 cancelInput();
 cancelAnimationFrame(settling);settling=0;
 turning?.cancel();turning=null;
}
function saveState(flip=false,move=null){historyStack.push({layers,remaining,selected,flipped,flip,move})}
// Store a compact move log so undo and layer order survive a reload.
function saveSession(){
 const moves=historyStack.map(s=>[s.selected,s.move]);
 try{
  if(won)localStorage.removeItem('origamiSession');
  else localStorage.origamiSession=JSON.stringify({name:level.name,moves,selected,hint:remaining.indexOf(guide)});
 }catch{}
}
function restoreSession(session){
 if(!session||session.name!==level.name)return;
 for(const [layer,move] of session.moves){
  selected=layer;
  if(move===null){
   saveState(true);layers=turnOver(layers);flipped=!flipped;
   remaining=remaining.map(turnStep);
  }else{
   const [a,b,step]=move;
   saveState(false,move);
   layers=Fold.fold(layers,a,b,1,selected);
   remaining=step<0?[]:remaining.filter((_,i)=>i!==step);
  }
 }
 selected=session.selected;guide=remaining[session.hint]||null;
}
function soundIcon(){
 $('#sound').innerHTML=icon('M3 9h4l5-5v16l-5-5H3Z '+(sound?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'));
 $('#sound').setAttribute('aria-pressed',sound);
}
function play(notes){
 if(!sound||!window.AudioContext)return;
 audio??=new AudioContext();
 audio.resume();
 notes.forEach((n,i)=>{
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.095;
  o.frequency.value=n;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.08,t+.015);
  g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.34)
 });
}
$('#sound').onclick=()=>{sound=!sound;soundIcon();play([660]);try{localStorage.origamiSound=sound?'on':'off'}catch{}};
soundIcon();
function paper(l,polys,lined=false){
 return polys.map(p=>{
 const points=p.join(' '),base='<polygon points="'+points+'" ';
 return base+'fill="'+(p.back?l.back:l.color)+'" stroke="#69230d" stroke-opacity=".12" stroke-width=".9"/>'+
 (lined&&grid?base+'fill="url(#ruled)" pointer-events="none"/>':'');
 }).join('');
}
function model(l){
 if(l.outline)return '<svg class="model" viewBox="-225 -225 450 450"><polygon points="'+l.outline.join(' ')+'" fill="#ffae91" stroke="#553d6c" stroke-width="9" stroke-linejoin="round" stroke-dasharray="18 10"/></svg>';
 const ps=l.steps.reduce((p,s)=>Fold.fold(p,s.a,s.b),[l.start]);
 const [x,y,X,Y]=Fold.bounds(ps);
 return '<svg class="model" viewBox="'+[x-7,y-7,X-x+14,Y-y+14].join(' ')+'">'+paper(l,ps)+l.face+'</svg>';
}
function openLevel(i,session=null){
 if(!unlocked(i))return;
 document.body.classList.remove('atHome');
 try{localStorage.origamiLast=levels[i].name}catch{}
 clearTimeout(resultTimer);resultPanel.close();
 stopMotion();selected=-1;flipped=false;
 drag=null;index=i;level=levels[i];layers=[level.start];historyStack=[];
 remaining=level.steps.slice();guide=null;advice='';
 goal=level.steps.reduce((p,s)=>Fold.fold(p,s.a,s.b),layers);
 mask=Match.mask(goal,!!level.outline);
 try{restoreSession(session)}catch{openLevel(i);return}
 document.body.classList.toggle('framed',!!level.outline);
 $('#preview').innerHTML=model(level);
 $('#preview').style.setProperty('--wash',level.color+'38');
 $('h1').textContent=level.name;
 $('#number').textContent='Màn '+String(i+1).padStart(2,'0');
 update();
}
function update(){
 stopMotion();
 clearTimeout(resultTimer);
 const folds=historyStack.filter(s=>!s.flip).length;
 if(folds&&!hasPlayed){
  hasPlayed=true;learned=true;
  try{localStorage.origamiStarted='yes'}catch{}
 }
 const score=Match.score(mask,Match.mask(layers,!!level.outline));
 won=historyStack.length>0&&score>=.96;
 if(won){
  play([523,659,784,1047]);celebrate();
  if(!completed.includes(level.name)){completed.push(level.name);try{localStorage.origamiNames=JSON.stringify(completed)}catch{}}
  showResult(folds);
 }
 refreshTotal();saveSession();
 const percent=Math.floor(score*100+1e-6);
 $('#step').textContent=won?'Hoàn thành!':'Khớp '+percent+'%';
 $('#bars').innerHTML='<b style="background:linear-gradient(to right,#8664fb '+percent+'%,#eae7f7 '+percent+'%)"></b>';
 $('#number').textContent=(level.outline?'Khung ':'Màn ')+String(serial(index)).padStart(2,'0')+' · '+difficulty(level);
 $('#par').textContent=folds+' nếp · Mục tiêu '+level.steps.length;
 $('#undo').disabled=!historyStack.length;
 const left=hintCount();
 $('#hint').disabled=won||(!left&&!guide);
 $('#hint span').dataset.count=left+'/2';
 $('#hint strong').textContent=guide?'Ẩn gợi ý':left?'Gợi ý':'Hết lượt';
 $('#hint').setAttribute('aria-label',guide?'Ẩn gợi ý':'Gợi ý, còn '+left+' trên 2 lượt');
 $('#flip').disabled=won;$('#layer').disabled=won;
 $('#flip').setAttribute('aria-pressed',flipped);
 $('#layer').setAttribute('aria-pressed',selected>=0);
 $('#layer strong').textContent=selected<0?'Tất cả lớp':'Lớp '+(layers.length-selected);
 $('#hint').setAttribute('aria-pressed',!!guide);
 instruction.disabled=!won&&!advice;
 instruction.className=won?'done':'';
 instruction.innerHTML=won?(index===levels.length-1?'Chọn màn chơi':'Màn tiếp theo →'):advice||icon('M9 12V4a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v5q0 7-7 7h-2q-3 0-5-3l-5-6q0-4 4-2l3 3')+(guide?guide.hint:'Kéo giấy để gấp giống hình mẫu');
 if(!won&&!advice){
  if(!guide)instruction.textContent='Kéo mép để gấp thẳng, kéo góc để gấp chéo 45°';
  if(selected>=0)instruction.textContent='Kéo viền tím để gấp riêng lớp '+(layers.length-selected);
  else if(flipped)instruction.textContent=guide?'Kéo chấm tím đến vòng tròn đích':'Mặt sau · Kéo mép hoặc góc giấy';
 }
 if(won)instruction.textContent=nextLabel();
 board.setAttribute('aria-label',instruction.textContent);
 draw();
}
function creasePath({a,b}){
 const len=distance(a,b),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
 const dx=700*(b[1]-a[1])/len,dy=700*(a[0]-b[0])/len;
 return 'M'+[x-dx,y-dy]+' L'+[x+dx,y+dy];
}
function creaseLine(step,live){
 const path=creasePath(step);
 return '<clipPath id="deskEdge"><rect x="-242" y="-242" width="484" height="484" rx="24"/></clipPath>'+
 '<g id="'+(live?'liveCrease':'hintCrease')+'" clip-path="url(#deskEdge)" pointer-events="none" stroke-linecap="round" stroke-dasharray="7 6">'+
 '<path d="'+path+'" stroke="white" stroke-width="4" opacity=".9" vector-effect="non-scaling-stroke"/>'+
 '<path d="'+path+'" stroke="'+(live?'#552ac9':'#794a45')+'" stroke-width="2" vector-effect="non-scaling-stroke"/></g>';
}
function guides({a,b},ps,t,live){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),u=dx/len,v=dy/len;
 const pt=(r,k=0)=>[a[0]+dx*r-v*k,a[1]+dy*r+u*k];
 const r=Math.min(14,len*.23),pad=r*1.95/len;
 const path='M'+pt(pad)+' Q'+pt(.5,Math.min(115,len*.36))+' '+pt(1-pad);
 const c=(id,p,r,style)=>'<circle id="'+id+'" cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" '+style+'/>';
 const here=pt((1-Math.cos(Math.PI*t))/2);
 return (live?'':creaseLine({a,b},false))+
 (!t&&len>60?'<path d="'+path+'" marker-end="url(#arrow)" stroke="#513258" stroke-width="3.3" stroke-linecap="round" stroke-dasharray="6 8" fill="none"/>':'')+
 c('target',b,r,'fill="#fff" fill-opacity=".84" stroke="#7652ed" stroke-dasharray="4 3" stroke-width="2.7"')+
 c('halo',here,r*1.58,'fill="#9473ff" opacity=".26"')+
 c('start',here,r,'fill="#7851ef" stroke="white" stroke-width="3.5" style="filter:drop-shadow(0 2px 2px #50227b55)"');
}
function draw(ps=won?goal:layers,curled='',live=null){
 // Keep the desk fixed until the completed model is displayed.
 const [x,y,X,Y]=Fold.bounds(won&&!level.outline?goal:[level.start]);
 const frame=level.outline;
 if(frame&&drag&&performance.now()-lastMatchTime>=120){
  lastMatchTime=performance.now();
  // Use fewer scanlines for the temporary meter. update() scores at full resolution.
  const pct=Math.round(100*Match.score(mask,Match.mask(live?.next||layers,true,96)));
  $('#step').textContent='Khớp '+pct+'%';
  $('#bars b').style.background='linear-gradient(to right,#8664fb '+pct+'%,#eae7f7 '+pct+'%)';
 }
 const scale=Math.min(won?1.5:1.35,400/Math.max(X-x,Y-y));
 const interaction=board.querySelector('#interaction');
 if(drag&&live&&interaction){
  curledPaper(level,live,1,board.querySelector('.paper'));
  if(!drag.line){
   interaction.innerHTML=creaseLine({a:[0,-1],b:[0,1]},true)+
    (guide?guides(guide,layers,0,live):'')+
    '<g id="snapPoint" pointer-events="none"><circle r="8" fill="#fff" stroke="#6742db" stroke-width="2"/><circle r="4" fill="#6742db"/></g>';
   drag.line=interaction.querySelectorAll('#liveCrease path');
   drag.pin=interaction.querySelector('#snapPoint');
  }
  const {a,b}=live;
  const angle=Math.atan2(a[0]-b[0],b[1]-a[1])*180/Math.PI;
  const transform='translate('+((a[0]+b[0])/2)+' '+((a[1]+b[1])/2)+') rotate('+angle+')';
  for(const path of drag.line)path.setAttribute('transform',transform);
  drag.pin.setAttribute('transform',live.pin?'translate('+live.pin.join(' ')+') scale('+drag.inv.a+')':'translate(-1000 -1000)');
  return;
 }
 const paperMarkup=curled||(!won&&selected>=0?layerView(level,ps,selected):paper(level,ps,!won));
 const overlay=won&&!curled?level.face:guide?guides(guide,layers,0,false):'';
 // Preserve the desk, target and drawing transform while dragging.
 if(drag&&interaction){
  drag.line=null;
  board.querySelector('.paper').curl=null;
  board.querySelector('.paper').innerHTML=paperMarkup;
  interaction.innerHTML=overlay;
  return;
 }
 board.innerHTML=
 '<g id="drawing" transform="scale('+scale+') translate('+(-(x+X)/2)+' '+(-(y+Y)/2)+')">'+
 (frame?'<rect x="-242" y="-242" width="484" height="484" rx="24" fill="#e6f1ff" stroke="#b5c7ed" stroke-width="2"/><rect x="-241" y="-241" width="482" height="482" rx="24" fill="url(#desk)"/>':'')+
 '<g class="paper">'+paperMarkup+'</g>'+
 (frame?'<g id="targetFrame" pointer-events="none" stroke-linejoin="round"><polygon points="'+frame.join(' ')+'" fill="#9464ff" fill-opacity=".10" stroke="white" stroke-width="6"/><polygon points="'+frame.join(' ')+'" fill="none" stroke="'+(won?'#188366':'#34254c')+'" stroke-width="3.4" stroke-dasharray="9 5"/></g>':'')+
 '<g id="interaction">'+overlay+'</g></g>';
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const box=board.getBoundingClientRect();
 for(let i=0;i<36;i++){
  const chip=document.createElement('span'),angle=i*Math.PI/18;
  const radius=box.width*(.28+Math.random()*.19);
  chip.style.cssText='position:fixed;pointer-events:none;width:8px;height:13px;border-radius:2px;left:'+ (box.left+box.width/2)+'px;top:'+(box.top+box.height/2)+'px;background:'+['#ff9584','#9273ff','#ffd157','#56caba'][i%4];
  document.body.append(chip);
  const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius-40;
  chip.animate([{transform:'scale(0)'},{transform:'translate('+x+'px,'+y+'px) rotate(250deg)',opacity:1,offset:.55},{transform:'translate('+x*1.12+'px,'+(y+80)+'px) rotate(440deg)',opacity:0}],{duration:900+Math.random()*400,easing:'ease-out'}).onfinish=()=>chip.remove();
 }
}
function point(e,inv){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(inv);
 return [p.x,p.y];
}
// A segment inside another layer is not part of the outside contour.
// Probe both sides just inside the segment, including at shared vertices.
function grabEdge(stack,p,units,touch){
 let best=null;
 const band=Math.min(14,(touch?12:7)*units);
 const cornerRange=Math.min(19,(touch?16:11)*units);
 for(const poly of stack)for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length];
  const len=Math.hypot(u-x,v-y);
  if(len<.001)continue;
  const dx=(u-x)/len,dy=(v-y)/len;
  const t=Math.max(0,Math.min(len,(p[0]-x)*dx+(p[1]-y)*dy));
  const q=[x+t*dx,y+t*dy];
  const corner=t<len/2?[x,y]:[u,v];
  const near=distance(corner,p)<=cornerRange;
  if(!near&&distance(q,p)>band)continue;
  const a=near?corner:q;
  const rank=distance(a,p)-(near?cornerRange:0);
  if(best&&rank>=best.rank)continue;
  const k=Math.min(len*.2,.05);
  const h=near?(t<len/2?k:len-k):Math.max(k,Math.min(len-k,t));
  const covered=side=>Match.contains(stack,[x+h*dx-side*dy*.001,y+h*dy+side*dx*.001]);
  if(covered(1)&&covered(-1))continue;
  // A layer endpoint on a continuous straight border is not a corner.
  const sign=t<len/2?-1:1;
  const beyond=side=>Match.contains(stack,[a[0]+sign*k*dx-side*dy*.001,a[1]+sign*k*dy+side*dx*.001]);
  const cornerGrab=near&&beyond(1)===beyond(-1);
  best={a:cornerGrab?corner:q,rank,normal:cornerGrab?null:[-dy,dx]};
 }
 return best;
}
board.onpointerdown=e=>{
 if(drag||won||e.button!==0)return;
 const inv=$('#drawing').getScreenCTM().inverse(),p=point(e,inv);
 const stack=selected<0?layers:[layers[selected]];
 const touch=e.pointerType==='touch';
 const edge=grabEdge(stack,p,inv.a,touch);
 if(!edge)return;
 if(settling||turning){stopMotion();draw()}
 const exact=selected<0&&remaining.find(s=>distance(p,s.a)<3*inv.a&&grabEdge(stack,s.a,.001,false));
 const a=guide&&distance(p,guide.a)<16*inv.a?guide.a:exact?exact.a:edge.a;
 board.setPointerCapture(e.pointerId);
 const previewLayers=selected<0?visibleFaces(layers):layers;
 drag={id:e.pointerId,inv,a,p,previewLayers,vertices:previewLayers.flat(),touch,normal:edge.normal,threshold:(touch?6:8)*inv.a};
 lastMatchTime=performance.now()-60;lastPreview=null;board.classList.add('dragging');
};
// Compare all targets in paper coordinates. A small release margin keeps
// a captured point steady without blocking a closer target.
function magnet(b){
 const {a,inv,touch,vertices,lock}=drag;
 const [ux,uy]=drag.unit;
 const onRay=pos=>Math.abs((pos[0]-a[0])*uy-(pos[1]-a[1])*ux)<.00001
  &&(pos[0]-a[0])*ux+(pos[1]-a[1])*uy>0;
 let best=null;
 function offer(pos,radius,step=null,maxRelease=Infinity){
  if(distance(a,pos)<4)return;
  if(!onRay(pos))return;
  const d=distance(b,pos),held=lock&&distance(lock,pos)<.001;
  if(d>Math.min(maxRelease,radius+(held?4*inv.a:0)))return;
  const rank=d-(held?3*inv.a:0);
  if(!best||rank<best.rank-1e-6)best={pos,rank,step};
 }
 for(const s of selected<0?remaining:[]){
  const pos=Fold.reflect(a,s.a,s.b);
  if(!onRay(pos))continue;
  if(distance(s.a,a)>=distance(s.a,pos))continue;
  const limit=Math.min(s===guide?34:21,distance(s.a,s.b)*.42);
  if(distance(Fold.reflect(s.a,a,b),s.b)>=limit)continue;
  if(s===guide&&distance(pos,b)<14*inv.a)return {pos,step:s};
  offer(pos,limit,s);
 }
 for(const v of vertices)offer(v,(touch?16:12)*inv.a);
 if(grid){
  const node=b.map(x=>Math.round(x/25)*25);
  if(Match.contains(layers,node))offer(node,Math.min(10,(touch?12:9)*inv.a),null,11.5);
 }
 return best;
}
// Corner movement is projected onto eight signed rays (four crease angles).
// Keep the current ray through small hand movements near a sector boundary.
function constrain(a,b,normal){
 const dx=b[0]-a[0],dy=b[1]-a[1];
 let ux,uy;
 if(normal){
  const nx=Math.abs(normal[0]),ny=Math.abs(normal[1]);
  drag.axis??=Math.abs(nx-ny)<.05?(Math.abs(dx)>=Math.abs(dy)?0:1):(nx>ny?0:1);
  ux=drag.axis===0?Math.sign(dx):0;
  uy=drag.axis===1?Math.sign(dy):0;
  if(Math.abs(dx*ux+dy*uy)<drag.threshold)return false;
 }else{
  const angle=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4;
  ux=Math.round(Math.cos(angle));uy=Math.round(Math.sin(angle));
  if(drag.unit){
   const [x,y]=drag.unit;
   if(dx*x+dy*y>Math.hypot(dx,dy)*Math.hypot(x,y)*.866)[ux,uy]=drag.unit;
  }
 }
 const len2=ux*ux+uy*uy;
 const reach=Math.max(...drag.vertices.map(([x,y])=>((x-a[0])*ux+(y-a[1])*uy)/len2));
 // Leave part of the stack anchored even if the pointer goes past the desk.
 const travel=Math.min((dx*ux+dy*uy)/len2,reach*1.25,
  ux?200-ux*a[0]:Infinity,uy?200-uy*a[1]:Infinity);
 if(travel<4)return false;
 drag.unit=[ux,uy];
 b[0]=a[0]+travel*ux;b[1]=a[1]+travel*uy;
 return true;
}
function preview(e,release=false){
 const {a,inv,p,threshold,normal}=drag,b=point(e,inv);
 if(distance(p,b)<threshold||distance(a,b)<6){
  drag.lock=null;drag.last=null;drag.unit=null;return null;
 }
 if(!constrain(a,b,normal)){drag.last=null;return null}
 if(!release&&drag.last&&distance(b,drag.last.b)<.15*inv.a)return drag.last.fold;
 const hit=magnet(b),tracking=drag.touch&&!release;
 const snap=tracking?null:hit?.step,end=hit&&!tracking?hit.pos.slice():b.slice();
 if(normal){
  const axis=drag.axis;
  end[1-axis]=a[1-axis];
  if(grid&&!hit){
   const mid=(a[axis]+end[axis])/2;
   const correction=Math.round(mid/25)*25-mid;
   if(Math.abs(correction)<Math.min(7,7*inv.a))end[axis]+=2*correction;
  }
 }
 // Show the alignment point while keeping the flap under the finger.
 const pin=hit?.pos||(tracking&&distance(end,b)>.01?end.slice():null);
 if(tracking){end[0]=b[0];end[1]=b[1]}
 if(distance(a,end)<6)return null;
 drag.lock=hit?.pos;
 const source=release?layers:drag.previewLayers;
 const next=snap?Fold.fold(source,snap.a,snap.b):Fold.fold(source,a,end,1,selected);
 if(!next.some(p=>p.moving)||next.every(p=>p.moving))return null;
 if(next.some(p=>p.some(([x,y])=>Math.max(Math.abs(x),Math.abs(y))>240)))return null;
 const fold={next,snap,a:snap?.a||a,b:snap?.b||end,pin};
 drag.last={b,fold};
 return fold;
}
function renderPointer(){
 inputFrame=0;
 const e=pendingPointer;pendingPointer=null;
 if(!e)return;
 if(!drag&&e.pointerType==='mouse'){
  const inv=$('#drawing').getScreenCTM().inverse();
  board.style.cursor=!won&&grabEdge(selected<0?layers:[layers[selected]],point(e,inv),inv.a,false)?'grab':'default';
  return;
 }
 if(drag?.id!==e.pointerId)return;
 const fold=preview(e);
 if(fold===lastPreview)return;
 lastPreview=fold;
 if(fold)draw(layers,'',fold);else draw();
}
board.onpointermove=e=>{
 if(drag?drag.id!==e.pointerId:e.pointerType!=='mouse')return;
 pendingPointer={clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId,pointerType:e.pointerType};
 if(!inputFrame)inputFrame=requestAnimationFrame(renderPointer);
};
board.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 cancelInput();
 const previewLayers=drag.previewLayers;
 const result=preview(e,true);drag=null;
 if(!result){update();return}
 const {next,snap}=result;
 if(next.length>256){advice='Quá nhiều lớp giấy · Hoàn tác';guide=null;update();return}
 const oldView=$('#drawing').getAttribute('transform');
 const animation=previewLayers===layers?result:{...result,next:Fold.fold(previewLayers,result.a,result.b)};
 saveState(false,[result.a,result.b,remaining.indexOf(snap)]);selected=-1;
 layers=next;remaining=snap?remaining.filter(s=>s!==snap):[];
 guide=null;advice='';paperSound();update();
 if(!reduced.matches){
  const drawing=$('#drawing'),endView=drawing.getAttribute('transform');
  drawing.setAttribute('transform',oldView);
  const host=drawing.querySelector('.paper');
  host.style.filter='none';
  drawing.querySelector('#interaction').replaceChildren();
  const start=performance.now();
  function settle(now){
   const t=Math.min(1,(now-start)/215);
   if(t>=1){
    settling=0;draw();
    const g=$('#drawing');
    if(oldView!==endView){
     const css=v=>v.replace(/translate\(([^ ]+) ([^)]+)\)/,'translate($1px,$2px)');
     g.animate([{transform:css(oldView)},{transform:css(endView)}],{duration:180,easing:'ease-out'});
    }
    return;
   }
   curledPaper(level,animation,(1-t)**2,host);
   settling=requestAnimationFrame(settle);
  }
  settle(start);
 }
};
board.onpointercancel=e=>{if(drag?.id===e.pointerId){cancelInput();drag=null;update()}};
function hint(){
 if(drag||won||(!guide&&!hintCount()))return;
 selected=-1;
 if(guide||advice){guide=null;advice=''}
 else{
  guide=remaining.find(s=>Match.contains(layers,s.a));
  if(!guide)advice='Hoàn tác để trở về nếp có gợi ý ↶';
  else record({used:3-hintCount()});
  play([784]);
 }
 update();
}
$('#hint').onclick=hint;
function undo(){
 if(!historyStack.length||drag)return;
 ({layers,remaining,selected,flipped}=historyStack.pop());guide=null;advice='';update();play([392]);
}
$('#undo').onclick=undo;
$('#reset').onclick=()=>openLevel(index);
$('#flip').onclick=()=>{
 if(drag||won)return;
 stopMotion();guide=null;advice='';draw();
 const previous=$('#drawing');
 saveState(true);
 layers=turnOver(layers);flipped=!flipped;
 if(selected>=0)selected=layers.length-1-selected;
 remaining=remaining.map(turnStep);
 paperSound(true);update();
 if(reduced.matches||won)return;
 const current=$('#drawing');
 previous.removeAttribute('id');
 previous.querySelectorAll(':scope > :not(.paper)').forEach(el=>el.remove());
 board.append(previous);
 const half='perspective(750px) rotateY(90deg) scale(1.07)';
 const out=previous.querySelector('.paper'),into=current.querySelector('.paper');
 for(const el of [out,into]){el.style.transformBox='fill-box';el.style.transformOrigin='center'}
 out.animate([{transform:'rotateY(0deg)'},{transform:half,filter:'brightness(.6)'}],{duration:210,easing:'ease-in',fill:'forwards'}).onfinish=()=>previous.remove();
 turning=into.animate([{transform:half.replace('90deg','-90deg'),filter:'brightness(.65)'},{transform:'rotateY(0deg)'}],{delay:210,duration:210,easing:'ease-out',fill:'backwards'});
 turning.onfinish=()=>{turning=null};
};
const picker=$('#picker');
$('#dismiss').onclick=()=>picker.close();
$('#layer').onclick=()=>{
 if(drag||won)return;
 stopMotion();draw();
 const [x,y,X,Y]=Fold.bounds(layers);
 const box=[x-8,y-8,X-x+16,Y-y+16].join(' ');
 const items=[-1,...layers.map((_,i)=>layers.length-i-1)];
 $('#choices').innerHTML=items.map(i=>{
  const img=i<0?paper(level,layers):paper(level,[layers[i]])+'<polygon points="'+layers[i].join(' ')+'" stroke="#7250d8" stroke-width="4" fill="none"/>';
  const label=i<0?'Tất cả lớp':'Lớp '+(layers.length-i)+(i===layers.length-1?' · Trên':i===0?' · Dưới':'');
  return '<button data-layer="'+i+'" aria-pressed="'+(selected===i)+'"><svg viewBox="'+box+'">'+img+'</svg>'+label+'</button>';
 }).join('');
 picker.showModal();$('#choices [aria-pressed=true]').scrollIntoView({block:'nearest'});
};
$('#choices').onclick=e=>{
 const button=e.target.closest('button');
 if(!button)return;
 selected=Number(button.dataset.layer);guide=null;advice='';picker.close();update();
};
const modal=$('dialog');
function showMode(frames){
 document.querySelectorAll('#modes button').forEach((b,i)=>b.setAttribute('aria-pressed',!!i===frames));
 $('#list').innerHTML=levels.map((l,i)=>{
  if(!!l.outline!==frames)return '';
  const cost=required(i),gap=firstGap(i),locked=gap>=0||totalStars()<cost;
  const title=!i||i===frameStart||difficulty(l)!==difficulty(levels[i-1])?'<h3>'+difficulty(l)+(cost?'<small>★ '+cost+' sao</small>':'')+'</h3>':'';
  const best=records[l.name]?.best;
  const award=best?'<b class="best" aria-label="'+best+' sao">'+stars(best)+'</b>':completed.includes(l.name)?'<b>✓</b>':'';
  const reason=gap>=0?'Qua màn '+serial(i-1):'Thiếu '+(cost-totalStars())+' sao';
  const lock=locked?'<small>'+icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3')+reason+'</small>':'';
  return title+'<button data-index="'+i+'" '+(locked?'disabled ':'')+'class="'+(i===index?'current':'')+'">'+model(l)+serial(i)+'. '+l.name+award+lock+'</button>';
 }).join('');
 document.querySelectorAll('#list button').forEach(b=>b.onclick=()=>{
  modal.close();
  const i=Number(b.dataset.index);
  if(i===index&&!won)resumeGame();else{openLevel(i);if(!learned)beginLesson(true)}
 });
 $('#list').scrollTop=0;
 $('#list .current')?.scrollIntoView({block:'nearest'});
}
document.querySelectorAll('#modes button').forEach((b,i)=>b.onclick=()=>showMode(!!i));
$('#menu').onclick=()=>{
 modal.showModal();showMode(!!level.outline);
};
$('#close').onclick=()=>modal.close();
instruction.onclick=()=>{
 if(advice){undo();hint();return}
 if(!won)return;
 if(unlocked(nextIndex()))openLevel(nextIndex());
 else $('#menu').click();
};
function showHome(){
 clearTimeout(resultTimer);stopMotion();drag=null;
 if(won)openLevel(unlocked(nextIndex())?nextIndex():index);
 document.body.classList.add('atHome');
 $('#resumeLabel').textContent=hasPlayed?'Chơi tiếp':'Bắt đầu chơi';
 $('#resumeName').textContent=learned?(level.outline?'Khung ':'Màn ')+String(serial(index)).padStart(2,'0')+' · '+level.name:'Tập gấp giấy trong 2 bước';
 refreshTotal();
}
function resumeGame(){
 if(!learned){beginLesson(true);return}
 document.body.classList.remove('atHome');
 draw();
}
$('#goHome').onclick=showHome;
$('#resume').onclick=resumeGame;
$('#chooseLevel').insertAdjacentHTML('afterbegin',$('#menu svg').outerHTML);
$('#chooseLevel').onclick=()=>$('#menu').click();
$('#settings').insertAdjacentHTML('afterbegin',icon('M3 6h5m4 0h9M3 18h9m4 0h5M3 12h11m4 0h3M8 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0'));
function syncSettings(){
 $('#homeMusic').setAttribute('aria-checked',$('#music').getAttribute('aria-pressed'));
 $('#homeSound').setAttribute('aria-checked',sound);
}
$('#settings').onclick=()=>{syncSettings();$('#audioSettings').showModal()};
$('#homeMusic').onclick=()=>{$('#music').click();syncSettings()};
$('#homeSound').onclick=()=>{$('#sound').click();syncSettings()};
$('#closeSettings').onclick=()=>$('#audioSettings').close();
let resumeIndex=frameStart,saved=null;
try{
 saved=JSON.parse(localStorage.origamiSession||'null');
 const last=levels.findIndex(l=>l.name===localStorage.origamiLast);
 if(unlocked(last))resumeIndex=last;
 if(saved?.name!==levels[resumeIndex].name&&passed(levels[resumeIndex])&&unlocked(resumeIndex+1))resumeIndex++;
}catch{}
openLevel(resumeIndex,saved);
showHome();
