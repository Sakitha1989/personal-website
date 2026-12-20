/* guide-podda.js: everything that belongs to Podda, the little elephant: the body and its poses, what is said,
   the garden along the path. guide.js supplies the tools (h), the world and the scrolling.
   Another guide is another file like this one, its colours in site.css, and its name in data-guide on <html>. */
window.SiteGuide=h=>{
const{T,V,M,PI,sin,cos,min,max,clamp,mix,mesh,grp,at,up,ball,tube,ribbed,plant,cactusPot,ell,cap,smin,all,two,flat,rig,weave,eye,eyeM,makeHat,blink,set}=h;
const TRUNK={hero:1,impact:.8,projects:.7,journey:.35,about:.6,contact:1}; // how far the trunk is raised at each stop
function body(){
  const TR=[[0,1.5,1.28],[0,1.2,1.56],[0,.92,1.7],[0,.67,1.78],[0,.48,1.92],[0,.43,2.1]],TRr=[.28,.22,.18,.155,.135,.12],LEG=[[.4,.42],[-.4,.42],[.4,-.72],[-.4,-.72]];
  const P=[all(.3,ell([0,1.2,-.2],[.74,.67,1]),ell([0,1.35,-.1],[.6,.58,.75])),
    all(.28,ell([0,1.78,.8],[.68,.63,.62]),ell([0,2.1,.86],[.46,.36,.42]),ell([.27,1.52,1.08],[.28,.28,.3]),ell([-.27,1.52,1.08],[.28,.28,.3]),ell([0,1.3,1.05],[.2,.18,.26])),
    ...LEG.map(([x,z])=>flat(cap([x,.85,z],[x,.2,z],.28,.29))),...TR.slice(0,5).map((p,i)=>cap(p,TR[i+1],TRr[i],TRr[i+1]))];
  const D=(x,y,z)=>{let d=smin(P[0](x,y,z),P[1](x,y,z),.28);for(let i=2;i<6;i++)d=smin(d,P[i](x,y,z),.16);let t=P[6](x,y,z);for(let i=7;i<11;i++)t=min(t,P[i](x,y,z));return smin(d,t,.2)};
  const{g,B,on,surf}=rig([[0,1.1,-.2],[0,1.65,.45],...LEG.map(([x,z])=>[x,.85,z]),...TR.slice(0,5)],[-1,0,0,0,0,0,1,6,7,8,9],P,D,'ele',h.small()?.056:.046,[-1.05,-.07,-1.4],[1.05,2.65,2.3]);
  const eyes=two(s=>{const p=surf([0,1.8,.85],[.62*s,.06,.95]);return on(1,eye(.092),p.x*.985,p.y,p.z-.02)});
  const ears=two(s=>{
    const bend=(g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,(x*(1+.16*y)*.56+.46)*s,y*.66-.04-.12*max(0,-y)*(1-x),p.getZ(i)*.075-(x+.6)**2*.09+.03*sin(x*5+y*3)+k)}if(s<0){const a=g.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]}g.computeVertexNormals();return g};
    const inner=new T.SphereGeometry(1,40,28);inner.scale(.78,.78,.6);
    return on(1,grp(mesh(bend(new T.SphereGeometry(1,48,32),0),'ele'),mesh(bend(inner,.045),'ear')),.5*s,1.95,.62)});
  two(s=>on(1,grp(tube([V(0,0,0),V(.02*s,-.1,.12),V(.04*s,-.1,.27)],.05,'pale'),ball(.05,'pale',.04*s,-.1,.27)),.2*s,1.34,1.3));
  LEG.forEach(([x,z],i)=>[-.5,0,.5].forEach(a=>{const n=ball(.07,'pale');n.scale.set(1,.8,.5);n.rotation.y=a;on(2+i,n,x+sin(a)*.275,.1,z+cos(a)*.275)}));
  const tail=grp(tube([V(0,0,0),V(0,-.12,-.16),V(0,-.45,-.22)],.04,'ele'),ball(.08,'deep',0,-.52,-.22));on(0,tail,0,1.45,-1.1);
  const drape=(k,a,b,m)=>{const o=mesh(new T.SphereGeometry(1,56,20,0,PI*2,a,b),m);o.scale.set(.76*k,.79*k,.62*k);return o};
  on(0,grp(drape(1.035,0,1.35,M.cloth),drape(1.05,1.22,.16,'pale')),0,1.18,-.28);
  // lidded cane basket
  const rim=new T.TorusGeometry(.43,.04,12,48).rotateX(PI/2),lid=grp(at(weave(.43,.1,.01),0,.05,.42),at(mesh(new T.SphereGeometry(.42,40,12,0,PI*2,0,PI/2).scale(1,.34,1),'wicker'),0,.09,.42),ball(.06,'acc',0,.25,.42));
  on(0,grp(at(weave(.42,.46),0,.23,0),mesh(rim,'wicker',0,.46,0),mesh(new T.CircleGeometry(.4,32).rotateX(-PI/2),eyeM,0,.4,0),at(lid,0,.46,-.42)),0,1.86,-.42);
  const hat=on(1,makeHat(),0,2.4,.8);hat.rotation.x=-.12;let pose=0;
  return{g,hat,h:3.1,lead:.7,yaw:{hero:-.32,impact:.45,work:.25,research:-.5,projects:.45,journey:.5,about:.3,contact:-.3},from:o=>B[0].localToWorld(o.set(0,1.25,-.22)),
   update(S){const{t,s,walk,phase,live,hopT}=S,run=S.run;
    B[0].rotation.set(walk*run*.12,0,walk*sin(phase)*.045);B[0].position.y=B[0].userData.y+S.br*.012*(1-walk);
    [[2,.5],[3,1.5],[4,0],[5,1]].forEach(([b,o])=>{const a=phase+o*PI;B[b].rotation.x=-sin(a)*(.42+.25*run)*walk;B[b].position.y=B[b].userData.y+max(0,cos(a))*.11*walk});
    set(B[1],'y',S.hy,S.k(5));set(B[1],'x',S.hx+(s==='impact'?-.12*(1-walk):0)+walk*sin(phase*2)*.05,S.k(6));B[1].rotation.z=(1-walk)*sin(t*.9)*.04;
    pose=mix(pose,max((TRUNK[s]||0)*(1-walk),hopT<1?1:0),S.k(4));
    for(let i=0;i<5;i++){const b=B[6+i],q=t*1.5-i*.6;b.rotation.x=mix(sin(q)*.07+walk*sin(phase-i*.5)*.09,[-.95,-.5,-.38,-.3,-.35][i],pose);b.rotation.z=sin(t*(s==='hero'||s==='contact'?4.2:1.6)-i*.55)*mix(.05,.17,pose)*(live?1:0)}
    const flap=sin(t*(2+S.wind*9))*(.1+S.wind*.12)+walk*sin(phase*2)*.16+(hopT<1?sin(hopT*26)*.3:0);
    ears.forEach((e,i)=>{const k=i?-1:1;e.rotation.y=k*(.42+flap+S.wind*.22);e.rotation.z=k*flap*.15});
    eyes.forEach(e=>e.scale.y=blink(S));tail.rotation.z=sin(t*2.6)*.3;lid.rotation.x=-S.open*1.9}}
}
/* ---------- scenery: potted plants, cactus and round stones ---------- */
const tall=()=>plant('deep','leaf',{n:26,h:2.1,w:.15,bend:.35,open:.55},.55,.95),low=(pot='acc',leaf='leaf2')=>plant(pot,leaf,{n:20,h:1.2,w:.18,bend:.65,open:.85},.42,.6),
 mid=(pot='pale',leaf='leaf')=>plant(pot,leaf,{n:20,h:1.5,w:.14,bend:.4,open:.6},.42,.7),stone=(r,m='deep')=>up(ball(r,m,0,0,0),r);
