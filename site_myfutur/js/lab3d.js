/* My Futur : Labo 3D des TP. Vue 3D libre (rotation 360°, zoom, coupe, éclaté, couches), du plus grand au plus petit.
   Anatomie : BodyParts3D, © The Database Center for Life Science, licence CC Attribution 4.0 International. */
window.MFLab3D=function(c){"use strict";
var L=c.L,esc=c.esc,toast=c.toast,langLine=c.langLine||function(){return "";},S=c.S,saveFile=c.saveFile,fileName=c.fileName,reduced=c.reduced,ic=c.ic;
var THREE_URL="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
var T=null,host=null,cv=null,R=null,scene=null,cam=null,root=null,env=null,raf=0,alive=false,clock=0,last=0,dirty=true;
var cur=null,sel=null,hl=null,clip=null,labelsOn=true,autoRot=false,busy=false,aiTxt="",ro=null;
var st={scn:"corps",depth:0,dive:true,cut:0,axis:"x",exp:0,open:"0",pm:0};
var PKEY="myfutur.lab3d.perso";function persoList(){try{var a=JSON.parse(localStorage.getItem(PKEY)||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}}
function persoSave(a){try{localStorage.setItem(PKEY,JSON.stringify(a.slice(0,12)));return true;}catch(e){toast(L("Mémoire pleine : supprime une ancienne maquette.","Storage full: delete an old model."));return false;}}
try{var sv=JSON.parse(localStorage.getItem("myfutur.lab3d")||"null");if(sv)Object.keys(st).forEach(function(k){if(sv[k]!=null)st[k]=sv[k];});}catch(e){}
function save(){try{localStorage.setItem("myfutur.lab3d",JSON.stringify(st));}catch(e){}}
function imp(u){return (new Function("u","return import(u)"))(u);}
function loadThree(){return T?Promise.resolve(T):imp(THREE_URL).then(function(m){T=m;return m;});}
function mob(){try{return matchMedia("(max-width:860px)").matches;}catch(e){return false;}}
function dark(){var t=document.documentElement.getAttribute("data-theme");if(t)return t==="dark";try{return matchMedia("(prefers-color-scheme: dark)").matches;}catch(e){return false;}}

/* ------------------------------------------------------------ matériaux réalistes */
function M(o){o=o||{};var m=new T.MeshPhysicalMaterial({color:o.c||"#cccccc",roughness:o.r!=null?o.r:0.5,metalness:o.m||0,clearcoat:o.cc||0,clearcoatRoughness:o.ccr!=null?o.ccr:0.3,
  sheen:o.sh||0,sheenColor:new T.Color(o.shc||"#ffffff"),sheenRoughness:0.6,transmission:o.tr||0,thickness:o.th||0,ior:o.ior||1.45,transparent:!!(o.op!=null&&o.op<1)||!!o.tr,opacity:o.op!=null?o.op:1,
  side:o.ds?T.DoubleSide:T.FrontSide,emissive:new T.Color(o.em||"#000000"),emissiveIntensity:o.ei||1,flatShading:!!o.flat});
  if(o.tx&&TX[o.tx]){var t=TX[o.tx](),rp=o.rep||[1,1];["map","rough","bump"].forEach(function(k){if(!t[k])return;var c=t[k].clone();c.wrapS=c.wrapT=T.RepeatWrapping;c.repeat.set(rp[0],rp[1]);c.needsUpdate=true;c.userData.tx=1;
    if(k==="map"){m.map=c;m.color.set(o.tint||"#ffffff");}else if(k==="rough")m.roughnessMap=c;else{m.bumpMap=c;m.bumpScale=o.bs!=null?o.bs:(t.bs||1);}});}
  if(o.tr){m.transparent=true;m.depthWrite=false;}if(o.op!=null&&o.op<1)m.depthWrite=false;m.userData.baseOp=m.opacity;return m;}
var MAT={};
/* ------------------------------------------------------------ matières procédurales (bois, béton, métal brossé, circuit, verre dépoli, cuir, brique) */
var TXC={};function cvs(n,f){var c=document.createElement("canvas");c.width=c.height=n;f(c.getContext("2d"),n);var t=new T.CanvasTexture(c);t.userData.shared=true;return t;}
function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function noise(x,n,r,a,lo,hi,seed){var R2=rng(seed||3);for(var i=0;i<n*n*a;i++){var v=lo+R2()*(hi-lo)|0;x.fillStyle="rgba("+v+","+v+","+v+","+r+")";x.fillRect(R2()*n,R2()*n,1+R2()*2,1+R2()*2);}}
function txc(k,f){return function(){if(!TXC[k]){TXC[k]=f();var m=TXC[k].map;if(m)m.colorSpace=T.SRGBColorSpace;}return TXC[k];};}
var TX={
 wood:txc("wood",function(){var R2=rng(11);function draw(col){return function(x,n){x.fillStyle=col?"#A8743F":"#808080";x.fillRect(0,0,n,n);for(var i=0;i<90;i++){var y=R2()*n,w=1+R2()*3,d=col?(R2()<0.5?"rgba(90,52,22,":"rgba(196,140,82,"):(R2()<0.5?"rgba(40,40,40,":"rgba(200,200,200,");x.strokeStyle=d+(0.15+R2()*0.35)+")";x.lineWidth=w;x.beginPath();x.moveTo(0,y);for(var X=0;X<=n;X+=16)x.lineTo(X,y+Math.sin(X/40+i)*3+(R2()-0.5)*2);x.stroke();}
   if(col){for(var k=0;k<2;k++){var cx=R2()*n,cy=R2()*n;for(var r=14;r>2;r-=3){x.strokeStyle="rgba(80,44,18,.35)";x.lineWidth=1.5;x.beginPath();x.ellipse(cx,cy,r*2.2,r,0,0,7);x.stroke();}}}};}
   return {map:cvs(256,draw(1)),bump:cvs(256,draw(0)),bs:0.6};}),
 concrete:txc("concrete",function(){return {map:cvs(256,function(x,n){x.fillStyle="#B9B4AA";x.fillRect(0,0,n,n);noise(x,n,0.25,0.5,90,230,5);var R2=rng(9);for(var i=0;i<40;i++){x.fillStyle="rgba(60,60,60,.35)";x.beginPath();x.arc(R2()*n,R2()*n,0.6+R2()*1.8,0,7);x.fill();}}),
   bump:cvs(256,function(x,n){x.fillStyle="#808080";x.fillRect(0,0,n,n);noise(x,n,0.5,0.6,40,220,7);}),bs:1.2};}),
 brushed:txc("brushed",function(){var f=function(x,n){x.fillStyle="#9a9a9a";x.fillRect(0,0,n,n);var R2=rng(4);for(var i=0;i<1400;i++){var v=110+R2()*120|0;x.strokeStyle="rgba("+v+","+v+","+v+",.25)";x.lineWidth=0.6+R2();var y=R2()*n;x.beginPath();x.moveTo(R2()*n-60,y);x.lineTo(R2()*n+60,y);x.stroke();}};
   return {rough:cvs(256,f),bump:cvs(256,f),bs:0.15};}),
 pcb:txc("pcb",function(){var R2=rng(21);return {map:cvs(512,function(x,n){x.fillStyle="#1C4A2C";x.fillRect(0,0,n,n);x.strokeStyle="#3F8455";x.lineWidth=3;x.lineCap="round";for(var i=0;i<160;i++){var a=R2()*n,b=R2()*n,l=40+R2()*120;x.beginPath();x.moveTo(a,b);if(R2()<0.5){x.lineTo(a+l,b);x.lineTo(a+l+20,b+20);}else{x.lineTo(a,b+l);x.lineTo(a+20,b+l+20);}x.stroke();}
     x.fillStyle="#D9B44A";for(var k=0;k<220;k++){x.beginPath();x.arc(R2()*n,R2()*n,2.5,0,7);x.fill();}x.fillStyle="rgba(255,255,255,.75)";x.font="bold 13px monospace";for(var t=0;t<14;t++)x.fillText(["R","C","U","Q","J","L"][t%6]+(1+(R2()*40|0)),R2()*n,R2()*n);}),bs:0.4};}),
 frosted:txc("frosted",function(){var f=function(x,n){x.fillStyle="#8a8a8a";x.fillRect(0,0,n,n);noise(x,n,0.6,0.8,40,230,13);};return {rough:cvs(128,f),bump:cvs(128,f),bs:0.2};}),
 brick:txc("brick",function(){var f=function(col){return function(x,n){x.fillStyle=col?"#D6CFC2":"#303030";x.fillRect(0,0,n,n);var R2=rng(31);for(var r=0;r<8;r++)for(var c=0;c<4;c++){var off=r%2?32:0,v=col?150+R2()*40|0:200;x.fillStyle=col?"rgb("+v+","+(v*0.48|0)+","+(v*0.35|0)+")":"#d0d0d0";x.fillRect(c*64+off-64*(c*64+off>=n?1:0)+2,r*32+2,60,28);}if(col)noise(x,n,0.15,0.3,60,200,2);};};return {map:cvs(256,f(1)),bump:cvs(256,f(0)),bs:1.5};}),
 skin:txc("skin",function(){var f=function(x,n){x.fillStyle="#808080";x.fillRect(0,0,n,n);noise(x,n,0.35,0.7,70,190,17);};return {bump:cvs(128,f),rough:cvs(128,f),bs:0.3};})};
/* boîte à bords arrondis (chanfrein doux) */
var RBC={};function RB(w,h,d,r){r=Math.min(r!=null?r:Math.min(w,h,d)*0.08,w/2-1e-4,h/2-1e-4,d/2-1e-4);var k=[w,h,d,r].map(function(v){return v.toFixed(4);}).join();if(RBC[k])return RBC[k].clone();
  var sh=new T.Shape(),x=-w/2+r,y=-h/2+r,W=w-2*r,H=h-2*r;sh.moveTo(x,y-r);sh.lineTo(x+W,y-r);sh.absarc(x+W,y,r,-Math.PI/2,0);sh.lineTo(x+W+r,y+H);sh.absarc(x+W,y+H,r,0,Math.PI/2);sh.lineTo(x,y+H+r);sh.absarc(x,y+H,r,Math.PI/2,Math.PI);sh.lineTo(x-r,y);sh.absarc(x,y,r,Math.PI,Math.PI*1.5);
  var g=new T.ExtrudeGeometry(sh,{depth:Math.max(1e-4,d-2*r),bevelEnabled:true,bevelSize:r*0.98,bevelThickness:r,bevelSegments:3,curveSegments:4});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();RBC[k]=g;return g.clone();}
function lite(){try{return reduced()||(navigator.deviceMemory&&navigator.deviceMemory<=3)||(mob()&&(navigator.hardwareConcurrency||8)<=4)||/eco|lite/.test(document.documentElement.className);}catch(e){return false;}}

/* ------------------------------------------------------------ fond lumineux (studio) */
function studio(){var s=new T.Scene(),g=new T.BoxGeometry(1,1,1),wall=new T.MeshBasicMaterial({color:0x8a8f96,side:T.BackSide});var room=new T.Mesh(g,wall);room.scale.set(30,16,30);room.position.y=6;s.add(room);
  function lamp(x,y,z,sx,sy,sz,i){var m=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(i,i,i)}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);s.add(m);}
  lamp(0,13.5,0,10,0.2,10,7);lamp(-14.5,6,4,0.2,6,8,4);lamp(14.5,6,-4,0.2,6,8,3);lamp(0,6,14.5,8,6,0.2,2.5);var p=new T.PMREMGenerator(R);var t=p.fromScene(s,0.035).texture;p.dispose();return t;}

