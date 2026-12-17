/* guide.js: the 3D world behind the page. It reads the colours from site.css and the character from
   guide-<name>.js (window.SiteGuide), turns the scroll position into a place along one long path, and gives
   each section a stop with one piece that comes out of the guide's pack. Loaded by site.js after the page. */
(()=>{'use strict';
const T=window.THREE,root=document.documentElement,$=s=>document.querySelector(s);if(!T||!window.SiteGuide)return;
const V=(x,y,z)=>new T.Vector3(x,y,z),{sin,cos,PI,abs,min,max,exp,hypot}=Math;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const small=()=>innerWidth<760;
const ui={motion:!root.classList.contains('still'),hop:0,look:0};
let gl;try{gl=new T.WebGLRenderer({canvas:$('#stage'),antialias:true,alpha:true})}catch(e){return}
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.1,120);

/* ---------- colours: one material per role, so a theme change is a fade ---------- */
const M={},goal={},role=(n,rough=.72)=>M[n]=new T.MeshStandardMaterial({roughness:rough,side:/leaf/.test(n)?T.DoubleSide:T.FrontSide});
for(const n of['ele','ear','acc','deep','sup','pale','leaf','leaf2'])role(n,n==='ele'?.62:.72);
for(const n of['fur','wicker'])role(n,.8);
for(const n of['cloth','blade'])M[n]=new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide});
M.glow=new T.MeshBasicMaterial();M.bit=new T.MeshBasicMaterial({side:T.DoubleSide});for(const n of['shapeA','shapeB'])M[n]=new T.MeshBasicMaterial();
const TOKEN={cloth:'--acc',blade:'--pale',glow:'--leaf2',shapeA:'--shape-a',shapeB:'--shape-b'};
const eyeM=new T.MeshStandardMaterial({color:'#14151c',roughness:.12}),glint=new T.MeshBasicMaterial({color:'#fff'}),floorM=new T.ShadowMaterial({opacity:.2});
const wall={A:new T.Color(),B:new T.Color(),now:new T.Color()};
const hemi=new T.HemisphereLight('#fff','#fff',1.6),sun=new T.DirectionalLight('#fff',2.2),rim=new T.DirectionalLight('#fff',1),amb={hemi:1.6,sun:2.2,rim:.6,floor:.2};
scene.add(hemi,sun,sun.target,rim,rim.target);
sun.castShadow=true;sun.shadow.mapSize.setScalar(small()?1024:2048);sun.shadow.radius=small()?4:7;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-11,right:11,top:9,bottom:-5,near:1,far:40});
let G={colors:{},driftColor:'--leaf2'},still=0;
function theme(){
  const css=getComputedStyle(root),c=n=>new T.Color(css.getPropertyValue(n).trim()),d=root.dataset.theme==='dark';
  for(const k in M)goal[k]=G.colors[k]?new T.Color(G.colors[k]):c(k==='bit'?G.driftColor:TOKEN[k]||'--'+k);
  goal.A=c('--wall-a');goal.B=c('--wall-b');
  Object.assign(amb,d?{hemi:.75,sun:2.1,rim:2.6,floor:.42}:{hemi:1.75,sun:2,rim:.5,floor:.2});
  sun.color.set(d?'#ffe2c4':'#fff8f0');hemi.color.set(d?'#b9cbf0':'#ffffff');hemi.groundColor.copy(d?goal.shapeA:goal.A);rim.color.copy(goal.acc);still=0;
}
function fade(t){
  for(const k in M)M[k].color.lerp(goal[k],t);
  wall.A.lerp(goal.A,t);wall.B.lerp(goal.B,t);
  hemi.intensity=mix(hemi.intensity,amb.hemi,t);sun.intensity=mix(sun.intensity,amb.sun,t);rim.intensity=mix(rim.intensity,amb.rim,t);floorM.opacity=mix(floorM.opacity,amb.floor,t);
}

/* ---------- small modelling helpers ---------- */
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,typeof m==='string'?M[m]:m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
const grp=(...k)=>{const g=new T.Group();g.add(...k);return g};
const at=(o,x,y,z,s=1,ry=0)=>{o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.y=ry;return o};
const ball=(r,m,x,y,z)=>mesh(new T.SphereGeometry(r,32,24),m,x,y,z);
const lathe=(pts,m)=>mesh(new T.LatheGeometry(new T.SplineCurve(pts.map(p=>new T.Vector2(...p))).getPoints(40),48),m);
const drum=(r,h,m)=>{const b=min(.07,h/3);return mesh(new T.LatheGeometry([[0,0],[r-b,0],[r-b*.3,b*.3],[r,b],[r,h-b],[r-b*.3,h-b*.3],[r-b,h],[0,h]].map(p=>new T.Vector2(...p)),48),m)};
const tube=(pts,r,m)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,r,14),m);
const pot=(r,h,m)=>lathe([[0,0],[r*.7,0],[r*.95,h*.3],[r,h*.7],[r*.9,h],[r*.78,h*.98],[r*.7,h*.86],[0,h*.84]],m);
function bladeGeo(w,bend,fold=.25){
  const g=new T.PlaneGeometry(1,1,4,14),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const t=p.getY(i)+.5,x=p.getX(i),k=w*Math.pow(sin(PI*clamp(t*.82+.14)),.8)*(1-t*t*.35);
    p.setXYZ(i,x*k,t*(1-bend*.35*t),bend*t*t*.8+abs(x)*k*fold)}
  g.computeVertexNormals();return g}