return{
 lines:{hero:"Hi, I'm Podda. Scroll and I'll show you around.",impact:'A few of my favorites.',work:'Every lead finds its team. Pick a card.',research:'Hold on to your ears. This was the PhD.',
  projects:'Straight from my basket. Pick one.',about:'Off duty. My favorite part.',contact:"That's the tour. Say hello!"},
 journey:['First, a degree in statistics.','Then a master\'s in Texas.','Do I look like a doctor?','A summer at BHG.','And I stayed.'],
 room:.35, // wider than Yala: the pieces stand a little further off
 drift:'petal',driftColor:'--ear',colors:{fur:'#f3b65f',wicker:'#c9975c'},
 body,
 // [distance from the stop, depth, thing]
 scenery:{
  hero:[[2.4,-1.6,tall()],[3.5,-.2,low()],[1.95,.5,cactusPot('pale',.36)],[4.9,-1.9,stone(.5)],[1.15,-3,up(ribbed(.42,1.5,'deep',14),1.17)]],
  impact:[[5.1,-3.2,mid('deep')]],
  work:[[.75,-3.2,mid()],[3.8,-2.2,cactusPot('acc',.42)]],
  research:[[.7,-3.2,low('acc','leaf')]],
  projects:[[5.2,-3,mid('deep','leaf2')]],
  journey:[[23.6,-1.9,mid('deep','leaf2')]],
  about:[[.9,-3.2,mid('pale','leaf2')],[4.7,-2.2,low('deep','leaf')]],
  contact:[[2.5,-1.7,tall()],[3.4,.1,cactusPot('acc',.4)],[4.5,-1.2,stone(.4)]]},
 // what is passed on the walk between two stops
 between:i=>[[0,-4.5,i%2?mid('deep'):tall()],[2.6,-5.8,i%2?tall():mid('acc','leaf2')],[1.4,-2.6,i%2?stone(.35,'sup'):low('pale')]]
}};
