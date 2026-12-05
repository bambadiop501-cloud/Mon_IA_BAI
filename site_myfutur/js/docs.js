/* My Futur : création des PDF et diaporamas de B.AI. Chargé seulement quand l'élève demande un document. */
window.MFDocs=function(c){"use strict";var L=c.L,LOC=c.LOC,S=c.S,fileName=c.fileName,lang=c.lang,lib=c.lib,libs=c.libs,month=c.month,saveFile=c.saveFile,toast=c.toast;
/* formules LaTeX -> texte lisible (PDF, diaporama) */
var MATH_SYM={alpha:"α",beta:"β",gamma:"γ",delta:"δ",Delta:"Δ",epsilon:"ε",theta:"θ",lambda:"λ",mu:"μ",pi:"π",sigma:"σ",Sigma:"Σ",omega:"ω",Omega:"Ω",phi:"φ",rho:"ρ",times:"×",cdot:"·",div:"÷",pm:"±",leq:"≤",le:"≤",geq:"≥",ge:"≥",neq:"≠",ne:"≠",approx:"≈",infty:"∞",to:"→",rightarrow:"→",longrightarrow:"→",Longrightarrow:"⇒",longleftarrow:"←",leftrightarrow:"↔",longleftrightarrow:"↔",rightleftharpoons:"⇌",uparrow:"↑",downarrow:"↓",mapsto:"↦",Rightarrow:"⇒",leftarrow:"←",iff:"⇔",Leftrightarrow:"⇔",in:"∈",notin:"∉",subset:"⊂",cup:"∪",cap:"∩",forall:"∀",exists:"∃",sum:"Σ",int:"∫",partial:"∂",nabla:"∇",degree:"°",circ:"°",ldots:"…",dots:"…",cdots:"…",quad:"  ",qquad:"   ",R:"ℝ",N:"ℕ",Z:"ℤ",Q:"ℚ",mathbb:""};
var SUB={"0":"₀","1":"₁","2":"₂","3":"₃","4":"₄","5":"₅","6":"₆","7":"₇","8":"₈","9":"₉","+":"₊","-":"₋","n":"ₙ","i":"ᵢ","x":"ₓ"},SUP={"0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹","+":"⁺","-":"⁻","n":"ⁿ","x":"ˣ"};
function mathTxt(t){
  t=String(t||"");
  function conv(m){
    var x=m,k=0;
    for(;k<6;k++){var y=x.replace(/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,"($1)/($2)").replace(/\\sqrt\s*\{([^{}]*)\}/g,"√($1)").replace(/\\(?:text|mathrm|mathbf|operatorname|textbf|mathit)\s*\{([^{}]*)\}/g,"$1").replace(/\\(?:x|long)?rightarrow\s*\{([^{}]*)\}/g," →($1) ").replace(/\\overrightarrow\s*\{([^{}]*)\}/g,"$1⃗").replace(/\\mathbb\s*\{([A-Z])\}/g,function(a,c){return MATH_SYM[c]||c;});if(y===x)break;x=y;}
    x=x.replace(/\\(?:left|right|displaystyle)(?![A-Za-z])|\\([,;!:])/g,function(a,c){return c&&c!=="!"?" ":"";});
    x=x.replace(/\\([A-Za-z]+)/g,function(a,c){return MATH_SYM[c]!=null?MATH_SYM[c]:/^(sin|cos|tan|ln|log|exp|lim|max|min|arctan|arcsin|arccos)$/.test(c)?" "+c+" ":c;});
    x=x.replace(/_\{([^{}]*)\}|_([0-9A-Za-z+-])/g,function(a,b,c){var v=b!=null?b:c;return v.split("").every(function(ch){return SUB[ch];})?v.split("").map(function(ch){return SUB[ch];}).join(""):"_"+v;});
    x=x.replace(/\^\{([^{}]*)\}|\^([0-9A-Za-z+-])/g,function(a,b,c){var v=b!=null?b:c;return v.split("").every(function(ch){return SUP[ch];})?v.split("").map(function(ch){return SUP[ch];}).join(""):"^("+v+")";});
    return x.replace(/[{}]/g,"").replace(/\s{2,}/g," ").trim();
  }
  return t.replace(/\\\[([\s\S]*?)\\\]/g,function(a,m){return conv(m);}).replace(/\\\(([\s\S]*?)\\\)/g,function(a,m){return conv(m);}).replace(/\$\$([\s\S]*?)\$\$/g,function(a,m){return conv(m);}).replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$/g,function(a,m){return conv(m);});
}
function cleanTxt(t){return mathTxt(t).replace(/[  ]/g," ").replace(/[‐-‒]/g,"-").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️]/gu,"").replace(/__/g,"");}
/* police standard du PDF (WinAnsi) : remplace ce qu'elle ne sait pas écrire */
var PDF_MAP={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","₊":"+","₋":"-","ₙ":"n","ᵢ":"i","ₓ":"x","⁰":"^0","⁴":"^4","⁵":"^5","⁶":"^6","⁷":"^7","⁸":"^8","⁹":"^9","⁺":"+","⁻":"-","ⁿ":"^n","ˣ":"^x","α":"alpha","β":"beta","γ":"gamma","δ":"delta","Δ":"Delta","ε":"epsilon","θ":"theta","λ":"lambda","μ":"mu","π":"pi","σ":"sigma","Σ":"Somme","ω":"omega","Ω":"Omega","φ":"phi","ρ":"rho","≤":"<=","≥":">=","↔":"<->","⇌":"<=>","↑":"^","↓":"v","↦":"->","≠":"!=","≈":"~","∞":"infini","→":"->","⇒":"=>","←":"<-","⇔":"<=>","∈":" dans ","∉":" hors de ","⊂":" inclus dans ","∪":" U ","∩":" inter ","∀":"pour tout ","∃":"il existe ","∫":"integrale ","∂":"d","∇":"nabla","√":"racine","ℝ":"R","ℕ":"N","ℤ":"Z","ℚ":"Q","⃗":"","−":"-","…":"...","’":"'","‘":"'","“":"\"","”":"\""};
function pdfTxt(t){return cleanTxt(t).replace(/[₀-₉₊₋ₙᵢₓ⁰⁴-⁹⁺⁻ⁿˣαβγδΔεθλμπσΣωΩφρ≤≥≠≈∞→⇒←⇔∈∉⊂∪∩∀∃∫∂∇√ℝℕℤℚ⃗−…↔⇌↑↓↦]/g,function(c){return PDF_MAP[c]!=null?PDF_MAP[c]:c;});}
var DIAG_LINE=/^\s*\[\[\s*(?:diagram|diagramme|schema|schéma)\s*(\d+)\s*\]\]\s*$/i,ASCII_ART=/^[\s|│┃—–\-_>↓→↑←<=+*.:]+$/;
function pdfDiagram(doc,d,y,W,page){
  var pad=3,lh=4.3,M=18,maxW=W-2*M;
  function lines(t,w){doc.setFont("helvetica","bold");doc.setFontSize(9.5);return doc.splitTextToSize(pdfTxt(t),w-2*pad);}
  function box(x,yy,w,t,dark){var ls=lines(t,w),h=Math.max(9,ls.length*lh+4);doc.setLineWidth(.35);doc.setDrawColor(1,47,73);
    if(dark)doc.setFillColor(1,47,73);else doc.setFillColor(254,240,213);doc.roundedRect(x,yy,w,h,2.2,2.2,"FD");
    doc.setTextColor(dark?254:1,dark?240:47,dark?213:73);doc.text(ls,x+w/2,yy+(h-ls.length*lh)/2+lh*.78,{align:"center"});return h;}
  function boxH(t,w){return Math.max(9,lines(t,w).length*lh+4);}
  var bw,total=(d.title?8:0)+4;
  if(d.kind==="steps"){bw=Math.min(118,maxW);d.items.forEach(function(t){total+=boxH(t,bw)+7;});}
  else{bw=(maxW-10)/2;var rows=Math.ceil(d.items.length/2),rh=0;d.items.forEach(function(t){rh=Math.max(rh,boxH(t,bw));});total+=boxH(d.center||d.title||"",90)+12+rows*(rh+5);}
  if(y+total>282)y=page();
  if(d.title){doc.setFont("helvetica","bold");doc.setFontSize(11);doc.setTextColor(193,16,32);doc.text(pdfTxt(d.title),W/2,y+4,{align:"center"});y+=8;}
  doc.setDrawColor(193,16,32);doc.setFillColor(193,16,32);
  if(d.kind==="steps"){
    d.items.forEach(function(t,k){var h=box((W-bw)/2,y,bw,t,k===0);y+=h;
      if(k<d.items.length-1){doc.setDrawColor(193,16,32);doc.setFillColor(193,16,32);doc.setLineWidth(.6);doc.line(W/2,y+.8,W/2,y+4.6);doc.triangle(W/2-1.8,y+4.2,W/2+1.8,y+4.2,W/2,y+6.4,"F");y+=7;}});
  }else{
    var cw=90,ch=box((W-cw)/2,y,cw,d.center||d.title||"",true),cy=y+ch;y=cy+8;
    var rhh=0;d.items.forEach(function(t){rhh=Math.max(rhh,boxH(t,bw));});
    var lastMid=y+(Math.ceil(d.items.length/2)-1)*(rhh+5)+rhh/2;
    doc.setDrawColor(193,16,32);doc.setLineWidth(.6);doc.line(W/2,cy,W/2,lastMid);
    d.items.forEach(function(t,k){var col=k%2,row=Math.floor(k/2),x=M+col*(bw+10),yy=y+row*(rhh+5),mid=yy+rhh/2;
      if(col===0&&k===d.items.length-1&&d.items.length%2===1)x=(W-bw)/2;
      doc.setDrawColor(193,16,32);doc.setLineWidth(.6);
      if(x+bw<W/2)doc.line(x+bw,mid,W/2,mid);else if(x>W/2)doc.line(W/2,mid,x,mid);
      var h0=boxH(t,bw);box(x,yy+(rhh-h0)/2,bw,t,false);});
    y+=Math.ceil(d.items.length/2)*(rhh+5);
  }
  doc.setTextColor(1,47,73);return y+4;
}
function slideDiagram(P,s,d,x,y,w,h){
  var n=d.items.length;
  if(d.kind==="steps"){
    var gap=.32,bh=Math.min(.95,(h-gap*(n-1))/n),tot=n*bh+(n-1)*gap,yy=y+(h-tot)/2;
    d.items.forEach(function(t,k){
      s.addText(cleanTxt(t),{shape:P.ShapeType.roundRect,rectRadius:.12,x:x,y:yy,w:w,h:bh,fill:{color:k===0?"012F49":"FFFFFF"},line:{color:"012F49",width:1.2},color:k===0?"FEF0D5":"012F49",fontSize:n>5?12:14,bold:true,align:"center",valign:"middle",fontFace:"Arial"});
      if(k<n-1)s.addShape(P.ShapeType.line,{x:x+w/2,y:yy+bh+.03,w:0,h:gap-.06,line:{color:"C11020",width:2,endArrowType:"triangle"}});
      yy+=bh+gap;});
  }else{
    var cw=Math.min(3.6,w),chh=.8,cx=x+(w-cw)/2;
    s.addText(cleanTxt(d.center||d.title||""),{shape:P.ShapeType.roundRect,rectRadius:.12,x:cx,y:y,w:cw,h:chh,fill:{color:"012F49"},line:{color:"012F49"},color:"FEF0D5",fontSize:15,bold:true,align:"center",valign:"middle",fontFace:"Arial"});
    var rows=Math.ceil(n/2),gapc=.6,bw=(w-gapc)/2,top=y+chh+.45,bh=Math.min(.85,(h-chh-.45-(rows-1)*.25)/rows),mx=x+w/2;
    s.addShape(P.ShapeType.line,{x:mx,y:y+chh,w:0,h:top+(rows-1)*(bh+.25)+bh/2-(y+chh),line:{color:"C11020",width:2}});
    d.items.forEach(function(t,k){var col=k%2,row=Math.floor(k/2),bx=x+col*(bw+gapc),by=top+row*(bh+.25),mid=by+bh/2;
      if(col===0&&k===n-1&&n%2===1)bx=mx-bw/2;
      if(bx+bw<mx)s.addShape(P.ShapeType.line,{x:bx+bw,y:mid,w:mx-(bx+bw),h:0,line:{color:"C11020",width:2}});
      else if(bx>mx)s.addShape(P.ShapeType.line,{x:mx,y:mid,w:bx-mx,h:0,line:{color:"C11020",width:2}});
      s.addText(cleanTxt(t),{shape:P.ShapeType.roundRect,rectRadius:.12,x:bx,y:by,w:bw,h:bh,fill:{color:"FFFFFF"},line:{color:"012F49",width:1.2},color:"012F49",fontSize:n>6?11:13,bold:true,align:"center",valign:"middle",fontFace:"Arial"});});
  }
}
async function makePdf(f){
  toast(L("Préparation du PDF…","Preparing the PDF…"));
  try{await lib("jspdf",["https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"]);}catch(e){toast(L("Connexion trop faible pour créer le PDF. Réessaie.","Connection too weak to create the PDF. Try again."));return;}
  var pics=[];
  if(f.photos&&f.photos.length&&window.MFPro){toast(L("Recherche des photos…","Finding photos…"));
    pics=await Promise.all(f.photos.map(function(x){return fetch("/api/photo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q:x.q})}).then(function(r){return r.json();}).then(function(j){return j&&j.ok?Object.assign(j,{cap:x.cap}):null;}).catch(function(){return null;});}));}
  var J=window.jspdf.jsPDF,doc=new J({unit:"mm",format:"a4"}),W=210,M=18,y=0,maxW=W-2*M,usedP={};
  function putPhoto(k){var p=pics[k];if(!p||usedP[k])return;usedP[k]=1;
    var w=Math.min(maxW*0.8,120),h=w*(p.h||3)/(p.w||4);if(h>95){h=95;w=h*(p.w||4)/(p.h||3);}
    if(y+h+14>282)page();var x=(W-w)/2;
    try{doc.addImage(p.data,/png/.test(p.data.slice(0,22))?"PNG":"JPEG",x,y+2,w,h);}catch(e){return;}
    y+=h+6;doc.setFont("helvetica","bold");doc.setFontSize(9);doc.setTextColor(1,47,73);
    if(p.cap){doc.splitTextToSize(pdfTxt(p.cap),maxW).forEach(function(ln){doc.text(ln,W/2,y,{align:"center"});y+=4;});}
    doc.setFont("helvetica","normal");doc.setFontSize(7);doc.setTextColor(90,107,120);doc.splitTextToSize(pdfTxt(L("Photo : ","Photo: ")+p.credit),maxW).forEach(function(ln){doc.text(ln,W/2,y,{align:"center"});y+=3.2;});y+=4;doc.setTextColor(1,47,73);}
  function band(first){doc.setFillColor(1,47,73);doc.rect(0,0,W,first?42:14,"F");doc.setFillColor(193,16,32);doc.rect(0,first?42:14,W,1.6,"F");}
  function page(){doc.addPage();band(false);doc.setTextColor(254,240,213);doc.setFont("helvetica","normal");doc.setFontSize(8);doc.text(pdfTxt(f.title).slice(0,90),M,9);y=26;}
  band(true);
  doc.setTextColor(254,240,213);doc.setFont("helvetica","bold");doc.setFontSize(19);
  var tl=doc.splitTextToSize(pdfTxt(f.title),maxW).slice(0,2);doc.text(tl,M,17);
  doc.setFont("helvetica","normal");doc.setFontSize(9);doc.text("My Futur · B.AI · "+new Date().toLocaleDateString(LOC[lang()],{day:"numeric",month:"long",year:"numeric"}),M,36);
  y=54;doc.setTextColor(1,47,73);
  var dg=f.diagrams||[],used={};
  function newPage(){page();return y;}
  /* texte riche : **gras** et *italique*, coupé en lignes de morceaux mesurés */
  function runs(t){var out=[],re=/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g,last=0,m;t=String(t);
    while((m=re.exec(t))){if(m.index>last)out.push({t:t.slice(last,m.index)});var q=m[0];out.push(q.slice(0,2)==="**"?{t:q.slice(2,-2),b:1}:{t:q.slice(1,-1),i:1});last=re.lastIndex;}
    if(last<t.length)out.push({t:t.slice(last)});return out;}
  function fnt(r,size,base){var bo=r.b||base==="bold",it=r.i||base==="italic";doc.setFont("helvetica",bo?(it?"bolditalic":"bold"):(it?"italic":"normal"));doc.setFontSize(size);}
  function wrap(t,w,size,base){var lines=[[]],lw=0;
    runs(t).forEach(function(r){r.t.split(/(\s+)/).forEach(function(word){if(!word)return;fnt(r,size,base);
      var cur=lines[lines.length-1];
      if(/^\s+$/.test(word)){if(lw>0){var sw=doc.getTextWidth(" ");cur.push({t:" ",b:r.b,i:r.i,w:sw});lw+=sw;}return;}
      var ww=doc.getTextWidth(word);
      if(lw+ww>w&&lw>0){while(cur.length&&cur[cur.length-1].t===" ")cur.pop();lines.push([]);cur=lines[lines.length-1];lw=0;}
      while(ww>w&&word.length>1){var k=word.length;while(k>1&&doc.getTextWidth(word.slice(0,k))>w)k--;cur.push({t:word.slice(0,k),b:r.b,i:r.i,w:doc.getTextWidth(word.slice(0,k))});lines.push([]);cur=lines[lines.length-1];word=word.slice(k);ww=doc.getTextWidth(word);lw=0;}
      cur.push({t:word,b:r.b,i:r.i,w:ww});lw+=ww;});});
    return lines.filter(function(l,k){return l.length||k===0;});}
  function draw(line,x,yy,size,base){var xx=x;line.forEach(function(q){fnt(q,size,base);doc.text(q.t,xx,yy);xx+=q.w;});}
  function para(t,size,base,ind){var lh=size*0.47;wrap(t,maxW-(ind||0),size,base).forEach(function(l){if(y>280)page();draw(l,M+(ind||0),y,size,base);y+=lh;});}
  function table(rows){
    var cells=rows.map(function(r){return r.trim().replace(/^\|/,"").replace(/\|$/,"").split("|").map(function(c){return c.trim();});})
      .filter(function(r){return !r.every(function(c){return c===""||/^:?-+:?$/.test(c);});});
    if(!cells.length)return;var nc=Math.max.apply(null,cells.map(function(r){return r.length;})),wl=[],c;
    cells.forEach(function(r){while(r.length<nc)r.push("");});
    for(c=0;c<nc;c++){var mx=0;cells.forEach(function(r){fnt({},9.5,"bold");mx=Math.max(mx,doc.getTextWidth(r[c].replace(/\*/g,""))+5);});wl.push(Math.min(Math.max(mx,20),95));}
    var tot=wl.reduce(function(p,v){return p+v;},0);wl=wl.map(function(v){return v*maxW/tot;});
    if(y>262)page();y+=1;
    function row(r,head,ri){var wr=r.map(function(t,k){return wrap(t,wl[k]-4,9.5,head?"bold":"");}),h=Math.max.apply(null,wr.map(function(q){return q.length;}))*4.6+3.6,x=M;
      if(y+h>282){page();if(!head&&hdr)row(hdr,true,0);}
      r.forEach(function(t,k){if(head)doc.setFillColor(1,47,73);else if(ri%2)doc.setFillColor(255,255,255);else doc.setFillColor(250,244,232);
        doc.setDrawColor(214,206,190);doc.setLineWidth(.2);doc.rect(x,y,wl[k],h,"FD");
        doc.setTextColor(head?254:1,head?240:47,head?213:73);wr[k].forEach(function(l,j){draw(l,x+2,y+4.6+j*4.6,9.5,head?"bold":"");});x+=wl[k];});
      y+=h;}
    var hdr=cells.length>1?cells[0]:null;cells.forEach(function(r,ri){row(r,ri===0&&!!hdr,ri);});
    y+=5;doc.setTextColor(1,47,73);}
  function code(ls){if(!ls.length)return;doc.setFont("courier","normal");doc.setFontSize(9.5);var all=[],k=0;
    ls.forEach(function(l){doc.splitTextToSize(pdfTxt(l)||" ",maxW-8).forEach(function(q){all.push(q);});});
    while(k<all.length){var room=Math.floor((280-y-4)/4.4);if(room<2){page();continue;}var part=all.slice(k,k+room),h=part.length*4.4+4;
      doc.setFillColor(240,241,246);doc.setDrawColor(210,214,222);doc.setLineWidth(.2);doc.roundedRect(M,y-1,maxW,h,1.5,1.5,"FD");doc.setFont("courier","normal");doc.setFontSize(9.5);doc.setTextColor(30,34,52);
      part.forEach(function(q,j){doc.text(q,M+4,y+3.4+j*4.4);});y+=h+3;k+=part.length;}
    doc.setTextColor(1,47,73);}
  function quote(t){var ls=wrap(t,maxW-12,10.5,"italic"),h=ls.length*4.95+5;if(y+h>282)page();
    doc.setFillColor(254,240,213);doc.rect(M,y-1,maxW,h,"F");doc.setFillColor(193,16,32);doc.rect(M,y-1,1.4,h,"F");doc.setTextColor(1,47,73);
    ls.forEach(function(l,k){draw(l,M+6,y+3.6+k*4.95,10.5,"italic");});y+=h+3;}
  function formula(t){doc.setFont("helvetica","bold");doc.setFontSize(12);var ls=doc.splitTextToSize(t,maxW-24),h=ls.length*5.8+6;if(y+h>282)page();
    doc.setFillColor(236,243,250);doc.setDrawColor(1,47,73);doc.setLineWidth(.3);doc.roundedRect(M+10,y,maxW-20,h,2,2,"FD");doc.setTextColor(1,47,73);
    ls.forEach(function(l,k){doc.text(l,W/2,y+6.6+k*5.8,{align:"center"});});y+=h+4;}
  var src=String(f.content||"").replace(/\r/g,"").replace(/\$\$([\s\S]*?)\$\$/g,function(m0,x){return "\n@@F "+x.replace(/\n/g," ")+"\n";}).replace(/\\\[([\s\S]*?)\\\]/g,function(m0,x){return "\n@@F "+x.replace(/\n/g," ")+"\n";}),
    LN=src.split("\n"),li=0,inCode=false,cbuf=[];
  while(li<LN.length){var rl=LN[li++],l=rl.replace(/\s+$/,"");
    if(/^\s*```/.test(l)){if(inCode){code(cbuf);cbuf=[];}inCode=!inCode;continue;}
    if(inCode){cbuf.push(rl.replace(/\t/g,"  "));continue;}
    if(/^@@F /.test(l)){var fx=pdfTxt("$"+l.slice(4).trim()+"$").trim();if(fx)formula(fx);continue;}
    var mk=l.match(DIAG_LINE);if(mk){var di=Number(mk[1])-1;if(dg[di]&&!used[di]){used[di]=1;y=pdfDiagram(doc,dg[di],y+2,W,newPage);}continue;}
    var pk=l.match(/^\s*\[\[\s*(?:photo|image)\s*(\d+)\s*\]\]\s*$/i);if(pk){putPhoto(Number(pk[1])-1);continue;}
    if(/^\s*\|.*\|\s*$/.test(l)){var tb=[l];while(li<LN.length&&/^\s*\|.*\|\s*$/.test(LN[li]))tb.push(LN[li++]);table(tb.map(pdfTxt));continue;}
    if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)){if(y>272)page();else{doc.setDrawColor(214,206,190);doc.setLineWidth(.4);doc.line(M,y-1,W-M,y-1);y+=4;}continue;}
    if(l.trim()&&ASCII_ART.test(l))continue;
    if(!l.trim()){y+=2.5;continue;}
    var t=pdfTxt(l).replace(/(\S) {2,}/g,"$1 ").replace(/ +([.,])(?=\s|$)/g,"$1"),hm=t.match(/^\s*(#{1,4})\s+(.*)/),qm=t.match(/^\s*>\s?(.*)/),bm=t.match(/^(\s*)[-*•+]\s+(.*)/),nm=t.match(/^(\s*)(\d{1,3}|[a-z])([.)])\s+(.*)/);
    if(hm){var lv=hm[1].length,sz=[0,15,13,11.5,11][lv];if(y>262)page();else y+=lv<3?2.5:1.5;doc.setTextColor(193,16,32);para(hm[2].replace(/\*\*/g,""),sz,"bold");
      if(lv===1){doc.setDrawColor(193,16,32);doc.setLineWidth(.5);doc.line(M,y-4.2,M+22,y-4.2);y+=1;}y+=1.5;doc.setTextColor(1,47,73);continue;}
    if(qm){quote(qm[1]);continue;}
    if(bm||nm){var lvl=Math.min(2,Math.floor((bm||nm)[1].replace(/\t/g,"  ").length/2)),ind=4+lvl*7,mark=bm?(lvl?"–":"•"):nm[2]+nm[3],body=bm?bm[2]:nm[4];
      wrap(body,maxW-ind-7,11).forEach(function(ln,k){if(y>280)page();if(!k){doc.setFont("helvetica","bold");doc.setFontSize(11);doc.setTextColor(193,16,32);doc.text(mark,M+ind,y);doc.setTextColor(1,47,73);}draw(ln,M+ind+7,y,11);y+=5.2;});y+=1;continue;}
    doc.setTextColor(1,47,73);
    var whole=/^\*\*[^*]+\*\*:?$/.test(t.trim());para(whole?t.replace(/\*\*/g,""):t,11,whole?"bold":"");y+=1.2;
  }
  if(cbuf.length)code(cbuf);
  dg.forEach(function(d,k2){if(!used[k2])y=pdfDiagram(doc,d,y+4,W,newPage);});
  pics.forEach(function(p,k3){putPhoto(k3);});
  var n=doc.getNumberOfPages(),k;
  for(k=1;k<=n;k++){doc.setPage(k);doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(90,107,120);doc.text(L("Créé avec B.AI · My Futur · page ","Made with B.AI · My Futur · page ")+k+"/"+n,W/2,290,{align:"center"});}
  await saveFile(fileName(f.title,"pdf"),doc.output("blob"));
}
async function makeSlides(f){
  toast(L("Préparation du PowerPoint…","Preparing the PowerPoint…"));
  try{await lib("pptx",["https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js"]);}catch(e){toast(L("Connexion trop faible pour créer le PowerPoint. Réessaie.","Connection too weak to create the PowerPoint. Try again."));return;}
  /* diapos vides (ni titre, ni point, ni schéma) retirées */
  f=Object.assign({},f,{slides:(f.slides||[]).filter(function(d){return d&&(cleanTxt(d.title||"").trim()||(d.points||[]).some(function(p){return cleanTxt(p).trim();})||d.diagram);})});
  var pics={};
  if(window.MFPro&&f.slides.some(function(d){return d.photo;})){toast(L("Recherche des photos…","Finding photos…"));
    await Promise.all(f.slides.map(function(d,i){if(!d.photo)return null;return fetch("/api/photo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q:d.photo})}).then(function(r){return r.json();}).then(function(j){if(j&&j.ok)pics[i]=j;}).catch(function(){});}));}
  var P=new window.PptxGenJS();P.layout="LAYOUT_WIDE";P.title=cleanTxt(f.title);
  var NAVY="012F49",CREAM="FEF0D5",RED="C11020",GREY="5A6B78",FONT="Arial",title=cleanTxt(f.title).replace(/\*\*/g,"").trim()||L("Présentation","Presentation"),credits=[],
    when=new Date().toLocaleDateString(LOC[lang()],{day:"numeric",month:"long",year:"numeric"});
  /* **gras** dans un point -> morceaux de texte */
  function runsOf(t){var out=[],re=/\*\*([^*]+)\*\*/g,last=0,m;t=cleanTxt(t);
    while((m=re.exec(t))){if(m.index>last)out.push({text:t.slice(last,m.index),options:{}});out.push({text:m[1],options:{bold:true}});last=re.lastIndex;}
    if(last<t.length)out.push({text:t.slice(last),options:{}});
    return out.map(function(r){r.text=r.text.replace(/\*([^*\s][^*]*)\*/g,"$1");return r;}).filter(function(r){return r.text;});}
  function foot(t,n){t.addText(title,{x:0.8,y:6.95,w:9.5,h:0.35,fontSize:10,color:GREY,fontFace:FONT,valign:"middle"});
    t.addText(String(n),{x:11.9,y:6.95,w:0.9,h:0.35,fontSize:11,bold:true,color:RED,fontFace:FONT,align:"right",valign:"middle"});}
  var s=P.addSlide();s.background={color:NAVY};
  s.addShape(P.ShapeType.ellipse,{x:9.2,y:-1.6,w:5.6,h:5.6,fill:{color:NAVY},line:{color:"1C4A66",width:2}});
  s.addShape(P.ShapeType.ellipse,{x:10.3,y:-0.5,w:3.4,h:3.4,fill:{color:"0B3C5A"},line:{color:"1C4A66",width:1}});
  s.addShape(P.ShapeType.rect,{x:0,y:6.9,w:13.33,h:0.6,fill:{color:RED}});
  s.addShape(P.ShapeType.rect,{x:0.8,y:1.8,w:1.2,h:0.09,fill:{color:RED}});
  s.addText(title,{x:0.8,y:2.05,w:10.6,h:2.9,fontSize:title.length>80?30:title.length>50?36:44,bold:true,color:CREAM,fontFace:FONT,valign:"top",fit:"shrink"});
  s.addText("My Futur · B.AI   ·   "+when,{x:0.8,y:5.7,w:9,h:0.5,fontSize:16,color:"BFD8EA",fontFace:FONT});
  f.slides.forEach(function(d,i){
    var t=P.addSlide();t.background={color:CREAM};
    t.addShape(P.ShapeType.rect,{x:0,y:0,w:0.28,h:7.5,fill:{color:RED}});
    var st=cleanTxt(d.title).replace(/\*\*/g,"");
    t.addText(st,{x:0.8,y:0.3,w:11.8,h:1.15,fontSize:st.length>75?22:st.length>48?26:32,bold:true,color:NAVY,fontFace:FONT,valign:"bottom",fit:"shrink"});
    t.addShape(P.ShapeType.rect,{x:0.82,y:1.55,w:0.9,h:0.07,fill:{color:RED}});
    var pic=pics[i],side=d.diagram||pic,pts=(d.points||[]).filter(function(p){return cleanTxt(p).trim();}),n=pts.length,tot=pts.join(" ").length,
      fs=side?(n>6||tot>420?14:n>4||tot>300?16:19):(n>6||tot>650?17:n>4||tot>450?19:22),para=[];
    pts.forEach(function(p,k){var num=/^\s*\d+[.)]\s+/.test(p),r=runsOf(p.replace(/^\s*(?:\d+[.)]|[-*•])\s+/,""));if(!r.length)return;
      r[0].options.bullet=num?{type:"number"}:{code:"25CF"};r.forEach(function(x){x.options.paraSpaceAfter=Math.round(fs*0.6);});
      r[r.length-1].options.breakLine=k<n-1;para=para.concat(r);});
    if(para.length)t.addText(para,{x:0.9,y:1.85,w:side?6.1:11.4,h:4.85,fontSize:fs,color:NAVY,fontFace:FONT,valign:"top",fit:"shrink"});
    if(d.diagram)slideDiagram(P,t,d.diagram,7.4,1.85,5.4,4.75);
    else if(pic){var bw=5.4,bh=4.3,r0=(pic.w||4)/(pic.h||3),w=bw,h=w/r0;if(h>bh){h=bh;w=h*r0;}
      t.addImage({data:pic.data,x:7.4+(bw-w)/2,y:1.85+(bh-h)/2,w:w,h:h});
      t.addText(cleanTxt(L("Photo : ","Photo: ")+pic.credit),{x:7.4,y:6.25,w:5.4,h:0.5,fontSize:9,color:GREY,fontFace:FONT,align:"center",valign:"top",fit:"shrink"});
      credits.push(cleanTxt(pic.credit));}
    else if(n&&n<=3)t.addText(String(i+1).padStart(2,"0"),{x:8.6,y:2.2,w:4.2,h:3.2,fontSize:150,bold:true,color:"F2D9AE",fontFace:FONT,align:"right",valign:"middle"});
    foot(t,i+2);
  });
  var e=P.addSlide();e.background={color:NAVY};
  e.addShape(P.ShapeType.ellipse,{x:9.2,y:3.6,w:5.6,h:5.6,fill:{color:NAVY},line:{color:"1C4A66",width:2}});
  e.addShape(P.ShapeType.rect,{x:0,y:6.9,w:13.33,h:0.6,fill:{color:RED}});
  e.addShape(P.ShapeType.rect,{x:0.8,y:1.95,w:1.2,h:0.09,fill:{color:RED}});
  e.addText(L("Merci de votre attention !","Thank you for your attention!"),{x:0.8,y:2.2,w:11.5,h:1.4,fontSize:44,bold:true,color:CREAM,fontFace:FONT,fit:"shrink"});
  e.addText(L("Des questions ?","Any questions?"),{x:0.8,y:3.6,w:11.5,h:0.8,fontSize:24,color:"BFD8EA",fontFace:FONT});
  if(credits.length)e.addText(L("Photos : ","Photos: ")+credits.join("  ·  "),{x:0.8,y:5.0,w:8.6,h:1.6,fontSize:10,color:"BFD8EA",fontFace:FONT,valign:"bottom",fit:"shrink"});
  /* pptxgenjs écrit un réglage de paragraphe en trop après chaque morceau en gras : la puce saute et PowerPoint peut proposer une « réparation ». On le retire. */
  try{var buf=await P.write({outputType:"arraybuffer"}),PT="application/vnd.openxmlformats-officedocument.presentationml.presentation",blob;
    try{var z=await window.JSZip.loadAsync(buf),sl=Object.keys(z.files).filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n);});
      for(var q=0;q<sl.length;q++){var xml=await z.file(sl[q]).async("string");z.file(sl[q],xml.replace(/<\/a:r><a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g,"</a:r>"));}
      blob=await z.generateAsync({type:"blob",mimeType:PT,compression:"DEFLATE"});}
    catch(e2){blob=new Blob([buf],{type:PT});}
    await saveFile(fileName(f.title,"pptx"),blob);}
  catch(e){toast(L("Le PowerPoint n'a pas pu être créé.","The PowerPoint couldn't be created."));}
}
return {makePdf:makePdf,makeSlides:makeSlides};};
