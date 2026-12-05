/* My Futur : espace TP & TD. L'élève dessine (stylo, formes, repère) et B.AI modélise pas à pas.
   Chargé seulement à l'ouverture de l'espace. */
window.MFTP=function(c){"use strict";
var L=c.L,esc=c.esc,toast=c.toast,lang=c.lang,langLine=c.langLine||function(){return "";},S=c.S,saveFile=c.saveFile,fileName=c.fileName,reduced=c.reduced,ic=c.ic;
var KEY="myfutur.tp",root=null,cv=null,cx=null,gcv=null,opener=null,pushed=false;

/* ---------------------------------------------------------------- état (gardé sur le téléphone) */
var st={dom:"maths",grid:"carreaux",tool:"pen",col:"bleu",w:2,snap:true,objs:[],model:null,step:0,shown:{},prof:false,tab:"draw",q:"",
  mes:{nx:"I",ux:"A",ny:"U",uy:"V",rows:[["",""],["",""],["",""],["",""]],orig:false}};
try{var sv=JSON.parse(localStorage.getItem(KEY)||"null");if(sv&&typeof sv==="object")Object.keys(st).forEach(function(k){if(sv[k]!=null)st[k]=sv[k];});}catch(e){}
st.tool=st.tool||"pen";
var undo=[],redo=[],view={cx:10,cy:7,s:40},fitted=false,photo=null,busy=false,anim=null,feedback="";
var saveT=null;function save(){clearTimeout(saveT);saveT=setTimeout(function(){try{var o=Object.assign({},st);o.objs=st.objs.slice(-400);localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}},400);}
(function(){var f=((S.profile&&S.profile.field)||"").toLowerCase();if(localStorage.getItem(KEY))return;
  st.dom=/svt|bio/.test(f)?"svt":/phys/.test(f)?"physique":/chim/.test(f)?"chimie":/éco|eco|gestion/.test(f)?"eco":/info|algo/.test(f)?"info":"maths";})();

var DOMS=[["maths",L("Maths","Maths")],["physique",L("Physique","Physics")],["chimie",L("Chimie","Chemistry")],["svt",L("SVT / Biologie","Biology")],
  ["eco",L("Économie","Economics")],["info",L("Algorithmique","Algorithms")],["techno",L("Techno / dessin technique","Technical drawing")],["autre",L("Autre matière","Other subject")]];
var GRIDS=[["blanc",L("Page blanche","Blank page")],["carreaux",L("Petits carreaux","Squared paper")],["mm",L("Papier millimétré","Graph paper")],["repere",L("Repère","Axes")]];
var COLS=["noir","bleu","rouge","vert","orange","violet"];
function dark(){var t=document.documentElement.getAttribute("data-theme");if(t)return t==="dark";try{return matchMedia("(prefers-color-scheme: dark)").matches;}catch(e){return false;}}
function pal(){var d=dark();return {noir:d?"#FEF0D5":"#0B2233",bleu:d?"#8DB8D8":"#1F5F95",rouge:d?"#FF7A82":"#C11020",vert:d?"#7FD4A3":"#1F7A4C",orange:d?"#F2B661":"#B86E00",
  violet:d?"#B9A0E8":"#6E4FA8",gris:d?"#93A5B3":"#6B7C88",paper:d?"#04192A":"#FFFDF8",g1:d?"rgba(254,240,213,.06)":"rgba(1,47,73,.07)",g2:d?"rgba(254,240,213,.14)":"rgba(1,47,73,.16)",axis:d?"#B4C3CF":"#3F5566"};}
function colr(n,P){P=P||pal();if(!n)return P.bleu;if(P[n])return P[n];return /^#[0-9a-f]{3,8}$/i.test(n)?n:P.bleu;}
function fmt(n,d){if(!isFinite(n))return "—";var r=Math.abs(n)>=1000?n.toFixed(0):Math.abs(n)>=10?(+n.toFixed(2)).toString():(+n.toPrecision(3)).toString();return lang()==="en"?r:r.replace(".",",");}

/* ---------------------------------------------------------------- formules : "x^2-2x+1", "3sin(2x)", "sqrt(x)" */
function compile(src,v){
  var s=String(src||"").toLowerCase().replace(/\s+/g,"");
  if(s.indexOf("=")>=0)s=s.slice(s.lastIndexOf("=")+1);
  s=s.replace(/\*\*/g,"^").replace(/²/g,"^2").replace(/³/g,"^3").replace(/π/g,"pi").replace(/√/g,"sqrt").replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/,/g,".");
  var tk=[],m,re=/(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|([a-z]+)|([-+*/^()])/g,i=0;
  while((m=re.exec(s))){if(m.index!==i)return null;i=re.lastIndex;tk.push(m[1]?{n:+m[1]}:m[2]?{w:m[2]}:{o:m[3]});}
  if(i!==s.length||!tk.length)return null;
  var F={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sqrt:Math.sqrt,racine:Math.sqrt,abs:Math.abs,ln:Math.log,log:Math.log10,exp:Math.exp,floor:Math.floor,sh:Math.sinh,ch:Math.cosh,th:Math.tanh};
  // découpe les mots collés ("xsin", "pix") et ajoute les multiplications implicites
  var t2=[];tk.forEach(function(t){if(t.w&&!F[t.w]&&t.w!=="pi"&&t.w!=="e"&&t.w!==v){var w=t.w,ok=true,parts=[];while(w.length){var f=null;
      [v,"pi","e"].concat(Object.keys(F)).sort(function(a,b){return b.length-a.length;}).some(function(k){if(w.indexOf(k)===0){f=k;return true;}return false;});
      if(!f){ok=false;break;}parts.push({w:f});w=w.slice(f.length);}if(!ok)t2.push(t);else t2=t2.concat(parts);}else t2.push(t);});
  var out=[];t2.forEach(function(t,k){var p=out[out.length-1];
    var endP=p&&(p.n!=null||(p.w&&!F[p.w])||p.o===")"),startT=t.n!=null||t.w||t.o==="(";
    if(endP&&startT)out.push({o:"*"});out.push(t);});
  var pos=0;function peek(){return out[pos];}function eat(o){if(out[pos]&&out[pos].o===o){pos++;return true;}return false;}
  function bin(o,A,B){return o==="+"?function(x){return A(x)+B(x);}:o==="-"?function(x){return A(x)-B(x);}:o==="*"?function(x){return A(x)*B(x);}:function(x){return A(x)/B(x);};}
  function expr(){var a=term();for(;;){if(eat("+"))a=bin("+",a,term());else if(eat("-"))a=bin("-",a,term());else return a;}}
  function term(){var a=unary();for(;;){if(eat("*"))a=bin("*",a,unary());else if(eat("/"))a=bin("/",a,unary());else return a;}}
  function unary(){if(eat("-")){var a=unary();return function(x){return -a(x);};}if(eat("+"))return unary();return power();}
  function power(){var a=atom();if(eat("^")){var b=unary();return function(x){return Math.pow(a(x),b(x));};}return a;}
  function atom(){var t=peek();if(!t)throw 0;pos++;
    if(t.n!=null)return function(){return t.n;};
    if(t.o==="("){var a=expr();if(!eat(")"))throw 0;return a;}
    if(t.w){if(F[t.w]){var g=F[t.w],arg;if(eat("(")){arg=expr();if(!eat(")"))throw 0;}else arg=power();return function(x){return g(arg(x));};}
      if(t.w===v)return function(x){return x;};if(t.w==="pi")return function(){return Math.PI;};if(t.w==="e")return function(){return Math.E;};}
    throw 0;}
  try{var f=expr();if(pos!==out.length)return null;return f;}catch(e){return null;}
}

/* ---------------------------------------------------------------- vue : monde (y vers le haut) → pixels */
function W(){return cv?cv.clientWidth:0;}function H(){return cv?cv.clientHeight:0;}
function P(x,y){return [W()/2+(x-view.cx)*view.s,H()/2-(y-view.cy)*view.s];}
function Wd(px,py){return [view.cx+(px-W()/2)/view.s,view.cy-(py-H()/2)/view.s];}
function mob(){try{return matchMedia("(max-width:860px)").matches;}catch(e){return false;}}
function fit(r){var w=Math.max(1e-6,r.xmax-r.xmin),h=Math.max(1e-6,r.ymax-r.ymin),cw=W()||360,top=62,bot=mob()?112:14,ch=Math.max(120,(H()||500)-top-bot);
  view.s=Math.min(cw/w,ch/h)*0.92;view.cx=(r.xmin+r.xmax)/2;view.cy=(r.ymin+r.ymax)/2+((top+(H()-bot))/2-H()/2)/view.s;}
function defRect(){return {xmin:0,xmax:20,ymin:0,ymax:14};}
function nice(px){var u=[1,2,5],m=1e-4;for(;;){for(var i=0;i<3;i++){var v=u[i]*m;if(v*view.s>=px)return v;}m*=10;if(m>1e6)return 1e6;}}

/* ---------------------------------------------------------------- dessin de base */
function line(ctx,a,b){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
function head(ctx,a,b,sz){var an=Math.atan2(b[1]-a[1],b[0]-a[0]);sz=sz||10;ctx.beginPath();ctx.moveTo(b[0],b[1]);
  ctx.lineTo(b[0]-sz*Math.cos(an-0.42),b[1]-sz*Math.sin(an-0.42));ctx.lineTo(b[0]-sz*Math.cos(an+0.42),b[1]-sz*Math.sin(an+0.42));ctx.closePath();ctx.fill();}
function label(ctx,txt,x,y,P0,al,size){if(txt==null||txt==="")return;ctx.save();ctx.font="600 "+(size||14)+"px "+FONT();ctx.textAlign=al||"left";ctx.textBaseline="middle";
  ctx.lineWidth=4;ctx.strokeStyle=P0.paper;ctx.lineJoin="round";ctx.strokeText(String(txt),x,y);ctx.fillText(String(txt),x,y);ctx.restore();}
var _font=null;function FONT(){if(!_font)try{_font=getComputedStyle(document.body).fontFamily||"system-ui";}catch(e){_font="system-ui";}return _font;}
function wrap(ctx,t,maxw){var words=String(t||"").split(/\s+/),lines=[],cur="";words.forEach(function(w){var x=cur?cur+" "+w:w;if(ctx.measureText(x).width>maxw&&cur){lines.push(cur);cur=w;}else cur=x;});if(cur)lines.push(cur);return lines;}
function pt(a){return Array.isArray(a)&&a.length>=2&&isFinite(+a[0])&&isFinite(+a[1])?[+a[0],+a[1]]:null;}
function num(v,d){v=+v;return isFinite(v)?v:d;}

/* les axes et le quadrillage */
function drawGrid(ctx,kind,P0,axes,names){
  var w=W(),h=H(),a=Wd(0,h),b=Wd(w,0);
  function grid(step,col){if(step*view.s<5)return;ctx.strokeStyle=col;ctx.lineWidth=1;ctx.beginPath();
    for(var x=Math.ceil(a[0]/step)*step;x<=b[0];x+=step){var p=P(x,0)[0];ctx.moveTo(Math.round(p)+.5,0);ctx.lineTo(Math.round(p)+.5,h);}
    for(var y=Math.ceil(a[1]/step)*step;y<=b[1];y+=step){var q=P(0,y)[1];ctx.moveTo(0,Math.round(q)+.5);ctx.lineTo(w,Math.round(q)+.5);}ctx.stroke();}
  if(kind==="carreaux"||kind==="repere"){var s1=nice(16);grid(s1,P0.g1);if(kind==="carreaux")grid(s1*5,P0.g2);}
  if(kind==="mm"){var s2=nice(7);grid(s2,P0.g1);grid(s2*5,P0.g2);grid(s2*10,P0.g2);}
  if(kind==="repere"||axes){var o=P(0,0),st2=nice(44);ctx.strokeStyle=P0.axis;ctx.fillStyle=P0.axis;ctx.lineWidth=1.5;
    var ox=Math.min(Math.max(o[0],0),w),oy=Math.min(Math.max(o[1],0),h);line(ctx,[0,oy],[w-2,oy]);head(ctx,[0,oy],[w-2,oy],9);line(ctx,[ox,h],[ox,2]);head(ctx,[ox,h],[ox,2],9);
    ctx.font="500 11px "+FONT();ctx.textBaseline="top";ctx.textAlign="center";
    for(var x=Math.ceil(a[0]/st2)*st2;x<=b[0];x+=st2){if(Math.abs(x)<st2/2)continue;var p=P(x,0)[0];line(ctx,[p,oy-3],[p,oy+3]);ctx.fillText(fmt(+x.toPrecision(6)),p,oy+5);}
    ctx.textAlign="right";ctx.textBaseline="middle";
    for(var y=Math.ceil(a[1]/st2)*st2;y<=b[1];y+=st2){if(Math.abs(y)<st2/2)continue;var q=P(0,y)[1];line(ctx,[ox-3,q],[ox+3,q]);ctx.fillText(fmt(+y.toPrecision(6)),ox-6,q);}
    ctx.textAlign="left";ctx.fillText("O",ox+4,oy+10);
    if(names){label(ctx,names[0]||"x",w-8,oy-14,P0,"right",13);label(ctx,names[1]||"y",ox+8,Math.max(74,Math.min(oy-20,P(0,b[1])[1]+74)),P0,"left",13);}}
}

/* ---------------------------------------------------------------- objets de B.AI (et des modèles) */
function strokeStyle(ctx,o,P0){var col=colr(typeof o.c==="string"?o.c:o.col,P0);ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=[0,1.5,2.2,3,4][Math.max(1,Math.min(4,num(o.e,2)))];ctx.setLineDash(o.p?[7,6]:[]);ctx.lineCap="round";ctx.lineJoin="round";return col;}
function ext(a,b){/* prolonge une droite jusqu'aux bords */var w=W(),h=H(),dx=b[0]-a[0],dy=b[1]-a[1],k=(w+h)*2/Math.max(1e-6,Math.hypot(dx,dy));return [[a[0]-dx*k,a[1]-dy*k],[a[0]+dx*k,a[1]+dy*k]];}
function comp(ctx,o,a,b,P0){
  var dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<4)return;var ux=dx/len,uy=dy/len,nx=-uy,ny=ux,m=[(a[0]+b[0])/2,(a[1]+b[1])/2],k=String(o.k||"fil").toLowerCase(),half=Math.min(18,len/2-2);
  function q(s,t){return [m[0]+ux*s+nx*t,m[1]+uy*s+ny*t];}
  if(k==="fil"){line(ctx,a,b);return;}
  line(ctx,a,q(-half,0));line(ctx,q(half,0),b);ctx.setLineDash([]);
  var lw=ctx.lineWidth;
  if(k==="resistance"||k==="resistor"){ctx.beginPath();var c1=q(-half,-7),c2=q(half,-7),c3=q(half,7),c4=q(-half,7);ctx.moveTo(c1[0],c1[1]);ctx.lineTo(c2[0],c2[1]);ctx.lineTo(c3[0],c3[1]);ctx.lineTo(c4[0],c4[1]);ctx.closePath();ctx.stroke();}
  else if(k==="lampe"){var c=q(0,0);ctx.beginPath();ctx.arc(c[0],c[1],half*0.75,0,7);ctx.stroke();var r=half*0.53;line(ctx,q(-r,-r),q(r,r));line(ctx,q(-r,r),q(r,-r));}
  else if(k==="pile"||k==="generateur"||k==="générateur"){line(ctx,q(-half,0),q(-4,0));line(ctx,q(4,0),q(half,0));ctx.lineWidth=lw;line(ctx,q(-4,-14),q(-4,14));ctx.lineWidth=lw*2.2;line(ctx,q(4,-7),q(4,7));ctx.lineWidth=lw;
    label(ctx,"+",q(-12,-14)[0],q(-12,-14)[1],P0,"center",12);label(ctx,"−",q(12,-14)[0],q(12,-14)[1],P0,"center",12);}
  else if(k==="interrupteur_ouvert"||k==="interrupteur"){var s0=q(-half,0);line(ctx,s0,q(half*0.75,-half*0.75));ctx.beginPath();ctx.arc(q(half,0)[0],q(half,0)[1],2.5,0,7);ctx.fill();ctx.beginPath();ctx.arc(s0[0],s0[1],2.5,0,7);ctx.fill();}
  else if(k==="interrupteur_ferme"||k==="interrupteur_fermé"){line(ctx,q(-half,0),q(half,0));[-half,half].forEach(function(s){var p=q(s,0);ctx.beginPath();ctx.arc(p[0],p[1],2.5,0,7);ctx.fill();});}
  else if(k==="diode"||k==="del"||k==="led"){line(ctx,q(-half,0),q(half,0));ctx.beginPath();var t1=q(-8,-9),t2=q(-8,9),t3=q(8,0);ctx.moveTo(t1[0],t1[1]);ctx.lineTo(t2[0],t2[1]);ctx.lineTo(t3[0],t3[1]);ctx.closePath();ctx.fill();line(ctx,q(8,-9),q(8,9));
    if(k!=="diode"){[[0,-12],[6,-12]].forEach(function(z){var p1=q(z[0],z[1]),p2=q(z[0]+7,z[1]-9);line(ctx,p1,p2);head(ctx,p1,p2,6);});}}
  else if(k==="condensateur"){line(ctx,q(-half,0),q(-4,0));line(ctx,q(4,0),q(half,0));line(ctx,q(-4,-12),q(-4,12));line(ctx,q(4,-12),q(4,12));}
  else if(k==="bobine"){var n=4,sg=half*2/n;for(var i=0;i<n;i++){var cc=q(-half+sg*(i+0.5),0);ctx.beginPath();var an=Math.atan2(uy,ux);ctx.arc(cc[0],cc[1],sg/2,an+Math.PI,an+2*Math.PI);ctx.stroke();}}
  else{var L2={moteur:"M",amperemetre:"A",ampèremètre:"A",voltmetre:"V",voltmètre:"V",ohmmetre:"Ω",generateur_alternatif:"~",gbf:"~",oscilloscope:"Osc"}[k]||"?";var cc2=q(0,0);
    ctx.beginPath();ctx.arc(cc2[0],cc2[1],half*0.8,0,7);ctx.stroke();ctx.save();ctx.font="700 "+Math.round(half*0.85)+"px "+FONT();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(L2,cc2[0],cc2[1]+1);ctx.restore();}
  if(o.nom){var lp=q(0,-half-12);label(ctx,o.nom,lp[0],lp[1],P0,"center",13);}
}
function drawObj(ctx,o,P0){
  var t=String(o.t||"").toLowerCase(),a=pt(o.a),b=pt(o.b),pa,pb;ctx.save();strokeStyle(ctx,o,P0);
  try{
  if(t==="point"){var p=P(num(o.x,0),num(o.y,0));ctx.setLineDash([]);ctx.lineWidth=2;line(ctx,[p[0]-4,p[1]-4],[p[0]+4,p[1]+4]);line(ctx,[p[0]-4,p[1]+4],[p[0]+4,p[1]-4]);label(ctx,o.nom,p[0]+7,p[1]-11,P0);}
  else if((t==="segment"||t==="vecteur"||t==="fleche"||t==="flèche")&&a&&b){pa=P(a[0],a[1]);pb=P(b[0],b[1]);line(ctx,pa,pb);
    if(t!=="segment"){ctx.setLineDash([]);head(ctx,pa,pb,11);}
    var cn=Math.min(3,num(o.code,0)|0);if(cn){var mx=(pa[0]+pb[0])/2,my=(pa[1]+pb[1])/2,an=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]);ctx.setLineDash([]);ctx.lineWidth=1.6;
      for(var i=0;i<cn;i++){var off=(i-(cn-1)/2)*5,cxp=mx+Math.cos(an)*off,cyp=my+Math.sin(an)*off;line(ctx,[cxp-Math.sin(an)*-7,cyp+Math.cos(an)*-7],[cxp+Math.sin(an)*-7,cyp-Math.cos(an)*-7]);}}
    if(o.nom){var an2=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]);label(ctx,o.nom,(pa[0]+pb[0])/2-Math.sin(an2)*14,(pa[1]+pb[1])/2+Math.cos(an2)*-14,P0,"center");}}
  else if((t==="droite"||t==="demi"||t==="demi_droite")&&a&&b){pa=P(a[0],a[1]);pb=P(b[0],b[1]);var e=ext(pa,pb);line(ctx,t==="droite"?e[0]:pa,e[1]);if(o.nom)label(ctx,o.nom,pb[0]+8,pb[1]-12,P0);}
  else if(t==="cercle"&&pt(o.c)){var cc=pt(o.c),pc=P(cc[0],cc[1]);ctx.beginPath();ctx.arc(pc[0],pc[1],Math.abs(num(o.r,1))*view.s,0,7);if(o.f){ctx.save();ctx.globalAlpha*=0.18;ctx.fillStyle=colr(o.f,P0);ctx.fill();ctx.restore();}ctx.stroke();if(o.nom)label(ctx,o.nom,pc[0]+Math.abs(num(o.r,1))*view.s*0.72+6,pc[1]-Math.abs(num(o.r,1))*view.s*0.72-6,P0);}
  else if(t==="arc"&&pt(o.c)){var c2=pt(o.c),p2=P(c2[0],c2[1]),d1=num(o.de,0)*Math.PI/180,d2=num(o.a,90)*Math.PI/180;ctx.beginPath();ctx.arc(p2[0],p2[1],Math.abs(num(o.r,1))*view.s,-d1,-d2,true);ctx.stroke();}
  else if(t==="ellipse"&&pt(o.c)){var c3=pt(o.c),p3=P(c3[0],c3[1]);ctx.beginPath();ctx.ellipse(p3[0],p3[1],Math.abs(num(o.rx,1))*view.s,Math.abs(num(o.ry,0.6))*view.s,-num(o.rot,0)*Math.PI/180,0,7);
    if(o.f){ctx.save();ctx.globalAlpha*=0.18;ctx.fillStyle=colr(o.f,P0);ctx.fill();ctx.restore();}ctx.stroke();}
  else if((t==="polygone"||t==="ligne"||t==="rect")&&(Array.isArray(o.pts)||(t==="rect"&&a&&b))){
    var ps=t==="rect"?[a,[b[0],a[1]],b,[a[0],b[1]]]:o.pts.map(pt).filter(Boolean);if(ps.length<2)throw 0;var px=ps.map(function(q){return P(q[0],q[1]);});ctx.beginPath();
    if(t==="ligne"&&o.lisse&&px.length>2){ctx.moveTo(px[0][0],px[0][1]);for(var j=0;j<px.length-1;j++){var p0=px[j-1]||px[j],p1=px[j],q2=px[j+1],p4=px[j+2]||q2;
        ctx.bezierCurveTo(p1[0]+(q2[0]-p0[0])/6,p1[1]+(q2[1]-p0[1])/6,q2[0]-(p4[0]-p1[0])/6,q2[1]-(p4[1]-p1[1])/6,q2[0],q2[1]);}}
    else{px.forEach(function(q,k){if(k)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});if(t!=="ligne")ctx.closePath();}
    if(o.f&&t!=="ligne"){ctx.save();ctx.globalAlpha*=0.18;ctx.fillStyle=colr(o.f,P0);ctx.fill();ctx.restore();}ctx.stroke();if(o.nom){var lst=px[px.length-1];label(ctx,o.nom,lst[0]+6,lst[1]-12,P0);}}
  else if(t==="nuage"&&Array.isArray(o.pts)){ctx.setLineDash([]);ctx.lineWidth=2;o.pts.map(pt).filter(Boolean).forEach(function(q){var p=P(q[0],q[1]);line(ctx,[p[0]-4,p[1]],[p[0]+4,p[1]]);line(ctx,[p[0],p[1]-4],[p[0],p[1]+4]);});}
  else if(t==="courbe"||t==="param"){
    var f,g,de,ae,N=360,last=null,h=H();if(t==="courbe"){f=compile(o.f,"x");if(!f)throw 0;var lo=Wd(0,0)[0],hi=Wd(W(),0)[0];de=num(o.de,lo);ae=num(o.a,hi);de=Math.max(de,lo);ae=Math.min(ae,hi);}
    else{f=compile(o.x,"t");g=compile(o.y,"t");if(!f||!g)throw 0;de=num(o.de,0);ae=num(o.a,2*Math.PI);}
    ctx.beginPath();for(var k2=0;k2<=N;k2++){var u=de+(ae-de)*k2/N,X=t==="courbe"?u:f(u),Y=t==="courbe"?f(u):g(u),q3=P(X,Y);
      if(!isFinite(q3[0])||!isFinite(q3[1])||Math.abs(q3[1])>h*6||(last&&Math.abs(q3[1]-last[1])>h*1.5)){last=null;continue;}
      if(last)ctx.lineTo(q3[0],q3[1]);else ctx.moveTo(q3[0],q3[1]);last=q3;}ctx.stroke();
    if(o.nom&&t==="courbe"){var xr=Math.min(ae,Wd(W()-40,0)[0]),yr=f(xr);if(isFinite(yr)){var qq=P(xr,yr);label(ctx,o.nom,qq[0]-4,qq[1]-14,P0,"right");}}}
  else if(t==="texte"&&pt(o.at)){var q4=pt(o.at),p5=P(q4[0],q4[1]);ctx.save();ctx.font="600 "+Math.max(10,Math.min(28,num(o.taille,15)))+"px "+FONT();var ls=wrap(ctx,o.txt,Math.max(120,W()*0.6));ctx.restore();
    ls.forEach(function(l,k){label(ctx,l,p5[0],p5[1]+k*18,P0,o.al==="centre"?"center":"left",num(o.taille,15));});}
  else if(t==="angle"&&pt(o.s)&&a&&b){var sp=P(pt(o.s)[0],pt(o.s)[1]);pa=P(a[0],a[1]);pb=P(b[0],b[1]);var a1=Math.atan2(pa[1]-sp[1],pa[0]-sp[0]),a2=Math.atan2(pb[1]-sp[1],pb[0]-sp[0]);ctx.setLineDash([]);ctx.lineWidth=1.6;
    if(o.droit){var r=12,u1=[Math.cos(a1),Math.sin(a1)],u2=[Math.cos(a2),Math.sin(a2)];ctx.beginPath();ctx.moveTo(sp[0]+u1[0]*r,sp[1]+u1[1]*r);ctx.lineTo(sp[0]+(u1[0]+u2[0])*r,sp[1]+(u1[1]+u2[1])*r);ctx.lineTo(sp[0]+u2[0]*r,sp[1]+u2[1]*r);ctx.stroke();}
    else{var dd=a2-a1;while(dd>Math.PI)dd-=2*Math.PI;while(dd<-Math.PI)dd+=2*Math.PI;ctx.beginPath();ctx.arc(sp[0],sp[1],20,a1,a1+dd,dd<0);ctx.stroke();
      if(o.nom){var mid=a1+dd/2;label(ctx,o.nom,sp[0]+Math.cos(mid)*34,sp[1]+Math.sin(mid)*34,P0,"center",13);}}}
  else if(t==="cote"&&a&&b){pa=P(a[0],a[1]);pb=P(b[0],b[1]);var an3=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]),ox=-Math.sin(an3)*16,oy=Math.cos(an3)*16,A2=[pa[0]+ox,pa[1]+oy],B2=[pb[0]+ox,pb[1]+oy];
    ctx.setLineDash([]);ctx.lineWidth=1.2;line(ctx,pa,[A2[0]+ox*0.3,A2[1]+oy*0.3]);line(ctx,pb,[B2[0]+ox*0.3,B2[1]+oy*0.3]);line(ctx,A2,B2);head(ctx,B2,A2,8);head(ctx,A2,B2,8);
    label(ctx,o.txt||fmt(Math.hypot(b[0]-a[0],b[1]-a[1])),(A2[0]+B2[0])/2+ox*0.7,(A2[1]+B2[1])/2+oy*0.7,P0,"center",13);}
  else if(t==="composant"&&a&&b){comp(ctx,o,P(a[0],a[1]),P(b[0],b[1]),P0);}
  else if(t==="noeud"&&pt(o.at)){var p6=P(pt(o.at)[0],pt(o.at)[1]);ctx.beginPath();ctx.arc(p6[0],p6[1],4,0,7);ctx.fill();if(o.nom)label(ctx,o.nom,p6[0]+7,p6[1]-11,P0);}
  else if(t==="lentille"){var x0=num(o.x,0),hh=Math.abs(num(o.h,3)),top=P(x0,hh),bot=P(x0,-hh),conv=String(o.k||"convergente").indexOf("div")<0;ctx.setLineDash([]);ctx.lineWidth=2.4;line(ctx,bot,top);
    function tip(p,dir){var s=9;ctx.beginPath();if(conv){ctx.moveTo(p[0]-s,p[1]+dir*s);ctx.lineTo(p[0],p[1]);ctx.lineTo(p[0]+s,p[1]+dir*s);}else{ctx.moveTo(p[0]-s,p[1]-dir*s);ctx.lineTo(p[0],p[1]);ctx.lineTo(p[0]+s,p[1]-dir*s);}ctx.stroke();}
    tip(top,1);tip(bot,-1);if(o.nom)label(ctx,o.nom,top[0]+8,top[1]+4,P0);}
  else if(t==="liaison"&&a&&b){pa=P(a[0],a[1]);pb=P(b[0],b[1]);var n2=Math.max(1,Math.min(3,num(o.n,1)|0)),an4=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]),sx=-Math.sin(an4)*4,sy=Math.cos(an4)*4;ctx.setLineDash([]);
    for(var z=0;z<n2;z++){var o2=(z-(n2-1)/2)*2;line(ctx,[pa[0]+sx*o2,pa[1]+sy*o2],[pb[0]+sx*o2,pb[1]+sy*o2]);}}
  else if(t==="atome"&&pt(o.at)){var p7=P(pt(o.at)[0],pt(o.at)[1]),sym=String(o.s||"C").slice(0,3);ctx.font="700 17px "+FONT();var tw=ctx.measureText(sym).width;ctx.fillStyle=P0.paper;ctx.beginPath();ctx.arc(p7[0],p7[1],Math.max(11,tw/2+5),0,7);ctx.fill();
    ctx.fillStyle=colr(o.c||"noir",P0);ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(sym,p7[0],p7[1]+1);if(o.charge)label(ctx,o.charge,p7[0]+tw/2+5,p7[1]-10,P0,"left",12);}
  else if(t==="boite"&&pt(o.at)){var c4=pt(o.at),p8=P(c4[0],c4[1]),bw=Math.abs(num(o.w,4))*view.s,bh=Math.abs(num(o.h,1.4))*view.s,kd=String(o.k||"rect");ctx.beginPath();
    if(kd==="losange"){ctx.moveTo(p8[0],p8[1]-bh/2);ctx.lineTo(p8[0]+bw/2,p8[1]);ctx.lineTo(p8[0],p8[1]+bh/2);ctx.lineTo(p8[0]-bw/2,p8[1]);ctx.closePath();}
    else if(kd==="ovale"){var rr=Math.min(bh/2,bw/2);ctx.roundRect?ctx.roundRect(p8[0]-bw/2,p8[1]-bh/2,bw,bh,rr):ctx.rect(p8[0]-bw/2,p8[1]-bh/2,bw,bh);}
    else if(kd==="para"){var sk=bh*0.35;ctx.moveTo(p8[0]-bw/2+sk,p8[1]-bh/2);ctx.lineTo(p8[0]+bw/2,p8[1]-bh/2);ctx.lineTo(p8[0]+bw/2-sk,p8[1]+bh/2);ctx.lineTo(p8[0]-bw/2,p8[1]+bh/2);ctx.closePath();}
    else{ctx.roundRect?ctx.roundRect(p8[0]-bw/2,p8[1]-bh/2,bw,bh,6):ctx.rect(p8[0]-bw/2,p8[1]-bh/2,bw,bh);}
    ctx.save();ctx.fillStyle=P0.paper;ctx.fill();ctx.globalAlpha*=0.12;ctx.fillStyle=colr(o.f||o.c,P0);ctx.fill();ctx.restore();ctx.stroke();
    ctx.font="600 13px "+FONT();var lns=wrap(ctx,o.txt,Math.max(30,bw-(kd==="losange"?bw*0.4:14)));ctx.fillStyle=P0.noir;ctx.textAlign="center";ctx.textBaseline="middle";
    lns.slice(0,4).forEach(function(l,k){ctx.fillText(l,p8[0],p8[1]+(k-(Math.min(4,lns.length)-1)/2)*16);});}
  else if(t==="legende"&&a&&b){pa=P(a[0],a[1]);pb=P(b[0],b[1]);ctx.setLineDash([]);ctx.lineWidth=1.2;line(ctx,pa,pb);ctx.beginPath();ctx.arc(pa[0],pa[1],2.6,0,7);ctx.fill();
    label(ctx,o.txt,pb[0]+(pb[0]>=pa[0]?5:-5),pb[1],P0,pb[0]>=pa[0]?"left":"right",13);}
  else if(t==="tableau"&&pt(o.at)&&Array.isArray(o.l)){var tl=P(pt(o.at)[0],pt(o.at)[1]),rows=o.l.slice(0,8).map(function(r){return (Array.isArray(r)?r:[r]).slice(0,10).map(function(x){return String(x==null?"":x).slice(0,14);});});
    ctx.font="600 13px "+FONT();var ncol=Math.max.apply(null,rows.map(function(r){return r.length;})),cw=[];for(var cI=0;cI<ncol;cI++)cw[cI]=Math.max.apply(null,rows.map(function(r){return ctx.measureText(r[cI]||"").width;}))+16;
    var rh=26,tw2=cw.reduce(function(s,v){return s+v;},0);ctx.setLineDash([]);ctx.lineWidth=1.2;ctx.save();ctx.fillStyle=P0.paper;ctx.fillRect(tl[0],tl[1],tw2,rh*rows.length);ctx.restore();
    rows.forEach(function(r,ri){var x=tl[0];for(var ci=0;ci<ncol;ci++){ctx.strokeRect(x,tl[1]+ri*rh,cw[ci],rh);ctx.save();ctx.fillStyle=P0.noir;ctx.textAlign="center";ctx.textBaseline="middle";if(ci===0)ctx.font="700 13px "+FONT();ctx.fillText(r[ci]||"",x+cw[ci]/2,tl[1]+ri*rh+rh/2+1);ctx.restore();x+=cw[ci];}});}
  }catch(e){}
  ctx.restore();
}
function modelObjs(m,upto){var out=[];(m&&m.etapes||[]).slice(0,upto+1).forEach(function(e,k){(e.dessin||[]).forEach(function(o){out.push([o,k]);});});return out;}