function tuft(n,m,{w=.18,bend=.5,h=1.4,open=.5,fold}={}){
  const g=new T.Group(),a=bladeGeo(w,bend,fold),im=new T.InstancedMesh(a,M[m],n),o=new T.Object3D();
  for(let i=0;i<n;i++){const f=i/n;o.rotation.set(0,0,0);o.rotation.order='YXZ';o.rotation.y=i*2.4;o.rotation.x=open*(.25+f);o.scale.setScalar(h*(1-.45*f)*(1+.08*sin(i*7)));o.updateMatrix();im.setMatrixAt(i,o.matrix)}
  im.castShadow=im.receiveShadow=true;im.frustumCulled=false;g.add(im);return g}
function ribbed(r,h,m,ribs=11){
  const g=new T.CapsuleGeometry(r,h,14,ribs*8),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=1+.09*cos(Math.atan2(z,x)*ribs);p.setX(i,x*k);p.setZ(i,z*k)}
  g.computeVertexNormals();return mesh(g,m)}
const plant=(pm,lm,o,r=.42,h=.62)=>{const t=tuft(o.n||22,lm,o);t.position.y=h*.8;return grp(pot(r,h,pm),t)};
const cactusPot=(pm,r=.36)=>{const c=ribbed(r*.82,r*.5,'leaf',12);c.position.y=r*2.1;const f=ball(.08,'acc',0,r*3.2,0);return grp(pot(r,r*1.35,pm),c,f)};

/* ---------- sculpting: distance shapes blended into one smooth skin over bones ---------- */
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
const ell=(c,r)=>(x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];const a=hypot(x/r[0],y/r[1],z/r[2]),b=hypot(x/r[0]**2,y/r[1]**2,z/r[2]**2);return b<1e-6?-min(...r):a*(a-1)/b};
const cap=(a,b,ra,rb)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=d[0]**2+d[1]**2+d[2]**2;return(x,y,z)=>{const t=clamp(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/l);return hypot(x-a[0]-d[0]*t,y-a[1]-d[1]*t,z-a[2]-d[2]*t)-mix(ra,rb,t)}};
const all=(k,...f)=>(x,y,z)=>{let d=f[0](x,y,z);for(let i=1;i<f.length;i++)d=smin(d,f[i](x,y,z),k);return d};
const flat=f=>(x,y,z)=>max(f(x,y,z),-y);
const two=f=>[f(1),f(-1)];
function sculpt(D,parts,s,lo,hi){
  const o=lo,n=lo.map((v,i)=>Math.ceil((hi[i]-v)/s)+1),id=(i,j,k)=>i+n[0]*(j+n[1]*k),f=new Float32Array(n[0]*n[1]*n[2]);
  const grad=(x,y,z)=>{const e=.012;return V(D(x+e,y,z)-D(x-e,y,z),D(x,y+e,z)-D(x,y-e,z),D(x,y,z+e)-D(x,y,z-e)).normalize()};
  for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)f[id(i,j,k)]=D(o[0]+i*s,o[1]+j*s,o[2]+k*s);
  const vid=new Int32Array(f.length).fill(-1),pos=[],nor=[],si=[],sw=[],idx=[];
  for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){
    let c=0,x=0,y=0,z=0;
    const edge=(a,b,d,e,g,h)=>{const u=f[id(i+a,j+b,k+d)],v=f[id(i+e,j+g,k+h)];if((u<0)!==(v<0)){const t=u/(u-v);x+=a+(e-a)*t;y+=b+(g-b)*t;z+=d+(h-d)*t;c++}};
    for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){edge(0,a,b,1,a,b);edge(a,0,b,a,1,b);edge(a,b,0,a,b,1)}
    if(!c)continue;
    let p=V(o[0]+(i+x/c)*s,o[1]+(j+y/c)*s,o[2]+(k+z/c)*s),g=grad(p.x,p.y,p.z);
    p.addScaledVector(g,-D(p.x,p.y,p.z));g=grad(p.x,p.y,p.z);
    vid[id(i,j,k)]=pos.length/3;pos.push(p.x,max(p.y,0),p.z);nor.push(g.x,g.y,g.z);
    const w=parts.map((q,b)=>[exp(-11*max(q(p.x,p.y,p.z),-.03)),b]).sort((a,b)=>b[0]-a[0]).slice(0,4);while(w.length<4)w.push([0,0]);
    const tot=w.reduce((a,b)=>a+b[0],0);w.forEach(([q,b])=>{si.push(b);sw.push(q/tot)});
  }
  for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){
    const a=f[id(i,j,k)]<0;
    for(const[e,q]of[[[1,0,0],[[0,-1,-1],[0,0,-1],[0,0,0],[0,-1,0]]],[[0,1,0],[[-1,0,-1],[-1,0,0],[0,0,0],[0,0,-1]]],[[0,0,1],[[-1,-1,0],[0,-1,0],[0,0,0],[-1,0,0]]]]){
      if(a===(f[id(i+e[0],j+e[1],k+e[2])]<0))continue;
      const v=q.map(d=>vid[id(i+d[0],j+d[1],k+d[2])]);if(v.includes(-1))continue;
      a?idx.push(v[0],v[1],v[2],v[0],v[2],v[3]):idx.push(v[0],v[2],v[1],v[0],v[3],v[2]);
    }}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(idx);return g}
