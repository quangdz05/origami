'use strict';
const tutorial=$('#tutorial'),practice=$('#practice');
const lessons=[
 {title:'Gấp thẳng từ mép giấy',a:[-200,0],b:[200,0],text:'Kéo chấm tím ở mép trái sang vòng tròn bên phải rồi thả tay. Kéo giữa giấy sẽ không tạo nếp.'},
 {title:'Gấp chéo từ góc giấy',a:[200,-200],b:[-200,200],text:'Kéo góc trên bên phải xuống góc dưới bên trái. Đường nét đứt tự căn chéo 45°.'}
];
let lesson=0,launchGame=false,practiceDrag=null,done=false;
function drawPractice(progress=0){
 const {a,b}=lessons[lesson];
 const tip=a.map((v,i)=>v+(b[i]-v)*progress);
 const sheet=progress?Fold.fold([frameBox],a,tip):[frameBox];
 const line=lesson?'M-220 -220L220 220':'M0 -230V230';
 const arrow=lesson?'M169 -169L-164 164m0-27v27h27':'M-165 0H160m-19-19 19 19-19 19';
 practice.innerHTML='<rect x="-241" y="-241" width="482" height="482" rx="26" fill="#e9f2ff"/>'+
  '<g class="paper">'+paper({color:'#ff987b',back:'#fff5de'},sheet)+'</g>'+
  (done?'':'<path d="'+line+'" stroke="#56427b" stroke-width="3" stroke-dasharray="8 7"/>'+
  (progress?'':'<path d="'+arrow+'" stroke="#48376b" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')+
  '<circle cx="'+b[0]+'" cy="'+b[1]+'" r="24" fill="white" stroke="#6743dc" stroke-width="4" stroke-dasharray="6 5"/>'+
  '<circle cx="'+tip[0]+'" cy="'+tip[1]+'" r="20" fill="#7349ed" stroke="white" stroke-width="5"/>');
}
function loadLesson(i){
 lesson=i;done=false;practiceDrag=null;
 $('#lessonStep').textContent='Gấp thử · '+(i+1)+' / 2';
 $('#lessonTitle').textContent=lessons[i].title;
 $('#lessonText').textContent=lessons[i].text;
 $('#lessonNext').hidden=true;$('#skipLesson').hidden=false;
 drawPractice();
}
function beginLesson(start){
 launchGame=start;loadLesson(0);tutorial.showModal();
}
function finishLesson(){
 practiceDrag=null;tutorial.close();
 if(launchGame){
  learned=true;try{localStorage.origamiLearned='yes'}catch{}
  resumeGame();
 }
}
$('#learn').onclick=()=>beginLesson(false);
$('#skipLesson').onclick=finishLesson;
tutorial.oncancel=e=>{e.preventDefault();finishLesson()};
$('#lessonNext').onclick=()=>lesson?finishLesson():loadLesson(1);
practice.onpointerdown=e=>{
 if(done||practiceDrag||e.button!==0)return;
 const inv=practice.getScreenCTM().inverse(),p=point(e,inv);
 if(distance(p,lessons[lesson].a)>Math.min(68,32*inv.a)){
  $('#lessonText').textContent='Bắt đầu ở chấm tím, sau đó kéo đến vòng tròn trắng.';
  return;
 }
 practiceDrag={inv,id:e.pointerId};
 practice.setPointerCapture(e.pointerId);
};
function practiceProgress(e){
 const {a,b}=lessons[lesson],p=point(e,practiceDrag.inv);
 const dx=b[0]-a[0],dy=b[1]-a[1];
 const fraction=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy);
 return Math.min(1,Math.max(0,fraction));
}
practice.onpointermove=e=>{
 if(practiceDrag?.id===e.pointerId)drawPractice(practiceProgress(e));
};
practice.onpointerup=e=>{
 if(practiceDrag?.id!==e.pointerId)return;
 done=practiceProgress(e)>=.86;
 practiceDrag=null;
 if(!done){
  $('#lessonText').textContent='Kéo xa thêm một chút đến vòng tròn trắng rồi thả tay nhé.';
  drawPractice();return;
 }
 paperSound();drawPractice(1);
 $('#lessonTitle').textContent=lesson?'Bạn đã sẵn sàng!':'Nếp gấp đầu tiên!';
 $('#lessonText').textContent=lesson?'Gấp giấy vừa khung nét đứt hoặc giống hình mẫu. Mỗi màn có 2 lượt gợi ý.':'Mép giấy chỉ gấp ngang hoặc dọc. Giờ hãy thử gấp chéo từ góc.';
 $('#skipLesson').hidden=true;
 $('#lessonNext').hidden=false;
 $('#lessonNext').textContent=lesson?(launchGame?'Vào chơi →':'Về màn hình chính'):'Thử gấp chéo →';
};
practice.onpointercancel=()=>{practiceDrag=null;drawPractice()};