/* ---------------------------------------------------------------- objets de l'élève (coordonnées du monde) */
function drawUser(ctx,o,P0){ctx.save();var col=colr(o.col,P0);ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=Math.max(1,(o.w||0.05)*view.s);
  var ps=(o.pts||[]).map(function(q){return P(q[0],q[1]);});
  if(o.k==="hl"){ctx.globalAlpha=0.28;ctx.lineWidth=Math.max(6,(o.w||0.3)*view.s);}
  if(o.k==="pen"||o.k==="hl"){if(ps.length===1){ctx.beginPath();ctx.arc(ps[0][0],ps[0][1],ctx.lineWidth/2,0,7);ctx.fill();}else{ctx.beginPath();ps.forEach(function(q,k){if(!k)ctx.moveTo(q[0],q[1]);else{var pr=ps[k-1];ctx.quadraticCurveTo(pr[0],pr[1],(pr[0]+q[0])/2,(pr[1]+q[1])/2);}});ctx.stroke();}}
  else if((o.k==="line"||o.k==="arrow")&&ps.length>1){line(ctx,ps[0],ps[1]);if(o.k==="arrow")head(ctx,ps[0],ps[1],8+ctx.lineWidth*2);}
  else if(o.k==="rect"&&ps.length>1){ctx.strokeRect(Math.min(ps[0][0],ps[1][0]),Math.min(ps[0][1],ps[1][1]),Math.abs(ps[1][0]-ps[0][0]),Math.abs(ps[1][1]-ps[0][1]));}
  else if(o.k==="circle"&&ps.length>1){ctx.beginPath();ctx.arc(ps[0][0],ps[0][1],Math.hypot(ps[1][0]-ps[0][0],ps[1][1]-ps[0][1]),0,7);ctx.stroke();}
  else if(o.k==="text"&&ps.length){ctx.font="600 "+Math.max(11,Math.min(40,(o.fs||0.45)*view.s))+"px "+FONT();ctx.textBaseline="middle";ctx.fillText(o.txt||"",ps[0][0],ps[0][1]);}
  ctx.restore();}