function rig(PIV,parent,parts,D,m,s,lo,hi){
  const g=new T.Group(),B=PIV.map(()=>new T.Bone());
  B.forEach((b,i)=>{const q=PIV[i],p=parent[i]<0?[0,0,0]:PIV[parent[i]];b.position.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);b.userData.y=b.position.y;if(parent[i]>=0)B[parent[i]].add(b)});
  const k=new T.SkinnedMesh(sculpt(D,parts,s,lo,hi),M[m]);k.add(B[0]);k.updateMatrixWorld(true);k.bind(new T.Skeleton(B));k.castShadow=k.receiveShadow=true;k.frustumCulled=false;g.add(k);
  return{g,B,on:(b,o,x,y,z)=>{o.position.set(x-PIV[b][0],y-PIV[b][1],z-PIV[b][2]);B[b].add(o);return o},
    surf:(o,d)=>{const p=V(...o),v=V(...d).normalize();for(let i=0;i<60;i++)p.addScaledVector(v,-D(p.x,p.y,p.z)*.8);return p}}}
// box with round corners, made by pushing the eight corners of a ball apart
const rbox=(w,h,d,r,m,x=0,y=0,z=0)=>{const g=new T.SphereGeometry(r,32,24),p=g.attributes.position,a=[w/2-r,h/2-r,d/2-r];for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map((v,j)=>abs(v)<1e-5?0:v+Math.sign(v)*a[j]);p.setXYZ(i,...q)}return mesh(g,m,x,y,z)};
const eye=(r=.09)=>grp(ball(r,eyeM),ball(r*.28,glint,r*.3,r*.43,r*.85));
const makeHat=()=>grp(drum(.3,.2,'deep'),at(mesh(new T.BoxGeometry(.86,.05,.86),'deep'),0,.22,0,1,PI/4),tube([V(0,.26,0),V(.25,.27,.2),V(.46,.2,.36),V(.47,-.08,.37)],.018,'acc'),ball(.05,'acc',.47,-.1,.37));
const weave=(r,h,k=.016)=>{const g=new T.CylinderGeometry(r,r*.84,h,144,28,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),row=Math.round((p.getY(i)/h+.5)*28),q=1+k/r*2*sin(a*18+(row>>2)%2*PI)+.04*sin((p.getY(i)/h+.5)*PI);p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q)}g.computeVertexNormals();return mesh(g,'wicker')};
const up=(o,y,dx=0,dz=0)=>{o.position.set(dx,y,dz);return o};
const blink=S=>S.live&&(S.t%3.7)<.13?.1:1;
const set=(o,ax,v,k)=>{o.rotation[ax]=mix(o.rotation[ax],v,k)};


G=window.SiteGuide({T,V,M,PI,sin,cos,abs,min,max,hypot,clamp,mix,small,mesh,grp,at,up,ball,lathe,drum,tube,pot,tuft,ribbed,plant,cactusPot,ell,cap,smin,all,two,flat,rig,rbox,weave,eye,eyeM,glint,makeHat,blink,set});

/* ---------- the path: one stop per section, 16 apart; the journey is a walk of 20 ---------- */
const STOP={hero:0,impact:16,work:32,research:48,projects:64,journey:80,about:118,contact:134},WALK_END=100,ids=Object.keys(STOP),J=STOP.journey;
// W stretches the empty ground between stops, so one stop's backdrop never sits behind the next one's text
const GAP=[6,22,38,54,70,106,124],W=x=>{let o=x;for(const a of GAP)o+=8*clamp((x-a)/5);return o};
const add=(o,x,z,s,r)=>{scene.add(at(o,W(x),0,z,s,r));return o};
const floor=mesh(new T.PlaneGeometry(500,60),floorM);floor.rotation.x=-PI/2;floor.position.x=95;floor.castShadow=false;scene.add(floor);
const back=(g,m,x,y,z=-7)=>{const o=mesh(g,m,W(x),y,z);o.castShadow=o.receiveShadow=false;scene.add(o)};
const disc=r=>new T.CircleGeometry(r,72);
const arch=(w,h)=>{const s=new T.Shape();s.moveTo(-w,-24);s.lineTo(-w,h-w);s.absarc(0,h-w,w,PI,0,true);s.lineTo(w,-24);return new T.ShapeGeometry(s,48)};
const wave=()=>{const s=new T.Shape();s.moveTo(-3.6,-24);s.bezierCurveTo(-3.2,-1,-2.6,1.2,-1.4,2);s.bezierCurveTo(-.2,2.9,-.7,4.4,.7,5.4);s.bezierCurveTo(2.4,6.6,4.6,5.2,5,2.6);s.bezierCurveTo(5.3,0,5.2,-4,5.4,-24);return new T.ShapeGeometry(s,40)};
back(wave(),'shapeA',1.4,0);back(disc(3.7),'shapeB',17.6,2.7);back(arch(3.4,6.6),'shapeA',33.6,0);back(disc(3.5),'shapeB',50,3.2);
back(arch(3.4,6.4),'shapeA',65.6,0);
[J+1,J+10.5,J+20].forEach((x,i)=>back(i===1?arch(2.8,5.8):disc(3.1),'shapeB',x+1,i===1?0:2.8));
back(disc(3.6),'shapeA',119.6,2.9);back(wave(),'shapeB',135.4,0);
const place3=(o,x,z)=>{o.position.x+=x;o.position.z+=z;scene.add(o)};
for(const n in G.scenery)G.scenery[n].forEach(([x,z,o])=>place3(o,W(STOP[n]+x),z));
GAP.forEach((a,i)=>(G.between?G.between(i):[]).forEach(([x,z,o])=>place3(o,W(a)+2.6+x,z)));