/* ------------------------------------------------------------ caméra orbitale (doigt, souris, molette) */
var orb={th:0.6,ph:1.25,r:3,tg:null,goal:null,min:0.05,max:20};
function camSet(){var t=orb.tg;cam.position.set(t.x+orb.r*Math.sin(orb.ph)*Math.sin(orb.th),t.y+orb.r*Math.cos(orb.ph),t.z+orb.r*Math.sin(orb.ph)*Math.cos(orb.th));cam.lookAt(t);
  cam.near=Math.max(0.002,orb.r*0.01);cam.far=orb.r*60+20;cam.updateProjectionMatrix();dirty=true;}
function frame(box,keep,th,ph){if(!box||box.isEmpty()||![box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z].every(isFinite))box=new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1,1,1));var s=box.getSize(new T.Vector3()),c2=box.getCenter(new T.Vector3()),rad=Math.max(Math.max(s.x,s.y,s.z)*0.62,s.length()*0.5),fit=rad/Math.sin(cam.fov*Math.PI/360)*(cam.aspect<1?1.15/Math.max(0.55,cam.aspect):1)*0.95;
  fly(c2,Math.max(orb.min,fit),keep,th,ph);}
function fly(tg,r,keepAngle,th,ph){var a={tg:orb.tg.clone(),r:orb.r,th:orb.th,ph:orb.ph},b={tg:tg.clone(),r:r,th:th!=null?th:orb.th,ph:ph!=null?ph:orb.ph};
  if(reduced()){orb.tg.copy(b.tg);orb.r=b.r;orb.th=b.th;orb.ph=b.ph;camSet();return;}var t0=performance.now();orb.goal=function(now){var k=Math.min(1,(now-t0)/700),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    orb.tg.lerpVectors(a.tg,b.tg,e);orb.r=a.r+(b.r-a.r)*e;orb.th=a.th+(b.th-a.th)*e;orb.ph=a.ph+(b.ph-a.ph)*e;camSet();if(k>=1)orb.goal=null;};}
var ptr={},pin=null,moved=0,downAt=0;
function pos(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
function pdown(e){cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);ptr[e.pointerId]=pos(e);moved=0;downAt=performance.now();autoRotStop();var k=Object.keys(ptr);
  if(k.length===2){var a=ptr[k[0]],b=ptr[k[1]];pin={d:Math.hypot(a[0]-b[0],a[1]-b[1]),r:orb.r,m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};}}
function pmove(e){if(!(e.pointerId in ptr))return;var p=pos(e),o=ptr[e.pointerId],k=Object.keys(ptr);ptr[e.pointerId]=p;var dx=p[0]-o[0],dy=p[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);
  if(k.length===2&&pin){var a=ptr[k[0]],b=ptr[k[1]],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];orb.r=clampR(pin.r*pin.d/Math.max(1,d));pan(m[0]-pin.m[0],m[1]-pin.m[1]);pin.m=m;camSet();onZoom();return;}
  if(e.buttons===2||e.shiftKey){pan(dx,dy);camSet();return;}
  orb.th-=dx*0.008;orb.ph=Math.max(0.05,Math.min(Math.PI-0.05,orb.ph-dy*0.008));camSet();}
function pup(e){var was=ptr[e.pointerId];delete ptr[e.pointerId];if(Object.keys(ptr).length<2)pin=null;if(was&&moved<8&&performance.now()-downAt<450)pick(pos(e));}
function pan(dx,dy){var s=orb.r*Math.tan(cam.fov*Math.PI/360)*2/Math.max(1,cv.clientHeight),x=new T.Vector3().setFromMatrixColumn(cam.matrix,0),y=new T.Vector3().setFromMatrixColumn(cam.matrix,1);
  orb.tg.addScaledVector(x,-dx*s).addScaledVector(y,dy*s);}