/* ---------------------------------------------------------------- rendu complet */
var raf=0;function draw(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;paint();});}
function paint(){
  if(!cv)return;var dpr=Math.min(2.5,window.devicePixelRatio||1),w=W(),h=H();if(!w||!h)return;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  if(!fitted){fit(st.model&&st.model.repere?rep(st.model.repere):defRect());fitted=true;}
  var ctx=cx,P0=pal();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=P0.paper;ctx.fillRect(0,0,w,h);
  var r=st.model&&st.model.repere;drawGrid(ctx,r&&r.grille&&st.grid==="blanc"?"carreaux":st.grid,P0,!!(r&&r.axes),r&&r.axes?[r.nx,r.ny]:null);
  if(st.model&&st.shown.ai!==false){var objs=modelObjs(st.model,st.step),late=[];
    objs.forEach(function(x){var o=x[0];if(!o||typeof o!=="object")return;if(String(o.t)==="atome"){late.push(x);return;}ctx.save();if(anim&&x[1]===anim.k)ctx.globalAlpha=anim.a;if(x[1]<st.step&&st.model.etapes.length>1)ctx.globalAlpha*=0.82;drawObj(ctx,o,P0);ctx.restore();});
    late.forEach(function(x){ctx.save();if(anim&&x[1]===anim.k)ctx.globalAlpha=anim.a;drawObj(ctx,x[0],P0);ctx.restore();});}
  st.objs.forEach(function(o){drawUser(ctx,o,P0);});if(cur)drawUser(ctx,cur,P0);
}
function rep(r){return {xmin:num(r.xmin,0),xmax:num(r.xmax,20),ymin:num(r.ymin,0),ymax:num(r.ymax,14)};}
function animate(k){if(reduced()){anim=null;draw();return;}var t0=performance.now();anim={k:k,a:0};(function f(){var p=Math.min(1,(performance.now()-t0)/480);anim={k:k,a:p*p*(3-2*p)};paint();if(p<1)requestAnimationFrame(f);else{anim=null;paint();}})();}

/* ---------------------------------------------------------------- outils du doigt */
var cur=null,ptrs={},pinch=null;
function snapW(q){if(!st.snap||st.grid==="blanc")return q;var g=st.grid==="mm"?nice(7):nice(16)/2;return [Math.round(q[0]/g)*g,Math.round(q[1]/g)*g];}
function pos(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
function pushUndo(){undo.push(JSON.stringify(st.objs));if(undo.length>60)undo.shift();redo=[];bar();}
function eraseAt(px){var hit=false,r=14;st.objs=st.objs.filter(function(o){var ps=(o.pts||[]).map(function(q){return P(q[0],q[1]);});
  if(o.k==="circle"&&ps.length>1){var R=Math.hypot(ps[1][0]-ps[0][0],ps[1][1]-ps[0][1]);if(Math.abs(Math.hypot(px[0]-ps[0][0],px[1]-ps[0][1])-R)<r){hit=true;return false;}return true;}
  if(o.k==="rect"&&ps.length>1){ps=[ps[0],[ps[1][0],ps[0][1]],ps[1],[ps[0][0],ps[1][1]],ps[0]];}
  if(o.k==="text"&&ps.length){if(Math.abs(px[1]-ps[0][1])<16&&px[0]>ps[0][0]-8&&px[0]<ps[0][0]+String(o.txt||"").length*9+8){hit=true;return false;}return true;}
  for(var i=0;i<ps.length;i++){var a=ps[i],b=ps[i+1]||a,dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy,t=l2?Math.max(0,Math.min(1,((px[0]-a[0])*dx+(px[1]-a[1])*dy)/l2)):0;
    if(Math.hypot(px[0]-(a[0]+t*dx),px[1]-(a[1]+t*dy))<r){hit=true;return false;}}return true;});return hit;}
function down(e){if(e.button>0)return;cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);ptrs[e.pointerId]=pos(e);var ids=Object.keys(ptrs);
  if(ids.length===2){cur=null;var a=ptrs[ids[0]],b=ptrs[ids[1]];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2],s:view.s,c:[view.cx,view.cy]};draw();return;}
  if(ids.length>2)return;var p=pos(e),w=Wd(p[0],p[1]);
  if(st.tool==="hand"){pinch={pan:p,c:[view.cx,view.cy]};return;}
  if(st.tool==="eraser"){var before=JSON.stringify(st.objs);if(eraseAt(p)){undo.push(before);redo=[];}cur={k:"erasing",before:before};draw();return;}
  if(st.tool==="text"){textAt(p,w);return;}
  var ww=st.tool==="hl"?0.42*40/view.s:st.w*0.9/view.s;
  cur={k:st.tool,col:st.col,w:ww,pts:st.tool==="pen"||st.tool==="hl"?[w]:[snapW(w),snapW(w)]};draw();}
function move(e){if(!(e.pointerId in ptrs))return;ptrs[e.pointerId]=pos(e);var ids=Object.keys(ptrs);
  if(pinch&&pinch.d&&ids.length===2){var a=ptrs[ids[0]],b=ptrs[ids[1]],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    view.s=Math.max(2,Math.min(4000,pinch.s*d/Math.max(1,pinch.d)));view.cx=pinch.c[0]-(m[0]-pinch.m[0])/view.s+(pinch.m[0]-W()/2)*(1/pinch.s-1/view.s);view.cy=pinch.c[1]+(m[1]-pinch.m[1])/view.s-(pinch.m[1]-H()/2)*(1/pinch.s-1/view.s);draw();return;}
  if(pinch&&pinch.pan){var p0=pos(e);view.cx=pinch.c[0]-(p0[0]-pinch.pan[0])/view.s;view.cy=pinch.c[1]+(p0[1]-pinch.pan[1])/view.s;draw();return;}
  if(!cur)return;var p=pos(e),w=Wd(p[0],p[1]);
  if(cur.k==="erasing"){if(eraseAt(p)&&undo[undo.length-1]!==cur.before){undo.push(cur.before);redo=[];}draw();return;}
  if(cur.k==="pen"||cur.k==="hl"){var lp=P(cur.pts[cur.pts.length-1][0],cur.pts[cur.pts.length-1][1]);if(Math.hypot(lp[0]-p[0],lp[1]-p[1])>1.5)cur.pts.push(w);}else cur.pts[1]=snapW(w);draw();}
function up(e){delete ptrs[e.pointerId];if(Object.keys(ptrs).length<2&&pinch&&pinch.d){pinch=null;return;}if(pinch&&pinch.pan){pinch=null;return;}
  if(!cur)return;if(cur.k==="erasing"){cur=null;bar();save();return;}
  var o=cur;cur=null;var ok=o.pts.length>1&&(o.k==="pen"||o.k==="hl"||Math.hypot(o.pts[1][0]-o.pts[0][0],o.pts[1][1]-o.pts[0][1])*view.s>4);if(o.k==="pen"&&o.pts.length===1)ok=true;
  if(ok){pushUndo();o.pts=o.pts.map(function(q){return [+q[0].toFixed(3),+q[1].toFixed(3)];});st.objs.push(o);save();}draw();}