/* ---------- journey: palm, books, cap stand, cactus ---------- */
function palm(h){const g=grp(tube([V(0,0,0),V(.15,h*.35,0),V(.1,h*.7,0),V(.5,h,0)],.13,'sup')),t=tuft(11,'leaf',{w:.42,bend:1.5,h:2,open:1.15,fold:.15});t.position.set(.5,h,0);g.add(t);[[.3,0],[.62,.16],[.5,-.2]].forEach(([x,z])=>g.add(ball(.17,'acc',x,h-.18,z)));return g}
add(palm(3.5),J-.8,-2);add(palm(2.6),J+1.9,-2.8,1,2);
const book=(w,m,y,r)=>{const g=grp(mesh(new T.BoxGeometry(w,.26,.95),m),mesh(new T.BoxGeometry(w-.06,.18,.93),'pale',.05,0,.03));g.position.y=y;g.rotation.y=r;return g};
add(grp(book(1.4,'acc',.13,.1),book(1.3,'deep',.39,-.12),book(1.15,'sup',.65,.2)),J+6.2,-1.7);
const stand=add(grp(drum(.55,1.25,'pale')),J+11.6,-1.7),cap2=makeHat();cap2.position.set(0,1.3,0);stand.add(cap2);
const sag=grp(ribbed(.36,2.3,'leaf',13));sag.children[0].position.y=1.5;
[[1,1.35,.7],[-1,1.75,.5]].forEach(([s,y,h])=>{const a=tube([V(s*.25,y,0),V(s*.65,y,0),V(s*.78,y+.2,0),V(s*.8,y+h,0)],.2,'leaf');sag.add(a,ball(.2,'leaf',s*.8,y+h,0))});sag.add(ball(.12,'acc',0,3.06,.05));
add(sag,J+18.2,-2.4);

/* ---------- the pieces, one per section ---------- */
// impact: five steps going up, each with a small sign of what it stands for. The heights are not data.
const RISE=[.8,1.15,1.5,1.85,2.2],LABEL=['Real time','Seconds','Hours','+4%','$5M'],bars=RISE.map((v,i)=>{const b=drum(.24,1,['deep','sup','deep','sup','deep'][i]);b.position.x=(i-1.8)*.57;return b});
const chart=grp(...bars,at(drum(1.75,.1,'pale'),0,-.02,0));
const ends=[-1.05,0,1.05],mouth=V(0,2.75,0),rails=ends.map((x,i)=>new T.CatmullRomCurve3([mouth.clone(),V(x*.35,2.2,.12),V(x*1.25,1.6,.3),V(x*.8,1.15,.3),V(x,.62,.3)]));
const funnel=lathe([[.12,0],[.16,.25],[.5,.6],[.56,.68],[.48,.68],[.1,.3]],'cloth');funnel.position.y=2.65;
const router=grp(funnel,mesh(new T.CylinderGeometry(.06,.06,2.7,16),'deep',0,1.35,-.35),...rails.map((c,i)=>mesh(new T.TubeGeometry(c,50,.035,8),'pale')),...ends.map((x,i)=>at(pot(.42,.55,['acc','deep','sup'][i]),x,0,.3)));
const balls=[...Array(9)].map((_,i)=>{const b=ball(.115,['acc','deep','sup'][i%3]);router.add(b);return b});
const rotors=[],turbine=h=>{const r=grp(ball(.12,'acc'),...[0,1,2].map(i=>{const b=mesh(bladeGeo(.22,.04,.1),'blade');b.scale.setScalar(h*.46);const p=grp(b);p.rotation.z=i*PI*2/3;return p}));r.position.set(0,h,.22);rotors.push(r);
  return grp(mesh(new T.CylinderGeometry(.05,.11,h,20),'pale',0,h/2,0),mesh(new T.CapsuleGeometry(.11,.26,8,16).rotateX(PI/2),'pale',0,h,0),r)};
