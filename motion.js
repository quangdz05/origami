'use strict';
// Identical footprints expose only the top face and, after reflection,
// the bottom face. Keep both in stack order, leaving game state intact.
function visibleFaces(stack){
 if(stack.length<3)return stack;
 const faces=new Map(),keep=new Set();
 stack.forEach((poly,i)=>{
  const key=poly.map(([x,y])=>Math.round(x*1e6)+','+Math.round(y*1e6)).sort().join('|');
  if(!faces.has(key))keep.add(i);
  faces.set(key,i);
 });
 for(const i of faces.values())keep.add(i);
 const unique=stack.filter((_,i)=>keep.has(i));
 if(unique.length<6)return unique;
 // A convex face enclosing all vertices also covers the entire polygon.
 // Test against a few outer faces on either side to bound work on touch-down.
 const bounds=unique.map(p=>Fold.bounds([p]));
 function hidden(i,step){
  const [x,y,X,Y]=bounds[i];
  for(let j=step>0?unique.length-1:0;j!==i&&Math.abs(j-(step>0?unique.length-1:0))<8;j-=step){
   const [a,b,A,B]=bounds[j];
   if(a<=x&&b<=y&&A>=X&&B>=Y&&unique[i].every(pt=>Match.contains([unique[j]],pt)))return true;
  }
  return false;
 }
 return unique.filter((_,i)=>!hidden(i,1)||!hidden(i,-1));
}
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
   const shift=u>=h?0:u-h+radius*Math.cos(u/radius);
   path.push([p[0]+nx*shift,p[1]+ny*shift]);
   if(u===v||Math.min(u,v)>=h)continue;
   const count=radius>10?6:4;
   for(let j=0;j<=count;j++){
    const d=(v>u?j:count-j)*h/count,t=(d-u)/(v-u);
    if(t<=0||t>=1)continue;
    const offset=d-h+radius*Math.cos(d/radius);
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