function wheel(e){e.preventDefault();var p=pos(e),before=Wd(p[0],p[1]);view.s=Math.max(2,Math.min(4000,view.s*Math.exp(-e.deltaY*0.0015)));var after=Wd(p[0],p[1]);view.cx+=before[0]-after[0];view.cy+=before[1]-after[1];draw();}
function textAt(p,w){var inp=document.createElement("input");inp.type="text";inp.className="tp-tin";inp.setAttribute("aria-label",L("Texte à placer","Text to place"));inp.style.left=Math.min(p[0],W()-170)+"px";inp.style.top=Math.max(0,p[1]-18)+"px";
  root.querySelector(".tp-stage").appendChild(inp);inp.focus();var done=false;function fin(keep){if(done)return;done=true;var v=inp.value.trim();inp.remove();if(keep&&v){pushUndo();st.objs.push({k:"text",col:st.col,txt:v.slice(0,80),fs:16/view.s,pts:[w]});save();draw();}}
  inp.addEventListener("keydown",function(e){if(e.key==="Enter")fin(true);if(e.key==="Escape"){e.stopPropagation();fin(false);}});inp.addEventListener("blur",function(){fin(true);});}

/* ---------------------------------------------------------------- modèles prêts (sans crédit) : la base de chaque matière */
function EX(){return [
 {dom:"maths",nom:L("Construire un triangle (3 côtés)","Build a triangle (3 sides)"),m:{titre:L("Triangle ABC : AB = 6 cm, AC = 5 cm, BC = 4 cm","Triangle ABC: AB = 6 cm, AC = 5 cm, BC = 4 cm"),repere:{xmin:0,xmax:8,ymin:0,ymax:6},etapes:[
  {question:L("Par quel côté commences-tu ?","Which side do you start with?"),texte:L("On trace d'abord le plus grand côté, [AB] = 6 cm : il sert de base.","Draw the longest side first, [AB] = 6 cm: it is the base."),dessin:[{t:"segment",a:[1,1],b:[7,1]},{t:"point",x:1,y:1,nom:"A"},{t:"point",x:7,y:1,nom:"B"}]},
  {question:L("Où peut se trouver C, à 5 cm de A ?","Where can C be, 5 cm from A?"),texte:L("C est à 5 cm de A : il est sur le cercle de centre A et de rayon 5 cm. Au compas, on trace un arc.","C is 5 cm from A: it lies on the circle centred at A with radius 5 cm. Draw an arc with the compass."),dessin:[{t:"arc",c:[1,1],r:5,de:20,a:75,p:true,col:"gris"}]},
  {texte:L("C est aussi à 4 cm de B : on trace l'arc de centre B, de rayon 4 cm.","C is also 4 cm from B: draw the arc centred at B with radius 4 cm."),dessin:[{t:"arc",c:[7,1],r:4,de:105,a:160,p:true}]},
  {question:L("Que vaut C, à l'intersection ?","What is C, at the intersection?"),texte:L("Les deux arcs se coupent en C. On relie A, B et C : le triangle est construit.","The two arcs meet at C. Join A, B and C: the triangle is done."),dessin:[{t:"point",x:4.75,y:4.31,nom:"C",c:"rouge"},{t:"segment",a:[1,1],b:[4.75,4.31],c:"rouge",nom:"5 cm"},{t:"segment",a:[7,1],b:[4.75,4.31],c:"rouge",nom:"4 cm"}]}],
  bilan:L("Méthode : le plus grand côté d'abord, puis deux arcs de compas. Vérifie : 6 < 5 + 4, donc le triangle existe (inégalité triangulaire).","Method: longest side first, then two compass arcs. Check: 6 < 5 + 4, so the triangle exists (triangle inequality).")}},
 {dom:"maths",nom:L("Étudier une parabole","Study a parabola"),m:{titre:"f(x) = x² − 2x − 3",repere:{xmin:-3,xmax:5,ymin:-5,ymax:6,axes:true,nx:"x",ny:"y"},etapes:[
  {question:L("Où la courbe coupe-t-elle l'axe des x ?","Where does the curve cross the x-axis?"),texte:L("Racines : x² − 2x − 3 = (x + 1)(x − 3) = 0, donc x = −1 et x = 3.","Roots: x² − 2x − 3 = (x + 1)(x − 3) = 0, so x = −1 and x = 3."),dessin:[{t:"point",x:-1,y:0,nom:"−1",c:"rouge"},{t:"point",x:3,y:0,nom:"3",c:"rouge"}]},
  {question:L("Où est le sommet ?","Where is the vertex?"),texte:L("Sommet : x = −b / 2a = 1 et f(1) = −4. L'axe de symétrie est la droite x = 1.","Vertex: x = −b / 2a = 1 and f(1) = −4. The axis of symmetry is the line x = 1."),dessin:[{t:"point",x:1,y:-4,nom:"S(1 ; −4)",c:"vert"},{t:"droite",a:[1,-5],b:[1,6],p:true,c:"gris"}]},
  {texte:L("f(0) = −3 : la courbe coupe l'axe des y en −3.","f(0) = −3: the curve crosses the y-axis at −3."),dessin:[{t:"point",x:0,y:-3,nom:"−3"}]},
  {texte:L("a = 1 > 0 : la parabole est tournée vers le haut. On trace la courbe passant par ces points.","a = 1 > 0: the parabola opens upwards. Draw the curve through these points."),dessin:[{t:"courbe",f:"x^2-2x-3",e:3,nom:"Cf"}]}],
  bilan:L("f est décroissante sur ]−∞ ; 1], croissante sur [1 ; +∞[, minimum −4 en x = 1 ; f(x) < 0 entre −1 et 3.","f decreases on ]−∞; 1], increases on [1; +∞[, minimum −4 at x = 1; f(x) < 0 between −1 and 3.")}},
 {dom:"physique",nom:L("Image par une lentille convergente","Image through a converging lens"),m:{titre:L("Lentille f' = 2 cm, objet AB à 5 cm, haut de 1,5 cm","Lens f' = 2 cm, object AB 5 cm away, 1.5 cm tall"),repere:{xmin:-6.5,xmax:5.5,ymin:-2.5,ymax:2.6},etapes:[
  {texte:L("On trace l'axe optique, la lentille en O et les foyers F et F' à 2 cm de part et d'autre.","Draw the optical axis, the lens at O and the foci F and F' 2 cm on each side."),dessin:[{t:"droite",a:[-6,0],b:[5,0],c:"gris",e:1},{t:"lentille",x:0,h:2.3,nom:"L"},{t:"point",x:-2,y:0,nom:"F"},{t:"point",x:2,y:0,nom:"F'"},{t:"point",x:0,y:0,nom:"O"}]},
  {texte:L("L'objet AB est vertical, A sur l'axe à 5 cm de la lentille.","Object AB is vertical, A on the axis 5 cm from the lens."),dessin:[{t:"vecteur",a:[-5,0],b:[-5,1.5],c:"noir",e:3},{t:"texte",at:[-5.35,-0.4],txt:"A"},{t:"texte",at:[-5.3,1.8],txt:"B"}]},
  {question:L("Que devient un rayon parallèle à l'axe ?","What happens to a ray parallel to the axis?"),texte:L("Rayon 1 : parallèle à l'axe, il ressort en passant par le foyer image F'.","Ray 1: parallel to the axis, it comes out through the image focus F'."),dessin:[{t:"segment",a:[-5,1.5],b:[0,1.5],c:"rouge"},{t:"vecteur",a:[0,1.5],b:[2,0],c:"rouge"},{t:"segment",a:[2,0],b:[5,-2.25],c:"rouge"}]},
  {texte:L("Rayon 2 : il passe par le centre O sans être dévié.","Ray 2: it goes through the centre O without bending."),dessin:[{t:"segment",a:[-5,1.5],b:[5,-1.5],c:"orange"}]},
  {question:L("Où est B' ?","Where is B'?"),texte:L("B' est à l'intersection des rayons. A' est sur l'axe, juste au-dessus : OA' = 3,33 cm (1/OA' − 1/OA = 1/f').","B' is where the rays meet. A' is on the axis right above it: OA' = 3.33 cm (1/OA' − 1/OA = 1/f')."),dessin:[{t:"vecteur",a:[3.33,0],b:[3.33,-1],c:"vert",e:3},{t:"texte",at:[3.45,0.35],txt:"A'"},{t:"texte",at:[3.5,-1.3],txt:"B'"}]}],
  bilan:L("Image réelle, renversée et plus petite : grandissement γ = OA'/OA = 3,33 / (−5) ≈ −0,67, donc A'B' ≈ 1 cm.","Real, inverted, smaller image: magnification γ = OA'/OA = 3.33 / (−5) ≈ −0.67, so A'B' ≈ 1 cm.")}},
 {dom:"physique",nom:L("Circuit série avec mesures","Series circuit with meters"),m:{titre:L("Pile, interrupteur, lampe et résistance en série","Battery, switch, lamp and resistor in series"),repere:{xmin:-1,xmax:11,ymin:-1.5,ymax:7.5},etapes:[
  {texte:L("Un circuit série forme une seule boucle : on dessine un rectangle, un composant par côté.","A series circuit is a single loop: draw a rectangle, one component per side."),dessin:[{t:"composant",k:"pile",a:[0,0],b:[0,6],nom:"E = 6 V"},{t:"composant",k:"interrupteur_ferme",a:[0,6],b:[5,6],nom:"K"},{t:"composant",k:"lampe",a:[5,6],b:[10,6],nom:"L"},{t:"composant",k:"resistance",a:[10,6],b:[10,0],nom:"R"},{t:"composant",k:"fil",a:[10,0],b:[0,0]}]},
  {question:L("Où brancher l'ampèremètre ?","Where do you connect the ammeter?"),texte:L("L'ampèremètre se place en série (il compte le courant qui le traverse) : on l'insère dans la boucle.","The ammeter goes in series (it counts the current flowing through it): insert it in the loop."),dessin:[{t:"composant",k:"amperemetre",a:[7,0],b:[3,0],nom:"I",c:"rouge"}]},
  {question:L("Et le voltmètre ?","And the voltmeter?"),texte:L("Le voltmètre se branche en dérivation, aux bornes de la lampe.","The voltmeter is connected in parallel, across the lamp."),dessin:[{t:"noeud",at:[5,6]},{t:"noeud",at:[10,6]},{t:"segment",a:[5,6],b:[5,4]},{t:"segment",a:[10,6],b:[10,4.01],c:"bleu"},{t:"composant",k:"voltmetre",a:[5,4],b:[10,4],nom:"U(L)",c:"vert"}]},
  {texte:L("Le courant conventionnel sort par la borne + du générateur et fait le tour de la boucle.","Conventional current leaves the + terminal and goes round the loop."),dessin:[{t:"vecteur",a:[1.2,6.6],b:[3.6,6.6],c:"rouge",nom:"I"}]}],
  bilan:L("En série, le courant est le même partout et les tensions s'additionnent : E = U(K) + U(L) + U(R).","In series the current is the same everywhere and voltages add up: E = U(K) + U(L) + U(R).")}},
 {dom:"physique",nom:L("Forces sur un objet posé","Forces on a resting object"),m:{titre:L("Livre posé sur une table (m = 0,5 kg)","Book on a table (m = 0.5 kg)"),repere:{xmin:0,xmax:10,ymin:0,ymax:8},etapes:[
  {texte:L("On représente la table et le livre ; G est le centre de gravité du livre.","Draw the table and the book; G is the book's centre of gravity."),dessin:[{t:"rect",a:[1,1],b:[9,2],c:"gris",f:"gris"},{t:"rect",a:[3.5,2],b:[6.5,3.2],f:"bleu"},{t:"point",x:5,y:2.6,nom:"G"}]},
  {question:L("Quelle force tire le livre vers le bas ?","Which force pulls the book down?"),texte:L("Le poids P = m × g = 0,5 × 9,8 ≈ 4,9 N, vertical, vers le bas, appliqué en G (échelle : 1 cm pour 2 N).","Weight P = m × g = 0.5 × 9.8 ≈ 4.9 N, vertical, downwards, applied at G (scale: 1 cm for 2 N)."),dessin:[{t:"vecteur",a:[5,2.6],b:[5,0.15],c:"rouge",e:3,nom:"P"}]},
  {texte:L("La table le retient : réaction R, verticale vers le haut, appliquée au contact, de même valeur.","The table holds it up: reaction R, vertical upwards, applied at the contact, same value."),dessin:[{t:"vecteur",a:[5,2],b:[5,4.45],c:"vert",e:3,nom:"R"}]}],
  bilan:L("Le livre est immobile : P + R = 0 (principe d'inertie). Les deux forces ont même droite d'action, sens opposés, même valeur 4,9 N.","The book is at rest: P + R = 0 (law of inertia). Same line of action, opposite directions, same value 4.9 N.")}},
 {dom:"chimie",nom:L("Formule développée de l'éthanol","Structural formula of ethanol"),m:{titre:L("Éthanol C₂H₆O : CH₃–CH₂–OH","Ethanol C₂H₆O: CH₃–CH₂–OH"),repere:{xmin:-1,xmax:6,ymin:-1.5,ymax:2.5},etapes:[
  {texte:L("La chaîne carbonée : deux carbones liés, puis l'oxygène (le carbone fait 4 liaisons, l'oxygène 2, l'hydrogène 1).","The carbon chain: two bonded carbons, then oxygen (carbon makes 4 bonds, oxygen 2, hydrogen 1)."),dessin:[{t:"liaison",a:[1,0.5],b:[2.5,0.5]},{t:"liaison",a:[2.5,0.5],b:[4,0.5]},{t:"atome",at:[1,0.5],s:"C"},{t:"atome",at:[2.5,0.5],s:"C"},{t:"atome",at:[4,0.5],s:"O",c:"rouge"}]},
  {question:L("Combien d'hydrogènes sur chaque carbone ?","How many hydrogens on each carbon?"),texte:L("On complète : 3 H sur le premier carbone, 2 H sur le second, 1 H sur l'oxygène.","Complete: 3 H on the first carbon, 2 H on the second, 1 H on oxygen."),dessin:[{t:"liaison",a:[1,0.5],b:[-0.2,0.5]},{t:"liaison",a:[1,0.5],b:[1,1.8]},{t:"liaison",a:[1,0.5],b:[1,-0.8]},{t:"liaison",a:[2.5,0.5],b:[2.5,1.8]},{t:"liaison",a:[2.5,0.5],b:[2.5,-0.8]},{t:"liaison",a:[4,0.5],b:[5.2,0.5]},
   {t:"atome",at:[-0.2,0.5],s:"H"},{t:"atome",at:[1,1.8],s:"H"},{t:"atome",at:[1,-0.8],s:"H"},{t:"atome",at:[2.5,1.8],s:"H"},{t:"atome",at:[2.5,-0.8],s:"H"},{t:"atome",at:[5.2,0.5],s:"H"}]},
  {texte:L("Le groupe –OH (hydroxyle) fait de l'éthanol un alcool.","The –OH (hydroxyl) group makes ethanol an alcohol."),dessin:[{t:"ellipse",c:[4.6,0.5],rx:1,ry:0.55,col:"vert",p:true},{t:"texte",at:[3.7,-1.2],txt:L("groupe hydroxyle","hydroxyl group"),c:"vert"}]}],
  bilan:L("Vérifie : chaque C a 4 liaisons, O en a 2, chaque H en a 1. Formule brute C₂H₆O.","Check: each C has 4 bonds, O has 2, each H has 1. Molecular formula C₂H₆O.")}},
 {dom:"svt",nom:L("Schéma d'une cellule animale","Animal cell diagram"),m:{titre:L("La cellule animale (vue au microscope optique)","Animal cell (light microscope)"),repere:{xmin:-8.6,xmax:8.6,ymin:-4.5,ymax:4.5},etapes:[
  {texte:L("On trace la membrane plasmique : la limite de la cellule.","Draw the cell membrane: the cell's boundary."),dessin:[{t:"ellipse",c:[0,0],rx:4.2,ry:3,e:3,f:"orange"},{t:"legende",a:[3.6,1.6],b:[5,3.2],txt:L("membrane","membrane")}]},
  {texte:L("Le cytoplasme remplit la cellule ; le noyau contient l'ADN.","Cytoplasm fills the cell; the nucleus holds the DNA."),dessin:[{t:"cercle",c:[-0.5,0.3],r:1.2,e:2,f:"violet"},{t:"cercle",c:[-0.3,0.5],r:0.35,f:"violet"},{t:"legende",a:[-1.4,1.1],b:[-5,3.2],txt:L("noyau","nucleus")},{t:"legende",a:[-0.3,0.5],b:[-5,1.8],txt:L("nucléole","nucleolus")},{t:"legende",a:[2.6,-0.5],b:[5.1,0],txt:L("cytoplasme","cytoplasm")}]},
  {texte:L("Les mitochondries produisent l'énergie de la cellule.","Mitochondria produce the cell's energy."),dessin:[{t:"ellipse",c:[1.9,1.2],rx:0.6,ry:0.28,rot:25,f:"rouge"},{t:"ellipse",c:[1.4,-1.7],rx:0.6,ry:0.28,rot:-15,f:"rouge"},{t:"ellipse",c:[-2.6,-1.3],rx:0.55,ry:0.26,rot:40,f:"rouge"},{t:"legende",a:[1.4,-1.8],b:[3.6,-3.6],txt:L("mitochondrie","mitochondrion")}]}],
  bilan:L("Un schéma de SVT : traits nets au crayon, légendes à la règle et alignées, un titre et le grossissement.","A biology diagram: clean pencil lines, ruled aligned labels, a title and the magnification.")}},
 {dom:"eco",nom:L("Offre, demande et prix d'équilibre","Supply, demand and equilibrium price"),m:{titre:L("Le marché d'un bien","The market for a good"),repere:{xmin:-1,xmax:11,ymin:-1,ymax:9,axes:true,nx:L("Quantité","Quantity"),ny:L("Prix","Price")},etapes:[
  {question:L("Pourquoi la demande baisse-t-elle quand le prix monte ?","Why does demand fall when the price rises?"),texte:L("Demande : plus le prix est élevé, moins les acheteurs achètent (courbe décroissante).","Demand: the higher the price, the less buyers buy (falling curve)."),dessin:[{t:"ligne",pts:[[1,8],[4,5.2],[7,3.2],[10,2]],lisse:true,c:"bleu",e:3,nom:"D"}]},
  {texte:L("Offre : plus le prix est élevé, plus les producteurs veulent vendre (courbe croissante).","Supply: the higher the price, the more producers want to sell (rising curve)."),dessin:[{t:"ligne",pts:[[1,1.2],[4,2.6],[7,5],[10,8]],lisse:true,c:"rouge",e:3,nom:"O"}]},
  {texte:L("L'équilibre E est là où offre et demande se croisent : on lit le prix et la quantité d'équilibre.","Equilibrium E is where supply meets demand: read the equilibrium price and quantity."),dessin:[{t:"point",x:5.55,y:4.05,nom:"E",c:"vert"},{t:"segment",a:[5.55,4.05],b:[5.55,0],p:true,c:"gris"},{t:"segment",a:[5.55,4.05],b:[0,4.05],p:true,c:"gris"},{t:"texte",at:[5.7,-0.5],txt:"Q*"},{t:"texte",at:[-0.8,4.4],txt:"P*"}]}],
  bilan:L("Au-dessus de P*, il y a trop d'offre (excédent) et le prix baisse ; en dessous, pénurie et le prix monte.","Above P* there is excess supply and the price falls; below it, a shortage and the price rises.")}},
 {dom:"info",nom:L("Algorigramme : pair ou impair ?","Flowchart: even or odd?"),m:{titre:L("Dire si un nombre entier est pair","Tell whether an integer is even"),repere:{xmin:-6.2,xmax:6.2,ymin:-9.5,ymax:1},etapes:[
  {texte:L("Début, puis lecture du nombre n (entrée = parallélogramme).","Start, then read the number n (input = parallelogram)."),dessin:[{t:"boite",at:[0,0],w:3,h:1,txt:L("Début","Start"),k:"ovale"},{t:"vecteur",a:[0,-0.5],b:[0,-1.4]},{t:"boite",at:[0,-2],w:3.6,h:1.2,txt:L("Lire n","Read n"),k:"para"},{t:"vecteur",a:[0,-2.6],b:[0,-3.4]}]},
  {question:L("Quelle question pose-t-on ?","Which question do we ask?"),texte:L("Test (losange) : le reste de n divisé par 2 vaut-il 0 ?","Test (diamond): is the remainder of n divided by 2 equal to 0?"),dessin:[{t:"boite",at:[0,-4.4],w:5.2,h:2,txt:"n mod 2 = 0 ?",k:"losange",c:"orange"}]},
  {texte:L("Deux branches : oui → « pair », non → « impair » (sortie = parallélogramme).","Two branches: yes → “even”, no → “odd” (output = parallelogram)."),dessin:[{t:"vecteur",a:[-2.2,-4.4],b:[-3.5,-6]},{t:"vecteur",a:[2.2,-4.4],b:[3.5,-6]},{t:"texte",at:[-3.4,-4.3],txt:L("oui","yes")},{t:"texte",at:[2.6,-4.3],txt:L("non","no")},
   {t:"boite",at:[-3.5,-6.6],w:4.6,h:1.2,txt:L("Afficher « pair »","Show “even”"),k:"para",c:"vert"},{t:"boite",at:[3.5,-6.6],w:4.6,h:1.2,txt:L("Afficher « impair »","Show “odd”"),k:"para",c:"rouge"}]},
  {texte:L("Les deux branches se rejoignent vers Fin.","Both branches join at End."),dessin:[{t:"vecteur",a:[-3.5,-7.2],b:[-0.8,-8.3]},{t:"vecteur",a:[3.5,-7.2],b:[0.8,-8.3]},{t:"boite",at:[0,-8.8],w:3,h:1,txt:L("Fin","End"),k:"ovale"}]}],
  bilan:L("En Python : n = int(input()) puis if n % 2 == 0: print(\"pair\") else: print(\"impair\").","In Python: n = int(input()) then if n % 2 == 0: print(\"even\") else: print(\"odd\").")}},
 {dom:"techno",nom:L("Pièce cotée (vue de face)","Dimensioned part (front view)"),m:{titre:L("Plaque percée 60 × 40 mm, trou Ø 10","Plate 60 × 40 mm, Ø 10 hole"),repere:{xmin:-10,xmax:75,ymin:-14,ymax:52},etapes:[
  {texte:L("Contour de la pièce en trait fort.","Part outline in a thick line."),dessin:[{t:"rect",a:[0,0],b:[60,40],e:3,c:"noir"}]},
  {texte:L("Le trou : cercle Ø 10 et ses axes en trait mixte fin.","The hole: Ø 10 circle and its centre lines in thin chain lines."),dessin:[{t:"cercle",c:[45,20],r:5,e:2,c:"noir"},{t:"segment",a:[38,20],b:[52,20],p:true,e:1,c:"gris"},{t:"segment",a:[45,13],b:[45,27],p:true,e:1,c:"gris"}]},
  {texte:L("Cotes : dimensions totales, puis position du trou depuis le bord gauche.","Dimensions: overall sizes, then the hole's position from the left edge."),dessin:[{t:"cote",a:[0,0],b:[60,0],txt:"60"},{t:"cote",a:[60,40],b:[60,0],txt:"40"},{t:"cote",a:[45,40],b:[0,40],txt:"45"},{t:"texte",at:[51,29],txt:"Ø 10"}]}],
  bilan:L("Règles : trait fort pour les arêtes visibles, trait mixte pour les axes, cotes en mm sans unité.","Rules: thick lines for visible edges, chain lines for axes, dimensions in mm without the unit.")}}
];}