function clampR(r){return Math.max(orb.min,Math.min(orb.max,r));}
function wheel(e){e.preventDefault();autoRotStop();orb.r=clampR(orb.r*Math.exp(e.deltaY*0.0012));camSet();onZoom();}
function zoomBy(k){autoRotStop();fly(orb.tg,clampR(orb.r*k),true);setTimeout(onZoom,720);}
function key(e){if(!alive||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;var k=e.key;
  if(k==="ArrowLeft"){orb.th+=0.12;camSet();}else if(k==="ArrowRight"){orb.th-=0.12;camSet();}else if(k==="ArrowUp"){orb.ph=Math.max(0.05,orb.ph-0.1);camSet();}else if(k==="ArrowDown"){orb.ph=Math.min(Math.PI-0.05,orb.ph+0.1);camSet();}
  else if(k==="+"||k==="="){zoomBy(0.8);}else if(k==="-"){zoomBy(1.25);}else return;e.preventDefault();}
function autoRotStop(){if(autoRot){autoRot=false;btnState();}}

/* ------------------------------------------------------------ sélection d'une pièce */
var ray=null;
function pickables(){var out=[];root.traverse(function(o){if(o.isMesh&&o.visible&&o.userData.label&&!o.userData.noPick){var m=o.material,op=m&&m.opacity!=null?m.opacity:1;if(op>0.2&&visibleUp(o))out.push(o);}});return out;}
function visibleUp(o){while(o){if(!o.visible)return false;o=o.parent;}return true;}
function pick(p){if(!root)return;ray=ray||new T.Raycaster();var v=new T.Vector2(p[0]/cv.clientWidth*2-1,-(p[1]/cv.clientHeight)*2+1);ray.setFromCamera(v,cam);
  var hits=ray.intersectObjects(pickables(),false).filter(function(h){return !(st.cut>0.001&&clip&&clip.distanceToPoint(h.point)<-1e-4);});
  if(!hits.length){select(null);return;}var h=hits[0],o=h.object,part=o.userData.parts?partAt(o,h.faceIndex):null;select(o,part,h.point);if(o.userData.onTap){o.userData.onTap();dirty=true;}}
function partAt(o,fi){var ps=o.userData.parts,i0=fi*3,lo=0,hi=ps.length-1;while(lo<hi){var mid=(lo+hi+1)>>1;if(ps[mid].i<=i0)lo=mid;else hi=mid-1;}return ps[lo];}
function select(o,part,pt){if(hl){hl.parent&&hl.parent.remove(hl);hl.geometry&&hl.userData.own&&hl.geometry.dispose();hl=null;}
  if(!o){sel=null;panel();dirty=true;return;}
  var lab=part?part.l:o.userData.label,info=(part?INFO[part.l]||INFO[baseName(part.l)]:o.userData.info||INFO[o.userData.label]||INFO[baseName(o.userData.label)])||layerInfo(o.userData.layer);
  sel={o:o,part:part,label:lab,info:info||"",grp:part?part.g:o.userData.group,layer:o.userData.layer,pt:pt};aiTxt="";
  // surbrillance
  var g;if(part){g=new T.BufferGeometry();g.setAttribute("position",o.geometry.getAttribute("position"));g.setAttribute("normal",o.geometry.getAttribute("normal"));
    g.setIndex(new T.BufferAttribute(o.geometry.index.array.slice(part.i,part.i+part.n),1));hl=new T.Mesh(g,MAT.hl);hl.userData.own=true;}
  else{hl=new T.Mesh(o.geometry,MAT.hl);}
  hl.matrixAutoUpdate=false;hl.matrix.copy(o.matrixWorld);hl.renderOrder=999;hl.userData.noPick=true;scene.add(hl);
  if(st.open==="0"&&mob())st.open="1";panel();dirty=true;}
function baseName(l){return String(l||"").replace(/ (gauche|droite?)$/,"");}

/* ------------------------------------------------------------ étiquettes HTML accrochées aux pièces */
var tags=[];
function setTags(list){var box=host.querySelector(".l3-tags");box.innerHTML="";tags=(list||[]).map(function(t){var d=document.createElement("button");d.type="button";d.className="l3-tag";d.textContent=t.l;d.tabIndex=-1;
  d.onclick=function(){if(t.o)select(t.o,t.part||null,t.p);};box.appendChild(d);return {el:d,p:t.p,o:t.o};});dirty=true;}
var _v=null;function placeTags(){if(!tags.length)return;_v=_v||new T.Vector3();var w=cv.clientWidth,h=cv.clientHeight,used=[];
  tags.forEach(function(t){if(!t.wd)t.wd=t.el.offsetWidth||(t.el.textContent.length*6.5+22);if(!labelsOn||(t.o&&!visibleUp(t.o))){t.el.style.display="none";return;}_v.copy(t.p);if(t.o&&t.o.parent)t.o.parent.localToWorld(_v.copy(t.p));_v.project(cam);
    if(_v.z>1||_v.z<-1){t.el.style.display="none";return;}var x=Math.round((_v.x+1)/2*w),y=Math.round((1-_v.y)/2*h),hit=used.some(function(r){return x<r[0]+r[2]+4&&x+t.wd+4>r[0]&&Math.abs(y-r[1])<20;});
    if(hit){t.el.style.display="none";return;}used.push([x,y,t.wd]);t.el.style.display="";t.el.style.transform="translate("+x+"px,"+y+"px)";});}

/* ------------------------------------------------------------ couches, profondeur, coupe, éclaté */
function layers(){return cur&&cur.layers||[];}
function core(){return layers().filter(function(l){return !l.extra;});}
function applyDepth(){var ls=layers();if(!ls.length)return;var cs=core(),n=cs.length,d=st.depth*(n-1);
  ls.forEach(function(l){if(l.off){setVis(l,false);return;}var i=cs.indexOf(l);var op=(i<0||i>=n-1)?1:Math.max(0,Math.min(1,1-(d-i)*1.15));op*=l.max!=null?l.max:1;setVis(l,op>0.02);setOp(l,op);});dirty=true;}
function setVis(l,v){(l.objs||[]).forEach(function(o){o.visible=v;});}
function setOp(l,op){(l.objs||[]).forEach(function(o){o.traverse(function(m){if(!m.isMesh||!m.material)return;var ms=Array.isArray(m.material)?m.material:[m.material];ms.forEach(function(mt){var b=mt.userData.baseOp!=null?mt.userData.baseOp:1,v=b*op;
  mt.opacity=v;var tr=v<0.999||mt.transmission>0;if(mt.transparent!==tr){mt.transparent=tr;mt.needsUpdate=true;}mt.depthWrite=!tr;});});});}
function onZoom(){if(!cur||!st.dive||!cur.dive)return;var dv=cur.dive,k=(dv.far-orb.r)/(dv.far-dv.near);k=Math.max(0,Math.min(1,k));if(Math.abs(k-st.depth)>0.01){st.depth=k;applyDepth();var s=host.querySelector("#l3-depth");if(s)s.value=Math.round(k*100);depthLabel();}}
function depthLabel(){var ls=core(),o=host.querySelector("#l3-dl");if(!o||!ls.length)return;var i=Math.min(ls.length-1,Math.round(st.depth*(ls.length-1)));o.textContent=ls[i].name;}
function applyCut(){if(!clip)clip=new T.Plane();var box=cur&&cur.box;if(!box||st.cut<0.001){R.clippingPlanes=[];dirty=true;return;}
  var n={x:new T.Vector3(-1,0,0),y:new T.Vector3(0,-1,0),z:new T.Vector3(0,0,-1)}[st.axis],mn=box.min[st.axis],mx=box.max[st.axis];clip.set(n,mx-(mx-mn)*st.cut);R.clippingPlanes=[clip];dirty=true;}
function applyExp(){if(!cur)return;var c0=cur.expCenter||(cur.box?cur.box.getCenter(new T.Vector3()):new T.Vector3());
  (cur.exp||[]).forEach(function(o){if(!o.userData.home){o.userData.home=o.position.clone();var b=new T.Box3().setFromObject(o),cc=b.getCenter(new T.Vector3());o.userData.dir=o.userData.expDir?new T.Vector3().fromArray(o.userData.expDir):cc.sub(c0);}
    o.position.copy(o.userData.home).addScaledVector(o.userData.dir,st.exp*(cur.expK||1.2));});
  if(hl&&sel)hl.matrix.copy(sel.o.matrixWorld);dirty=true;}

/* ------------------------------------------------------------ anatomie : données réelles par couche */
var ANAT={skin:{name:"Peau",c:"#8A5A3C"},muscle:{name:"Muscles",c:"#9B2D25"},bone:{name:"Squelette",c:"#E8DCC2"},organ:{name:"Organes",c:"#B4544A"},artery:{name:"Artères",c:"#B3121F"},vein:{name:"Veines",c:"#24418F"},nerve:{name:"Nerfs",c:"#E3C35A"}};
var OC={"Cœur":"#8E1B1F","Cerveau":"#DDB0A3","Foie":"#6A2617","Poumon gauche":"#C9827F","Poumon droit":"#C9827F","Œil":"#F1EEE6"};
var OSC={"Artères coronaires":"#C1121F","Veines du cœur":"#2B4A9B","Valves cardiaques":"#EFE3C8","Piliers du cœur":"#A2322C","Artères hépatiques":"#C1121F","Veine porte":"#3B3F9B","Veines hépatiques":"#2B4A9B","Voies biliaires":"#5C8A3A",
  "Tissu du foie":"#6A2617","Bronches":"#E7D3C1","Artères pulmonaires":"#2F5FB0","Veines pulmonaires":"#B3121F","Enveloppe du poumon":"#D9918B","Intestin grêle":"#E0A08A","Estomac":"#D88C7E","Gros intestin (côlon)":"#C99577","Pancréas":"#E3B27F",
  "Rein gauche":"#7A2A22","Rein droit":"#7A2A22","Langue":"#C65F6A","Rate":"#5A1E2E","Vessie":"#E2C48A","Moelle épinière":"#F0E2A8","Trachée":"#E7D3C1","Vésicule biliaire":"#4E7A33","Œsophage":"#C9786B","Voies biliaires du foie gauche":"#5C8A3A",
  "Substance blanche":"#F2E9DD","Cervelet":"#D49A8A","Tronc cérébral":"#E1BFA8","Ventricules cérébraux":"#9DC3E0","Thalamus et hypothalamus":"#C98F8F","Noyaux gris centraux":"#B98A80","Système limbique":"#CF8E7C",
  "Cornée":"#DDEAF2","Iris":"#4B2E1E","Cristallin":"#F4EED0","Sclère":"#F3F0EA","Corps vitré":"#E6EEF2","Choroïde":"#5B2320"};
function fetchBin(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();}).then(function(buf){var b=new Uint8Array(buf);
  if(b[0]===0x1f&&b[1]===0x8b){if(!window.DecompressionStream)throw {code:"old"};return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();}return buf;});}
function parseBin(buf){var dv=new DataView(buf),n=dv.getUint32(4,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n))),off=8+n,out=[];
  h.m.forEach(function(m){var nv=m[3],ni=m[4],isz=m[5],q=new Uint16Array(buf,off,nv*3);off+=nv*6;var idx=isz===4?new Uint32Array(buf,off,ni):new Uint16Array(buf.slice(off,off+ni*2));off+=ni*isz;off+=(4-(off%4))%4;
    out.push({id:m[0],l:m[1],g:m[2],q:q,idx:idx});});return {lo:h.lo,hi:h.hi,m:out};}