const farm=grp(at(turbine(3.5),.2,0,-.8),at(turbine(2.5),-1.15,0,-1.4),at(turbine(2.1),1.35,0,.3));
const turn=[]; // things that move on their own: (seconds) => {}
// research, in front of the turbines: an open book on a stand, next to three papers
const page=s=>{const g=new T.PlaneGeometry(.62,.86,12,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+.31;p.setXYZ(i,x*s,p.getY(i),.13*sin(x/.62*PI*.85))}g.computeVertexNormals();return g};
const leafs=two(s=>mesh(page(s),'blade')),flip=mesh(page(1),'blade'),open3=grp(mesh(new T.BoxGeometry(1.34,.94,.05),'acc',0,0,-.04),...leafs,flip);
[-.3,-.12,.06,.24].forEach(y=>two(s=>open3.add(mesh(new T.BoxGeometry(.4,.035,.01),'sup',.32*s,y,.135))));
open3.position.set(0,1.32,.1);open3.rotation.x=-.5;turn.push(t=>{const q=ss(0,1.4,t%4.2);flip.rotation.y=-q*PI;flip.visible=q>.01&&q<.99});
const shelf=grp(drum(.62,.95,'deep'),open3,at(grp(book(1.1,'sup',.13,.1),book(1,'acc',.39,-.14),book(.9,'deep',.65,.2)),1.45,0,-.3));farm.add(at(shelf,-.45,0,1.75,.55));
// projects: five gadgets, one per card: speaker (Mini), football (FPL), sun (briefing), clock (recap), gauge (PC status)
const football=r=>{const g=grp(ball(r,'pale')),p=new T.IcosahedronGeometry(1).attributes.position,seen={};for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),k=v.toArray().map(n=>n.toFixed(2)).join();if(seen[k])continue;seen[k]=1;const d=mesh(new T.CircleGeometry(r*.34,5),eyeM);d.position.copy(v).multiplyScalar(r*.955);d.lookAt(v.multiplyScalar(9));d.castShadow=false;const c=ball(r*.33,eyeM,0,0,0);c.scale.z=.16;c.position.copy(d.position);c.quaternion.copy(d.quaternion);g.add(c)}return g};
const ring=mesh(new T.TorusGeometry(.3,.045,14,48).rotateX(PI/2),'glow',0,.63,0),speaker=grp(mesh(new T.CapsuleGeometry(.34,.2,14,40),'deep',0,.36,0),ring);
const kickball=up(football(.36),.42),fpl=grp(kickball),rays=grp(...[...Array(8)].map((_,i)=>{const o=mesh(new T.CapsuleGeometry(.04,.12,6,12),'acc',0,.47,0);const g=grp(o);g.rotation.z=i*PI/4;return g})),sunny=grp(up(grp(ball(.3,'acc'),rays),.6));
const dial=(m)=>grp(mesh(new T.CylinderGeometry(.42,.42,.16,48).rotateX(PI/2),m),mesh(new T.CylinderGeometry(.35,.35,.02,48).rotateX(PI/2),'pale',0,0,.085)),hand=(l,w,m)=>grp(mesh(new T.BoxGeometry(w,l,.025),m,0,l/2,.11));
const h1=hand(.25,.045,eyeM),h2=hand(.17,.055,'acc'),clock=grp(up(grp(dial('sup'),h1,h2),.5)),needle=hand(.28,.05,'acc'),gauge=grp(up(grp(dial('deep'),needle,ball(.05,eyeM,0,0,.12),...[-1.1,-.55,0,.55,1.1].map(a=>mesh(new T.BoxGeometry(.03,.07,.02),'sup',sin(a)*.29,cos(a)*.29,.1))),.5));
// what stands on the five steps: a signpost, a loan block, a clock, an arrow up, coins
const arrow=(m,l=.16)=>grp(mesh(new T.CylinderGeometry(.05,.05,l,16),m,0,l/2,0),mesh(new T.ConeGeometry(.13,.18,24),m,0,l+.08,0)),h3=hand(.22,.05,eyeM),h4=hand(.15,.06,'acc');h4.rotation.z=-1.9;
const tops=[grp(mesh(new T.CylinderGeometry(.025,.025,.42,12),'pale',0,.21,0),at(arrow('acc',.12),-.1,.33,.04),at(arrow('acc',.12),.1,.17,.04)),grp(rbox(.36,.3,.36,.06,'acc',0,.16,0),rbox(.38,.07,.1,.02,'pale',0,.2,0)),grp(up(at(grp(dial('acc'),h3,h4),0,0,0,.46),.23)),at(arrow('acc',.2),0,.02,0,1.05),grp(...[0,1,2,3].map(i=>at(drum(.2,.08,'acc'),.02*sin(i*4),i*.09,0)))];
tops[0].children[1].rotation.z=PI/2;tops[0].children[2].rotation.z=-PI/2;tops.forEach((o,i)=>{o.position.x=(i-1.8)*.57;chart.add(o)});turn.push(t=>{h3.rotation.z=-t*1.2});
two(s=>clock.add(mesh(new T.CapsuleGeometry(.04,.1,6,12),'deep',.2*s,.07,0)));
const bench=grp(...[[speaker,-1.3,.35,.45],[fpl,-.1,.6,.3],[clock,1.15,.35,.45],[sunny,-.8,-.75,1.35],[gauge,.6,-.75,1.15]].map(([o,x,z,y],i)=>{const base=drum(.48,y,['sup','acc','deep','pale','sup'][i]);o.position.y=y;turn.push(t=>{o.position.y=y+.06+.05*sin(t*1.7+i*1.3)});const g=grp(base,o);g.position.set(x,0,z);return g}));
turn.push(t=>{ring.scale.setScalar(1+.12*sin(t*4));rays.rotation.z=t*.5;kickball.rotation.set(t*.6,t*.9,0);h1.rotation.z=-t*.9;h2.rotation.z=-t*.15;needle.rotation.z=.2+.7*sin(t*.9)});
// about: a camera on a tripod, a football, and a little racing car on a wooden stool
const flash=ball(.1,glint,-.2,.28,.2),tripod=grp(...[0,1,2].map(i=>tube([V(0,1.35,0),V(sin(i*2.09+.5)*.28,.7,cos(i*2.09+.5)*.28),V(sin(i*2.09+.5)*.55,.03,cos(i*2.09+.5)*.55)],.04,'deep')),
  up(grp(rbox(.74,.5,.32,.09,'deep'),rbox(.3,.14,.2,.05,'sup',0,.3,0),at(mesh(new T.CylinderGeometry(.18,.2,.3,32).rotateX(PI/2),'pale'),0,0,.26),at(mesh(new T.CylinderGeometry(.14,.14,.03,32).rotateX(PI/2),eyeM),0,0,.41),flash),1.6));