/* ---------------------------------------------------------------- B.AI : consignes */
var SYS="Tu es B.AI, le prof particulier de My Futur. Tu modélises au tableau, PAS À PAS, la réponse à une question de TP ou de TD. "+
"Réponds UNIQUEMENT par un objet JSON compact, sans texte autour :\n"+
"{\"titre\":\"…\",\"repere\":{\"xmin\":0,\"xmax\":10,\"ymin\":0,\"ymax\":8,\"axes\":false,\"grille\":true,\"nx\":\"x\",\"ny\":\"y\"},\"etapes\":[{\"question\":\"(seulement en mode prof) ce que l'élève doit chercher avant de voir l'étape\",\"texte\":\"1 à 2 phrases : ce qu'on fait ET pourquoi\",\"dessin\":[…]}],\"bilan\":\"la réponse finale ou la règle à retenir, 1 à 2 phrases\"}\n"+
"Règles : 3 à 6 étapes ; chaque étape ajoute 1 à 8 objets ; unités du repère, y vers le haut ; 2 décimales au plus ; calcule exactement les coordonnées (intersections, images, racines) avant de les écrire ; tout tient dans le repère avec une marge ; textes courts.\n"+
"Objets. Champs communs facultatifs : c couleur (pour cercle, arc et ellipse, c est le centre : la couleur va dans col) : noir, bleu, rouge, vert, orange, violet, gris), e épaisseur 1-4, p pointillé true, nom étiquette courte, f couleur de remplissage léger.\n"+
"point {t,x,y,nom} · segment {t,a:[x,y],b:[x,y],code:1-3 (traits d'égalité)} · droite {t,a,b} · demi {t,a,b} · vecteur {t,a,b} · cercle {t,c:[x,y],r} · arc {t,c,r,de,a (degrés)} · ellipse {t,c,rx,ry,rot} · rect {t,a,b} · polygone {t,pts:[[x,y],…]} · ligne {t,pts,lisse:true} · nuage {t,pts} · courbe {t,f:\"x^2-2*x-3\",de,a} · param {t,x:\"cos(t)\",y:\"sin(t)\",de,a} · texte {t,at:[x,y],txt} · angle {t,s:[x,y] sommet,a,b,droit:true} · cote {t,a,b,txt} · composant {t,k:pile|generateur|lampe|resistance|interrupteur_ouvert|interrupteur_ferme|diode|del|moteur|amperemetre|voltmetre|condensateur|bobine|fil,a,b,nom} · noeud {t,at} · lentille {t,x,h,k:convergente|divergente} · atome {t,at,s:\"C\"} · liaison {t,a,b,n:1-3} · boite {t,at:[cx,cy],w,h,txt,k:rect|losange|ovale|para} · legende {t,a:[point montré],b:[position du texte],txt} · tableau {t,at:[x,y] coin haut gauche,l:[[\"x\",\"0\",\"1\"],[\"f(x)\",\"…\"]]}\n"+
"Méthode par matière :\n"+
"- Géométrie : points connus, constructions au compas (arcs) ou à l'équerre, intersections calculées, codage des égalités et angles droits, mesures.\n"+
"- Fonctions : axes:true, racines, sommet ou extremums, ordonnée à l'origine, tableau de valeurs si utile, puis courbe ; asymptotes en pointillé.\n"+
"- Statistiques : nuage de points, droite d'ajustement, moyenne.\n"+
"- Électricité : boucle rectangulaire, un composant par côté, ampèremètre en série, voltmètre en dérivation avec des nœuds, sens conventionnel du courant (vecteur) du + vers le −.\n"+
"- Optique : axe optique y=0 (droite grise), lentille en x=0, foyers F et F' à ±f', objet AB vertical, rayons particuliers (parallèle → F', par O non dévié, par F → parallèle), image A'B' ; relation de conjugaison et grandissement dans le texte.\n"+
"- Mécanique : objet simple, point d'application, forces en vecteurs avec une échelle dite dans le texte, bilan des forces.\n"+
"- Chimie : formules développées (liaisons d'abord, atomes ensuite, longueur 1,2 environ, angles de 120°), montages (bécher, burette en rect/polygone avec légendes), équations équilibrées dans les textes.\n"+
"- SVT / biologie : schéma simple (ellipses, polygones), légendes reliées par des traits, titre ; cycles et chaînes avec des vecteurs.\n"+
"- Économie : axes:true avec nx/ny (Quantité, Prix…), courbes en ligne lisse, équilibre et projections en pointillé.\n"+
"- Algorithmique : algorigramme vertical (ovale début/fin, para entrée/sortie, losange test, rect action) relié par des vecteurs.\n"+
"- Dessin technique : vues en trait fort, axes en pointillé, cotes.\n"+
"Si une donnée manque, choisis une valeur simple et dis-le dans le premier texte. N'invente pas de résultat : vérifie tes calculs.";

