// Original, unbranded concept geometry; actual 3D vertices, projected into Canvas2D.
// This is an illustrative geometric prototype, not a scan of a rental car.
const TAU=Math.PI*2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]); const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const rgb=(hex)=>hex.match(/\w\w/g).map(x=>parseInt(x,16));
const palette={coupe:'8297a2',saloon:'6c7569',suv:'b3a28b'};
export function makeCar(type='coupe',door=0,paint){
 const f=[], color=paint||palette[type]||palette.coupe, tall=type==='suv'?1.34:type==='saloon'?1.12:1, length=type==='saloon'?1.07:type==='suv'?1.04:1;
 const add=(p,c='paint',kind='metal',group='body')=>f.push({p:p.map(([x,y,z])=>[x*length,y*(y>.4?tall:1),z]),c:c==='paint'?color:c,kind,group});
 const quad=(a,b,c,d,col,kind)=>add([a,b,c,d],col,kind);
 // longitudinal stations: x, shoulder, bonnet center, half width, sill width
 const stations=[[-2.43,.68,.69,.79,.78],[-2.31,.84,.91,.94,.87],[-1.95,.99,1.05,1.01,.92],[-1.54,1.02,1.04,1.05,.94],[-1.05,.98,1.01,1.00,.92],[-.65,.91,.98,.95,.89],[.05,.91,.99,.96,.89],[.67,.95,1.02,1.0,.90],[1.35,.96,1.0,1.05,.94],[1.85,.89,.92,1.03,.92],[2.25,.78,.79,.96,.86],[2.43,.64,.65,.83,.76]];
 function profile(s){let [x,y,t,w,b]=s;return [[x,.33,-b],[x,.53,-w],[x,y,-w],[x,t,-w*.76],[x,t+.025,0],[x,t,w*.76],[x,y,w],[x,.53,w],[x,.33,b]]}
 // interpolate stations to avoid a polygonal body silhouette
 const ss=[];for(let i=0;i<stations.length-1;i++){let p=stations[Math.max(0,i-1)],a=stations[i],b=stations[i+1],q=stations[Math.min(stations.length-1,i+2)];for(let j=0;j<4;j++){let t=j/4;ss.push(a.map((v,k)=> k===0?mix(v,b[k],t):.5*((2*v)+(-p[k]+b[k])*t+(2*p[k]-5*v+4*b[k]-q[k])*t*t+(-p[k]+3*v-3*b[k]+q[k])*t*t*t)));}}ss.push(stations.at(-1));
 for(let i=0;i<ss.length-1;i++){let a=profile(ss[i]),b=profile(ss[i+1]),x=(ss[i][0]+ss[i+1][0])/2;for(let k=0;k<8;k++){if((k===0||k===1||k===6||k===7)&&Math.min(Math.abs(x-1.47),Math.abs(x+1.48))<.43){ // sculpt wheel-arch bottom around the tire
  const arch=(v)=>{let d=Math.min(Math.abs(v[0]-1.47),Math.abs(v[0]+1.48));return [v[0],Math.max(v[1],.43+Math.sqrt(Math.max(0,.445**2-d*d))),v[2]]};
  quad(arch(a[k]),arch(b[k]),arch(b[k+1]),arch(a[k+1]),'paint');
 }else if(door>0.001 && x>-.73&&x<.65&&(k===6||k===7)) {quad(a[k],b[k],b[k+1],a[k+1],'101517','matte')}
 else quad(a[k],b[k],b[k+1],a[k+1],k===0||k===7?'paint':'paint');}}
 for(let i of [0,ss.length-1]){let p=profile(ss[i]);add(p,'paint');}
 // Cabin shell: carefully tapered side glass and separate roof.
 const roof=type==='suv'?[[ -1.75,1.02,.83],[-1.45,1.39,.76],[.45,1.41,.76],[1.12,1.03,.87]]:type==='saloon'?[[-1.65,1.0,.84],[-.93,1.53,.70],[.51,1.55,.70],[1.27,1.01,.86]]:[[-1.65,1.02,.79],[-.76,1.43,.62],[.25,1.48,.63],[1.16,1.02,.85]];
 const P=(i,s)=>[roof[i][0],roof[i][1],roof[i][2]*s];
 quad(P(0,-1),P(0,1),P(1,1),P(1,-1),'18252d','glass');
 quad(P(1,-1),P(1,1),P(2,1),P(2,-1),'paint');
 quad(P(2,-1),P(2,1),P(3,1),P(3,-1),'192830','glass');
 for(const s of [-1,1]){quad(P(0,s),P(1,s),P(2,s),P(3,s),'1a2931','glass');for(let i=0;i<3;i++){let a=P(i,s),b=P(i+1,s);quad(a,b,[b[0],b[1]-.035,b[2]+s*.012],[a[0],a[1]-.035,a[2]+s*.012],'9ba6a8','matte')};let a=P(1,s),b=P(2,s);let x=mix(a[0],b[0],.46),y=mix(a[1],b[1],.46),z=mix(a[2],b[2],.46);quad([x-.045,y,z+s*.015],[x+.045,y,z+s*.015],[x+.10,1.0,s*.86],[x+.01,1.0,s*.86],'101619','matte');}
 // visible seat backs and center console (inside opening)
 for(const s of [-1,1]){quad([-.62,.52,s*.15],[-.62,.52,s*.67],[-.8,1.08,s*.62],[-.8,1.08,s*.18],'856e58','matte');quad([-.62,.55,s*.15],[.28,.55,s*.15],[.28,.55,s*.67],[-.62,.55,s*.67],'a28b70','matte');}
 // Driver door, separate rotating panel about forward hinge. Angle is physically around vertical axis.
 const hinge=[.67,0,.98]; const transform=p=>{let dx=p[0]-hinge[0],dz=p[2]-hinge[2],a=-door;return [hinge[0]+dx*Math.cos(a)-dz*Math.sin(a),p[1],hinge[2]+dx*Math.sin(a)+dz*Math.cos(a)]};
 const D=[[-.78,.42,.90],[.66,.42,.91],[.67,.94,1.012],[-.78,.91,.986]];add(D.map(transform),'paint','metal','door');
 add([[-.65,.83,.997],[-.34,.83,.997],[-.34,.86,1.0],[-.65,.86,1.0]].map(transform),'c8c9c4','matte','door');
 for(let s of [-1,1]){ // vents, sills, mirrors
 quad([.88,.52,s*1.012],[1.04,.52,s*1.025],[1.14,.72,s*1.04],[.92,.70,s*1.02],'20292c','matte');
 quad([-.97,.34,s*.91],[.99,.34,s*.92],[.99,.41,s*.96],[-.97,.41,s*.95],'1b2022','matte');
 quad([.83,1.01,s*.79],[.99,1.01,s*.79],[.95,1.05,s*1.18],[.75,1.05,s*1.18],'paint');
 // Front lighting strip / rear lighting strip: distinct side geometry.
 quad([2.35,.76,s*.53],[2.25,.83,s*.86],[1.96,.89,s*1.015],[2.07,.82,s*1.025],'d6f1ff','light');
 quad([-2.36,.79,s*.44],[-2.26,.85,s*.86],[-2.02,.87,s*1.01],[-2.07,.82,s*1.015],'ec3e32','light');
 }
 quad([2.445,.37,-.69],[2.445,.37,.69],[2.445,.61,.72],[2.445,.61,-.72],'101719','matte');
 for(let z=-.64;z<.65;z+=.12)quad([2.45,.39,z],[2.45,.39,z+.015],[2.45,.59,z+.015],[2.45,.59,z],'5d6668','matte');
 quad([2.455,.32,-.79],[2.455,.32,.79],[2.455,.37,.83],[2.455,.37,-.83],'151d20','matte');
 // Wheel rubber, brake rotors and 10 polished spokes, genuine cylinders oriented along z.
 for(let x of [-1.48,1.47])for(let s of [-1,1]){let z=s*.92,r=.42,cy=.43,n=40;const ring=(rr,zz,a)=>[x+rr*Math.cos(a),cy+rr*Math.sin(a),zz];for(let i=0;i<n;i++){let a=i*TAU/n,b=(i+1)*TAU/n;quad(ring(r,z-s*.16,a),ring(r,z-s*.16,b),ring(r,z+s*.15,b),ring(r,z+s*.15,a),'171b1d','rubber');quad(ring(r,z+s*.15,a),ring(r,z+s*.15,b),ring(.31,z+s*.18,b),ring(.31,z+s*.18,a),'292f31','rubber');quad(ring(.31,z+s*.18,a),ring(.31,z+s*.18,b),ring(.286,z+s*.185,b),ring(.286,z+s*.185,a),'a9b0b0','metal');add([[x,cy,z+s*.17],ring(.28,z+s*.17,a),ring(.28,z+s*.17,b)],'242a2d','matte');}for(let i=0;i<10;i++){let a=i*TAU/10;quad(ring(.07,z+s*.19,a-.18),ring(.285,z+s*.19,a-.055),ring(.285,z+s*.19,a+.055),ring(.07,z+s*.19,a+.18),'a1a7a9','metal');}for(let i=0;i<12;i++){let a=i*TAU/12,b=(i+1)*TAU/12;add([[x,cy,z+s*.21],ring(.07,z+s*.21,a),ring(.07,z+s*.21,b)],'707c80');}}
 return f;
}
const cache=new Map();
function mesh(type,door,paint){let q=Math.round(door*40)/40,key=[type,q,paint].join(':');if(!cache.has(key)){if(cache.size>80)cache.delete(cache.keys().next().value);cache.set(key,makeCar(type,q,paint))}return cache.get(key)}
export function renderCar(canvas,{type='coupe',yaw=.72,door=0,zoom=1,paint,detail=false}={}){
 const ctx=canvas.getContext('2d');const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 const cam=[Math.cos(yaw)*8,detail?2.45:3.05,Math.sin(yaw)*8],target=[0,.65,0],forward=norm(sub(target,cam)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),scale=Math.min(w/7.0,h/3.2)*zoom;
 const project=p=>{let d=sub(p,cam),z=dot(d,forward),k=8.2/Math.max(1,z);return [w*.5+dot(d,right)*scale*k,h*.58-dot(d,up)*scale*k,z]};
 const shadow=project([0,.02,0]);ctx.save();ctx.translate(shadow[0],shadow[1]);ctx.scale(1,.23);let g=ctx.createRadialGradient(0,0,0,0,0,scale*2.7);g.addColorStop(0,'rgba(0,0,0,.74)');g.addColorStop(.7,'rgba(0,0,0,.25)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-scale*2.8,-scale*2.8,scale*5.6,scale*5.6);ctx.restore();
 let faces=mesh(type,door,paint).map(({p,c,kind})=>{let xy=p.map(project),n=norm(cross(sub(p[1],p[0]),sub(p[2],p[0]))),center=p.reduce((a,v)=>a.map((x,i)=>x+v[i]/p.length),[0,0,0]); if(dot(n,sub(cam,center))<0)n=n.map(x=>-x);let diffuse=Math.max(0,dot(n,norm([.4,.85,.58]))),fill=Math.max(0,dot(n,norm([-.7,.45,-.5]))),view=norm(sub(cam,center)),half=norm(view.map((v,i)=>v+[.1,.9,.42][i])),spec=Math.pow(Math.max(0,dot(n,half)),12),stripe=Math.pow(Math.max(0,dot(n,norm([.15,.85,-.65]))),18);let light=kind==='light'?1.1:kind==='glass'?.52+diffuse*.35:kind==='rubber'?.48+diffuse*.48:.34+diffuse*.60+fill*.27;let gl=kind==='metal'?spec*95+stripe*80:kind==='glass'?spec*110:0;let col=rgb(c).map((v,i)=>clamp(Math.round(v*light+gl+(i===2?3:0)),0,255));return {xy,z:xy.reduce((s,v)=>s+v[2]/xy.length,0),col,kind}}).sort((a,b)=>b.z-a.z);
 for(let f of faces){ctx.beginPath();f.xy.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=`rgb(${f.col.join(',')})`;ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.65;ctx.fill();ctx.stroke();}
}
export function fitCanvas(canvas){let r=canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5);let w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;} }
export const stages=[{yaw:.65,zoom:1.13,door:0},{yaw:1.15,zoom:.98,door:0},{yaw:1.55,zoom:1.13,door:0},{yaw:1.4,zoom:.98,door:1.04},{yaw:1.22,zoom:1.25,door:1.04}];
export function sceneAt(p){let a=clamp(p,0,1)*4,i=Math.min(3,Math.floor(a)),t=a-i;t=t*t*(3-2*t);return Object.fromEntries(Object.keys(stages[0]).map(k=>[k,mix(stages[i][k],stages[i+1][k],t)]));}
