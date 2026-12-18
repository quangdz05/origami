'use strict';
// The sheet wraps around a half cylinder. Both halves already lie on
// the same side of the crease in the flat solution. Map their distances
// back to the cylinder's projected arc, keeping the grabbed tip fixed.
function curledPaper(l,fold,amount,host=null){
 const {next,a,b}=fold;
 const len=distance(a,b),nx=(a[0]-b[0])/len,ny=(a[1]-b[1])/len;
 const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
 const radius=Math.min(len*.23,24)*amount,h=radius*Math.PI/2;
 const depth=([x,y])=>(mx-x)*nx+(my-y)*ny;
 function wrap(poly){
  const path=[];
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],u=depth(p),v=depth(q);
   const ts=[0];
   for(let j=0;j<=10;j++){
    const t=(j*h/10-u)/(v-u);
    if(t>0&&t<1)ts.push(t);
   }
   for(const t of ts.sort((x,y)=>x-y)){
    const d=u+(v-u)*t,offset=d>=h?0:d-h+radius*Math.cos(d/radius);
    path.push([p[0]+(q[0]-p[0])*t+nx*offset,p[1]+(q[1]-p[1])*t+ny*offset]);
   }
  }
  return Object.assign(path,{back:poly.back});
 }
 const at=d=>'x1="'+(mx-nx*d)+'" y1="'+(my-ny*d)+'"';
 const from=h-radius;
 const shine='<linearGradient id="bend" gradientUnits="userSpaceOnUse" '+at(from)+' x2="'+(mx-nx*(h+radius*.9))+'" y2="'+(my-ny*(h+radius*.9))+'">'+
 '<stop stop-color="#472733" stop-opacity=".16"/><stop offset="1" stop-color="#472733" stop-opacity="0"/></linearGradient>';
 // Reuse SVG paint layers until a crease changes the layer topology.
 const signature=host&&[grid,...next.map(p=>p.untouched?'u':p.moving?'m':'f').map((s,i)=>s+Number(!!next[i].back))].join('');
 const cached=host?.curl;
 if(cached&&cached.signature===signature){
  const gradient=cached.gradient;
  gradient.setAttribute('x1',mx-nx*from);
  gradient.setAttribute('y1',my-ny*from);
  gradient.setAttribute('x2',mx-nx*(h+radius*.9));
  gradient.setAttribute('y2',my-ny*(h+radius*.9));
  let i=0;
  for(const moving of [false,true])for(const p of next){
   if(!!p.moving!==moving)continue;
   if(p.untouched){i++;continue}
   const points=wrap(p).join(' ');
   for(let j=0;j<(grid?3:2);j++)cached.polys[i++].setAttribute('points',points);
  }
  return;
 }
 const back=[],front=[];
 for(const p of next){
  if(p.untouched){back.push('<g opacity=".36">'+paper(l,[p])+'</g>');continue}
  const shape=wrap(p);
  const svg=paper(l,[shape],true)+'<polygon points="'+shape.join(' ')+'" fill="url(#bend)"/>';
  (p.moving?front:back).push(svg);
 }
 const markup='<defs>'+shine+'</defs>'+back.join('')+'<g>'+front.join('')+'</g>';
 if(!host)return markup;
 host.innerHTML=markup;
 host.curl={signature,gradient:host.querySelector('#bend'),polys:host.querySelectorAll('polygon')};
}
function turnOver(stack){
 return stack.slice().reverse().map(poly=>Object.assign(poly.map(([x,y])=>[-x,y]),{back:!poly.back}));
}
function turnStep(s){
 return {...s,a:[-s.a[0],s.a[1]],b:[-s.b[0],s.b[1]]};
}
function layerView(l,ps,selected){
 return ps.map((p,i)=>i===selected?'':'<polygon points="'+p.join(' ')+'" fill="#9991ba" opacity=".23"/>').join('')+
 paper(l,[ps[selected]],true)+'<polygon points="'+ps[selected].join(' ')+'" stroke="#7148d9" stroke-width="2" fill="none"/>';
}