const stool=grp(drum(.52,.12,'wicker'),...[0,1,2].map(i=>tube([V(sin(i*2.09)*.3,.05,cos(i*2.09)*.3),V(sin(i*2.09)*.42,-.6,cos(i*2.09)*.42)],.05,'wicker')));stool.position.y=.6;
const racer=grp(rbox(.3,.16,.95,.07,'acc',0,.16,0),rbox(.56,.04,.14,.018,'deep',0,.1,.48),rbox(.5,.04,.14,.018,'deep',0,.36,-.44),rbox(.06,.2,.06,.02,'deep',0,.27,-.42),ball(.085,'pale',0,.28,-.02),...[[.25,.3],[-.25,.3],[.25,-.28],[-.25,-.28]].map(([x,z])=>mesh(new T.CylinderGeometry(.12,.12,.12,28).rotateZ(PI/2),eyeM,x,.12,z)));
racer.position.y=.72;racer.rotation.y=-1;const kick=up(football(.34),.34,-1.15,.75);
const hobby=grp(at(tripod,.1,0,-.35,1,-.35),at(grp(stool,racer),1.4,0,.3),kick);turn.push(t=>{flash.scale.setScalar(t%3.4<.12?3:.4);const b=abs(sin(t*2.2));kick.position.y=.34+b*.35;kick.rotation.x=t*1.1;racer.rotation.y=-1+.25*sin(t)});
// contact: a flag at the end of the trail
const flagG=new T.PlaneGeometry(1.1,.7,16,6);flagG.translate(.55,0,0);
const post=grp(mesh(new T.CylinderGeometry(.045,.045,2.8,16),'pale',0,1.4,0),ball(.09,'deep',0,2.85,0),mesh(flagG,'cloth',.04,2.45,0),drum(.4,.14,'deep'));
const cargo=[[chart,'impact',2.3,-1.1],[router,'work',2.4,-1.1],[farm,'research',2.4,-1.5],[bench,'projects',2.75,-1.2],[hobby,'about',1.95,-.9],[post,'contact',2,-.9]].map(([o,n,dx,z])=>{scene.add(o);return{o,home:V(W(STOP[n]+dx+(G.room||0)),0,z),e:0,x:STOP[n]-.4}});

/* ---------- scroll position to place on the path ---------- */
const secs=ids.map(i=>document.getElementById(i));let stops=[],quality=0;
function measure(){
  const h=innerHeight,w=innerWidth;
  gl.setPixelRatio(quality?1:min(devicePixelRatio,small()?1.75:2));gl.setSize(w,h,false);
  cam.aspect=w/h;small()?cam.setViewOffset(w,h,0,h*.235,w,h):cam.setViewOffset(w,h,-w*.2,-h*.06,w,h);cam.updateProjectionMatrix();
  stops=[];secs.forEach((s,i)=>{const n=ids[i],a=s.offsetTop,b=max(a,a+s.offsetHeight-h),j=n==='journey';stops.push([i?a-(j?0:h*.2):0,STOP[n]],[b+(j?0:h*.2),j?WALK_END:STOP[n]])});still=0;
}
const place=y=>{
  if(!ui.motion){let i=0;secs.forEach((s,k)=>{if(s.offsetTop<=y+innerHeight/2)i=k});return STOP[ids[i]]} // motion off: stand at the stop
  let i=0;while(i<stops.length-1&&y>stops[i+1][0])i++;if(i>=stops.length-1)return stops.at(-1)[1];const[a,p]=stops[i],[b,q]=stops[i+1],t=clamp((y-a)/(b-a||1));return mix(p,q,i%2?ss(0,1,t):t)};
new ResizeObserver(measure).observe(document.body);addEventListener('resize',measure);measure();

/* ---------- page parts that follow the scene ---------- */
const say=$('#say'),tags=LABEL.map(v=>{const t=document.createElement('div');t.className='bar-label';t.textContent=v;t.setAttribute('aria-hidden','true');document.body.append(t);return t});
const lis=[...document.querySelectorAll('.steps li')],marks=[0,6,11.4,15,18.5].map(v=>J+v);
const mouse={x:0,y:0};addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;mouse.x=e.clientX/innerWidth*2-1;mouse.y=e.clientY/innerHeight*2-1});
const ray=new T.Raycaster();addEventListener('click',e=>{if(e.target.closest('a,button,dialog,.card,.sheet,.site-header')||small()&&e.target.closest('.col'))return;
  ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);if(ray.ray.distanceToPoint(V(C.g.position.x,1.3,.5))<1.25)ui.hop=1});