/* mm, z en haut → mètres, y en haut, face vers +z */
function toPos(q,lo,hi,arr,o){for(var i=0;i<q.length;i+=3){var x=lo[0]+q[i]/65535*(hi[0]-lo[0]),y=lo[1]+q[i+1]/65535*(hi[1]-lo[1]),z=lo[2]+q[i+2]/65535*(hi[2]-lo[2]);arr[o++]=x/1000;arr[o++]=z/1000;arr[o++]=-y/1000;}return o;}
function mergeParts(list,lo,hi){var nv=0,ni=0;list.forEach(function(p){nv+=p.q.length/3;ni+=p.idx.length;});var pos=new Float32Array(nv*3),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni),o=0,io=0,base=0,parts=[];
  list.forEach(function(p){toPos(p.q,lo,hi,pos,o);o+=p.q.length;parts.push({i:io,n:p.idx.length,l:p.l,g:p.g});for(var k=0;k<p.idx.length;k++)idx[io++]=p.idx[k]+base;base+=p.q.length/3;});
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingSphere();return {g:g,parts:parts};}
async function buildBody(api){
  var grp=new T.Group(),LAY=["skin","muscle","bone","organ","artery","vein","nerve"],ls={},cache=window.__mfAnat||(window.__mfAnat={});
  var prog=api.progress;var done=0;
  function mat(k){var a=ANAT[k];return M({c:a.c,r:k==="bone"?0.62:k==="skin"?0.58:0.42,cc:k==="muscle"||k==="organ"?0.35:k==="artery"||k==="vein"?0.5:0,ccr:0.35,sh:k==="skin"?0.7:k==="muscle"?0.5:0,shc:k==="skin"?"#E0A486":"#E07A6E"});}
  async function get(k){if(!cache[k])cache[k]=fetchBin("data/anat/"+k+".bin.gz?v=53").then(parseBin);var r=await cache[k];done++;prog(done/LAY.length);return r;}
  var lays=[];
  for(var i=0;i<LAY.length;i++){var k=LAY[i],d;try{d=await get(k);}catch(e){if(e&&e.code==="old")throw e;continue;}if(!alive)return null;var objs=[];
    if(k==="organ"){d.m.forEach(function(p){var gname=p.g||"",col=OSC[p.l]||OC[gname]||"#B4544A",env=p.l==="Enveloppe du poumon";
        var mm=mergeParts([p],d.lo,d.hi),mesh=new T.Mesh(mm.g,M({c:col,r:env?0.5:0.36,cc:env?0.2:0.6,ccr:0.25,op:env?0.32:1,sh:0.2,shc:"#ffd0c8",ds:env}));
        mesh.userData={label:p.l,group:gname,layer:"organ"};if(env)mesh.renderOrder=2;objs.push(mesh);grp.add(mesh);});}
    else{var mm2=mergeParts(d.m,d.lo,d.hi),mesh2=new T.Mesh(mm2.g,mat(k));mesh2.userData={label:ANAT[k].name,layer:k,parts:mm2.parts.length>1?mm2.parts:null};objs.push(mesh2);grp.add(mesh2);}
    lays.push({id:k,name:ANAT[k].name,objs:objs});}
  // ordre de pelage : peau → muscles → squelette → organes (vaisseaux et nerfs restent visibles sous la peau quand on les active)
  var order=["skin","muscle","bone","organ"],L1=order.map(function(k){return lays.filter(function(l){return l.id===k;})[0];}).filter(Boolean);
  var extra=lays.filter(function(l){return order.indexOf(l.id)<0;});extra.forEach(function(l){l.off=true;l.extra=true;});
  grp.position.y=0;var box=new T.Box3().setFromObject(grp);
  // étiquettes principales
  function cen(o){var b=new T.Box3().setFromObject(o);return b.getCenter(new T.Vector3());}
  var tg=[];grp.children.forEach(function(o){var l=o.userData.label;if(["Estomac","Foie","Rate","Rein gauche","Rein droit","Vessie","Intestin grêle","Gros intestin (côlon)","Pancréas"].indexOf(l)>=0&&!tg.some(function(t){return t.l===l;}))tg.push({l:l,o:o,p:cen(o)});});
  [["Cœur","Cœur"],["Cerveau","Cerveau"],["Poumon gauche","Poumon gauche"],["Poumon droit","Poumon droit"]].forEach(function(g2){var ob=grp.children.filter(function(o){return o.userData.group===g2[0];});if(!ob.length)return;var b=new T.Box3();ob.forEach(function(o){b.expandByObject(o);});tg.push({l:g2[1],o:ob[0],p:b.getCenter(new T.Vector3())});});
  return {root:grp,layers:L1.concat(extra),box:box,tags:tg,dive:{far:box.getSize(new T.Vector3()).y*1.9,near:box.getSize(new T.Vector3()).y*0.35},
    levels:[{id:"all",name:"Corps entier",go:function(){isolate(null);frame(box);}},
      {id:"head",name:"Tête et cerveau",go:function(){isolate("Cerveau");}},{id:"thorax",name:"Thorax : cœur et poumons",go:function(){isolate(["Cœur","Poumon gauche","Poumon droit"]);}},
      {id:"heart",name:"Cœur en détail",go:function(){isolate("Cœur");}},{id:"liver",name:"Foie et voies biliaires",go:function(){isolate("Foie");}},{id:"eye",name:"Œil",go:function(){isolate("Œil");}},
      {id:"dig",name:"Système digestif",go:function(){isolate(["Langue","Œsophage","Estomac","Foie","Vésicule biliaire","Voies biliaires du foie gauche","Pancréas","Intestin grêle","Gros intestin (côlon)"]);}},
      {id:"resp",name:"Système respiratoire",go:function(){isolate(["Trachée","Poumon gauche","Poumon droit"]);}},
      {id:"uri",name:"Système urinaire",go:function(){isolate(["Rein gauche","Rein droit","Vessie"]);}},
      {id:"nerv",name:"Système nerveux",go:function(){isolate(["Cerveau","Moelle épinière"],["nerve"]);}},
      {id:"cardio",name:"Cœur et vaisseaux",go:function(){isolate(["Cœur"],["artery","vein"]);}},
      {id:"cut",name:"Organes en coupe (rein, os, peau, dent…)",go:function(){api.go("tissus");}},
      {id:"cell",name:"Niveau cellulaire",go:function(){api.go("cellule");}}],
    focusGroups:function(names){return grp.children.filter(function(o){return names.indexOf(o.userData.group)>=0;});}};
}
var iso=null;
function isolate(g,extraL){if(!cur||!cur.focusGroups)return;var names=g?(Array.isArray(g)?g:[g]):null;iso=names;
  cur.exp=[];var b=new T.Box3();cur.root.children.forEach(function(o){var inG=!names||names.indexOf(o.userData.group)>=0||(!o.userData.group&&o.userData.layer==="organ"&&names.indexOf(o.userData.label)>=0);o.userData.isoHide=names&&!inG;if(names&&inG){b.expandByObject(o);cur.exp.push(o);}});
  layers().forEach(function(l){l.objs.forEach(function(o){if(o.userData.isoHide)o.visible=false;});});
  if(names){layers().forEach(function(l){(l.objs||[]).forEach(function(o){o.visible=(!o.userData.isoHide&&o.userData.layer==="organ")||(!!extraL&&extraL.indexOf(o.userData.layer)>=0);if(o.visible&&o.userData.layer!=="organ")setOp(l,1);});});
    if(extraL)layers().forEach(function(l){if(extraL.indexOf(l.id)>=0)l.objs.forEach(function(o){b.expandByObject(o);});});cur.expCenter=b.getCenter(new T.Vector3());cur.expK=1.4;frame(b);cur.box=b.clone();stage(b);}
  else{cur.box=new T.Box3().setFromObject(cur.root);cur.exp=[];applyDepth();stage(cur.box);}
  st.exp=0;applyExp();applyCut();select(null);panel();}

/* ------------------------------------------------------------ textes de cours (mes connaissances) */
var INFO={"Peau":"Plus grand organe du corps (environ 2 m² chez l'adulte). Trois couches : épiderme, derme et hypoderme. Elle protège, règle la température et porte le sens du toucher.",
 "Muscles":"Environ 600 muscles squelettiques, attachés aux os par des tendons. Ils ne savent que tirer : chaque mouvement vient d'un muscle qui se contracte pendant que son antagoniste se relâche.",
 "Squelette":"206 os chez l'adulte. Il soutient le corps, protège les organes (crâne, cage thoracique), fabrique les cellules du sang dans la moelle osseuse et stocke le calcium.",
 "Organes":"Les viscères : chaque organe assure une fonction (pomper le sang, échanger les gaz, digérer, filtrer…). Touche un organe pour le découvrir.",
 "Artères":"Elles emportent le sang du cœur vers les organes. Paroi épaisse et élastique qui supporte la pression ; c'est ce qu'on sent quand on prend le pouls.",
 "Veines":"Elles ramènent le sang vers le cœur. Pression faible : des valvules empêchent le sang de redescendre, aidées par la contraction des muscles des jambes.",
 "Nerfs":"Câbles du système nerveux : ils portent l'influx entre la moelle épinière et le corps, dans les deux sens (ordres moteurs, informations sensitives).",
 "Oreillette droite":"Reçoit le sang pauvre en oxygène venant du corps (veines caves) et le pousse vers le ventricule droit à travers la valve tricuspide.",
 "Ventricule droit":"Envoie le sang vers les poumons par l'artère pulmonaire. Paroi plus fine que le ventricule gauche : la circulation pulmonaire est à basse pression.",
 "Oreillette gauche":"Reçoit le sang riche en oxygène venant des poumons (veines pulmonaires) et le fait passer dans le ventricule gauche par la valve mitrale.",
 "Ventricule gauche":"La chambre la plus puissante : sa paroi épaisse propulse le sang dans l'aorte puis dans tout le corps (pression d'environ 120 mmHg).",
 "Valves cardiaques":"Quatre valves (tricuspide, pulmonaire, mitrale, aortique) qui s'ouvrent dans un seul sens. Leur fermeture fait les bruits du cœur « poum-tac ».",
 "Piliers du cœur":"Muscles papillaires : ils tendent les cordages qui retiennent les valves tricuspide et mitrale pendant la contraction.",
 "Artères coronaires":"Elles nourrissent le muscle du cœur lui-même. Si l'une se bouche, une partie du cœur manque d'oxygène : c'est l'infarctus.",
 "Veines du cœur":"Elles récupèrent le sang du muscle cardiaque et le déversent dans l'oreillette droite par le sinus coronaire.",
 "Lobe frontal":"Réflexion, décision, langage parlé (aire de Broca) et commande des mouvements volontaires (cortex moteur).",
 "Lobe pariétal":"Toucher, position du corps dans l'espace, calcul et attention.","Lobe temporal":"Audition, mémoire et compréhension du langage (aire de Wernicke).","Lobe occipital":"Vision : il analyse les images venues des yeux.",
 "Cervelet":"Équilibre, coordination et précision des mouvements, apprentissage des gestes (vélo, écriture).","Tronc cérébral":"Relie le cerveau à la moelle épinière et commande les fonctions vitales automatiques : respiration, rythme cardiaque, déglutition.",
 "Thalamus et hypothalamus":"Le thalamus trie les informations sensorielles ; l'hypothalamus règle la faim, la soif, la température et les hormones (via l'hypophyse).",
 "Système limbique":"Émotions et mémoire : l'hippocampe fabrique les souvenirs, le gyrus cingulaire participe aux émotions et à l'attention.","Noyaux gris centraux":"Ils filtrent et règlent les mouvements ; leur atteinte donne par exemple la maladie de Parkinson.",
 "Ventricules cérébraux":"Cavités remplies de liquide cérébro-spinal, qui amortit et nourrit le cerveau.","Substance blanche":"Les fibres (axones gainés de myéline) qui relient les régions du cerveau entre elles.","Cortex cérébral":"La couche externe, plissée, de matière grise : environ 16 milliards de neurones.",
 "Tissu du foie":"Le plus gros organe interne (1,5 kg). Il fabrique la bile, stocke le sucre (glycogène), fabrique des protéines du sang et détoxifie l'organisme. Découpé en 8 segments chirurgicaux.",
 "Veine porte":"Elle apporte au foie le sang venant de l'intestin, chargé des nutriments de la digestion.","Veines hépatiques":"Elles drainent le foie vers la veine cave inférieure.","Artères hépatiques":"Elles apportent au foie le sang riche en oxygène.","Voies biliaires":"Elles conduisent la bile du foie vers la vésicule biliaire puis vers l'intestin.",
 "Bronches":"L'arbre bronchique : la trachée se divise en bronches de plus en plus fines (plus de 20 divisions) jusqu'aux alvéoles.","Artères pulmonaires":"Elles portent le sang pauvre en oxygène du cœur vers les poumons (seules artères à porter du sang « bleu »).",
 "Veines pulmonaires":"Elles ramènent le sang oxygéné des poumons à l'oreillette gauche.","Enveloppe du poumon":"Volume du poumon. Il contient environ 300 millions d'alvéoles, soit près de 70 m² de surface d'échange entre l'air et le sang.",
 "Estomac":"Poche musclée qui brasse les aliments avec un suc acide (pH 1 à 2) et commence la digestion des protéines.","Intestin grêle":"6 à 7 m de long : la digestion s'y termine et les nutriments passent dans le sang grâce aux villosités.",
 "Gros intestin (côlon)":"Environ 1,5 m : il réabsorbe l'eau et forme les selles ; il abrite des milliards de bactéries utiles (microbiote).","Pancréas":"Double rôle : il verse des enzymes digestives dans l'intestin et libère l'insuline et le glucagon qui règlent le sucre du sang.",
 "Rein":"Il filtre environ 180 litres de sang par jour et produit 1,5 litre d'urine. Il règle aussi l'eau, le sel et la tension.","Rate":"Elle filtre le sang, détruit les vieux globules rouges et participe à l'immunité.","Vessie":"Réservoir de l'urine (environ 400 à 600 ml).",
 "Moelle épinière":"Prolongement du système nerveux central dans la colonne vertébrale ; elle gère aussi les réflexes.","Trachée":"Tube renforcé d'anneaux de cartilage qui conduit l'air du larynx aux bronches.","Œsophage":"Tube musculaire de 25 cm qui pousse les aliments vers l'estomac par ondes (péristaltisme).",
 "Vésicule biliaire":"Elle stocke et concentre la bile, puis la libère pendant le repas pour digérer les graisses.","Langue":"Muscle très mobile : goût, mastication, déglutition et parole.",
 "Cornée":"Fenêtre transparente à l'avant de l'œil : c'est elle qui fait l'essentiel de la mise au point.","Cristallin":"Lentille souple qui change de forme pour voir net de près ou de loin (accommodation).","Iris":"Muscle coloré qui règle l'ouverture de la pupille selon la lumière.",
 "Sclère":"Le « blanc de l'œil » : enveloppe solide qui protège le globe.","Corps vitré":"Gel transparent qui remplit l'œil et garde sa forme.","Choroïde":"Couche riche en vaisseaux qui nourrit la rétine.",
 "Fémur":"L'os le plus long et le plus solide du corps : il supporte le poids lors de la marche.","Humérus":"L'os du bras, entre l'épaule et le coude.","Tibia":"L'os principal de la jambe, qui porte le poids ; on le sent sous la peau devant la jambe.",
 "Scapula (omoplate)":"Os plat de l'épaule sur lequel s'attachent de nombreux muscles du bras.","Clavicule":"Elle relie le bras au tronc ; c'est l'os le plus souvent fracturé.","Os coxal":"Os du bassin, il porte la cavité où s'emboîte la tête du fémur.",
 "Grand fessier":"Le plus gros muscle du corps : il étend la hanche (se lever, monter un escalier, courir).","Deltoïde":"Muscle de l'épaule qui lève le bras sur le côté.","Grand pectoral":"Muscle de la poitrine : il rapproche le bras du corps (pompes).",
 "Diaphragme":"Muscle principal de la respiration : en se contractant il descend, le thorax s'agrandit et l'air entre.","Trapèze":"Il soulève et tire les épaules en arrière, et tient la tête.","Droit fémoral (quadriceps)":"Partie du quadriceps : il étend le genou (shooter dans un ballon)."};