function parseModel(t){
  t=String(t||"").replace(/^\s*```(?:json)?/i,"").replace(/```\s*$/,"").trim();var a=t.indexOf("{");if(a<0)return null;t=t.slice(a);var m=null;
  try{m=JSON.parse(t);}catch(e){/* réponse coupée : on garde les étapes complètes */
    var k=t.lastIndexOf("}");while(k>0&&!m){var cand=t.slice(0,k+1);["]}","}]}","]}]}","\"}]}"].some(function(end){try{m=JSON.parse(cand+end);return true;}catch(e2){return false;}});if(!m){try{m=JSON.parse(cand);}catch(e3){}}k=t.lastIndexOf("}",k-1);}}
  if(!m||!Array.isArray(m.etapes))return null;
  function clean(v,d){if(typeof v==="string")return v.slice(0,400);if(typeof v==="number")return isFinite(v)?Math.max(-1e6,Math.min(1e6,v)):0;if(typeof v==="boolean")return v;
    if(Array.isArray(v))return d>8?[]:v.slice(0,120).map(function(x){return clean(x,d+1);});if(v&&typeof v==="object"){var o={};Object.keys(v).slice(0,20).forEach(function(k){o[k]=clean(v[k],d+1);});return o;}return null;}
  m=clean(m,0);m.etapes=m.etapes.filter(function(e){return e&&typeof e==="object";}).slice(0,10).map(function(e){return {question:e.question||"",texte:e.texte||"",dessin:Array.isArray(e.dessin)?e.dessin.slice(0,40):[]};});
  if(!m.etapes.length)return null;
  if(!m.repere||typeof m.repere!=="object")m.repere=autoRep(m);
  var r=rep(m.repere);if(!(r.xmax>r.xmin)||!(r.ymax>r.ymin))m.repere=autoRep(m);
  return m;
}
function autoRep(m){var xs=[],ys=[];function add(p){p=pt(p);if(p){xs.push(p[0]);ys.push(p[1]);}}
  modelObjs(m,99).forEach(function(x){var o=x[0];if(o.x!=null)add([o.x,o.y]);["a","b","c","at","s"].forEach(function(k){add(o[k]);});(o.pts||[]).forEach(add);});
  if(!xs.length)return {xmin:-5,xmax:5,ymin:-5,ymax:5,axes:true};var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs),y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys),mx=Math.max(1,(x1-x0)*0.12),my=Math.max(1,(y1-y0)*0.12);
  return {xmin:x0-mx,xmax:x1+mx,ymin:y0-my,ymax:y1+my};}

async function sampler(){var s=window.claude&&await window.claude.use("sample");if(!s)throw {code:"no_ai"};return s;}
function errMsg(e){var c=e&&e.code;return c==="quota"||c==="pro_limit"?L("Crédit du jour épuisé. Les modèles prêts restent gratuits.","Today's credit is used up. Ready-made models stay free."):
  c==="network"?L("Pas de connexion. Les modèles prêts marchent hors ligne.","No connection. Ready-made models work offline."):c==="cancelled"?"":L("B.AI n'a pas pu répondre. Réessaie.","B.AI couldn't answer. Try again.");}
function domName(){var d=DOMS.filter(function(x){return x[0]===st.dom;})[0];return d?d[1]:st.dom;}
async function modelise(){
  var q=(st.q||"").trim();if(!q&&!photo){toast(L("Écris la question ou ajoute la photo de l'énoncé.","Type the question or add a photo of the exercise."));var ta=root.querySelector("#tp-q");if(ta)ta.focus();return;}
  if(busy)return;busy=true;feedback="";side();
  try{var s=await sampler();
    var u="Matière : "+domName()+" (élève : "+((S.profile&&S.profile.level)||"lycée")+(S.profile&&S.profile.country?", "+S.profile.country:"")+").\nQuestion / énoncé : "+(q||"(voir la photo)")+
      (st.prof?"\nMode prof : remplis « question » à chaque étape, pour que l'élève cherche avant de voir.":"\nPas de champ « question ».")+"\nRéponds avec le JSON seulement."+langLine();
    var input=photo?[{role:"user",content:[{type:"text",text:u},{type:"image_url",image_url:{url:photo}}]}]:u;
    var r=await s(input,{system:SYS});var m=parseModel(r&&r.text);
    if(!m){var r2=await s([{role:"user",content:u},{role:"assistant",content:String(r&&r.text||"").slice(0,6000)},{role:"user",content:"Ta réponse n'est pas un JSON valide. Renvoie uniquement l'objet JSON complet, plus court (4 étapes au plus)."}],{system:SYS});m=parseModel(r2&&r2.text);}
    if(!m)throw {code:"bad"};setModel(m,true);photo=null;
  }catch(e){var t=errMsg(e);if(t)toast(t);}
  busy=false;side();
}
function setModel(m,fromAI){st.model=m;st.step=0;st.shown.ai=true;st.revealed={};fitted=false;feedback="";if(!fromAI)st.q=m.titre||"";save();side();bar();paint();animate(0);
  if(mob())openSide(false);}
async function verifie(){
  if(busy)return;if(!st.objs.length){toast(L("Dessine d'abord quelque chose.","Draw something first."));return;}busy=true;feedback="";side();
  try{var s=await sampler(),img=snapshot("image/jpeg",0.8,1100);
    var u="Matière : "+domName()+". Consigne de l'élève : "+((st.q||"").trim()||"(non précisée)")+"\nVoici le dessin de l'élève (TP/TD). En 3 à 6 phrases simples : ce qui est juste, ce qui manque ou est faux (sois précis : quel trait, quelle valeur, quelle légende), puis le prochain geste à faire. Encourageant, sans faire tout le travail à sa place."+langLine();
    var r=await s([{role:"user",content:[{type:"text",text:u},{type:"image_url",image_url:{url:img}}]}],{system:"Tu es B.AI, prof bienveillant et exigeant de My Futur. Tu corriges les schémas et constructions des élèves."});
    feedback=String(r&&r.text||"").trim()||L("Je n'arrive pas à lire le dessin. Agrandis-le et réessaie.","I can't read the drawing. Zoom in and try again.");
  }catch(e){var t=errMsg(e);if(t)toast(t);}
  busy=false;side();
}
function snapshot(type,q,max){var w=W(),h=H(),k=Math.min(1,(max||1600)/Math.max(w,h)),c2=document.createElement("canvas");c2.width=Math.round(w*k);c2.height=Math.round(h*k);c2.getContext("2d").drawImage(cv,0,0,c2.width,c2.height);return c2.toDataURL(type||"image/png",q);}

/* ---------------------------------------------------------------- tableau de mesures (TP) */
function rows(){return st.mes.rows.map(function(r){return [parseFloat(String(r[0]).replace(",",".")),parseFloat(String(r[1]).replace(",","."))];}).filter(function(p){return isFinite(p[0])&&isFinite(p[1]);});}
function regress(ps,orig){var n=ps.length;if(n<2)return null;var sx=0,sy=0,sxx=0,sxy=0,syy=0;ps.forEach(function(p){sx+=p[0];sy+=p[1];sxx+=p[0]*p[0];sxy+=p[0]*p[1];syy+=p[1]*p[1];});
  var a,b;if(orig){if(!sxx)return null;a=sxy/sxx;b=0;}else{var d=n*sxx-sx*sx;if(!d)return null;a=(n*sxy-sx*sy)/d;b=(sy-a*sx)/n;}
  var my=sy/n,ssr=0,sst=0;ps.forEach(function(p){var f=a*p[0]+b;ssr+=(p[1]-f)*(p[1]-f);sst+=(p[1]-my)*(p[1]-my);});return {a:a,b:b,r2:sst?1-ssr/sst:1};}
function mesView(){var m=st.mes,ps=rows(),g=regress(ps,m.orig);
  var h='<div class="tp-mes"><div class="tp-mrow"><label>'+L("Grandeur en abscisse","x quantity")+'<span class="tp-pair"><input id="m-nx" value="'+esc(m.nx)+'" aria-label="'+L("Nom en abscisse","x name")+'"><input id="m-ux" value="'+esc(m.ux)+'" aria-label="'+L("Unité en abscisse","x unit")+'" class="u"></span></label>'+
    '<label>'+L("Grandeur en ordonnée","y quantity")+'<span class="tp-pair"><input id="m-ny" value="'+esc(m.ny)+'" aria-label="'+L("Nom en ordonnée","y name")+'"><input id="m-uy" value="'+esc(m.uy)+'" aria-label="'+L("Unité en ordonnée","y unit")+'" class="u"></span></label></div>'+
    '<table class="tp-tab"><thead><tr><th>#</th><th>'+esc(m.nx)+' ('+esc(m.ux)+')</th><th>'+esc(m.ny)+' ('+esc(m.uy)+')</th><th><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">'+L("Supprimer","Delete")+'</span></th></tr></thead><tbody>'+
    m.rows.map(function(r,i){return '<tr><td>'+(i+1)+'</td><td><input inputmode="decimal" data-r="'+i+'" data-c="0" value="'+esc(r[0])+'" aria-label="'+esc(m.nx)+' '+(i+1)+'"></td><td><input inputmode="decimal" data-r="'+i+'" data-c="1" value="'+esc(r[1])+'" aria-label="'+esc(m.ny)+' '+(i+1)+'"></td><td><button type="button" class="tp-ib" data-tp="mdel" data-i="'+i+'" aria-label="'+L("Supprimer la ligne ","Delete row ")+(i+1)+'">'+ic("x")+'</button></td></tr>';}).join("")+
    '</tbody></table><div class="tp-btns"><button type="button" class="tp-b soft" data-tp="madd">'+ic("plus")+L("Ajouter une mesure","Add a measurement")+'</button>'+
    '<label class="tp-chk"><input type="checkbox" id="m-orig"'+(m.orig?" checked":"")+'> '+L("Proportionnalité (droite par l'origine)","Proportional (line through origin)")+'</label></div>'+
    '<canvas id="tp-g" height="260" aria-label="'+L("Graphique des mesures","Measurements graph")+'"></canvas>'+
    '<div class="tp-res" role="status">'+resHtml()+'</div>'+
    '<div class="tp-btns"><button type="button" class="tp-b" data-tp="mbai"'+(ps.length<2||busy?" disabled":"")+'>'+ic("sparkle")+(busy?L("B.AI réfléchit…","B.AI is thinking…"):L("Interpréter avec B.AI","Interpret with B.AI"))+'</button>'+
    '<button type="button" class="tp-b soft" data-tp="mdraw"'+(ps.length<2?" disabled":"")+'>'+ic("pen")+L("Mettre sur le tableau","Put on the board")+'</button></div>'+
    (feedback&&st.tab==="mes"?'<div class="tp-fb">'+fbHtml(feedback)+'</div>':'')+'</div>';
  return h;}
function resHtml(){var m=st.mes,g=regress(rows(),m.orig);if(!g)return L("Entre au moins deux mesures pour tracer la droite.","Enter at least two measurements to draw the line.");
  return '<b>'+esc(m.ny+" = "+fmt(g.a)+" × "+m.nx+(m.orig?"":(g.b<0?" − ":" + ")+fmt(Math.abs(g.b))))+'</b><br><small>'+L("Coefficient directeur : ","Slope: ")+fmt(g.a)+' '+esc(m.uy)+'/'+esc(m.ux)+' · R² = '+fmt(g.r2)+' — '+
    (g.r2>0.98?L("les points sont très bien alignés.","points are very well aligned."):g.r2>0.9?L("alignement correct.","fair alignment."):L("points peu alignés : vérifie tes mesures ou le modèle.","points poorly aligned: check your data or the model."))+'</small>';}
function fixRes(){var res=root&&root.querySelector(".tp-res");if(res)res.innerHTML=resHtml();var two=rows().length>=2;root.querySelectorAll('[data-tp=mbai],[data-tp=mdraw]').forEach(function(b){b.disabled=!two||(busy&&b.getAttribute("data-tp")==="mbai");});}
function graph(){var g=root.querySelector("#tp-g");if(!g)return;var m=st.mes,ps=rows(),dpr=Math.min(2.5,window.devicePixelRatio||1),w=g.clientWidth,h=g.clientHeight||260;g.width=w*dpr;g.height=h*dpr;
  var x=g.getContext("2d"),P0=pal();x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle=P0.paper;x.fillRect(0,0,w,h);if(!ps.length)return;
  var xs=ps.map(function(p){return p[0];}).concat([0]),ys=ps.map(function(p){return p[1];}).concat([0]),x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs)||1,y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys)||1;
  var pl=46,pr=14,pt2=14,pb=34,sx=(w-pl-pr)/((x1-x0)||1),sy=(h-pt2-pb)/((y1-y0)||1);function Q(a,b){return [pl+(a-x0)*sx,h-pb-(b-y0)*sy];}
  x.strokeStyle=P0.g2;x.lineWidth=1;x.fillStyle=P0.axis;x.font="500 11px "+FONT();
  for(var i=0;i<=5;i++){var vx=x0+(x1-x0)*i/5,vy=y0+(y1-y0)*i/5,a=Q(vx,y0),b=Q(x0,vy);line(x,[a[0],pt2],[a[0],h-pb]);line(x,[pl,b[1]],[w-pr,b[1]]);x.textAlign="center";x.fillText(fmt(vx),a[0],h-pb+14);x.textAlign="right";x.fillText(fmt(vy),pl-6,b[1]+4);}
  x.textAlign="right";x.fillText(m.nx+" ("+m.ux+")",w-pr,h-4);x.textAlign="left";x.fillText(m.ny+" ("+m.uy+")",pl+4,pt2+2);
  var r=regress(ps,m.orig);if(r){x.strokeStyle=P0.rouge;x.lineWidth=2;line(x,Q(x0,r.a*x0+r.b),Q(x1,r.a*x1+r.b));}
  x.strokeStyle=P0.bleu;x.lineWidth=2;ps.forEach(function(p){var q=Q(p[0],p[1]);line(x,[q[0]-5,q[1]],[q[0]+5,q[1]]);line(x,[q[0],q[1]-5],[q[0],q[1]+5]);});}
async function mesBai(){var m=st.mes,ps=rows(),g=regress(ps,m.orig);if(ps.length<2||busy)return;busy=true;feedback="";render();
  try{var s=await sampler();var u="TP de "+domName()+". Mesures ("+m.nx+" en "+m.ux+", "+m.ny+" en "+m.uy+") : "+ps.map(function(p){return "("+p[0]+" ; "+p[1]+")";}).join(" ")+
    (g?"\nModèle calculé : "+m.ny+" = "+g.a.toFixed(4)+" × "+m.nx+(m.orig?"":" + "+g.b.toFixed(4))+", R² = "+g.r2.toFixed(4):"")+
    "\nEn 5 à 7 phrases simples : la relation entre les grandeurs, ce que représente le coefficient (avec son unité et le nom de la loi s'il y en a une, ex. loi d'Ohm), si le modèle est bon, deux sources d'erreur possibles, puis une phrase de conclusion prête à mettre dans le compte rendu."+langLine();
    var r=await s(u,{system:"Tu es B.AI, prof de sciences de My Futur. Tu aides à exploiter les mesures d'un TP, sans inventer de valeurs."});feedback=String(r&&r.text||"").trim();}
  catch(e){var t=errMsg(e);if(t)toast(t);}busy=false;render();}