/* drifting bits: fireflies or petals */
const N=46,bits=new T.InstancedMesh(new T.SphereGeometry(1,10,8),M.bit,N),dum=new T.Object3D();bits.frustumCulled=false;scene.add(bits);
const seed=[...Array(N)].map((_,i)=>[1,2,3,4].map(k=>{const v=sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)})),mod=(a,b)=>((a%b)+b)%b;
function drift(t,cx){
  const petal=G.drift==='petal';
  for(let i=0;i<N;i++){const[a,b,c,d]=seed[i],r=.022+.03*d;
    const wx=a*15+(petal?-t*(.3+b*.4):sin(t*.5+d*9)*.6)-cx,y=petal?mod(b*7-t*(.25+c*.3),7):.4+b*4.6+sin(t*.9+c*9)*.4;
    dum.position.set(cx-3.2+mod(wx,15),y,-4.5+c*5);
    if(petal){dum.rotation.set(t+d*9,t*.7+c*9,b*6);dum.scale.set(r*2,r*.3,r*1.3)}else dum.scale.setScalar(r*max(.05,sin(t*1.3+d*20)));
    dum.updateMatrix();bits.setMatrixAt(i,dum.matrix)}
  bits.instanceMatrix.needsUpdate=true}

/* ---------- sound: footsteps only, made in the browser, off until the Sound button is pressed ---------- */
const snd={on:false,ac:null,last:0,
  tone(f0,f1,dur,type='sine',vol=.2,when=0){if(!snd.on)return;const a=snd.ac,t=a.currentTime+when,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(snd.out);o.start(t);o.stop(t+dur+.02)},
  puff(freq,dur,vol,type='lowpass'){if(!snd.on)return;const a=snd.ac,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=snd.noise;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*.3);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(g).connect(snd.out);s.start(t,Math.random());s.stop(t+dur)},
  start(){const a=snd.ac=new(window.AudioContext||window.webkitAudioContext)();snd.out=a.createGain();snd.out.gain.value=1.4;
    const lim=a.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=8;snd.out.connect(lim).connect(a.destination);snd.end=lim;
    snd.noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const d=snd.noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;},
  set(on){if(on===snd.on)return;snd.on=on;if(on&&!snd.ac)snd.start();if(!snd.ac)return;on?snd.ac.resume():snd.ac.suspend();if(on)G.step(snd)}}; // one step, to show it is on
document.addEventListener('visibilitychange',()=>{if(snd.ac&&snd.on)document.hidden?snd.ac.suspend():snd.ac.resume()});