function layerInfo(k){return k&&ANAT[k]?INFO[ANAT[k].name]:"";}

/* ------------------------------------------------------------ scènes */
var SCN=[["corps",L("Corps humain","Human body"),"Anatomie"],["tissus",L("Organes en coupe","Organs in section"),"Anatomie"],["cellule",L("Cellule","Cell"),"Biologie"],["phys",L("Physique","Physics"),"Physique"],["chimie",L("Chimie","Chemistry"),"Chimie"],["elec",L("Électronique","Electronics"),"Électronique"],
  ["info",L("Ordinateur","Computer"),"Informatique"],["archi",L("Bâtiment","Building"),"Architecture"],["meca",L("Moteur","Engine"),"Ingénierie"],["perso",L("Sur mesure","Custom"),"Maquette sur mesure"]];
function apply(o){if(!cur)return;["exp","layers","anim","expK","expCenter","dive","note","speed"].forEach(function(k){cur[k]=o[k];});cur.paused=false;cur.box=o.box||new T.Box3().setFromObject(o.group||cur.root);cur.box0=cur.box.clone();
  shadows(o.group);stage(cur.box);select(null);setTags(o.tags||[]);st.exp=0;st.cut=0;st.depth=o.depth0||0;applyExp();applyCut();applyDepth();status("");if(o.fit!==false)frame(o.frameBox||cur.box,false,o.th,o.ph);panel();}
var ground=null,blob=null,key1=null;
function stage(box){if(!scene||!box||box.isEmpty())return;var s=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),m=Math.max(s.x,s.y,s.z,0.05);
  if(!ground){ground=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:dark()?0.45:0.22}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.userData.noPick=true;ground.material.userData.shared=true;scene.add(ground);
    var bt=cvs(128,function(x,n){var g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,"rgba(0,0,0,.55)");g.addColorStop(0.55,"rgba(0,0,0,.18)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,n,n);});
    blob=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false,opacity:dark()?0.8:0.5}));blob.rotation.x=-Math.PI/2;blob.userData.noPick=true;blob.material.userData.shared=true;blob.renderOrder=-1;scene.add(blob);}
  var y=box.min.y-m*0.004;ground.position.set(c.x,y,c.z);ground.scale.set(m*8,m*8,1);blob.position.set(c.x,y+m*0.001,c.z);blob.scale.set(Math.max(s.x,0.02)*1.5,Math.max(s.z,0.02)*1.5,1);
  if(key1){key1.position.set(c.x+m*1.2,c.y+m*2.4,c.z+m*1.5);key1.target.position.copy(c);key1.target.updateMatrixWorld();if(key1.castShadow){var sc=key1.shadow.camera,e=m*1.3;sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.near=m*0.2;sc.far=m*6;sc.updateProjectionMatrix();key1.shadow.bias=-0.0004;key1.shadow.normalBias=m*0.004;key1.shadow.needsUpdate=true;}}
  dirty=true;}
function shadows(o){if(!o||!R||!R.shadowMap.enabled)return;o.traverse(function(m){if(!m.isMesh||m.userData.noShadow)return;var mt=Array.isArray(m.material)?m.material[0]:m.material;var tr=mt&&(mt.transparent||mt.transmission>0);m.castShadow=!tr&&!m.isInstancedMesh||(m.isInstancedMesh&&!tr);m.receiveShadow=true;});}
function status(t){var s=host&&host.querySelector(".l3-status");if(!s)return;s.hidden=!t;if(s.textContent!==t)s.textContent=t||"";}
function api(){return {perso:function(){var a=persoList();return a[st.pm]||null;},T:T,M:M,MAT:MAT,L:L,RB:RB,TX:TX,lite:lite,esc:esc,toast:toast,frame:frame,fly:fly,isolate:isolate,go:go,progress:progress,reduced:reduced,dark:dark,apply:apply,status:status,
  tagsFor:function(list){return list;},orb:orb};}
function progress(k){var p=host&&host.querySelector(".l3-load");if(!p)return;p.hidden=k>=1;var b=p.querySelector("i");if(b)b.style.width=Math.round(k*100)+"%";}
var gen=0;
async function go(id,lvl){if(busy)return;st.scn=id;save();var my=++gen;select(null);setTags([]);iso=null;
  if(root){scene.remove(root);disposeTree(root);root=null;}cur=null;progress(0);panel();chips();
  try{var b=id==="corps"?await buildBody(api()):await (await scenesMod()).build(id,api());}catch(e){progress(1);toast(e&&e.code==="old"?L("Ton navigateur est trop ancien pour la 3D. Mets-le à jour.","Your browser is too old for 3D. Please update it."):L("Impossible de charger la scène. Vérifie ta connexion.","Couldn't load the scene. Check your connection."));return;}
  if(my!==gen||!alive||!b)return;progress(1);cur=b;root=b.root;scene.add(root);shadows(root);cur.box=cur.box||new T.Box3().setFromObject(root);cur.box0=cur.box.clone();stage(cur.box);
  orb.min=cur.box.getSize(new T.Vector3()).length()*0.02;orb.max=cur.box.getSize(new T.Vector3()).length()*6;
  st.exp=0;st.cut=0;applyDepth();applyCut();applyExp();
  orb.tg=cur.box.getCenter(new T.Vector3());orb.th=cur.th!=null?cur.th:0.5;orb.ph=cur.ph!=null?cur.ph:1.3;frame(cur.box);if(reduced()){}else{orb.r*=1.6;camSet();frame(cur.box);}
  setTags(cur.tags||[]);if(cur.depth0!=null){st.depth=cur.depth0;applyDepth();}
  cur.lvl=lvl!=null?lvl:0;if(cur.levels&&cur.levels[cur.lvl]){cur.lvlName=cur.levels[cur.lvl].name;if(id!=="corps"||lvl)cur.levels[cur.lvl].go();}
  panel();dirty=true;}
function addJs(u){return new Promise(function(ok,ko){var s=document.createElement("script");s.src=u;s.onload=ok;s.onerror=ko;document.head.appendChild(s);});}
var smod=null;function scenesMod(){return smod||(smod=(window.MFLab3DScenes?Promise.resolve():addJs("js/lab3d_scenes.js?v=54")).then(function(){return window.MFLab3DMore?0:addJs("js/lab3d_more.js?v=54");}).then(function(){var m=window.MFLab3DScenes(T);if(window.MFLab3DMore)window.MFLab3DMore(T,m);return m;}).catch(function(){smod=null;throw 0;}));}
function disposeTree(o){o.traverse(function(m){if(m.isMesh){if(!m.userData.shared&&m.geometry)m.geometry.dispose();var ms=Array.isArray(m.material)?m.material:[m.material];ms.forEach(function(x){if(x&&!x.userData.shared){["map","roughnessMap","bumpMap"].forEach(function(k){if(x[k]&&x[k].userData.tx)x[k].dispose();else if(x[k]&&!x[k].userData.shared)x[k].dispose();});x.dispose();}});}});}

/* ------------------------------------------------------------ boucle de rendu (s'arrête quand rien ne bouge) */
function loop(now){if(!alive)return;raf=requestAnimationFrame(loop);var dt=Math.min(0.05,(now-(last||now))/1000);last=now;
  if(orb.goal)orb.goal(now);if(autoRot){orb.th+=dt*0.45;camSet();}
  if(cur&&cur.anim&&!reduced()){clock+=dt*(cur.speed||1);cur.anim(clock,dt);dirty=true;}
  if(hl&&sel&&sel.o)hl.matrix.copy(sel.o.matrixWorld);
  if(!dirty)return;dirty=false;R.render(scene,cam);placeTags();}
function resize(){if(!cv||!R)return;var w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true;}