function mesDraw(){var m=st.mes,ps=rows(),g=regress(ps,m.orig);if(ps.length<2)return;
  var xs=ps.map(function(p){return p[0];}).concat([0]),ys=ps.map(function(p){return p[1];}).concat([0]),x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs),y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys),mx=(x1-x0)*0.12||1,my=(y1-y0)*0.12||1;
  var mod={titre:m.ny+" = f("+m.nx+")",repere:{xmin:x0-mx,xmax:x1+mx,ymin:y0-my,ymax:y1+my,axes:true,nx:m.nx+" ("+m.ux+")",ny:m.ny+" ("+m.uy+")"},etapes:[
    {texte:L("On place chaque mesure : une croix par couple de valeurs.","Plot each measurement: one cross per pair of values."),dessin:[{t:"nuage",pts:ps,c:"bleu"}]}]};
  if(g)mod.etapes.push({texte:L("Droite qui passe au plus près des points (méthode des moindres carrés). R² = ","Line closest to the points (least squares). R² = ")+fmt(g.r2)+".",dessin:[{t:"courbe",f:g.a.toFixed(6)+"*x"+(g.b<0?"-":"+")+Math.abs(g.b).toFixed(6),c:"rouge",e:2,nom:m.ny+" = "+fmt(g.a)+" "+m.nx+(m.orig?"":(g.b<0?" − ":" + ")+fmt(Math.abs(g.b)))}]});
  mod.bilan=g?L("Coefficient directeur : ","Slope: ")+fmt(g.a)+" "+m.uy+"/"+m.ux+".":"";st.tab="draw";render();setModel(mod,false);}

/* ---------------------------------------------------------------- interface */
var TOOLS=[["pen","pen",L("Stylo","Pen")],["hl","flame",L("Surligneur","Highlighter")],["line","minus",L("Trait à la règle","Ruler line")],["arrow","arrowr",L("Flèche / vecteur","Arrow / vector")],["rect","square",L("Rectangle","Rectangle")],["circle","circle",L("Cercle (centre puis rayon)","Circle (centre then radius)")],["text","type",L("Texte","Text")],["eraser","eraser",L("Gomme","Eraser")],["hand","hand",L("Déplacer la feuille","Move the sheet")]];
var IC2={minus:"M4 20 20 4",arrowr:"M5 19 19 5M10 5h9v9",square:"M5 5h14v14H5z",circle:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",type:"M5 6V4h14v2M12 4v16M9 20h6",
  eraser:"M7 21h12M5.5 14.5l8-8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18H8z",hand:"M9 11V5a1.5 1.5 0 0 1 3 0v5m0-1V4a1.5 1.5 0 0 1 3 0v6m0-3a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L9 14",
  undo:"M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",redo:"M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",trash:"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",grid:"M4 4h16v16H4zM4 10h16M4 16h16M10 4v16M16 4v16",magnet:"M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3zM6 7h4M14 7h4",
  fit:"M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",prev:"M15 6l-6 6 6 6",next:"M9 6l6 6-6 6",eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",camera:"M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"};
function ic2(n){return IC2[n]?'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="'+IC2[n]+'"/></svg>':ic(n);}
var CSS='#tpw{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:var(--bg);color:var(--ink);font-family:var(--f-body)}'+
'#tpw .i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}'+
'.tp-top{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;border-bottom:1px solid var(--line)}'+
'.tp-top h2{font-family:var(--f-script);font-weight:600;font-size:1.55rem;margin:0;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.tp-ib{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:none;border:0;color:var(--ink);cursor:pointer}.tp-ib:hover{background:var(--line)}.tp-ib[aria-pressed=true]{background:var(--p-navy);color:#FEF0D5}.tp-ib:disabled{opacity:.35}'+
'.tp-seg{display:flex;background:var(--line);border-radius:12px;padding:3px}.tp-seg button{border:0;background:none;color:var(--muted);padding:7px 12px;border-radius:9px;font:600 .85rem var(--f-body);cursor:pointer}.tp-seg button[aria-pressed=true]{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.15)}'+
'.tp-main{flex:1;display:flex;min-height:0;position:relative}.tp-stage{flex:1;position:relative;min-width:0;overflow:hidden}'+
'.tp-stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}'+
'.tp-tools{position:absolute;left:8px;right:8px;top:8px;display:flex;gap:2px;align-items:center;padding:4px;border-radius:16px;background:var(--glass);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 10px 30px -14px rgba(0,0,0,.4),0 0 0 1px var(--line);overflow-x:auto;scrollbar-width:none;width:max-content;max-width:calc(100% - 16px)}'+
'.tp-tools .sep{width:1px;height:24px;background:var(--line-2);margin:0 4px;flex:none}'+
'.tp-sw{width:26px;height:26px;border-radius:50%;border:2px solid transparent;flex:none;cursor:pointer;margin:0 1px}.tp-sw[aria-pressed=true]{border-color:var(--ink);box-shadow:inset 0 0 0 2px var(--bg)}'+
'.tp-side{width:390px;flex:none;border-left:1px solid var(--line);background:var(--surface);display:flex;flex-direction:column;min-height:0}'+
'.tp-sbody{flex:1;overflow-y:auto;padding:14px 16px 20px;display:flex;flex-direction:column;gap:12px}'+
'.tp-handle,.tp-mini{display:none}'+
'.tp-side select,.tp-side textarea,.tp-mes input{width:100%;font:inherit;color:var(--ink);background:var(--field);border:1px solid var(--line-2);border-radius:12px;padding:10px 12px}'+
'.tp-side textarea{min-height:76px;resize:vertical}'+
'.tp-lbl{font-size:.78rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:2px 0 -4px}'+
'.tp-btns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}'+
'.tp-b{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:99px;padding:10px 16px;font:700 .92rem var(--f-body);cursor:pointer;background:var(--p-navy);color:#FEF0D5}.tp-b .i{width:18px;height:18px}'+
'.tp-b.red{background:linear-gradient(135deg,#C21A2B,#8E0A16);color:#FEF0D5}.tp-b.soft{background:var(--line);color:var(--ink)}.tp-b:disabled{opacity:.45;cursor:default}'+
':root[data-theme=dark] .tp-b:not(.soft):not(.red){background:var(--p-cream);color:var(--p-navy)}@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .tp-b:not(.soft):not(.red){background:var(--p-cream);color:var(--p-navy)}}'+
'.tp-chips{display:flex;flex-wrap:wrap;gap:6px}.tp-chip{border:1px solid var(--line-2);background:none;color:var(--ink);border-radius:99px;padding:6px 11px;font:600 .8rem var(--f-body);cursor:pointer}.tp-chip:hover{background:var(--line)}'+
'.tp-chk{display:flex;gap:8px;align-items:center;font-size:.86rem}.tp-chk input{width:18px;height:18px;accent-color:var(--p-red)}'+
'.tp-card{border-radius:18px;padding:14px;background:var(--cbg);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 0 0 1px var(--line)}'+
'.tp-card h3{font-family:var(--f-script);font-weight:600;font-size:1.35rem;margin:0 0 6px;line-height:1.1}'+
'.tp-stepn{font-size:.75rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--em)}'+
'.tp-steptxt{margin:6px 0 10px;line-height:1.5}.tp-q{margin:6px 0 10px;padding:10px 12px;border-radius:12px;background:var(--accent-wash);font-weight:600}'+
'.tp-dots{display:flex;gap:5px;margin:8px 0}.tp-dots span{height:5px;flex:1;border-radius:3px;background:var(--line-2)}.tp-dots span.on{background:var(--em)}'+
'.tp-fb{white-space:pre-wrap;line-height:1.5;padding:12px 14px;border-radius:14px;background:var(--surface-2);box-shadow:0 0 0 1px var(--line)}'+
'.tp-tin{position:absolute;z-index:3;width:170px;font:600 15px var(--f-body);padding:6px 8px;border-radius:8px;border:2px solid var(--p-red);background:var(--surface);color:var(--ink)}'+
'.tp-mes{padding:14px 16px 30px;overflow-y:auto;height:100%;display:flex;flex-direction:column;gap:12px;max-width:760px;margin:0 auto;width:100%}'+
'.tp-mrow{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tp-mrow label{font-size:.8rem;font-weight:700;color:var(--muted);display:flex;flex-direction:column;gap:4px}.tp-pair{display:flex;gap:6px}.tp-pair .u{width:70px;flex:none}'+
'.tp-tab{border-collapse:collapse;width:100%}.tp-tab th{font-size:.8rem;color:var(--muted);text-align:left;padding:4px 6px}.tp-tab td{padding:3px 4px}.tp-tab td:first-child{width:26px;color:var(--muted);font-size:.8rem}.tp-tab td:last-child{width:44px}.tp-tab input{padding:8px 10px}'+
'#tp-g{width:100%;height:260px;border-radius:14px;box-shadow:0 0 0 1px var(--line)}.tp-res{line-height:1.5}'+
'.tp-empty{color:var(--muted);font-size:.9rem;line-height:1.5}'+
'@media (max-width:860px){.tp-side{position:absolute;left:0;right:0;bottom:0;width:auto;max-height:64%;border-left:0;border-radius:22px 22px 0 0;box-shadow:0 -18px 40px -20px rgba(0,0,0,.5),0 0 0 1px var(--line);z-index:4;padding-bottom:env(safe-area-inset-bottom)}'+
'.tp-handle{display:flex;align-items:center;gap:8px;padding:8px 12px;border:0;background:none;color:var(--ink);width:100%;font:700 .95rem var(--f-body);cursor:pointer}.tp-handle .bar{width:38px;height:4px;border-radius:2px;background:var(--line-2);position:absolute;left:50%;top:5px;transform:translateX(-50%)}'+
'.tp-side[data-open="0"] .tp-sbody{display:none}.tp-side[data-open="1"] .tp-mini{display:none}.tp-mini{display:flex;align-items:center;gap:6px;flex:1;min-width:0}.tp-mini span{flex:1;min-width:0;font-weight:600;font-size:.86rem;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-align:left}'+
'.tp-top .tp-seg button{padding:7px 9px}}'+
'@media (prefers-reduced-motion:reduce){#tpw *{transition:none!important;animation:none!important}}';

function open(){
  if(root){root.querySelector(".tp-close").focus();return;}
  opener=document.activeElement;
  if(!document.getElementById("tpcss")){var stl=document.createElement("style");stl.id="tpcss";stl.textContent=CSS;document.head.appendChild(stl);}
  root=document.createElement("div");root.id="tpw";root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-label",L("TP et TD","Labs and tutorials"));
  document.body.appendChild(root);document.body.classList.add("lock");
  try{history.pushState({tp:1},"");pushed=true;}catch(e){}
  window.addEventListener("popstate",onPop);document.addEventListener("keydown",onKey);window.addEventListener("resize",onResize);
  render();
  var cl=root.querySelector(".tp-close");if(cl)cl.focus();
}
function onPop(){if(root){pushed=false;close();}}
function onKey(e){if(!root)return;if(e.key==="Escape"&&!/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||"")){e.preventDefault();close();return;}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();doUndo(e.shiftKey);}
  if(e.key==="Tab"){var f=[].slice.call(root.querySelectorAll("button:not([disabled]),input,select,textarea,canvas[tabindex]")).filter(function(x){return x.offsetParent!==null;});if(!f.length)return;var a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}}
var lab=null;
function lab3dOff(){if(lab){try{lab.destroy();}catch(e){}lab=null;}}
function lab3dOn(){var el=root.querySelector("#tp-3d");var go=function(){if(!root||st.tab!=="3d"||lab)return;el.innerHTML="";lab=window.MFLab3D({L:L,esc:esc,toast:toast,lang:lang,langLine:langLine,S:S,saveFile:saveFile,fileName:fileName,reduced:reduced,ic:ic});lab.mount(el);};
  if(window.MFLab3D)return go();var s=document.createElement("script");s.src="js/lab3d.js?v=52";s.onload=go;s.onerror=function(){el.innerHTML='<p class="tp-empty" style="margin:auto">'+L("Le labo 3D n'a pas pu se charger. Vérifie ta connexion.","The 3D lab could not load. Check your connection.")+'</p>';};document.head.appendChild(s);}
function onResize(){if(st.tab==="3d")return;fitted=fitted&&true;draw();if(st.tab==="mes")graph();}
function close(){if(!root)return;save();lab3dOff();window.removeEventListener("popstate",onPop);document.removeEventListener("keydown",onKey);window.removeEventListener("resize",onResize);
  root.remove();root=null;cv=null;cx=null;document.body.classList.remove("lock");if(pushed){pushed=false;try{history.back();}catch(e){}}
  if(opener&&opener.focus)try{opener.focus();}catch(e){}}

function render(){
  if(!root)return;var keepOpen=root.querySelector(".tp-side")&&root.querySelector(".tp-side").getAttribute("data-open");
  lab3dOff();root.innerHTML='<div class="tp-top"><button type="button" class="tp-ib tp-close" data-tp="close" aria-label="'+L("Fermer TP et TD","Close labs and tutorials")+'">'+ic("x")+'</button>'+
    '<h2>'+L("TP & TD","Labs & tutorials")+'</h2>'+
    '<div class="tp-seg" role="group" aria-label="'+L("Espace","Space")+'"><button type="button" data-tp="tab" data-v="draw" aria-pressed="'+(st.tab==="draw"||!st.tab)+'">'+L("Tableau","Board")+'</button><button type="button" data-tp="tab" data-v="3d" aria-pressed="'+(st.tab==="3d")+'">'+L("3D","3D")+'</button><button type="button" data-tp="tab" data-v="mes" aria-pressed="'+(st.tab==="mes")+'">'+L("Mesures","Data")+'</button></div>'+
    '<button type="button" class="tp-ib" data-tp="export"'+(st.tab==="3d"?' hidden':'')+' aria-label="'+L("Enregistrer l'image","Save the image")+'">'+ic("download")+'</button></div>'+
    '<div class="tp-main">'+(st.tab==="3d"?'<div class="tp-stage tp-3d" id="tp-3d"><p class="tp-empty" style="margin:auto">'+L("Chargement du labo 3D…","Loading the 3D lab…")+'</p></div>':st.tab==="mes"?'<div class="tp-stage" style="overflow:auto">'+mesView()+'</div>':
    '<div class="tp-stage"><canvas id="tp-cv" tabindex="0" aria-label="'+L("Tableau de dessin. Le tracé de B.AI est expliqué dans le panneau.","Drawing board. B.AI's drawing is explained in the panel.")+'"></canvas><div class="tp-tools" role="toolbar" aria-label="'+L("Outils de dessin","Drawing tools")+'"></div></div>'+
    '<aside class="tp-side" data-open="'+(keepOpen||"0")+'" aria-label="B.AI"></aside>')+'</div>';
  root.onclick=onClick;
  if(st.tab==="3d"){lab3dOn();return;}
  if(st.tab==="mes"){bindMes();graph();fixRes();return;}
  cv=root.querySelector("#tp-cv");cx=cv.getContext("2d");
  cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);cv.addEventListener("wheel",wheel,{passive:false});
  bar();side();fitted=false;requestAnimationFrame(function(){paint();});
}
function bar(){if(!root)return;var t=root.querySelector(".tp-tools");if(!t)return;var P0=pal(),sl=t.scrollLeft;requestAnimationFrame(function(){t.scrollLeft=sl;});
  t.innerHTML=TOOLS.map(function(x){return '<button type="button" class="tp-ib" data-tp="tool" data-v="'+x[0]+'" aria-pressed="'+(st.tool===x[0])+'" aria-label="'+x[2]+'" title="'+x[2]+'">'+ic2(x[1])+'</button>';}).join("")+'<span class="sep"></span>'+
  COLS.map(function(k){return '<button type="button" class="tp-sw" data-tp="col" data-v="'+k+'" style="background:'+P0[k]+'" aria-pressed="'+(st.col===k)+'" aria-label="'+L("Couleur ","Colour ")+k+'"></button>';}).join("")+'<span class="sep"></span>'+
  '<button type="button" class="tp-ib" data-tp="width" aria-label="'+L("Épaisseur : ","Thickness: ")+st.w+'" title="'+L("Épaisseur","Thickness")+'"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16" style="stroke-width:'+(st.w*1.6)+'"/></svg></button>'+
  '<button type="button" class="tp-ib" data-tp="undo" aria-label="'+L("Annuler","Undo")+'"'+(undo.length?"":" disabled")+'>'+ic2("undo")+'</button><button type="button" class="tp-ib" data-tp="redo" aria-label="'+L("Rétablir","Redo")+'"'+(redo.length?"":" disabled")+'>'+ic2("redo")+'</button>'+
  '<button type="button" class="tp-ib" data-tp="clear" aria-label="'+L("Effacer mon dessin","Clear my drawing")+'"'+(st.objs.length?"":" disabled")+'>'+ic2("trash")+'</button><span class="sep"></span>'+
  '<button type="button" class="tp-ib" data-tp="grid" aria-label="'+L("Fond : ","Background: ")+GRIDS.filter(function(g){return g[0]===st.grid;})[0][1]+'" title="'+L("Changer le fond","Change background")+'">'+ic2("grid")+'</button>'+
  '<button type="button" class="tp-ib" data-tp="snap" aria-pressed="'+!!st.snap+'" aria-label="'+L("Aimanter au quadrillage","Snap to grid")+'" title="'+L("Aimant","Snap")+'">'+ic2("magnet")+'</button>'+
  '<button type="button" class="tp-ib" data-tp="fit" aria-label="'+L("Recentrer","Re-centre")+'">'+ic2("fit")+'</button>'+
  (st.model?'<button type="button" class="tp-ib" data-tp="showai" aria-pressed="'+(st.shown.ai!==false)+'" aria-label="'+L("Afficher le tracé de B.AI","Show B.AI's drawing")+'">'+ic2("eye")+'</button>':'');}