/* ---------- every frame ---------- */
const C=G.body();scene.add(C.g);
let x=place(scrollY),yaw=-.3,phase=0,clock0=0,last=0,walk=0,hopT=9,face=1,line='',sayA=0,hy=0,hx=0,open=0,born=ui.motion?0:1,wallCss='',slow=0,frames=0;
const tmp=V(),out=V(),proj=p=>{tmp.copy(p).project(cam);return[(tmp.x*.5+.5)*innerWidth,(.5-tmp.y*.5)*innerHeight]};
const damp=(k,dt)=>1-exp(-k*dt);
function frame(now){
  requestAnimationFrame(frame);
  const gone=(now-last)/1000||.016,dt=min(.05,gone);last=now;
  const live=ui.motion,k=q=>live?damp(q,dt):1,to=place(scrollY);
  if(!live){if(to===x&&still>2)return;still++} // nothing moves: draw only when something changed
  else if(quality<2&&gone<.5){slow+=gone;if(++frames===90){if(slow/90>1/32){quality++;if(quality===2)sun.shadow.autoUpdate=gl.shadowMap.enabled=false,scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});measure()}slow=frames=0}} // older devices: fewer pixels, then no shadows
  if(live)clock0+=dt;const t=clock0;
  fade(k(6));
  const px=x;if(!live&&to!==x)still=0;x=live?mix(x,to,damp(4.5,dt)):to;
  const v=live?(x-px)/dt:0,sp=abs(v);if(sp>.35)face=v>0?1:-1;
  walk=mix(walk,live?ss(.25,1.6,sp):0,k(9));
  const dist=live?min(abs(W(x)-W(px)),9*dt):0,ph=phase;phase+=min(dist*2.6,17*dt);
  const s=x<72?ids[clamp(Math.round(x/16),0,4)]:x<109?'journey':x<126?'about':'contact';
  yaw=mix(yaw,mix(C.yaw[s],face*1.35,walk),k(6));
  if(ui.hop){if(live)hopT=0;ui.hop=0}hopT+=dt;
  const hp=live&&hopT<.9?abs(sin(hopT/.9*PI*2))*(1-hopT)*.8:0,run=clamp(sp/14);
  born=min(1,born+(live?dt*2.2:1));const grown=1+2.2*(born-1)**3+1.2*(born-1)**2;
  C.g.position.set(W(x),hp+walk*abs(sin(phase))*(.03+.08*run),.5);C.g.rotation.set(0,yaw,0);C.g.scale.setScalar(max(grown,.01));
  const wind=ss(5,1,abs(x-STOP.research));
  hy=ui.look?-.75:clamp(mouse.x*.45-.1,-.5,.5);hy=clamp(hy-yaw*.45,-.7,.7)*(1-walk);hx=mouse.y*.16*(1-walk);
  open=mix(open,cargo.some(c=>c.e>.002&&c.e<.55)?1:0,k(10));
  C.update({t,dt,live,s,walk,phase,run,sp,dist,hopT,hy,hx,wind,open,k,br:live?sin(t*1.8):0});
  const hat=ss(J+10.6,J+12.2,x);C.hat.scale.setScalar(max(hat*(1+.4*sin(hat*PI)),.001));cap2.scale.setScalar(max(1-hat,.001));
  // one footstep each time a foot lands
  if(walk>.4&&Math.floor(phase/PI)!==Math.floor(ph/PI)&&now-snd.last>300){snd.last=now;G.step(snd)} // a run is not a drum roll
  // camera
  const far=small()?max(21,11.5/cam.aspect):max(13.4,20/cam.aspect),cx=W(x)+(small()?.9:1);
  cam.position.set(cx+(live?mouse.x*.35:0),2.5,far);cam.lookAt(cx,1.95,0);
  sun.position.set(cx-5,11,8);sun.target.position.set(cx,0,0);rim.position.set(cx+6,5,-7);rim.target.position.set(cx,1,0);
  C.g.updateMatrixWorld(true);
  // each piece is hidden until its section, then comes out and grows into place
  cargo.forEach(c=>{
    const e=ss(c.x-4,c.x+.4,x);C.from(out);
    c.e=e;c.o.visible=e>.002&&abs(x-c.x)<24;
    c.o.position.lerpVectors(out,c.home,ss(.12,1,e));c.o.position.y+=sin(e*PI)*1.6;c.o.scale.setScalar(max(mix(.12,1,e*e)*ss(0,.15,e),.001));c.o.rotation.y=sin(e*PI)*1.4});
  const grow=ss(.75,1,cargo[0].e);
  bars.forEach((b,i)=>{const y=mix(.4,RISE[i],grow);b.scale.set(1,y,1);tops[i].position.y=y+.02});
  balls.forEach((b,i)=>{const q=(t*.32+i/9)%1,c=rails[i%3];c.getPoint(clamp(q*1.12),b.position);b.position.y+=.13;b.scale.setScalar(q>.93?max((1-q)/.07,.001):min(1,q*10+.001))});
  rotors.forEach((r,i)=>r.rotation.z=-t*(1.6+i*.5));turn.forEach(f=>f(t));
  const fp=flagG.attributes.position;for(let i=0;i<fp.count;i++){const a=fp.getX(i);fp.setZ(i,sin(a*5-t*5)*.1*a)}fp.needsUpdate=true;flagG.computeVertexNormals();
  drift(t,cx);
  // wall colour: changes from stop to stop, and the page background follows it
  const w=x<64?.5-.5*cos(x/16*PI):x<109?ss(72,78,x):x<121?1-ss(109,115,x):ss(123,130,x);
  wall.now.copy(wall.A).lerp(wall.B,clamp(w));const css='#'+wall.now.getHexString();if(css!==wallCss)root.style.setProperty('--wall',wallCss=css);
  gl.render(scene,cam);
  // speech bubble and bar labels
  const words=s==='journey'?G.journey[x<J+4?0:x<J+10?1:x<J+14?2:x<J+18?3:4]:G.lines[s];
  if(words!==line&&(sayA<.05||!live)){line=words;say.textContent=words}
  sayA=mix(sayA,words===line&&walk<.25&&born===1?1:0,k(9));say.style.opacity=sayA;
  const[bx,by]=proj(V(W(x)+(C.lead?sin(yaw)*C.lead:0),C.h+(small()?.25:0)+(hat>.5?.3:0),.6)),bw=say.offsetWidth;
  say.style.transform=`translate(${clamp(bx-bw/2,8,innerWidth-bw-8)}px,${max(by-say.offsetHeight-8,64)}px)`;
  tags.forEach((g,i)=>{const o=ss(.9,1,cargo[0].e)*ss(27,21,x);g.style.opacity=o;if(o){const[a,b]=proj(V(cargo[0].home.x+(i-1.8)*.57,bars[i].scale.y+.62,-1.1));g.style.transform=`translate(${Math.min(a-g.offsetWidth/2,innerWidth-g.offsetWidth-6)}px,${b-28}px)`}});
  lis.forEach((l,i)=>l.classList.toggle('on',live&&x>=marks[i]-1.2&&(i===4||x<marks[i+1]-1.2)&&x>J-6&&x<112));
}
window.guide={theme,motion(on){ui.motion=on;still=0;born=1},sound:snd.set,hop(){ui.hop=1;still=0},look(on){ui.look=on;still=0}};
gl.domElement.addEventListener('webglcontextlost',()=>window.noGuide&&window.noGuide());
theme();fade(1);requestAnimationFrame(frame);
})();