/* ------------------------------------------------------------ B.AI explique */
async function explain(q){if(busy)return;var s;try{s=window.claude&&await window.claude.use("sample");}catch(e){}if(!s){toast(L("B.AI n'est pas disponible.","B.AI isn't available."));return;}
  var sc=SCN.filter(function(x){return x[0]===st.scn;})[0],dom=sc?sc[2]:"";busy=true;aiTxt="";panel();
  var what=sel?("« "+sel.label+" »"+(sel.grp?" ("+sel.grp+")":"")):"la scène affichée";
  var u=(q?"Question de l'élève : "+q+"\n":"")+"Contexte : TP de "+dom+", modèle 3D "+(sc?sc[1]:"")+", l'élève regarde "+what+". Niveau : "+((S.profile&&S.profile.level)||"université")+".\n"+
    "Explique en 5 à 8 phrases simples et exactes : ce que c'est, où c'est situé et avec quoi c'est en lien, à quoi ça sert, puis un point clé d'examen ou une erreur fréquente. Pas d'invention : si tu n'es pas sûr, dis-le."+langLine();
  try{var r=await s(u,{system:"Tu es B.AI, prof particulier de My Futur, spécialiste de "+dom+". Tu expliques une maquette 3D à un étudiant.",onText:function(p){aiTxt=p.text;var o=host&&host.querySelector(".l3-ai");if(o)o.textContent=aiTxt;}});aiTxt=String(r&&r.text||aiTxt).trim();}
  catch(e){toast(e&&(e.code==="quota"||e.code==="pro_limit")?L("Crédit du jour épuisé. La 3D reste libre.","Today's credit is used up. 3D stays free."):L("B.AI n'a pas pu répondre.","B.AI couldn't answer."));}
  busy=false;panel();}

/* ------------------------------------------------------------ B.AI crée une maquette sur mesure (description JSON, jamais de code) */
var mkBusy=false;
async function create(desc){if(mkBusy||busy)return;var s;try{s=window.claude&&await window.claude.use("sample");}catch(e){}if(!s){toast(L("B.AI n'est pas disponible.","B.AI isn't available."));return;}
  var mod;try{mod=await scenesMod();}catch(e){toast(L("Vérifie ta connexion.","Check your connection."));return;}
  mkBusy=true;panel();status(L("B.AI construit ta maquette…","B.AI is building your model…"));
  try{var r=await s("Besoin de l'étudiant : "+desc+"\nNiveau : "+((S.profile&&S.profile.level)||"lycée / université")+".",{system:mod.SPEC_PROMPT+langLine(),task:"model3d"});
    var spec=mod.parseSpec(String(r&&r.text||""));
    if(!spec){toast(L("B.AI n'a pas réussi cette maquette. Reformule ta demande plus simplement.","B.AI couldn't build that model. Try a simpler request."));}
    else{var a=persoList();a.unshift({t:spec.titre,s:spec,q:desc.slice(0,200),d:Date.now()});if(persoSave(a)){st.pm=0;save();mkBusy=false;status("");await go("perso");toast(L("Maquette créée et enregistrée sur cet appareil.","Model created and saved on this device."));return;}}}
  catch(e){toast(e&&(e.code==="quota"||e.code==="pro_limit")?L("Crédit du jour épuisé. Les maquettes prêtes restent libres.","Today's credit is used up. Ready-made models stay free."):L("B.AI n'a pas pu répondre.","B.AI couldn't answer."));}
  mkBusy=false;status("");panel();}

