/* guide-yala.js: everything that belongs to Yala, the hiking leopard: the body and its poses, what is said,
   the scenery along the trail and the footsteps. guide.js supplies the tools (h), the world and the scrolling.
   Another guide is another file like this one, its colours in site.css, and its name in data-guide on <html>. */
window.SiteGuide=h=>{
const{T,V,M,PI,sin,cos,abs,min,max,clamp,mix,mesh,grp,at,up,ball,lathe,drum,tube,tuft,ell,cap,smin,all,two,flat,rig,rbox,eye,eyeM,glint,makeHat,blink,set}=h;
// rosettes are drawn in the skin's own rest position, so they stay put as the body moves
h.M.fur.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP;float hh(vec3 p){p=fract(p*.3183+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`).replace('#include <color_fragment>',`#include <color_fragment>
{float face=smoothstep(1.5,1.62,vP.y);vec3 q=vP*mix(5.4,8.2,face),ip=floor(q);float d=9.,id=0.;vec3 rr=vec3(0.);
for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){vec3 o=ip+vec3(i,j,k);vec3 r=o+.5+.34*(vec3(hh(o),hh(o+7.3),hh(o+13.1))*2.-1.)-q;float e=dot(r,r);if(e<d){d=e;id=hh(o+3.7);rr=r;}}
d=sqrt(d);float a=atan(rr.y,rr.x+rr.z),ring=smoothstep(.2,.25,d)*(1.-smoothstep(.36,.41,d))*smoothstep(-.75,-.5,sin(a*2.+id*6.28)),dot1=1.-smoothstep(.2,.27,d);
float spot=mix(ring,dot1,face),cream=smoothstep(.16,.34,vP.z)*max((1.-smoothstep(.2,.3,abs(vP.x)))*(1.-smoothstep(1.3,1.42,vP.y))*smoothstep(.55,.65,vP.y),(1.-smoothstep(.26,.38,abs(vP.x)))*smoothstep(1.5,1.58,vP.y)*(1.-smoothstep(1.82,1.9,vP.y)));
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.84,.7,.5),(1.-smoothstep(.2,.25,d))*(1.-face)*(1.-cream));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.04,.028),spot*(1.-cream));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.84,.68),cream);}`)};
function body(){
  const ear=s=>ell([.45*s,2.42,-.02],[.2,.2,.12]);
  const P=[all(.2,ell([0,1.04,0],[.42,.46,.35]),ell([0,.82,.02],[.4,.32,.36])),
    all(.13,ell([0,1.95,.02],[.66,.55,.54]),ell([.17,1.75,.38],[.23,.18,.23]),ell([-.17,1.75,.38],[.23,.18,.23]),ear(1),ear(-1)),
    ...two(s=>flat(all(.1,cap([.23*s,.72,0],[.23*s,.16,0],.18,.16),ell([.23*s,.1,.1],[.17,.13,.25])))),
    ...two(s=>cap([.36*s,1.27,0],[.52*s,1,.06],.13,.12)),
    ...two(s=>all(.06,cap([.52*s,1,.06],[.58*s,.76,.18],.115,.105),ell([.59*s,.71,.21],[.145,.135,.145])))];
  const D=(x,y,z)=>{let d=smin(P[0](x,y,z),P[1](x,y,z),.12);d=smin(d,min(P[2](x,y,z),P[3](x,y,z)),.12);const a=smin(P[4](x,y,z),P[6](x,y,z),.05),b=smin(P[5](x,y,z),P[7](x,y,z),.05);return smin(d,min(a,b),.07)};
  const{g,B,on,surf}=rig([[0,.85,0],[0,1.5,0],[.23,.72,0],[-.23,.72,0],[.36,1.27,0],[-.36,1.27,0],[.52,1,.06],[-.52,1,.06]],[-1,0,0,0,0,0,4,5],P,D,'fur',h.small()?.044:.036,[-.85,-.07,-.65],[.85,2.75,.85]);
  const eyes=two(s=>{const p=surf([0,1.98,.1],[.5*s,.04,1]);return on(1,eye(.088),p.x,p.y,p.z-.025)});
  const n=surf([0,1.82,.1],[0,.0,1]),nose=ball(.07,eyeM);nose.scale.set(1.25,.8,.7);on(1,nose,0,n.y+.04,n.z+.01);
  two(s=>on(1,tube([0,.5,1,1.5].map(a=>{const p=surf([0,1.8,.1],[s*(.02+a*.13),-.2-.1*sin(a*2),1]);return V(p.x,p.y-1.8,p.z-.1)}),.013,eyeM),0,1.8,.1));
  two(s=>{const e=ball(.13,'ear');e.scale.set(1,1,.35);on(1,e,.45*s,2.43,.085)});
  two(s=>{const b=ball(.2,'deep');b.scale.set(.98,.72,1.32);on(s>0?2:3,grp(b,at(drum(.195,.15,'deep'),0,.07,-.08),at(drum(.2,.05,'pale'),0,.2,-.08)),.23*s,.12,.09)});
  // tail
  const tail=[];let pa=B[0];for(let i=0;i<7;i++){const q=new T.Group();q.position.set(0,i?0:-.12,i?-.17:-.3);const c=mesh(new T.CapsuleGeometry(.075,.17,8,16).rotateX(PI/2),i>5?eyeM:'fur',0,0,-.085);q.add(c);pa.add(q);pa=q;tail.push(q)}
  // neckerchief, pack and camera
  const sc=mesh(new T.TorusGeometry(.33,.085,16,48).rotateX(PI/2),'cloth');sc.scale.set(1,1,.9);on(0,sc,0,1.43,.02);
  const flap=grp(rbox(.74,.12,.44,.05,'deep',0,.03,.2),at(drum(.12,.8,'sup'),0,0,0));flap.children[1].rotation.z=PI/2;flap.children[1].position.set(.4,.18,.2);
  on(0,grp(rbox(.74,.82,.4,.13,'acc'),rbox(.5,.34,.16,.07,'deep',0,-.16,-.22),...two(s=>rbox(.13,.4,.28,.06,'sup',.4*s,-.16,0)),at(flap,0,.4,-.2)),0,1.12,-.52);
  two(s=>on(0,tube([V(.25*s,1.42,-.34),V(.27*s,1.5,-.1),V(.28*s,1.38,.17),V(.28*s,1.15,.28),V(.29*s,.92,.28),V(.36*s,.82,.02),V(.28*s,.85,-.36)].map(p=>p.sub(V(0,1,0))),.04,'deep'),0,1,0));
  const flash=ball(.09,glint,-.1,.12,.12),camera=on(0,grp(rbox(.36,.24,.16,.05,'deep'),rbox(.14,.08,.12,.03,'sup',0,.14,0),at(mesh(new T.CylinderGeometry(.085,.09,.14,28).rotateX(PI/2),'pale'),0,0,.12),at(mesh(new T.CylinderGeometry(.065,.065,.02,28).rotateX(PI/2),eyeM),0,0,.195),flash),0,1.02,.46);
  const hat=on(1,makeHat(),0,2.42,0);let wave=0,point=0,shoot=0;
  return{g,hat,h:3,yaw:{hero:-.3,impact:.4,work:.2,research:.75,projects:.45,journey:.45,about:.3,contact:-.3},from:o=>B[0].localToWorld(o.set(0,.85,-.5)),
   update(S){const{t,s,walk,phase,hopT}=S,idle=1-walk,sw=.6+.35*S.run,hop=hopT<1?1:0;
    wave=mix(wave,max((s==='hero'||s==='contact'?1:0)*idle,hop),S.k(6));point=mix(point,max((s==='impact'||s==='projects'||s==='journey'?.8:0)*idle,hop),S.k(5));shoot=mix(shoot,(s==='research'?1:0)*idle*(1-hop),S.k(4));
    B[0].rotation.set(walk*(.08+.2*S.run),walk*sin(phase)*.12,idle*sin(t*1.3)*.025);B[0].position.y=B[0].userData.y+S.br*.012*idle;
    [2,3].forEach((b,i)=>{const a=phase+i*PI;B[b].rotation.x=-sin(a)*sw*walk;B[b].position.y=B[b].userData.y+max(0,cos(a))*.1*walk});
    [4,5].forEach((b,i)=>{const k=i?-1:1,up=i?wave*2.25:point*1.7;B[b].rotation.set(sin(phase+i*PI)*sw*walk-shoot*1.25,-k*shoot*.35,k*(up+.06*S.br*idle));
      B[b+2].rotation.set(-.35*walk-shoot*1.35,0,i?-wave*(.35+.45*sin(t*7)):0)});
    set(B[1],'y',S.hy*(1-shoot*.8),S.k(5));set(B[1],'x',S.hx*(1-shoot)-walk*.1*S.run,S.k(6));B[1].rotation.z=idle*sin(t*.9)*.05;
    camera.position.set(0,mix(.17,.93,shoot),mix(.46,.74,shoot));camera.rotation.x=walk*sin(phase*2)*.12;
    flash.scale.setScalar(shoot>.95&&t%2.6<.12?3.2:.5);
    tail.forEach((q,i)=>q.rotation.set(i?.17+.05*sin(t*1.6+i):-.55,sin(t*1.9-i*.5)*(.14+.1*walk),0));
    eyes.forEach(e=>e.scale.y=blink(S));flap.rotation.x=S.open*1.7}}
}
/* ---------- scenery: pines, boulders, tent, ferns ---------- */
const pine=(h,m='leaf')=>grp(mesh(new T.CylinderGeometry(.09,.13,h*.3,16),'deep',0,h*.15,0),...[0,1,2,3].map(i=>{const r=h*(.3-.06*i),q=lathe([[0,0],[r*.75,-.02],[r,.05],[r*.55,h*.14],[.03,h*.3],[0,h*.31]],m);q.position.y=h*(.2+.17*i);return q}));
const rock=(r,m='sup')=>{const g=new T.SphereGeometry(r,32,24),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),q=1+.13*sin(a*5/r*.6+1)*cos(c*4/r*.6)+.07*sin(b*6/r);p.setXYZ(i,a*q*1.15,b*q*.72,c*q)}g.computeVertexNormals();return grp(up(mesh(g,m),r*.5))};
const fern=(h,m='leaf2')=>tuft(13,m,{w:.2,bend:1.3,h,open:1.05,fold:.12});
const tent=()=>{const s=new T.Shape();s.moveTo(-1.05,0);s.quadraticCurveTo(-.35,.7,0,1.45);s.quadraticCurveTo(.35,.7,1.05,0);const g=new T.ExtrudeGeometry(s,{depth:1.7,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3,curveSegments:16}),d=new T.Shape();d.moveTo(-.42,0);d.quadraticCurveTo(-.15,.5,0,1.05);d.quadraticCurveTo(.15,.5,.42,0);const o=grp(at(mesh(g,'cloth'),0,.03,-.85),mesh(new T.ShapeGeometry(d,16),eyeM,0,.04,.9));o.rotation.y=-.45;return o};

return{
 lines:{hero:"Hi, I'm Yala. Pack's ready, let's hike.",impact:'Now that is a view.',work:'Every lead finds its trail. Pick a card.',research:'Hold still. Great light for a photo.',
  projects:'My camp gadgets. Pick one.',about:'Off duty. My favorite part.',contact:"That's the summit. Say hello!"},
 journey:['First, a degree in statistics.','Then a master\'s in Texas.','Do I look like a doctor?','A summer at BHG.','And I stayed.'],
 drift:'firefly',driftColor:'--leaf2',walks:true,colors:{fur:'#f3b65f',wicker:'#c9975c'},
 body,
 // [distance from the stop, depth, thing]
 scenery:{
  hero:[[2.4,-1.1,tent()],[3.5,-.2,fern(1)],[1.95,.5,rock(.36)],[4.9,-1.9,pine(3.4)],[1.15,-3,pine(4.2,'leaf2')]],
  impact:[[5.1,-3.2,pine(2.6)]],
  work:[[.75,-3.4,grp(pine(3.1),at(rock(.3),.75,0,.5))],[3.5,-2.2,fern(1.2,'leaf')]],
  research:[[.7,-3.4,pine(2.4,'leaf2')]],
  projects:[[5.2,-3,pine(2.7,'leaf2')]],
  journey:[[23.6,-1.9,pine(2.8)]],
  about:[[.9,-3.2,pine(3.2)],[4.7,-2.2,fern(1.2,'leaf')]],
  contact:[[2.5,-1.7,pine(3.5)],[3.4,.1,fern(1.1)],[4.5,-1.2,rock(.45)]]},
 // what is passed on the walk between two stops
 between:i=>[[0,-4.5,pine(2.6+i%3*.6,i%2?'leaf2':'leaf')],[2.6,-5.8,pine(3.6-i%2*.5,i%2?'leaf':'leaf2')],[1.4,-2.6,i%2?rock(.4):fern(1)]],
 step(a){a.puff(500,.12,.022);a.tone(160,95,.09,'sine',.005)} // the sound of one footstep: a soft pad
}};