function fbHtml(t){return esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");}
function side(){if(!root)return;var sd=root.querySelector(".tp-side");if(!sd)return;var m=st.model,n=m?m.etapes.length:0,e=m?m.etapes[st.step]:null,rev=st.revealed&&st.revealed[st.step],
  showQ=e&&st.prof&&e.question&&!rev;
  var stepCard=m?'<div class="tp-card"><h3>'+esc(m.titre||"")+'</h3><div class="tp-dots" aria-hidden="true">'+m.etapes.map(function(_,i){return '<span class="'+(i<=st.step?"on":"")+'"></span>';}).join("")+'</div>'+
    '<div class="tp-stepn">'+L("Étape ","Step ")+(st.step+1)+" / "+n+'</div>'+(e.question&&st.prof?'<div class="tp-q">'+esc(e.question)+'</div>':'')+
    (showQ?'<div class="tp-btns"><button type="button" class="tp-b" data-tp="reveal">'+ic2("eye")+L("Voir l'étape","Show the step")+'</button></div>':'<p class="tp-steptxt" aria-live="polite">'+esc(e.texte)+'</p>')+
    '<div class="tp-btns"><button type="button" class="tp-ib" data-tp="prev" aria-label="'+L("Étape précédente","Previous step")+'"'+(st.step?"":" disabled")+'>'+ic2("prev")+'</button>'+
    (st.step<n-1?'<button type="button" class="tp-b red" data-tp="next">'+L("Étape suivante","Next step")+ic2("next")+'</button><button type="button" class="tp-b soft" data-tp="all">'+L("Tout voir","Show all")+'</button>':'')+'</div>'+
    (st.step===n-1&&m.bilan?'<p class="tp-steptxt"><b>'+L("À retenir : ","Key point: ")+'</b>'+esc(m.bilan)+'</p>':'')+'</div>':'';
  var ex=EX().map(function(x,i){return x.dom===st.dom?'<button type="button" class="tp-chip" data-tp="ex" data-i="'+i+'">'+esc(x.nom)+'</button>':"";}).join("");
  var body='<div class="tp-sbody">'+stepCard+
    '<div class="tp-lbl">'+L("Matière","Subject")+'</div><select id="tp-dom" aria-label="'+L("Matière","Subject")+'">'+DOMS.map(function(d){return '<option value="'+d[0]+'"'+(d[0]===st.dom?" selected":"")+'>'+esc(d[1])+'</option>';}).join("")+'</select>'+
    '<div class="tp-lbl">'+L("Ta question ou l'énoncé","Your question or the exercise")+'</div><textarea id="tp-q" placeholder="'+esc(hint())+'">'+esc(st.q||"")+'</textarea>'+
    '<div class="tp-btns"><button type="button" class="tp-b soft" data-tp="photo">'+ic2("camera")+(photo?L("Photo ajoutée ✓","Photo added ✓"):L("Photo de l'énoncé","Photo of the exercise"))+'</button>'+
    '<label class="tp-chk"><input type="checkbox" id="tp-prof"'+(st.prof?" checked":"")+'> '+L("Je cherche d'abord (mode prof)","Let me try first (tutor mode)")+'</label></div>'+
    '<input type="file" id="tp-file" accept="image/*" hidden>'+
    '<div class="tp-btns"><button type="button" class="tp-b red" data-tp="ai"'+(busy?" disabled":"")+'>'+ic("sparkle")+(busy?L("B.AI dessine…","B.AI is drawing…"):L("Modéliser pas à pas","Model it step by step"))+'</button>'+
    '<button type="button" class="tp-b soft" data-tp="check"'+(busy?" disabled":"")+'>'+ic("check")+L("Vérifier mon dessin","Check my drawing")+'</button></div>'+
    (feedback&&st.tab!=="mes"?'<div class="tp-fb" aria-live="polite">'+fbHtml(feedback)+'</div>':'')+
    (ex?'<div class="tp-lbl">'+L("Modèles prêts (gratuits)","Ready-made models (free)")+'</div><div class="tp-chips">'+ex+'</div>':'')+
    (!m?'<p class="tp-empty">'+L("Dessine avec les outils du haut. Pour un schéma, une construction ou une courbe, écris ta question : B.AI la trace étape par étape, en expliquant chaque geste.","Draw with the tools at the top. For a diagram, a construction or a graph, type your question: B.AI draws it step by step and explains each move.")+'</p>':'')+'</div>';
  var mini='<button type="button" class="tp-handle" data-tp="toggle" aria-label="'+L("Panneau B.AI","B.AI panel")+'" aria-expanded="'+(sd.getAttribute("data-open")==="1")+'"><span class="bar" aria-hidden="true"></span><span class="tp-mini">'+ic("sparkle")+'<span>'+
    (m?L("Étape ","Step ")+(st.step+1)+"/"+n+" · "+esc((showQ?e.question:e.texte)||""):L("Demander à B.AI","Ask B.AI"))+'</span></span>'+ic(sd.getAttribute("data-open")==="1"?"down":"chev")+'</button>';
  sd.innerHTML=mini+(m?'<div class="tp-mini" style="padding:0 12px 10px;'+(sd.getAttribute("data-open")==="1"?"display:none":"")+'"><button type="button" class="tp-ib" data-tp="prev" aria-label="'+L("Étape précédente","Previous step")+'"'+(st.step?"":" disabled")+'>'+ic2("prev")+'</button><span></span>'+
    (st.step<n-1?'<button type="button" class="tp-b red" data-tp="'+(showQ?"reveal":"next")+'">'+(showQ?L("Voir","Show"):L("Suivante","Next"))+ic2("next")+'</button>':'<button type="button" class="tp-b soft" data-tp="toggle">'+L("Bilan","Summary")+'</button>')+'</div>':'')+body;
  var dm=sd.querySelector("#tp-dom");if(dm)dm.onchange=function(){st.dom=dm.value;save();side();};
  var tq=sd.querySelector("#tp-q");if(tq)tq.oninput=function(){st.q=tq.value.slice(0,2000);save();};
  var pr=sd.querySelector("#tp-prof");if(pr)pr.onchange=function(){st.prof=pr.checked;st.revealed={};save();side();};
  var fl=sd.querySelector("#tp-file");if(fl)fl.onchange=function(){var f=fl.files&&fl.files[0];fl.value="";if(!f)return;var img=new Image(),u=URL.createObjectURL(f);img.onload=function(){var k=Math.min(1,1280/Math.max(img.width,img.height)),c2=document.createElement("canvas");c2.width=Math.round(img.width*k);c2.height=Math.round(img.height*k);c2.getContext("2d").drawImage(img,0,0,c2.width,c2.height);photo=c2.toDataURL("image/jpeg",0.8);URL.revokeObjectURL(u);side();};img.src=u;};
}
function hint(){return {maths:L("Ex. : trace la courbe de f(x) = x² − 4x + 3 et son tableau de variations","E.g. graph f(x) = x² − 4x + 3 and its variations"),physique:L("Ex. : schéma d'un circuit avec deux lampes en dérivation et un ampèremètre","E.g. circuit with two lamps in parallel and an ammeter"),
  chimie:L("Ex. : formule développée de l'acide éthanoïque","E.g. structural formula of ethanoic acid"),svt:L("Ex. : schéma annoté du cœur et du trajet du sang","E.g. labelled diagram of the heart and blood flow"),eco:L("Ex. : effet d'une taxe sur l'offre et le prix d'équilibre","E.g. effect of a tax on supply and the equilibrium price"),
  info:L("Ex. : algorigramme qui calcule la moyenne de 3 notes","E.g. flowchart computing the average of 3 marks"),techno:L("Ex. : vue de face cotée d'une équerre de 50 × 30 mm","E.g. dimensioned front view of a 50 × 30 mm bracket"),autre:L("Écris ta question ou colle l'énoncé","Type your question or paste the exercise")}[st.dom]||"";}
function openSide(v){var sd=root&&root.querySelector(".tp-side");if(!sd)return;sd.setAttribute("data-open",v?"1":"0");side();}
function doUndo(re){if(re){if(!redo.length)return;undo.push(JSON.stringify(st.objs));st.objs=JSON.parse(redo.pop());}else{if(!undo.length)return;redo.push(JSON.stringify(st.objs));st.objs=JSON.parse(undo.pop());}save();bar();draw();}
function goStep(k){if(!st.model)return;var n=st.model.etapes.length;k=Math.max(0,Math.min(n-1,k));var fw=k>st.step;st.step=k;save();side();if(fw)animate(k);else draw();}
function onClick(e){var b=e.target.closest("[data-tp]");if(!b||!root.contains(b))return;var a=b.getAttribute("data-tp"),v=b.getAttribute("data-v");
  switch(a){
    case "close":close();break;
    case "tab":if(st.tab!==v){st.tab=v;feedback="";save();render();}break;
    case "tool":st.tool=v;save();bar();break;
    case "col":st.col=v;if(st.tool==="eraser"||st.tool==="hand")st.tool="pen";save();bar();break;
    case "width":st.w=st.w>=4?1:st.w+1;save();bar();break;
    case "undo":doUndo(false);break;case "redo":doUndo(true);break;
    case "clear":if(!st.objs.length)break;pushUndo();st.objs=[];save();bar();draw();toast(L("Dessin effacé. « Annuler » le fait revenir.","Drawing cleared. “Undo” brings it back."));break;
    case "grid":var i=GRIDS.map(function(g){return g[0];}).indexOf(st.grid);st.grid=GRIDS[(i+1)%GRIDS.length][0];save();bar();draw();toast(GRIDS.filter(function(g){return g[0]===st.grid;})[0][1]);break;
    case "snap":st.snap=!st.snap;save();bar();break;
    case "fit":fitted=false;draw();break;
    case "showai":st.shown.ai=st.shown.ai===false;save();bar();draw();break;
    case "export":exportImg();break;
    case "toggle":openSide(root.querySelector(".tp-side").getAttribute("data-open")!=="1");break;
    case "ai":modelise();break;case "check":verifie();break;
    case "photo":var f=root.querySelector("#tp-file");if(f)f.click();break;
    case "ex":var x=EX()[+b.getAttribute("data-i")];if(x){setModel(JSON.parse(JSON.stringify(x.m)),false);}break;
    case "next":goStep(st.step+1);break;case "prev":goStep(st.step-1);break;
    case "all":st.revealed=st.revealed||{};for(var k=0;k<st.model.etapes.length;k++)st.revealed[k]=1;goStep(st.model.etapes.length-1);break;
    case "reveal":st.revealed=st.revealed||{};st.revealed[st.step]=1;if(b.closest(".tp-mini")&&st.step<st.model.etapes.length-1&&false){}save();side();break;
    case "madd":if(st.mes.rows.length<40){st.mes.rows.push(["",""]);save();render();var ins=root.querySelectorAll('.tp-tab input[data-c="0"]');if(ins.length)ins[ins.length-1].focus();}break;
    case "mdel":st.mes.rows.splice(+b.getAttribute("data-i"),1);if(!st.mes.rows.length)st.mes.rows.push(["",""]);save();render();break;
    case "mbai":mesBai();break;case "mdraw":mesDraw();break;
  }}
function bindMes(){var m=st.mes;["nx","ux","ny","uy"].forEach(function(k){var el=root.querySelector("#m-"+k);if(el)el.onchange=function(){m[k]=el.value.slice(0,20)||m[k];save();render();};});
  root.querySelectorAll(".tp-tab input").forEach(function(el){el.oninput=function(){m.rows[+el.getAttribute("data-r")][+el.getAttribute("data-c")]=el.value.slice(0,20);save();graph();fixRes();};});
  var o=root.querySelector("#m-orig");if(o)o.onchange=function(){m.orig=o.checked;save();render();};}
function exportImg(){if(st.tab==="mes"){var g=root.querySelector("#tp-g");if(!g)return;g.toBlob(function(bl){if(bl)saveFile(fileName(L("mesures","data"),"png"),bl);});return;}
  if(!cv)return;cv.toBlob(function(bl){if(bl)saveFile(fileName((st.model&&st.model.titre)||L("mon-tp","my-lab"),"png"),bl);});}

return {open:open,close:close,_t:{lab:function(){return lab;},compile:compile,parseModel:parseModel,regress:regress,EX:EX}};
};