/* ------------------------------------------------------------ interface */
var CSS='.l3-mk{flex-direction:column;align-items:stretch}.l3-mk textarea{width:100%;box-sizing:border-box;border-radius:14px;border:0;padding:10px 12px;font:inherit;font-size:.9rem;background:var(--surface-2,rgba(127,127,127,.12));color:var(--ink);box-shadow:0 0 0 1px var(--line);resize:vertical}.l3-pm{display:inline-flex;align-items:center;gap:2px}.l3-x{width:32px;height:32px;border:0;border-radius:10px;background:transparent;color:var(--muted);cursor:pointer;display:grid;place-items:center}'+
'.l3{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 90% at 50% 20%,var(--l3a),var(--l3b))}.l3{--l3a:#F6F1E8;--l3b:#D8D2C6}'+
':root[data-theme=dark] .l3{--l3a:#123247;--l3b:#020D16}@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .l3{--l3a:#123247;--l3b:#020D16}}'+
'.l3 canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;outline:none}'+
'.l3-scn{position:absolute;left:8px;right:8px;top:8px;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;z-index:3;padding:2px}'+
'.l3-chip{flex:none;border:0;border-radius:99px;padding:8px 13px;font:700 .82rem var(--f-body);cursor:pointer;background:var(--glass);color:var(--ink);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 0 0 1px var(--line),0 6px 16px -10px rgba(0,0,0,.4)}'+
'.l3-chip[aria-pressed=true]{background:var(--p-navy);color:#FEF0D5}:root[data-theme=dark] .l3-chip[aria-pressed=true]{background:var(--p-cream);color:var(--p-navy)}'+
'.l3-crumb{position:absolute;left:12px;top:56px;z-index:3;display:flex;gap:4px;align-items:center;font:600 .8rem var(--f-body);color:var(--muted);flex-wrap:wrap;max-width:60%}.l3-crumb b{color:var(--ink)}'+
'.l3-ctl{position:absolute;right:10px;top:56px;z-index:3;display:flex;flex-direction:column;gap:6px}'+
'.l3-ctl button{width:42px;height:42px;border-radius:14px;border:0;display:grid;place-items:center;background:var(--glass);color:var(--ink);cursor:pointer;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 0 0 1px var(--line),0 6px 16px -10px rgba(0,0,0,.45)}'+
'.l3-ctl button[aria-pressed=true]{background:var(--p-red);color:#fff}.l3-ctl .i{width:20px;height:20px}'+
'.l3-tags{position:absolute;inset:0;pointer-events:none;z-index:2}.l3-tag{position:absolute;left:0;top:0;pointer-events:auto;border:0;border-radius:99px;padding:3px 9px 3px 7px;font:700 .72rem var(--f-body);white-space:nowrap;cursor:pointer;'+
'background:rgba(1,30,48,.78);color:#FEF0D5;margin:-11px 0 0 6px;box-shadow:0 2px 8px rgba(0,0,0,.3)}.l3-tag::before{content:"";position:absolute;left:-6px;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;background:#FEF0D5;box-shadow:0 0 0 2px rgba(1,30,48,.78)}'+
'.l3-load{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;width:200px;text-align:center;font:700 .85rem var(--f-body);color:var(--ink)}.l3-load span{display:block;height:6px;border-radius:3px;background:var(--line-2);margin-top:8px;overflow:hidden}.l3-load i{display:block;height:100%;width:0;background:var(--p-red);transition:width .3s}'+
'.l3-panel{position:absolute;right:0;top:0;bottom:0;width:360px;z-index:5;background:var(--surface);border-left:1px solid var(--line);display:flex;flex-direction:column;min-height:0}'+
'.l3-pb{flex:1;overflow-y:auto;padding:14px 16px 24px;display:flex;flex-direction:column;gap:12px}.l3-h{display:none}'+
'.l3-sec{font-size:.74rem;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin:4px 0 -4px}'+
'.l3-lv{display:flex;flex-wrap:wrap;gap:6px}.l3-lv button,.l3-ly button{border:1px solid var(--line-2);background:none;color:var(--ink);border-radius:99px;padding:7px 12px;font:650 .8rem var(--f-body);cursor:pointer}'+
'.l3-lv button[aria-pressed=true],.l3-ly button[aria-pressed=true]{background:var(--p-navy);border-color:var(--p-navy);color:#FEF0D5}:root[data-theme=dark] .l3-lv button[aria-pressed=true],:root[data-theme=dark] .l3-ly button[aria-pressed=true]{background:var(--p-cream);color:var(--p-navy);border-color:var(--p-cream)}'+
'.l3-ly{display:flex;flex-wrap:wrap;gap:6px}.l3-ly button i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px}'+
'.l3-rg{display:flex;flex-direction:column;gap:4px;font:600 .84rem var(--f-body)}.l3-rg span{display:flex;justify-content:space-between;gap:8px}.l3-rg output{color:var(--em);font-weight:800}.l3-rg input{width:100%;accent-color:var(--p-red)}'+
'.l3-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.l3-row select{font:inherit;color:var(--ink);background:var(--field);border:1px solid var(--line-2);border-radius:10px;padding:6px 8px}'+
'.l3-chk{display:flex;gap:8px;align-items:center;font-size:.85rem}.l3-chk input{width:18px;height:18px;accent-color:var(--p-red)}'+
'.l3-card{border-radius:18px;padding:14px;background:var(--cbg,var(--surface-2));box-shadow:0 0 0 1px var(--line)}.l3-card h3{font-family:var(--f-script);font-weight:600;font-size:1.4rem;margin:0 0 2px;line-height:1.1}.l3-card small{color:var(--muted);font-weight:700}'+
'.l3-card p{margin:8px 0;line-height:1.5}.l3-ai{white-space:pre-wrap;line-height:1.5;font-size:.92rem}.l3-b{display:inline-flex;align-items:center;gap:7px;border:0;border-radius:99px;padding:9px 14px;font:700 .86rem var(--f-body);cursor:pointer;background:var(--p-navy);color:#FEF0D5}'+
'.l3-b.red{background:linear-gradient(135deg,#C21A2B,#8E0A16)}.l3-b.soft{background:var(--line);color:var(--ink)}.l3-b:disabled{opacity:.45}.l3-b .i{width:17px;height:17px}:root[data-theme=dark] .l3-b:not(.red):not(.soft){background:var(--p-cream);color:var(--p-navy)}'+
'.l3-q{display:flex;gap:6px}.l3-q input{flex:1;min-width:0;font:inherit;color:var(--ink);background:var(--field);border:1px solid var(--line-2);border-radius:12px;padding:9px 11px}'+
'.l3-credit{font-size:.7rem;color:var(--muted);line-height:1.4}.l3-status{position:absolute;left:12px;bottom:12px;z-index:3;padding:7px 12px;border-radius:12px;background:rgba(1,30,48,.82);color:#FEF0D5;font:700 .85rem var(--f-body);max-width:60%}@media (max-width:860px){.l3-status{bottom:80px}}'+
'@media (min-width:861px){.l3 .l3-ctl{right:370px}.l3 canvas{width:calc(100% - 360px)}.l3-scn{right:370px}}'+
'@media (max-width:860px){.l3-panel{top:auto;left:0;width:auto;max-height:58%;border-left:0;border-radius:22px 22px 0 0;box-shadow:0 -18px 40px -20px rgba(0,0,0,.5),0 0 0 1px var(--line);padding-bottom:env(safe-area-inset-bottom)}'+
'.l3-h{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;color:var(--ink);padding:12px 14px 10px;font:700 .92rem var(--f-body);cursor:pointer;position:relative;text-align:left}.l3-h::before{content:"";position:absolute;left:50%;top:5px;width:38px;height:4px;border-radius:2px;background:var(--line-2);transform:translateX(-50%)}'+
'.l3-h span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.l3-panel[data-open="0"] .l3-pb{display:none}.l3-ctl{top:auto;bottom:76px}}';
var IC3={rot:"M21 12a9 9 0 1 1-3-6.7M21 4v5h-5",reset:"M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",plus:"M12 5v14M5 12h14",minus:"M5 12h14",tag:"M3 12V4h8l10 10-8 8zM7.5 7.5h.01",cam:"M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  pause:"M8 5v14M16 5v14",play:"M7 5l12 7-12 7z"};
function ic3(n){return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+IC3[n]+'"/></svg>';}
function chips(){var b=host&&host.querySelector(".l3-scn");if(!b)return;b.innerHTML=SCN.map(function(s){return '<button type="button" class="l3-chip" data-l3="scn" data-v="'+s[0]+'" aria-pressed="'+(st.scn===s[0])+'">'+esc(s[1])+'</button>';}).join("");}
function btnState(){var b=host&&host.querySelector('[data-l3="rot"]');if(b)b.setAttribute("aria-pressed",autoRot);var t=host&&host.querySelector('[data-l3="tags"]');if(t)t.setAttribute("aria-pressed",labelsOn);
  var a=host&&host.querySelector('[data-l3="anim"]');if(a){a.hidden=!(cur&&cur.anim);a.innerHTML=ic3(cur&&cur.paused?"play":"pause");a.setAttribute("aria-label",cur&&cur.paused?L("Lancer l'animation","Play animation"):L("Mettre l'animation en pause","Pause animation"));}}
function panel(){var p=host&&host.querySelector(".l3-panel");if(!p)return;p.setAttribute("data-open",st.open);var ls=layers(),lv=cur&&cur.levels||[],sc=SCN.filter(function(x){return x[0]===st.scn;})[0];
  var crumb=host.querySelector(".l3-crumb");if(crumb)crumb.innerHTML=esc(sc?sc[2]:"")+(iso?' › <b>'+esc(iso.join(", "))+'</b>':cur&&cur.lvlName?' › <b>'+esc(cur.lvlName)+'</b>':'')+(sel?' › <b>'+esc(sel.label)+'</b>':'');
  var h='<button type="button" class="l3-h" data-l3="open" aria-expanded="'+(st.open==="1")+'">'+ic("sparkle")+'<span>'+(sel?esc(sel.label):esc(sc?sc[1]:""))+'</span>'+ic(st.open==="1"?"down":"chev")+'</button><div class="l3-pb">';
  if(sel)h+='<div class="l3-card"><small>'+esc(sel.grp||(sel.layer&&ANAT[sel.layer]?ANAT[sel.layer].name:"")||"")+'</small><h3>'+esc(sel.label)+'</h3><p>'+esc(sel.info||L("Touche « Expliquer » pour en savoir plus.","Tap “Explain” to learn more."))+'</p>'+
    '<div class="l3-row"><button type="button" class="l3-b red" data-l3="ai"'+(busy?" disabled":"")+'>'+ic("sparkle")+(busy?L("B.AI écrit…","B.AI is writing…"):L("Expliquer avec B.AI","Explain with B.AI"))+'</button>'+
    (sel.grp&&cur&&cur.focusGroups&&!(iso&&iso.length===1&&iso[0]===sel.grp)?'<button type="button" class="l3-b soft" data-l3="dive" data-v="'+esc(sel.grp)+'">'+L("Plonger dans : ","Dive into: ")+esc(sel.grp)+'</button>':'')+
    '<button type="button" class="l3-b soft" data-l3="focus">'+L("Centrer","Centre")+'</button><button type="button" class="l3-b soft" data-l3="unsel">'+ic("x")+L("Fermer","Close")+'</button></div>'+(aiTxt?'<div class="l3-ai" aria-live="polite">'+esc(aiTxt)+'</div>':'<div class="l3-ai" aria-live="polite"></div>')+'</div>';
  if(st.scn==="perso"){var pl=persoList();h+='<div class="l3-sec">'+L("Maquette sur mesure par B.AI","Custom model by B.AI")+'</div><form class="l3-q l3-mk" data-l3f="mk"><textarea id="l3-mk" maxlength="400" rows="3" placeholder="'+L("Décris la maquette dont tu as besoin. Ex. : une pompe à vélo en coupe avec le piston et le clapet","Describe the model you need. E.g. a bicycle pump in section with the piston and valve")+'" aria-label="'+L("Décris la maquette dont tu as besoin","Describe the model you need")+'"></textarea><button type="submit" class="l3-b red"'+(mkBusy?" disabled":"")+'>'+ic("sparkle")+(mkBusy?L("B.AI construit…","B.AI is building…"):L("Créer avec B.AI","Create with B.AI"))+'</button></form>'+
    (pl.length?'<div class="l3-sec">'+L("Mes maquettes (sur cet appareil)","My models (on this device)")+'</div><div class="l3-lv">'+pl.map(function(x,i){return '<span class="l3-pm"><button type="button" data-l3="pm" data-v="'+i+'" aria-pressed="'+(st.pm===i)+'">'+esc(x.t||"Maquette")+'</button><button type="button" class="l3-x" data-l3="pmdel" data-v="'+i+'" aria-label="'+L("Supprimer ","Delete ")+esc(x.t||"")+'">'+ic("x")+'</button></span>';}).join("")+'</div>':
     '<p class="l3-credit">'+L("Voici un exemple. Décris ton besoin : B.AI construit la maquette avec ses pièces, leurs noms et leurs rôles. Elle reste sur ton téléphone.","Here is an example. Describe what you need: B.AI builds the model with its named parts. It stays on your phone.")+'</p>');}
  if(lv.length)h+='<div class="l3-sec">'+L("Niveau : du plus grand au plus petit","Level: from largest to smallest")+'</div><div class="l3-lv">'+lv.map(function(x,i){return '<button type="button" data-l3="lvl" data-v="'+i+'" aria-pressed="'+(cur.lvl===i)+'">'+(i+1)+'. '+esc(x.name)+'</button>';}).join("")+'</div>';
  if(ls.length){h+='<div class="l3-sec">'+L("Couches","Layers")+'</div><div class="l3-ly">'+ls.map(function(l,i){var col=ANAT[l.id]?ANAT[l.id].c:l.c||"#888";return '<button type="button" data-l3="lay" data-v="'+i+'" aria-pressed="'+!l.off+'"><i style="background:'+col+'"></i>'+esc(l.name)+'</button>';}).join("")+'</div>';
    if(ls.filter(function(l){return !l.extra;}).length>1)h+='<label class="l3-rg"><span>'+L("Profondeur","Depth")+' <output id="l3-dl"></output></span><input type="range" id="l3-depth" min="0" max="100" value="'+Math.round(st.depth*100)+'" aria-label="'+L("Profondeur : enlever les couches une à une","Depth: peel layers one by one")+'"></label>'+
      (cur&&cur.dive?'<label class="l3-chk"><input type="checkbox" id="l3-dive"'+(st.dive?" checked":"")+'> '+L("Entrer dans le corps en zoomant","Go inside by zooming")+'</label>':'');}
  if(cur){h+='<div class="l3-sec">'+L("Outils","Tools")+'</div><label class="l3-rg"><span>'+L("Coupe","Section")+' <output>'+Math.round(st.cut*100)+' %</output></span><input type="range" id="l3-cut" min="0" max="100" value="'+Math.round(st.cut*100)+'" aria-label="'+L("Plan de coupe","Section plane")+'"></label>'+
    '<div class="l3-row"><label class="l3-chk">'+L("Axe de coupe","Cut axis")+' <select id="l3-axis" aria-label="'+L("Axe de coupe","Cut axis")+'"><option value="x"'+(st.axis==="x"?" selected":"")+'>'+L("Gauche → droite","Left → right")+'</option><option value="z"'+(st.axis==="z"?" selected":"")+'>'+L("Avant → arrière","Front → back")+'</option><option value="y"'+(st.axis==="y"?" selected":"")+'>'+L("Haut → bas","Top → bottom")+'</option></select></label></div>'+
    ((cur.exp&&cur.exp.length)?'<label class="l3-rg"><span>'+L("Vue éclatée","Exploded view")+' <output>'+Math.round(st.exp*100)+' %</output></span><input type="range" id="l3-exp" min="0" max="100" value="'+Math.round(st.exp*100)+'" aria-label="'+L("Écarter les pièces","Spread the parts")+'"></label>':'')+
    (cur.anim?'<label class="l3-rg"><span>'+L("Vitesse de l'animation","Animation speed")+'</span><input type="range" id="l3-spd" min="0" max="300" value="'+Math.round((cur.speed||1)*100)+'" aria-label="'+L("Vitesse","Speed")+'"></label>':'')+
    '<div class="l3-row"><button type="button" class="l3-b soft" data-l3="view" data-v="face">'+L("Face","Front")+'</button><button type="button" class="l3-b soft" data-l3="view" data-v="side">'+L("Profil","Side")+'</button><button type="button" class="l3-b soft" data-l3="view" data-v="top">'+L("Dessus","Top")+'</button><button type="button" class="l3-b soft" data-l3="shot">'+ic("download")+L("Image","Image")+'</button></div>';
    if(cur.note)h+='<p class="l3-credit">'+esc(cur.note)+'</p>';
    if(st.scn!=="perso")h+='<div class="l3-row"><button type="button" class="l3-b soft" data-l3="scn" data-v="perso">'+ic("sparkle")+L("Il te faut une autre maquette ? B.AI la crée","Need another model? B.AI builds it")+'</button></div>';
    h+='<div class="l3-sec">'+L("Demande à B.AI","Ask B.AI")+'</div><form class="l3-q" data-l3f="q"><input id="l3-qi" maxlength="300" placeholder="'+L("Ex. : quel est le trajet du sang ?","E.g. how does blood flow?")+'" aria-label="'+L("Ta question sur la maquette","Your question about the model")+'"><button type="submit" class="l3-b"'+(busy?" disabled":"")+' aria-label="'+L("Envoyer","Send")+'">'+ic("send")+'</button></form>'+(!sel&&aiTxt?'<div class="l3-ai" aria-live="polite">'+esc(aiTxt)+'</div>':'')+
    (st.scn==="corps"?'<p class="l3-credit">Modèle anatomique : BodyParts3D, © The Database Center for Life Science, licence CC BY 4.0.</p>':'');}
  h+='</div>';p.innerHTML=h;depthLabel();
  var d=p.querySelector("#l3-depth");if(d)d.oninput=function(){st.depth=d.value/100;st.dive=false;var dv=p.querySelector("#l3-dive");if(dv)dv.checked=false;applyDepth();depthLabel();save();};
  var dv2=p.querySelector("#l3-dive");if(dv2)dv2.onchange=function(){st.dive=dv2.checked;save();if(st.dive)onZoom();};
  var ct=p.querySelector("#l3-cut");if(ct)ct.oninput=function(){st.cut=ct.value/100;ct.previousElementSibling.querySelector("output").textContent=ct.value+" %";applyCut();};
  var ax=p.querySelector("#l3-axis");if(ax)ax.onchange=function(){st.axis=ax.value;save();applyCut();};
  var ex=p.querySelector("#l3-exp");if(ex)ex.oninput=function(){st.exp=ex.value/100;ex.previousElementSibling.querySelector("output").textContent=ex.value+" %";applyExp();};
  var sp=p.querySelector("#l3-spd");if(sp)sp.oninput=function(){cur.speed=sp.value/100;};
  var f=p.querySelector('form[data-l3f="q"]');if(f)f.onsubmit=function(e){e.preventDefault();var v=p.querySelector("#l3-qi").value.trim();if(v)explain(v);};
  var fm=p.querySelector('form[data-l3f="mk"]');if(fm)fm.onsubmit=function(e){e.preventDefault();var v=p.querySelector("#l3-mk").value.trim();if(v.length<4){toast(L("Décris un peu plus ta maquette.","Describe your model a bit more."));return;}create(v);};
  btnState();}
function onClick(e){var b=e.target.closest("[data-l3]");if(!b||!host.contains(b))return;var a=b.getAttribute("data-l3"),v=b.getAttribute("data-v");
  switch(a){case "scn":if(v!==st.scn||!cur)go(v);break;
    case "open":st.open=st.open==="1"?"0":"1";save();panel();break;
    case "rot":autoRot=!autoRot;btnState();break;case "reset":if(cur){if(iso)isolate(null);frame(cur.box0||cur.box);}break;
    case "zin":zoomBy(0.75);break;case "zout":zoomBy(1.33);break;
    case "tags":labelsOn=!labelsOn;btnState();dirty=true;break;
    case "anim":if(cur){cur.paused=!cur.paused;if(cur.paused){cur._spd=cur.speed||1;cur.speed=0;}else cur.speed=cur._spd||1;btnState();}break;
    case "pm":st.pm=+v;save();go("perso");break;
    case "pmdel":var pa=persoList();if(!confirm(L("Supprimer cette maquette ?","Delete this model?")))break;pa.splice(+v,1);persoSave(pa);if(st.pm>=pa.length)st.pm=Math.max(0,pa.length-1);save();go("perso");break;
    case "lvl":if(cur&&cur.levels){cur.lvl=+v;cur.lvlName=cur.levels[+v].name;cur.levels[+v].go();panel();}break;
    case "lay":var l=layers()[+v];if(l){l.off=!l.off;if(iso&&!l.off)l.objs.forEach(function(o){o.visible=!o.userData.isoHide;});applyDepth();panel();}break;
    case "ai":explain();break;case "unsel":select(null);break;
    case "focus":if(sel){var bx=new T.Box3();if(sel.part){var pa=sel.o.geometry.getAttribute("position"),ix=sel.o.geometry.index.array,vv=new T.Vector3();for(var i=sel.part.i;i<sel.part.i+sel.part.n;i+=3){vv.fromBufferAttribute(pa,ix[i]);bx.expandByPoint(vv);}}else bx.setFromObject(sel.o);frame(bx);setTimeout(onZoom,720);}break;
    case "dive":isolate(v);break;
    case "view":var th={face:0,side:Math.PI/2,top:0}[v],ph={face:Math.PI/2,side:Math.PI/2,top:0.06}[v];fly(orb.tg,orb.r,true,th,ph);break;
    case "shot":dirty=true;R.render(scene,cam);cv.toBlob(function(bl){if(bl)saveFile(fileName((sel&&sel.label)||(SCN.filter(function(x){return x[0]===st.scn;})[0]||[0,"3d"])[1],"png"),bl);});break;}}

function mount(el){host=el;alive=true;if(!document.getElementById("l3css")){var s=document.createElement("style");s.id="l3css";s.textContent=CSS;document.head.appendChild(s);}
  el.innerHTML='<div class="l3"><canvas tabindex="0" aria-label="'+L("Maquette 3D. Glisse pour tourner, pince pour zoomer, touche une pièce pour la nommer. Flèches et + − au clavier.","3D model. Drag to rotate, pinch to zoom, tap a part to name it. Arrow keys and + − on keyboard.")+'"></canvas><div class="l3-tags" aria-hidden="true"></div>'+
    '<div class="l3-scn" role="group" aria-label="'+L("Maquettes","Models")+'"></div><div class="l3-crumb" aria-live="polite"></div><div class="l3-status" hidden></div>'+
    '<div class="l3-ctl"><button type="button" data-l3="rot" aria-pressed="false" aria-label="'+L("Rotation 360° automatique","Auto 360° rotation")+'">'+ic3("rot")+'</button><button type="button" data-l3="zin" aria-label="'+L("Zoomer","Zoom in")+'">'+ic3("plus")+'</button><button type="button" data-l3="zout" aria-label="'+L("Dézoomer","Zoom out")+'">'+ic3("minus")+'</button>'+
    '<button type="button" data-l3="reset" aria-label="'+L("Vue d'ensemble","Overview")+'">'+ic3("reset")+'</button><button type="button" data-l3="tags" aria-pressed="true" aria-label="'+L("Étiquettes","Labels")+'">'+ic3("tag")+'</button><button type="button" data-l3="anim" hidden aria-label="">'+ic3("pause")+'</button></div>'+
    '<div class="l3-load" role="status">'+L("Chargement de la maquette…","Loading the model…")+'<span><i></i></span></div><aside class="l3-panel" aria-label="'+L("Réglages et explications","Settings and explanations")+'" data-open="'+st.open+'"></aside></div>';
  el.onclick=onClick;cv=el.querySelector("canvas");chips();progress(0.05);
  return loadThree().then(function(){if(!alive)return;
    R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(window.devicePixelRatio||1,lite()?1.25:mob()?1.75:2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
    scene=new T.Scene();env=studio();scene.environment=env;cam=new T.PerspectiveCamera(38,1,0.01,100);orb.tg=new T.Vector3();
    key1=new T.DirectionalLight(0xfff6ea,1.7);key1.position.set(2,4,3);scene.add(key1);scene.add(key1.target);
    if(!lite()){R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;key1.castShadow=true;key1.shadow.mapSize.set(mob()?1024:2048,mob()?1024:2048);key1.shadow.radius=4;}
    var fill=new T.DirectionalLight(0xffffff,0.35);fill.position.set(-2.5,1.2,2.5);scene.add(fill);var rim=new T.DirectionalLight(0xbcd4ff,0.9);rim.position.set(-3,2,-3);scene.add(rim);scene.add(new T.HemisphereLight(0xfff3e0,0x2a2320,0.35));
    MAT.hl=M({c:"#FFD23F",r:0.4,em:"#FFB000",ei:0.55,op:0.55});MAT.hl.depthTest=true;MAT.hl.polygonOffset=true;MAT.hl.polygonOffsetFactor=-2;MAT.hl.userData.shared=true;
    cv.addEventListener("pointerdown",pdown);cv.addEventListener("pointermove",pmove);cv.addEventListener("pointerup",pup);cv.addEventListener("pointercancel",pup);cv.addEventListener("wheel",wheel,{passive:false});cv.addEventListener("contextmenu",function(e){e.preventDefault();});
    cv.addEventListener("keydown",key);ro=window.ResizeObserver?new ResizeObserver(resize):null;if(ro)ro.observe(cv);else window.addEventListener("resize",resize);resize();camSet();
    raf=requestAnimationFrame(loop);return go(st.scn);
  }).catch(function(){progress(1);var l=el.querySelector(".l3-load");if(l){l.hidden=false;l.textContent=L("La 3D n'a pas pu se charger. Vérifie ta connexion et réessaie.","3D couldn't load. Check your connection and try again.");}});}
function destroy(){alive=false;cancelAnimationFrame(raf);if(ro)ro.disconnect();else window.removeEventListener("resize",resize);if(root){disposeTree(root);root=null;}if(R){R.dispose();R.forceContextLoss&&R.forceContextLoss();R=null;}
  if(env){env.dispose();env=null;}Object.keys(TXC).forEach(function(k){["map","rough","bump"].forEach(function(j){TXC[k][j]&&TXC[k][j].dispose();});});TXC={};RBC={};ground=null;blob=null;key1=null;cur=null;sel=null;hl=null;tags=[];if(host)host.innerHTML="";host=null;}
return {mount:mount,destroy:destroy,_t:{root:function(){return root;},T:function(){return T;},state:function(){return {scn:st.scn,cur:!!cur,sel:sel&&sel.label,iso:iso,depth:st.depth,r:orb.r,parts:cur&&cur.root?cur.root.children.length:0};},pickAt:function(x,y){pick([x,y]);},select:function(l){var f=null;root&&root.traverse(function(o){if(!f&&o.userData&&o.userData.label===l)f=o;});if(f)select(f);return !!f;},go:go}};
};
