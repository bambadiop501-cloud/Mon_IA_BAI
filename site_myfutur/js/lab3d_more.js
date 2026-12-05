/* My Futur : maquettes 3D supplémentaires (physique, organes en coupe, chimie, informatique, architecture) + maquettes sur mesure de B.AI. */
window.MFLab3DMore=function(T,MOD){"use strict";
var A=null,H=MOD.H,B=MOD.B,EX=MOD.EXTRA,V=H.V,rnd=H.rnd,part=H.part,grp=H.grp,tag=H.tag,tex=H.tex,tube=H.tube,cyl=H.cyl,between=H.between,levels=H.levels;
function add(id,f){(EX[id]=EX[id]||[]).push(function(api){A=api;return f(api);});}
/* ---------- petits outils de modélisation ---------- */
function glass(M,o){o=o||{};return M({c:"#ffffff",r:o.r!=null?o.r:0.04,tr:1,th:o.th||0.01,ior:1.5,ds:true,tx:o.frost?"frosted":null});}
function liquid(M,c,op){return M({c:c,r:0.08,tr:0.55,th:0.05,ior:1.33,op:op!=null?op:0.88});}
function lathe(pts,seg){return new T.LatheGeometry(pts.map(function(p){return new T.Vector2(p[0],p[1]);}),seg||48);}
function arrow(M,a,b,col,label,info,r){r=r||0.012;var g=new T.Group(),d=b.clone().sub(a),len=d.length(),hl=Math.min(len*0.35,r*6),dir=d.clone().normalize(),mat=M({c:col,r:0.4,em:col,ei:0.25});
  var sh=part(cyl(r,r,len-hl,12),mat,label,info),hd=part(new T.ConeGeometry(r*2.6,hl,16),mat,label,info);sh.position.copy(a).add(dir.clone().multiplyScalar((len-hl)/2));hd.position.copy(a).add(dir.clone().multiplyScalar(len-hl/2));
  var q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir);sh.quaternion.copy(q);hd.quaternion.copy(q);g.add(sh);g.add(hd);g.userData={label:label,info:info||""};return g;}
function ray(M,pts,col,label,info,r){var mat=new T.MeshBasicMaterial({color:col});var g=new T.Group();for(var i=0;i<pts.length-1;i++){var m=between(pts[i],pts[i+1],r||0.004,mat,label,info);m.userData.noShadow=true;g.add(m);}g.userData={label:label,info:info||""};return g;}
function text(txt,h,col,bg){var c=document.createElement("canvas"),x=c.getContext("2d"),fs=64;x.font="700 "+fs+"px system-ui,sans-serif";var w=Math.ceil(x.measureText(txt).width)+24;c.width=w;c.height=fs+24;x.font="700 "+fs+"px system-ui,sans-serif";
  if(bg){x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);}x.fillStyle=col||"#111";x.textBaseline="middle";x.fillText(txt,12,c.height/2+2);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  var m=new T.Mesh(new T.PlaneGeometry(h*c.width/c.height,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide}));m.userData={noPick:true,noShadow:true};return m;}
function helix(r,h,turns,n){var p=[];n=n||Math.ceil(turns*24);for(var i=0;i<=n;i++){var a=i/n*turns*Math.PI*2;p.push(V(Math.cos(a)*r,i/n*h,Math.sin(a)*r));}return p;}
function wireM(M,c){return M({c:c||"#C63B2B",r:0.45,cc:0.3});}
function bulb(M,on,k){var g=new T.Group();k=k==null?1:k;var gl=part(new T.SphereGeometry(0.05,32,24),M({c:"#fff8e6",r:0.04,tr:0.9,th:0.004,ior:1.5,em:on?"#FFC86B":"#000",ei:on?0.35*k:0,op:0.6}),"Lampe","Le filament de tungstène chauffe (≈ 2 500 °C) et émet de la lumière.",{p:V(0,0.07,0)});g.add(gl);
  g.add(tube(helix(0.006,0.03,6),0.0015,80,M({c:on?"#FFE2A0":"#555",em:on?"#FFB547":"#000",ei:on?2.5*k:0}),"Filament","Fil de tungstène très fin enroulé en spirale.").translateY(0.055).translateX(0));
  g.add(part(cyl(0.022,0.022,0.04,24),M({c:"#C9CDD2",m:1,r:0.3,tx:"brushed"}),"Culot","Partie métallique vissée dans la douille : elle amène le courant.",{p:V(0,0.01,0)}));
  if(on){var L=new T.PointLight(0xffc070,0.5*k,0.6);L.position.y=0.07;g.add(L);}return g;}
function meter(M,kind,val,unit){var g=new T.Group(),face=tex(256,200,function(x,w,h){x.fillStyle="#F4F1E8";x.fillRect(0,0,w,h);x.strokeStyle="#222";x.lineWidth=3;x.beginPath();x.arc(w/2,h*0.95,h*0.75,Math.PI*1.15,Math.PI*1.85);x.stroke();
    for(var i=0;i<=10;i++){var a=Math.PI*1.15+i/10*Math.PI*0.7;x.beginPath();x.moveTo(w/2+Math.cos(a)*h*0.75,h*0.95+Math.sin(a)*h*0.75);x.lineTo(w/2+Math.cos(a)*h*(i%5?0.68:0.62),h*0.95+Math.sin(a)*h*(i%5?0.68:0.62));x.stroke();}
    x.fillStyle="#111";x.font="bold 46px sans-serif";x.textAlign="center";x.fillText(kind,w/2,h*0.62);x.font="bold 22px monospace";x.fillText(val+" "+unit,w/2,h*0.86);});
  var box=part(A.RB(0.16,0.12,0.06,0.008),M({c:kind==="A"?"#E2B53B":"#3B78C2",r:0.45,cc:0.4}),kind==="A"?"Ampèremètre":"Voltmètre",kind==="A"?"Il mesure l'intensité du courant (en ampères). On le branche en SÉRIE, dans la boucle.":"Il mesure la tension (en volts) entre deux points. On le branche en DÉRIVATION, aux bornes du dipôle.");g.add(box);
  var sc=new T.Mesh(new T.PlaneGeometry(0.12,0.09),new T.MeshStandardMaterial({map:face,roughness:0.4}));sc.position.set(0,0.005,0.0305);sc.userData.noPick=true;g.add(sc);
  var nd=part(new T.BoxGeometry(0.002,0.055,0.001),M({c:"#C41E1E"}),"Aiguille","",{np:1});nd.geometry.translate(0,0.0275,0);nd.position.set(0,-0.04,0.033);var nv=parseFloat(String(val).replace(",","."))||0;nd.rotation.z=0.35-Math.min(1,nv/(kind==="A"?0.5:12))*0.7;g.add(nd);
  [[-0.04,"#D62828"],[0.04,"#1D1D1D"]].forEach(function(b){g.add(part(cyl(0.008,0.008,0.016,16),M({c:b[1],r:0.4}),b[1]==="#D62828"?"Borne +":"Borne COM","",{p:V(b[0],0.068,0)}));});return g;}
/* H automatiques pour les molécules (valence C4, N3, O2) */
function mol(api,heavy,bonds,name,info,o){o=o||{};var at=heavy.map(function(a){return [a[0],a[1],a[2],a[3]];}),bd=bonds.map(function(b){return [b[0],b[1],b[2]||1];}),val={C:4,N:3,O:2,S:2,Cl:1};
  heavy.forEach(function(a,i){if(o.noH&&o.noH.indexOf(i)>=0)return;var nb=[],used=0;bd.forEach(function(b){if(b[0]===i){nb.push(b[1]);used+=b[2];}else if(b[1]===i){nb.push(b[0]);used+=b[2];}});var need=(val[a[0]]||0)-used;if(need<=0)return;
    var P=V(a[1],a[2],a[3]),dirs=nb.map(function(j){return V(at[j][1],at[j][2],at[j][3]).sub(P).normalize();}),out=[],L=a[0]==="C"?0.21:0.19;
    if(!dirs.length){out=[V(1,1,1),V(-1,-1,1),V(-1,1,-1),V(1,-1,-1)].map(function(v){return v.normalize();});}
    else{var s=V(0,0,0);dirs.forEach(function(d){s.add(d);});
      if(dirs.length===1){var n=dirs[0],u=Math.abs(n.y)<0.9?V(0,1,0).cross(n).normalize():V(1,0,0).cross(n).normalize(),w=n.clone().cross(u).normalize(),k=need===1&&used>=2?0:need;
        if(need===1&&a[0]==="O"){out=[n.clone().multiplyScalar(-0.33).add(u.clone().multiplyScalar(0.94))];}
        else for(var t=0;t<need;t++){var ph=t/Math.max(need,3)*Math.PI*2+0.4;out.push(n.clone().multiplyScalar(used>=2&&need<=2?-0.5:-0.334).add(u.clone().multiplyScalar(Math.cos(ph)*0.943)).add(w.clone().multiplyScalar(Math.sin(ph)*0.943)).normalize());}}
      else if(dirs.length===2){var bis=s.clone().multiplyScalar(-1).normalize(),pp=dirs[0].clone().cross(dirs[1]).normalize();if(pp.lengthSq()<1e-6)pp=V(0,0,1);
        out=need===1?[bis]:[bis.clone().multiplyScalar(0.577).add(pp.clone().multiplyScalar(0.816)),bis.clone().multiplyScalar(0.577).add(pp.clone().multiplyScalar(-0.816))];}
      else out=[s.clone().multiplyScalar(-1).normalize()];}
    out.slice(0,need).forEach(function(d){at.push(["H",P.x+d.x*L,P.y+d.y*L,P.z+d.z*L]);bd.push([i,at.length-1,1]);});});
  return H.molecule(api,at,bd,name,info);}

/* ================================================================ PHYSIQUE */
B.phys=function(api){A=api;var M=api.M;return levels(api,[
 {id:"lens",name:"Lentille convergente : image d'un objet",build:function(){var g=new T.Group(),f=0.3,steel=M({c:"#AEB4BB",m:1,r:0.3,tx:"brushed",rep:[6,1]});
   g.add(part(api.RB(1.7,0.03,0.08,0.008),steel,"Banc d'optique","Rail gradué sur lequel on fait glisser les supports : on lit les positions en centimètres.",{p:V(0,-0.32,0)}));
   var sc=tex(1024,32,function(x,w,h){x.fillStyle="#EDEBE4";x.fillRect(0,0,w,h);x.fillStyle="#222";for(var i=0;i<=170;i++){x.fillRect(i*w/170,0,1,i%10?8:16);}x.font="bold 12px sans-serif";for(var j=0;j<=17;j++)x.fillText(String(j*10),j*w/17+2,28);});
   var ruler=new T.Mesh(new T.PlaneGeometry(1.7,0.05),new T.MeshStandardMaterial({map:sc,roughness:0.6}));ruler.position.set(0,-0.304,0.041);ruler.userData.noPick=true;g.add(ruler);
   function stand(x,h){var s=new T.Group();s.add(part(cyl(0.008,0.008,h,16),steel,"Support","",{p:V(0,-0.3+h/2,0)}));s.add(part(api.RB(0.07,0.02,0.07,0.005),M({c:"#2B2F36",r:0.5}),"Cavalier","Pièce qui glisse sur le banc et porte l'élément.",{p:V(0,-0.3,0)}));s.position.x=x;g.add(s);}
   stand(-0.6,0.15);stand(0,0.1);stand(0.6,0.15);
   var lens=part(lathe([[0,-0.012],[0.06,-0.004],[0.11,0],[0.06,0.004],[0,0.012]],64),glass(M,{th:0.02}),"Lentille convergente (f' = 30 cm)","Plus épaisse au centre qu'au bord. Les rayons parallèles à l'axe convergent au foyer image F'. Vergence C = 1/f' = 3,3 δ.");
   lens.rotation.z=Math.PI/2;g.add(lens);g.add(part(new T.TorusGeometry(0.112,0.006,10,64),M({c:"#2B2F36",r:0.4}),"Monture","",{r:[0,Math.PI/2,0]}));
   var ob=arrow(M,V(-0.6,0,0),V(-0.6,0.15,0),"#2D6CDF","Objet AB","Objet placé à 2f' de la lentille (60 cm).",0.007);g.add(ob);
   var im=arrow(M,V(0.6,0,0),V(0.6,-0.15,0),"#D62828","Image A'B'","Image réelle, renversée et de même taille : on la voit sur un écran à 60 cm. Relation de conjugaison : 1/OA' − 1/OA = 1/f'.",0.007);g.add(im);
   var scr=part(api.RB(0.01,0.36,0.3,0.004),M({c:"#F4F2EC",r:0.9}),"Écran","On déplace l'écran jusqu'à ce que l'image soit nette.",{p:V(0.62,-0.05,0)});g.add(scr);
   var axis=ray(M,[V(-0.85,0,0),V(0.85,0,0)],"#777","Axe optique","Droite qui passe par le centre de la lentille, perpendiculaire à elle.",0.0015);g.add(axis);
   var y0=0.15;g.add(ray(M,[V(-0.6,y0,0),V(0,y0,0),V(0.6,-y0,0)],"#E5484D","Rayon parallèle à l'axe","Il ressort en passant par le foyer image F'."));
   g.add(ray(M,[V(-0.6,y0,0),V(0.6,-y0,0)],"#30A46C","Rayon passant par le centre O","Il n'est pas dévié."));
   g.add(ray(M,[V(-0.6,y0,0),V(0,-y0,0),V(0.6,-y0,0)],"#F5B800","Rayon passant par le foyer objet F","Il ressort parallèle à l'axe optique."));
   [[-f,"F"],[f,"F'"],[0,"O"]].forEach(function(F){g.add(part(new T.SphereGeometry(0.009,16,12),M({c:"#111"}),F[1]==="O"?"Centre optique O":F[1]==="F"?"Foyer objet F":"Foyer image F'",F[1]==="F'"?"À 30 cm de O : là où convergent les rayons parallèles à l'axe.":F[1]==="F"?"Symétrique de F' par rapport à O.":"Centre de la lentille.",{p:V(F[0],0,0)}));var t=text(F[1],0.035,"#111");t.position.set(F[0],-0.035,0.01);g.add(t);});
   return {group:g,th:0,ph:1.45,tags:[tag("Lentille",lens,V(0,0.12,0)),tag("Objet AB",ob,V(-0.6,0.16,0)),tag("Image A'B'",im,V(0.6,-0.16,0)),{l:"F'",o:null,p:V(f,0.02,0)}],note:"Objet à 2f' : image renversée, de même taille, à 2f' de l'autre côté. Rapproche l'objet du foyer et l'image s'éloigne en grandissant."};}},
 {id:"prism",name:"Prisme : dispersion de la lumière",build:function(){var g=new T.Group();var sh=new T.Shape();sh.moveTo(-0.2,-0.17);sh.lineTo(0.2,-0.17);sh.lineTo(0,0.18);sh.closePath();
   var pr=part(new T.ExtrudeGeometry(sh,{depth:0.22,bevelEnabled:true,bevelSize:0.004,bevelThickness:0.004,bevelSegments:2}),M({c:"#EAF4FF",r:0.02,tr:1,th:0.2,ior:1.52,ds:true}),"Prisme en verre","Le verre dévie davantage le violet que le rouge : son indice dépend de la longueur d'onde. La lumière blanche se sépare en couleurs.",{p:V(0,0,-0.11)});g.add(pr);
   g.add(ray(M,[V(-0.8,-0.12,0),V(-0.11,0.02,0)],"#ffffff","Lumière blanche","Mélange de toutes les couleurs (radiations de 400 à 800 nm).",0.006));
   var cols=["#FF2A2A","#FF8C1A","#FFE11A","#2BD94A","#1AA5FF","#3A3AFF","#9B2BFF"],nm=["Rouge (≈ 700 nm)","Orange","Jaune","Vert","Bleu","Indigo","Violet (≈ 400 nm)"];
   cols.forEach(function(c,i){var a=-0.32-i*0.045;g.add(ray(M,[V(-0.11,0.02,0),V(0.1,-0.02-i*0.006,0),V(0.1+Math.cos(a)*0.75,-0.02-i*0.006+Math.sin(a)*0.75,0)],c,nm[i],i===0?"Le rouge est le moins dévié.":i===6?"Le violet est le plus dévié.":"",0.004));});
   var scr=part(api.RB(0.02,0.5,0.4,0.006),M({c:"#F4F2EC",r:0.9}),"Écran","On y observe le spectre continu de la lumière blanche.",{p:V(0.78,-0.48,0),r:[0,0,0.3]});g.add(scr);
   return {group:g,th:0,ph:1.5,tags:[tag("Prisme",pr),{l:"Lumière blanche",o:null,p:V(-0.6,-0.07,0)},{l:"Spectre",o:null,p:V(0.62,-0.45,0)}],note:"Loi de Snell-Descartes : n₁ sin i₁ = n₂ sin i₂. L'indice du verre vaut ≈ 1,51 pour le rouge et ≈ 1,53 pour le violet."};}},
 {id:"mirror",name:"Miroir plan : réflexion",build:function(){var g=new T.Group();var mi=part(api.RB(0.9,0.02,0.5,0.006),M({c:"#E8EEF4",m:1,r:0.03}),"Miroir plan","Surface métallisée très lisse : elle renvoie la lumière dans une seule direction.",{p:V(0,-0.01,0)});g.add(mi);
   var i=40*Math.PI/180,L=0.5,inc=V(-Math.sin(i)*L,Math.cos(i)*L,0),ref=V(Math.sin(i)*L,Math.cos(i)*L,0);
   g.add(ray(M,[inc,V(0,0,0)],"#E5484D","Rayon incident","Il arrive sur le miroir avec un angle i = 40° par rapport à la normale.",0.005));g.add(ray(M,[V(0,0,0),ref],"#E5484D","Rayon réfléchi","Angle de réflexion r = angle d'incidence i (2ᵉ loi de Descartes).",0.005));
   for(var k=0;k<10;k++)g.add(ray(M,[V(0,0.05*k+0.01,0),V(0,0.05*k+0.035,0)],"#555","Normale","Droite perpendiculaire au miroir au point d'incidence.",0.002));
   function arc(a0,a1,r,c,l){var p=[];for(var j=0;j<=20;j++){var a=a0+(a1-a0)*j/20;p.push(V(Math.cos(a)*r,Math.sin(a)*r,0));}g.add(tube(p,0.002,40,new T.MeshBasicMaterial({color:c}),l,""));}
   arc(Math.PI/2,Math.PI/2+i,0.15,"#2D6CDF","Angle i");arc(Math.PI/2-i,Math.PI/2,0.17,"#30A46C","Angle r");
   var t1=text("i = 40°",0.035,"#2D6CDF");t1.position.set(-0.1,0.2,0);g.add(t1);var t2=text("r = 40°",0.035,"#30A46C");t2.position.set(0.1,0.22,0);g.add(t2);
   return {group:g,th:0,ph:1.35,tags:[tag("Miroir",mi,V(0.35,0,0.2)),{l:"Normale",o:null,p:V(0,0.5,0)}],note:"1ʳᵉ loi : rayon incident, normale et rayon réfléchi sont dans le même plan. 2ᵉ loi : i = r."};}},
 {id:"circ",name:"Circuits : série et dérivation",build:function(){var g=new T.Group(),ex=[],red=wireM(M,"#C63B2B"),blk=wireM(M,"#1D1D1D"),wood=M({c:"#C9A27A",r:0.7,tx:"wood",rep:[2,1]});
   function board(x,title){var b=part(api.RB(1.0,0.03,0.6,0.01),wood,"Plaquette de montage","",{p:V(x,-0.015,0)});g.add(b);var t=text(title,0.05,"#111");t.rotation.x=-Math.PI/2;t.position.set(x,0.002,0.26);g.add(t);}
   function gen(x,z){var gg=new T.Group();gg.add(part(api.RB(0.16,0.1,0.09,0.01),M({c:"#20242B",r:0.4,cc:0.5}),"Générateur 6 V","Il impose une tension de 6 V et fait circuler le courant de la borne + vers la borne − à l'extérieur.",{p:V(0,0.05,0)}));
     gg.add(part(cyl(0.01,0.01,0.02,16),M({c:"#D62828"}),"Borne +","",{p:V(0.04,0.11,0)}));gg.add(part(cyl(0.01,0.01,0.02,16),M({c:"#222"}),"Borne −","",{p:V(-0.04,0.11,0)}));gg.position.set(x,0,z);g.add(gg);return gg;}
   function lamp(x,z,on,k){var l=bulb(M,on,k);l.position.set(x,0,z);g.add(l);return l;}
   function w(pts,m){g.add(tube(pts,0.006,60,m||red,"Fil de connexion","Fil de cuivre gainé : il conduit le courant presque sans perte."));}
   // série : G → A → L1 → L2 → G
   board(-0.58,"SÉRIE");var g1=gen(-0.9,0.12),a1=meter(M,"A","0,15","A");a1.position.set(-0.58,0.06,0.16);a1.rotation.x=-0.5;g.add(a1);
   var l1=lamp(-0.5,-0.15,true,0.55),l2=lamp(-0.25,-0.15,true,0.55);
   w([V(-0.86,0.12,0.12),V(-0.72,0.06,0.16),V(-0.62,0.12,0.16)]);w([V(-0.54,0.12,0.16),V(-0.5,0.05,0.02),V(-0.5,0.02,-0.15)]);w([V(-0.48,0.02,-0.15),V(-0.25,0.02,-0.13)]);w([V(-0.24,0.02,-0.15),V(-0.2,0.02,0.1),V(-0.95,0.03,0.2),V(-0.94,0.12,0.12)],blk);
   // dérivation : G avec deux branches + voltmètre aux bornes de L3
   board(0.58,"DÉRIVATION");gen(0.25,0.12);var l3=lamp(0.55,-0.15,true,1),l4=lamp(0.85,-0.15,true,1),v1=meter(M,"V","6,0","V");v1.position.set(0.62,0.06,0.16);v1.rotation.x=-0.5;g.add(v1);
   w([V(0.29,0.12,0.12),V(0.4,0.03,-0.02),V(0.55,0.02,-0.15)]);w([V(0.4,0.03,-0.02),V(0.85,0.02,-0.02),V(0.85,0.02,-0.15)]);w([V(0.57,0.02,-0.15),V(0.6,0.02,-0.25),V(0.2,0.02,-0.25),V(0.21,0.12,0.12)],blk);w([V(0.87,0.02,-0.15),V(0.9,0.02,-0.27),V(0.6,0.02,-0.27)],blk);
   w([V(0.58,0.12,0.16),V(0.5,0.05,-0.05),V(0.54,0.03,-0.13)],M({c:"#2D6CDF",r:0.45}));w([V(0.66,0.12,0.16),V(0.62,0.04,-0.1),V(0.57,0.03,-0.17)],blk);
   ex.push(l1,l2,l3,l4,a1,v1,g1);
   return {group:g,exp:ex,expK:0.4,th:0,ph:0.9,tags:[tag("Lampes en série (éclairage faible)",l1,V(-0.38,0.16,-0.15)),tag("Ampèremètre",a1),tag("Lampes en dérivation",l3,V(0.7,0.16,-0.15)),tag("Voltmètre",v1)],
     note:"Série : le même courant traverse tout (I = I₁ = I₂) et les tensions s'additionnent (U = U₁ + U₂). Dérivation : même tension aux bornes de chaque branche (U = U₁ = U₂) et les intensités s'additionnent (I = I₁ + I₂)."};}},
 {id:"mag",name:"Champ magnétique : aimant et bobine",build:function(){var g=new T.Group(),ex=[];var mag=new T.Group();
   mag.add(part(api.RB(0.3,0.08,0.08,0.008),M({c:"#D62828",r:0.35,cc:0.6}),"Pôle Nord (N)","Les lignes de champ sortent du pôle Nord.",{p:V(0.15,0,0)}));mag.add(part(api.RB(0.3,0.08,0.08,0.008),M({c:"#2D6CDF",r:0.35,cc:0.6}),"Pôle Sud (S)","Les lignes de champ rentrent par le pôle Sud.",{p:V(-0.15,0,0)}));
   var tn=text("N",0.05,"#fff");tn.position.set(0.26,0,0.041);mag.add(tn);var ts=text("S",0.05,"#fff");ts.position.set(-0.26,0,0.041);mag.add(ts);mag.position.x=-0.55;g.add(mag);
   var fl=new T.MeshBasicMaterial({color:"#E8A33A"});
   [0.35,0.55,0.8,1.15].forEach(function(k){for(var ph=0;ph<6;ph++){var pts=[];for(var j=6;j<=54;j++){var th=j/60*Math.PI,r=k*Math.pow(Math.sin(th),2)*0.55;if(r<0.06&&j>6&&j<54)continue;pts.push(V(Math.cos(th)*r,Math.sin(th)*r*Math.cos(ph*Math.PI/3),Math.sin(th)*r*Math.sin(ph*Math.PI/3)));}
     if(pts.length>4){var t=tube(pts,0.0025,60,fl,"Ligne de champ magnétique","Elle va du Nord vers le Sud à l'extérieur de l'aimant. Plus les lignes sont serrées, plus le champ est intense.");t.userData.noShadow=true;t.position.x=-0.55;g.add(t);}}});
   for(var c=0;c<10;c++){var a=c/10*Math.PI*2,px=-0.55+Math.cos(a)*0.42,py=Math.sin(a)*0.28;var th2=Math.atan2(py,px+0.55),Bx=3*Math.cos(th2)*Math.cos(th2)-1,By=3*Math.cos(th2)*Math.sin(th2);
     var cp=new T.Group();cp.add(part(cyl(0.035,0.035,0.012,32),M({c:"#EDEBE4",r:0.4}),"Boussole","Son aiguille s'oriente selon le champ magnétique : le Nord de l'aiguille indique le sens du champ.",{r:[Math.PI/2,0,0]}));
     var nd=part(new T.ConeGeometry(0.008,0.05,4),M({c:"#D62828"}),"Aiguille aimantée","",{p:V(0,0.025,0.008)});var nd2=part(new T.ConeGeometry(0.008,0.05,4),M({c:"#333"}),"Aiguille aimantée","",{p:V(0,-0.025,0.008),r:[0,0,Math.PI]});var ng=new T.Group();ng.add(nd);ng.add(nd2);ng.rotation.z=Math.atan2(By,Bx)-Math.PI/2;cp.add(ng);cp.position.set(px,py,0);g.add(cp);}
   var coil=new T.Group(),cu=M({c:"#C87533",m:1,r:0.3});coil.add(tube(helix(0.08,0.36,14,700),0.008,700,cu,"Bobine (solénoïde)","Fil de cuivre enroulé. Parcourue par un courant, elle crée un champ magnétique, uniforme à l'intérieur : B = μ₀ n I.").rotateZ(-Math.PI/2).translateY(0));
   coil.children[0].position.set(-0.18,0,0);
   for(var k2=-1;k2<=1;k2++)coil.add(arrow(M,V(-0.25,k2*0.035,0),V(0.3,k2*0.035,0),"#E8A33A","Champ dans la bobine","À l'intérieur, les lignes sont parallèles : le champ est uniforme.",0.004));
   coil.position.set(0.65,0,0);g.add(coil);ex.push(mag,coil);
   return {group:g,exp:ex,expK:0.3,th:0,ph:1.4,tags:[tag("Aimant droit",mag,V(-0.55,0.08,0)),tag("Bobine parcourue par un courant",coil,V(0.65,0.12,0)),{l:"Boussole",o:null,p:V(-0.13,0,0)}],note:"Une bobine parcourue par un courant se comporte comme un aimant droit : elle a une face Nord et une face Sud (règle de la main droite)."};}},
 {id:"motor",name:"Moteur électrique à courant continu",build:function(){var g=new T.Group(),ex=[],cu=M({c:"#C87533",m:1,r:0.3});
   var mN=part(api.RB(0.12,0.3,0.25,0.01),M({c:"#D62828",r:0.35,cc:0.5}),"Aimant (pôle Nord)","Les aimants fixes forment le stator et créent un champ magnétique.",{p:V(0.28,0,0),dir:[0.6,0,0]}),mS=part(api.RB(0.12,0.3,0.25,0.01),M({c:"#2D6CDF",r:0.35,cc:0.5}),"Aimant (pôle Sud)","",{p:V(-0.28,0,0),dir:[-0.6,0,0]});g.add(mN);g.add(mS);ex.push(mN,mS);
   var rot=new T.Group();rot.add(tube([V(0,0.12,-0.1),V(0,0.12,0.1),V(0,-0.12,0.1),V(0,-0.12,-0.1),V(0,0.12,-0.1)].map(function(p){return V(p.y,p.x,p.z);}),0.012,80,cu,"Spire (rotor)","Le courant qui la traverse subit les forces de Laplace F = I·L·B : deux forces opposées la font tourner.",true));
   rot.add(part(cyl(0.008,0.008,0.5,16),M({c:"#AEB4BB",m:1,r:0.3,tx:"brushed"}),"Axe","",{r:[Math.PI/2,0,0]}));
   [0,1].forEach(function(k){rot.add(part(new T.CylinderGeometry(0.025,0.025,0.04,24,1,true,k*Math.PI+0.2,Math.PI-0.4),M({c:"#D9A53A",m:1,r:0.25,ds:true}),"Collecteur","Bague coupée en deux : elle inverse le sens du courant dans la spire à chaque demi-tour, pour que la rotation continue.",{p:V(0,0,0.18),r:[Math.PI/2,0,0]}));});
   g.add(rot);[-1,1].forEach(function(s){g.add(part(api.RB(0.02,0.02,0.05,0.004),M({c:"#333",r:0.8}),"Balai (charbon)","Il frotte sur le collecteur et amène le courant à la spire.",{p:V(s*0.035,0,0.18)}));});
   var bat=part(api.RB(0.2,0.08,0.1,0.01),M({c:"#20242B",r:0.4}),"Générateur","",{p:V(0,-0.3,0.25)});g.add(bat);g.add(tube([V(-0.05,-0.26,0.25),V(-0.06,-0.1,0.2),V(-0.045,0,0.18)],0.005,30,wireM(M),"Fil",""));g.add(tube([V(0.05,-0.26,0.25),V(0.06,-0.1,0.2),V(0.045,0,0.18)],0.005,30,wireM(M,"#1D1D1D"),"Fil",""));
   var fA=arrow(M,V(0,0.12,0),V(0,0.12,0.12),"#30A46C","Force de Laplace","Perpendiculaire au fil et au champ.",0.006),fB=arrow(M,V(0,-0.12,0),V(0,-0.12,-0.12),"#30A46C","Force de Laplace","",0.006);rot.add(fA);rot.add(fB);
   return {group:g,exp:ex,expK:0.6,speed:0.8,anim:function(t){rot.rotation.z=-t*2;},tags:[tag("Aimants (stator)",mN,V(0.28,0.16,0)),tag("Spire (rotor)",rot,V(0,0.14,0)),tag("Collecteur et balais",bat,V(0,0,0.2))],note:"Énergie électrique → énergie mécanique (rotation). Rendement d'un petit moteur : 60 à 90 %."};}},
 {id:"osc",name:"Pendule et ressort : énergies",build:function(){var g=new T.Group(),steel=M({c:"#AEB4BB",m:1,r:0.3,tx:"brushed"});
   g.add(part(api.RB(1.2,0.03,0.35,0.01),M({c:"#2B2F36",r:0.6}),"Socle","",{p:V(0,-0.5,0)}));g.add(part(cyl(0.012,0.012,1.0),steel,"Potence","",{p:V(-0.55,0,0)}));g.add(part(cyl(0.01,0.01,1.1),steel,"Traverse","",{p:V(0,0.49,0),r:[0,0,Math.PI/2]}));
   var pend=new T.Group();pend.add(part(cyl(0.0015,0.0015,0.6,6),M({c:"#EEE"}),"Fil inextensible","",{p:V(0,-0.3,0)}));var bob=part(new T.SphereGeometry(0.045,32,24),M({c:"#C9A227",m:1,r:0.25}),"Masse du pendule","Période des petites oscillations : T = 2π √(L/g) ≈ 1,55 s pour L = 60 cm.",{p:V(0,-0.6,0)});pend.add(bob);pend.position.set(-0.25,0.49,0);g.add(pend);
   var spr=new T.Group(),coil=tube(helix(0.03,1,16,400),0.003,400,steel,"Ressort (k = 20 N/m)","Force de rappel F = −k·x : elle ramène la masse vers sa position d'équilibre.");spr.add(coil);var ms=part(cyl(0.045,0.045,0.07,32),M({c:"#3A3F46",m:0.9,r:0.35}),"Masse accrochée","Période : T = 2π √(m/k).",{});spr.add(ms);spr.position.set(0.3,0.49,0);g.add(spr);
   var bars=new T.Group();[["Ep","#2D6CDF"],["Ec","#E5484D"],["Em","#30A46C"]].forEach(function(b,i){var m=part(api.RB(0.06,1,0.06,0.008),M({c:b[1],r:0.4,cc:0.4}),b[0]==="Ep"?"Énergie potentielle":b[0]==="Ec"?"Énergie cinétique":"Énergie mécanique",b[0]==="Em"?"Em = Ec + Ep : elle reste constante s'il n'y a pas de frottement.":b[0]==="Ec"?"Ec = ½ m v² : maximale au passage en bas.":"Ep = m g h : maximale aux extrémités.",{});m.geometry.translate(0,0.5,0);m.position.set(i*0.09,0,0);bars.add(m);var t=text(b[0],0.035,"#111");t.position.set(i*0.09,-0.03,0.04);bars.add(t);});
   bars.position.set(0.45,-0.48,0);bars.scale.y=0.3;g.add(bars);
   return {group:g,speed:1,th:0,ph:1.45,anim:function(t){var w=2*Math.PI/1.55,th=0.45*Math.cos(w*t);pend.rotation.z=th;var x=0.08*Math.cos(2.6*t);var Lr=0.45+x;coil.scale.y=Lr;ms.position.y=-Lr-0.035;var ep=(1-Math.cos(th))/(1-Math.cos(0.45));bars.children[0].scale.y=Math.max(0.02,ep);bars.children[2].scale.y=Math.max(0.02,1-ep);bars.children[4].scale.y=1;
     api.status("Pendule : Ep = "+Math.round(ep*100)+" % · Ec = "+Math.round((1-ep)*100)+" % de l'énergie mécanique");},
     tags:[tag("Pendule simple",pend,V(-0.25,-0.1,0)),tag("Ressort",spr,V(0.3,0.1,0)),tag("Énergies",bars,V(0.54,-0.15,0))],note:"Sans frottement, l'énergie passe sans cesse de la forme potentielle à la forme cinétique : l'énergie mécanique se conserve."};}},
 {id:"wave",name:"Ondes à la surface de l'eau",build:function(){var g=new T.Group(),N=lite()?48:90,geo=new T.RingGeometry(0.004,0.72,N*2,N);geo.rotateX(-Math.PI/2);
   var water=part(geo,M({c:"#2C7BB6",r:0.05,m:0.1,cc:1,ccr:0.05,tr:0.25,th:0.3,ior:1.33}),"Surface de l'eau","Onde progressive circulaire : la perturbation se propage, mais l'eau ne fait que monter et descendre (pas de transport de matière).");g.add(water);
   var tank=part(lathe([[0.72,-0.1],[0.75,-0.1],[0.75,0.03],[0.72,0.03]],64),M({c:"#3A3F46",r:0.4}),"Cuve à ondes","",{});tank.scale.set(1,1,1);g.add(tank);g.add(part(new T.CircleGeometry(0.73,64).rotateX(-Math.PI/2),M({c:"#E9EEF2",r:0.6}),"Fond de la cuve","",{p:V(0,-0.08,0)}));
   var pin=part(cyl(0.006,0.006,0.2),M({c:"#AEB4BB",m:1,r:0.3}),"Vibreur (source S)","Il frappe la surface à la fréquence f = 10 Hz.",{p:V(0,0.1,0)});g.add(pin);
   var pos=geo.attributes.position,base=pos.array.slice(0);
   return {group:g,speed:0.5,th:0.4,ph:0.9,anim:function(t){var lam=0.2,v=0.25;for(var i=0;i<pos.count;i++){var x=base[i*3],z=base[i*3+2],r=Math.hypot(x,z);if(r>0.7){pos.array[i*3+1]=0;continue;}var a=Math.max(0,1-r/0.75)*0.03/(0.3+r*3);pos.array[i*3+1]=r<v*t?a*Math.sin(2*Math.PI*(r-v*t)/lam):0;}pos.needsUpdate=true;geo.computeVertexNormals();pin.position.y=0.1+Math.sin(t*12)*0.008;},
     tags:[tag("Source S",pin,V(0,0.2,0)),tag("Crêtes",water,V(0.3,0.02,0))],note:"Longueur d'onde λ = distance entre deux crêtes. Relation : λ = v / f (célérité / fréquence) = v × T."};}},
 {id:"incl",name:"Plan incliné : forces",build:function(){var g=new T.Group(),a=30*Math.PI/180,L=1.0,wood=M({c:"#B88A57",r:0.7,tx:"wood",rep:[2,1]});
   var sh=new T.Shape();sh.moveTo(-L/2,0);sh.lineTo(L/2,0);sh.lineTo(-L/2,Math.tan(a)*L);sh.closePath();var w=part(new T.ExtrudeGeometry(sh,{depth:0.35,bevelEnabled:true,bevelSize:0.004,bevelThickness:0.004}),wood,"Plan incliné (α = 30°)","Surface en pente : le poids se décompose en une partie qui plaque le solide et une partie qui le fait glisser.",{p:V(0,0,-0.175)});g.add(w);
   var bx=new T.Group(),blk=part(api.RB(0.16,0.1,0.14,0.01),M({c:"#3B78C2",r:0.4,cc:0.5}),"Solide (m = 2 kg)","Poids P = m·g = 2 × 9,8 ≈ 19,6 N.",{p:V(0,0.05,0)});bx.add(blk);
   var c=V(0,0.05,0);bx.add(arrow(M,c,V(Math.sin(a)*0,-0.4,0).applyAxisAngle(V(0,0,1),a).add(c),"#D62828","Poids P","Vertical, vers le bas : P = 19,6 N.",0.007));
   bx.add(arrow(M,V(0,0,0),V(0,0.34,0),"#30A46C","Réaction normale R","Perpendiculaire au plan : R = P cos α ≈ 17 N.",0.007));bx.add(arrow(M,V(-0.08,0.02,0),V(0.12,0.02,0),"#F5B800","Frottement f","Parallèle au plan, opposé au glissement.",0.006));
   bx.rotation.z=-a;var p0=V(-L/2+0.3,Math.tan(a)*(L-0.3),0);bx.position.copy(p0).add(V(Math.sin(a)*0.0,0,0));g.add(bx);
   g.children.forEach(function(){});var t=text("α = 30°",0.045,"#111");t.position.set(0.28,0.04,0.18);g.add(t);
   return {group:g,th:0,ph:1.5,anim:function(tt){var k=(tt*0.15)%1,d=0.6*k*k;bx.position.set(p0.x+Math.cos(a)*d,p0.y-Math.sin(a)*d,0);},speed:1,tags:[tag("Solide",blk,V(p0.x,p0.y+0.1,0)),{l:"P",o:null,p:V(p0.x+0.18,p0.y-0.32,0)},{l:"R",o:null,p:V(p0.x+0.16,p0.y+0.3,0)}],
     note:"Le long du plan : composante motrice P sin α = 9,8 N. Sans frottement, accélération a = g sin α = 4,9 m/s² (2ᵉ loi de Newton)."};}}]);};
function lite(){return A&&A.lite&&A.lite();}

/* ================================================================ CHIMIE (niveaux en plus) */
add("chimie",function(api){var M=api.M,steel=function(){return M({c:"#AEB4BB",m:1,r:0.3,tx:"brushed"});};
 function standRod(g,x,z,h){g.add(part(api.RB(0.3,0.02,0.22,0.006),M({c:"#2B2F36",r:0.6}),"Socle","",{p:V(x,0.01,z)}));g.add(part(cyl(0.007,0.007,h),steel(),"Tige de support","",{p:V(x-0.1,h/2,z)}));}
 function bench(g,w,d){g.add(part(api.RB(w,0.04,d,0.01),M({c:"#E9E6DF",r:0.6,tx:"concrete",rep:[2,2],tint:"#F2EFE8",bs:0.3}),"Paillasse","",{p:V(0,-0.02,0)}));}
 return [
 {id:"dist",name:"Distillation simple",build:function(){var g=new T.Group(),ex=[];bench(g,1.6,0.6);
   var heat=part(cyl(0.11,0.12,0.12,48),M({c:"#3A3F46",r:0.5}),"Chauffe-ballon","Il chauffe doucement et uniformément le ballon.",{p:V(-0.5,0.06,0)});g.add(heat);
   var fl=part(new T.SphereGeometry(0.1,48,32),glass(M),"Ballon à fond rond","Il contient le mélange à séparer (ex. eau + éthanol) et des grains de pierre ponce qui régularisent l'ébullition.",{p:V(-0.5,0.2,0)});g.add(fl);
   g.add(part(new T.SphereGeometry(0.094,40,20,0,Math.PI*2,Math.PI*0.48,Math.PI*0.52),liquid(M,"#C9E6F5"),"Mélange liquide","",{p:V(-0.5,0.2,0)}));
   g.add(part(cyl(0.022,0.022,0.12,24,1,true),glass(M),"Col du ballon","",{p:V(-0.5,0.35,0)}));
   var head=part(cyl(0.022,0.022,0.12,24,1,true),glass(M),"Tête de distillation","",{p:V(-0.5,0.46,0)});g.add(head);
   var th=new T.Group();th.add(part(cyl(0.004,0.004,0.32,12),glass(M),"Thermomètre","Son réservoir doit être au niveau de la sortie des vapeurs : il mesure la température d'ébullition du constituant qui distille (78 °C pour l'éthanol).",{p:V(0,0.16,0)}));th.add(part(cyl(0.0018,0.0018,0.2,8),M({c:"#D62828",em:"#7a0000",ei:0.3}),"Liquide du thermomètre","",{p:V(0,0.1,0)}));th.position.set(-0.5,0.38,0);g.add(th);
   var cond=new T.Group(),Lc=0.62;cond.add(part(cyl(0.035,0.035,Lc,32,1,true),glass(M),"Réfrigérant à eau (Liebig)","L'eau froide circule dans la double enveloppe, du bas vers le haut : les vapeurs se condensent dans le tube central.",{}));
   cond.add(part(cyl(0.035,0.035,Lc-0.01,32),liquid(M,"#7FC4F0",0.35),"Eau de refroidissement","Elle entre en bas et sort en haut pour que le réfrigérant reste plein.",{}));cond.add(part(cyl(0.011,0.011,Lc+0.12,16,1,true),glass(M),"Tube intérieur","",{}));
   cond.add(part(cyl(0.008,0.008,0.08,12),glass(M),"Sortie d'eau","",{p:V(0.045,Lc/2-0.05,0),r:[0,0,Math.PI/2]}));cond.add(part(cyl(0.008,0.008,0.08,12),glass(M),"Entrée d'eau froide","",{p:V(-0.045,-Lc/2+0.05,0),r:[0,0,Math.PI/2]}));
   cond.rotation.z=-1.15;cond.position.set(-0.13,0.38,0);g.add(cond);ex.push(cond);
   g.add(tube([V(-0.48,0.49,0),V(-0.42,0.5,0),V(-0.4,0.51,0)],0.011,12,glass(M),"Coude","",false));
   var rx=0.25,er=part(lathe([[0.0,0],[0.07,0],[0.07,0.01],[0.072,0.03],[0.02,0.14],[0.02,0.17]]),glass(M),"Erlenmeyer (distillat)","Il recueille le liquide condensé : le distillat, plus riche en constituant le plus volatil.",{p:V(rx,0,0)});g.add(er);
   g.add(part(lathe([[0,0],[0.066,0],[0.066,0.025],[0,0.028]]),liquid(M,"#E8F6FF"),"Distillat","",{p:V(rx,0.003,0)}));
   var drops=[];for(var d=0;d<3;d++){var dp=part(new T.SphereGeometry(0.006,12,8),liquid(M,"#BFE3F7"),"Goutte de distillat","",{np:1});g.add(dp);drops.push(dp);}
   var bub=[];for(var b=0;b<14;b++){var bb=part(new T.SphereGeometry(0.004+rnd()*0.005,10,8),M({c:"#fff",r:0.05,tr:0.8,op:0.6}),"Bulle de vapeur","",{np:1});g.add(bb);bub.push([bb,rnd(),rnd()*6.28,rnd()*0.07]);}
   standRod(g,-0.3,-0.12,0.7);
   return {group:g,exp:ex,expK:0.3,th:0.15,ph:1.35,anim:function(t){drops.forEach(function(dp,i){var k=((t*0.6+i/3)%1);dp.position.set(rx,0.2-k*0.17,0);dp.visible=k<0.95;});bub.forEach(function(b){var k=(t*0.5+b[1])%1;b[0].position.set(-0.5+Math.cos(b[2])*b[3],0.12+k*0.08,Math.sin(b[2])*b[3]);});},
     tags:[tag("Chauffe-ballon",heat),tag("Ballon",fl,V(-0.5,0.27,0.05)),tag("Thermomètre",th,V(-0.5,0.62,0)),tag("Réfrigérant",cond,V(-0.12,0.42,0)),tag("Distillat",er,V(rx,0.17,0))],
     note:"La distillation sépare des liquides de températures d'ébullition différentes : le plus volatil se vaporise en premier, se condense dans le réfrigérant et coule dans l'erlenmeyer."};}},
 {id:"ccm",name:"Chromatographie sur couche mince",build:function(){var g=new T.Group();bench(g,0.8,0.5);
   var cuve=part(lathe([[0,0],[0.12,0],[0.12,0.003],[0.122,0.28]],64),glass(M,{th:0.004}),"Cuve à chromatographie","Fermée par un couvercle : l'atmosphère reste saturée en vapeurs d'éluant.",{});g.add(cuve);
   g.add(part(cyl(0.135,0.135,0.012,64),glass(M,{frost:1}),"Couvercle","",{p:V(0,0.29,0)}));
   g.add(part(lathe([[0,0],[0.117,0],[0.117,0.02],[0,0.022]]),liquid(M,"#F4F0D8",0.6),"Éluant","Solvant qui monte par capillarité dans la plaque et entraîne les espèces.",{p:V(0,0.003,0)}));
   var pl=tex(256,512,function(x,w,h){x.fillStyle="#F7F7F2";x.fillRect(0,0,w,h);x.strokeStyle="#777";x.lineWidth=2;x.beginPath();x.moveTo(10,h-60);x.lineTo(w-10,h-60);x.stroke();x.beginPath();x.setLineDash([6,5]);x.moveTo(10,70);x.lineTo(w-10,70);x.stroke();
     var S=[[60,[[200,"#D66BA0"]]],[128,[[200,"#D66BA0"],[330,"#F2C230"]]],[196,[[330,"#F2C230"]]]];S.forEach(function(s){s[1].forEach(function(p){var gr=x.createRadialGradient(s[0],p[0],2,s[0],p[0],18);gr.addColorStop(0,p[1]);gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.beginPath();x.ellipse(s[0],p[0],18,13,0,0,7);x.fill();});x.fillStyle="#555";x.beginPath();x.arc(s[0],h-60,3,0,7);x.fill();});
     x.fillStyle="#333";x.font="bold 20px sans-serif";x.fillText("A",52,h-25);x.fillText("M",118,h-25);x.fillText("B",188,h-25);x.font="14px sans-serif";x.fillText("front de l'éluant",60,60);x.fillText("ligne de dépôt",70,h-66);});
   var plate=part(new T.BoxGeometry(0.1,0.22,0.003),[M({c:"#ddd"}),M({c:"#ddd"}),M({c:"#ddd"}),M({c:"#ddd"}),new T.MeshStandardMaterial({map:pl,roughness:0.8}),M({c:"#C9CDD2",m:0.8})],"Plaque de silice","Phase fixe. On y dépose les échantillons : A et B purs, M le mélange. M contient donc A et B.",{p:V(0,0.115,0),r:[-0.15,0,0]});g.add(plate);
   return {group:g,th:0,ph:1.4,tags:[tag("Plaque",plate,V(0,0.2,0.02)),tag("Éluant",cuve,V(0.08,0.02,0.06)),{l:"Dépôts",o:null,p:V(0,0.03,0.02)}],note:"Rapport frontal : Rf = distance parcourue par la tache / distance parcourue par l'éluant. Deux espèces identiques ont le même Rf."};}},
 {id:"elec",name:"Électrolyse de l'eau",build:function(){var g=new T.Group();bench(g,0.9,0.5);
   var bk=part(lathe([[0,0],[0.17,0],[0.17,0.003],[0.172,0.26],[0.178,0.265]],64),glass(M),"Électrolyseur","Cuve contenant de l'eau rendue conductrice (un peu de sulfate de sodium).",{});g.add(bk);g.add(part(lathe([[0,0],[0.167,0],[0.167,0.2],[0,0.202]]),liquid(M,"#DDEFFA",0.55),"Solution aqueuse","",{p:V(0,0.003,0)}));
   var tubes=[];[[-0.07,"H₂ (dihydrogène)",0.16,"À la cathode (−) : 2 H₂O + 2 e⁻ → H₂ + 2 HO⁻. On obtient DEUX fois plus de dihydrogène que de dioxygène."],[0.07,"O₂ (dioxygène)",0.08,"À l'anode (+) : 2 H₂O → O₂ + 4 H⁺ + 4 e⁻."]].forEach(function(e){
     var tb=part(lathe([[0.025,0],[0.027,0],[0.027,0.3],[0,0.315]],32),glass(M),"Tube à essai retourné ("+e[1]+")",e[3],{p:V(e[0],0.03,0)});g.add(tb);var gas=part(cyl(0.024,0.024,e[2],24),M({c:"#ffffff",r:0.1,tr:0.9,op:0.2}),"Gaz recueilli : "+e[1],e[3],{p:V(e[0],0.33-e[2]/2,0)});g.add(gas);
     g.add(part(api.RB(0.012,0.12,0.004,0.002),M({c:"#3A3F46",m:0.8,r:0.3}),e[0]<0?"Cathode (−)":"Anode (+)",e[3],{p:V(e[0],0.08,0)}));tubes.push(e[0]);});
   var gen=part(api.RB(0.18,0.09,0.1,0.01),M({c:"#20242B",r:0.4}),"Générateur 6 V","",{p:V(0,0.05,0.3)});g.add(gen);
   g.add(tube([V(-0.05,0.1,0.3),V(-0.07,0.2,0.15),V(-0.07,0.02,0.02)],0.004,40,wireM(M,"#1D1D1D"),"Fil (vers la cathode)",""));g.add(tube([V(0.05,0.1,0.3),V(0.07,0.2,0.15),V(0.07,0.02,0.02)],0.004,40,wireM(M),"Fil (vers l'anode)",""));
   var bub=[];for(var i=0;i<30;i++){var b=part(new T.SphereGeometry(0.003+rnd()*0.003,8,6),M({c:"#fff",r:0.05,op:0.7}),"Bulle","",{np:1});g.add(b);bub.push([b,rnd(),i%3===0?0.07:-0.07]);}
   return {group:g,th:0,ph:1.35,anim:function(t){bub.forEach(function(b){var k=(t*0.4+b[1])%1;b[0].position.set(b[2]+(b[1]-0.5)*0.02,0.09+k*0.12,(b[1]-0.5)*0.02);});},tags:[{l:"H₂ (2 volumes)",o:null,p:V(-0.07,0.34,0)},{l:"O₂ (1 volume)",o:null,p:V(0.07,0.34,0)},tag("Générateur",gen)],
     note:"Bilan : 2 H₂O → 2 H₂ + O₂. Test : le dihydrogène fait une petite détonation à la flamme ; le dioxygène rallume une bûchette incandescente."};}},
 {id:"daniell",name:"Pile Daniell (zinc-cuivre)",build:function(){var g=new T.Group();bench(g,1.0,0.5);
   function beaker(x,c,lab,info){var bk=part(lathe([[0,0],[0.1,0],[0.1,0.003],[0.102,0.2],[0.107,0.205]],64),glass(M),"Bécher","",{p:V(x,0,0)});g.add(bk);g.add(part(lathe([[0,0],[0.097,0],[0.097,0.15],[0,0.152]]),liquid(M,c,0.75),lab,info,{p:V(x,0.003,0)}));}
   beaker(-0.22,"#EEF2F4","Solution de sulfate de zinc","Contient des ions Zn²⁺ (incolores).");beaker(0.22,"#2E7FD8","Solution de sulfate de cuivre","Contient des ions Cu²⁺, qui donnent la couleur bleue.");
   var zn=part(api.RB(0.05,0.25,0.008,0.003),M({c:"#A9B0B5",m:0.9,r:0.45,tx:"brushed"}),"Électrode de zinc : pôle −","Le zinc s'oxyde : Zn → Zn²⁺ + 2 e⁻. Les électrons partent dans le fil.",{p:V(-0.22,0.17,0)});g.add(zn);
   var cu=part(api.RB(0.05,0.25,0.008,0.003),M({c:"#C87533",m:1,r:0.3,tx:"brushed"}),"Électrode de cuivre : pôle +","Les ions cuivre se réduisent : Cu²⁺ + 2 e⁻ → Cu. Du cuivre se dépose.",{p:V(0.22,0.17,0)});g.add(cu);
   var bridge=tube([V(-0.17,0.06,0),V(-0.17,0.27,0),V(0.17,0.27,0),V(0.17,0.06,0)],0.014,60,M({c:"#ffffff",r:0.05,tr:0.7,op:0.7}),"Pont salin","Tube de gel contenant du nitrate de potassium : il ferme le circuit et garde les solutions électriquement neutres.");g.add(bridge);
   var vm=meter(M,"V","1,10","V");vm.position.set(0,0.42,0.02);g.add(vm);
   var w1=[V(-0.22,0.3,0),V(-0.2,0.45,0),V(-0.04,0.48,0.02)],w2=[V(0.04,0.48,0.02),V(0.2,0.45,0),V(0.22,0.3,0)];g.add(tube(w1,0.004,30,wireM(M,"#1D1D1D"),"Fil",""));g.add(tube(w2,0.004,30,wireM(M),"Fil",""));
   var cur=new T.CatmullRomCurve3(w1.concat(w2)),els=[];for(var e=0;e<8;e++){var el=part(new T.SphereGeometry(0.008,12,8),M({c:"#FFD23F",em:"#FFB000",ei:1.2}),"Électron","Les électrons vont du zinc (−) vers le cuivre (+) dans le fil extérieur.",{np:1});g.add(el);els.push(el);}
   return {group:g,th:0,ph:1.35,anim:function(t){els.forEach(function(el,i){el.position.copy(cur.getPoint((t*0.15+i/8)%1));});},tags:[tag("Zinc (−)",zn,V(-0.22,0.3,0)),tag("Cuivre (+)",cu,V(0.22,0.3,0)),tag("Pont salin",bridge,V(0,0.28,0)),tag("Voltmètre",vm)],
     note:"Équation de fonctionnement : Zn + Cu²⁺ → Zn²⁺ + Cu. Force électromotrice ≈ 1,10 V dans les conditions standard."};}},
 {id:"orb",name:"Orbitales atomiques s et p",build:function(){var g=new T.Group();
   function lobe(c,dir,lab,info){var m=part(new T.SphereGeometry(0.17,40,30),M({c:c,r:0.25,cc:0.6,op:0.72}),lab,info);m.scale.set(0.55,1,0.55);m.geometry.translate(0,0.17,0);m.quaternion.setFromUnitVectors(V(0,1,0),dir);return m;}
   var s=part(new T.SphereGeometry(0.2,48,32),M({c:"#4F8DE0",r:0.25,cc:0.6,op:0.55}),"Orbitale 1s","Sphère : l'électron a la même probabilité de présence dans toutes les directions. Elle contient au plus 2 électrons.",{p:V(-0.7,0,0)});g.add(s);
   var p=new T.Group();[[V(1,0,0),"2px","#E5484D","#F5A3A5"],[V(0,1,0),"2py","#30A46C","#9DD9B6"],[V(0,0,1),"2pz","#F5B800","#FBE08A"]].forEach(function(o){p.add(lobe(o[2],o[0],"Orbitale "+o[1],"Deux lobes de signes opposés de part et d'autre du noyau, orientés selon un axe. Les trois orbitales 2p sont perpendiculaires."));p.add(lobe(o[3],o[0].clone().multiplyScalar(-1),"Orbitale "+o[1],"Lobe de signe opposé (phase)."));});
   p.add(part(new T.SphereGeometry(0.025,16,12),M({c:"#222"}),"Noyau","",{}));p.position.x=0.35;g.add(p);g.add(part(new T.SphereGeometry(0.02,16,12),M({c:"#222"}),"Noyau","",{p:V(-0.7,0,0)}));
   return {group:g,exp:p.children.slice(0,6),expK:0.4,expCenter:V(0.35,0,0),anim:function(t){p.rotation.y=t*0.3;},tags:[tag("1s",s,V(-0.7,0.22,0)),{l:"2px",o:null,p:V(0.7,0,0)},{l:"2py",o:null,p:V(0.35,0.36,0)},{l:"2pz",o:null,p:V(0.35,0,0.36)}],note:"Une orbitale est la zone où l'électron a 95 % de chances de se trouver. Remplissage : 1s, 2s, 2p, 3s, 3p… (règle de Klechkowski)."};}},
 {id:"comb",name:"Réaction : combustion du méthane",build:function(){var g=new T.Group(),c=V(0,0,0);
   var ch4=mol(api,[["C",0,0,0]],[],"Méthane CH₄","Réactif : le combustible du gaz naturel."),o1=mol(api,[["O",-0.06,0,0],["O",0.06,0,0]],[[0,1,2]],"Dioxygène O₂","Réactif : le comburant.",{noH:[0,1]}),o2=o1.clone();
   var co2=mol(api,[["C",0,0,0],["O",0.12,0,0],["O",-0.12,0,0]],[[0,1,2],[0,2,2]],"Dioxyde de carbone CO₂","Produit : le gaz trouble l'eau de chaux.",{noH:[0,1,2]}),w1=mol(api,[["O",0,0,0]],[],"Eau H₂O","Produit : la vapeur d'eau forme de la buée sur une paroi froide."),w2=w1.clone();
   var L=[[ch4,V(-0.9,0,0)],[o1,V(-0.45,0.2,0)],[o2,V(-0.45,-0.2,0)]],R=[[co2,V(0.45,0,0)],[w1,V(0.85,0.2,0)],[w2,V(0.85,-0.2,0)]];L.concat(R).forEach(function(a){a[0].position.copy(a[1]);g.add(a[0]);});
   var ar=arrow(M,V(-0.18,0,0),V(0.18,0,0),"#333","Flèche de réaction","Les réactifs (à gauche) se transforment en produits (à droite).",0.008);g.add(ar);
   var eq=text("CH₄ + 2 O₂ → CO₂ + 2 H₂O",0.07,"#111");eq.position.set(0,-0.45,0);g.add(eq);var cnt=text("Bilan des atomes : C 1 = 1 · H 4 = 4 · O 4 = 4",0.04,"#30A46C");cnt.position.set(0,-0.55,0);g.add(cnt);
   var fl=part(new T.ConeGeometry(0.05,0.16,24),M({c:"#3A7BFF",em:"#2A5BFF",ei:1.5,op:0.7}),"Flamme bleue","Combustion complète (assez de dioxygène) : flamme bleue, peu de suie.",{p:V(0,0.15,0)});g.add(fl);
   return {group:g,exp:[ch4,o1,o2,co2,w1,w2],expK:0.3,speed:1,anim:function(t){var k=(t*0.25)%1,a=Math.min(1,Math.max(0,(k-0.1)/0.4));L.forEach(function(p){p[0].position.lerpVectors(p[1],V(-0.18,0,0),a*0.6);p[0].scale.setScalar(1-a*0.6);p[0].rotation.y=t;});
       R.forEach(function(p){var b=Math.min(1,Math.max(0,(k-0.45)/0.35));p[0].visible=b>0;p[0].scale.setScalar(Math.max(0.01,b));p[0].position.lerpVectors(V(0.18,0,0),p[1],b);p[0].rotation.y=-t;});fl.scale.setScalar(0.8+Math.sin(t*20)*0.15);
       api.status(k<0.45?"Réactifs : CH₄ + 2 O₂":"Produits : CO₂ + 2 H₂O — rien ne se perd, les atomes se réarrangent (Lavoisier)");},
     tags:[{l:"CH₄",o:null,p:V(-0.9,0.17,0)},{l:"2 O₂",o:null,p:V(-0.45,0.35,0)},{l:"CO₂",o:null,p:V(0.45,0.17,0)},{l:"2 H₂O",o:null,p:V(0.85,0.35,0)}],note:"Équilibrer, c'est mettre les bons coefficients pour avoir autant d'atomes de chaque élément des deux côtés."};}},
 {id:"iso",name:"Isomères : butane et méthylpropane",build:function(){var g=new T.Group();
   var bu=mol(api,[["C",-0.38,0,0],["C",-0.13,0.15,0],["C",0.13,0,0],["C",0.38,0.15,0]],[[0,1],[1,2],[2,3]],"Butane C₄H₁₀","Chaîne linéaire de 4 carbones. Température d'ébullition ≈ −0,5 °C.");bu.position.set(-0.55,0,0);g.add(bu);
   var mp=mol(api,[["C",0,0,0],["C",-0.25,-0.14,0],["C",0.25,-0.14,0],["C",0,0.29,0]],[[0,1],[0,2],[0,3]],"Méthylpropane C₄H₁₀","Chaîne ramifiée : même formule brute que le butane mais autre enchaînement. Ébullition ≈ −12 °C.");mp.position.set(0.6,0,0);g.add(mp);
   var t=text("Même formule brute C₄H₁₀, formules développées différentes",0.04,"#111");t.position.set(0,-0.45,0);g.add(t);
   return {group:g,anim:function(tt){bu.rotation.y=tt*0.4;mp.rotation.y=tt*0.4;},tags:[{l:"Butane",o:null,p:V(-0.55,0.32,0)},{l:"Méthylpropane",o:null,p:V(0.6,0.42,0)}],note:"Des isomères ont la même formule brute mais pas la même structure : leurs propriétés physiques diffèrent."};}},
 {id:"bio",name:"Molécules du vivant : glucose, acides aminés, ARN",build:function(){var g=new T.Group(),ring=[];for(var i=0;i<6;i++){var a=i/6*Math.PI*2;ring.push([i===5?"O":"C",Math.cos(a)*0.24,Math.sin(a)*0.24*0.35,Math.sin(a)*0.24]);}
   var at=ring.concat([["O",ring[0][1]+0.2,0.08,ring[0][3]],["O",ring[1][1]+0.08,0.2,ring[1][3]+0.1],["O",ring[2][1]-0.08,-0.2,ring[2][3]+0.1],["O",ring[3][1]-0.2,0.08,ring[3][3]],["C",ring[4][1]-0.05,0.24,ring[4][3]-0.1],["O",ring[4][1]-0.05,0.48,ring[4][3]-0.12]]);
   var bd=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[1,7],[2,8],[3,9],[4,10],[10,11]];var glu=mol(api,at,bd,"Glucose C₆H₁₂O₆","Sucre en cycle (forme la plus courante en solution). Carburant des cellules : la respiration le dégrade en CO₂ et H₂O en libérant de l'énergie.");glu.position.set(-0.75,0,0);g.add(glu);
   var gly=mol(api,[["N",-0.3,0,0],["C",-0.06,0.1,0],["C",0.18,-0.02,0],["O",0.2,-0.26,0],["O",0.4,0.1,0]],[[0,1],[1,2],[2,3,2],[2,4]],"Glycine (acide aminé)","Le plus simple des 20 acides aminés : groupe amine –NH₂ + groupe carboxyle –COOH. Les acides aminés s'enchaînent pour former les protéines.");gly.position.set(0.15,0.05,0);g.add(gly);
   var rna=new T.Group(),seq="AUGGCUUAA",col={A:"#E5484D",U:"#8E5BD6",G:"#30A46C",C:"#F5B800"},nm={A:"Adénine",U:"Uracile",G:"Guanine",C:"Cytosine"};
   var bb=[];for(var k=0;k<seq.length;k++){var y=0.45-k*0.11,x=Math.sin(k*0.7)*0.04;bb.push(V(x,y,0));rna.add(between(V(x,y,0),V(x+0.14,y,0),0.014,M({c:col[seq[k]],r:0.4,cc:0.4}),nm[seq[k]],"ARN : simple brin, sucre ribose, et l'uracile (U) remplace la thymine (T) de l'ADN. Codon "+seq.substr(Math.floor(k/3)*3,3)+"."));}
   rna.add(tube(bb,0.016,80,M({c:"#C9CED6",m:0.2,r:0.3,cc:0.6}),"Squelette ribose-phosphate","Un seul brin, contrairement à l'ADN."));
   [["AUG","début (méthionine)"],["GCU","alanine"],["UAA","stop"]].forEach(function(c,i){var t=text(c[0]+" : "+c[1],0.035,"#111");t.position.set(0.36,0.34-i*0.33,0);rna.add(t);});rna.position.set(0.85,-0.05,0);g.add(rna);
   return {group:g,exp:[glu,gly,rna],expK:0.3,tags:[{l:"Glucose",o:null,p:V(-0.75,0.32,0)},{l:"Glycine",o:null,p:V(0.15,0.3,0)},{l:"ARN messager",o:null,p:V(0.92,0.5,0)}],note:"Le code génétique se lit par codons (3 bases) : chaque codon de l'ARN messager correspond à un acide aminé."};}}];});

/* ================================================================ INFORMATIQUE (niveaux en plus) */
add("info",function(api){var M=api.M;function chip(w,d,lab,info,c){return part(api.RB(w,0.012,d,0.002),M({c:c||"#1E1F24",r:0.45,cc:0.3}),lab,info);}
 return [
 {id:"vn",name:"Architecture de von Neumann (animée)",build:function(){var g=new T.Group(),boardM=M({c:"#ffffff",r:0.55,tx:"pcb",rep:[2,1.4],cc:0.3});
   g.add(part(api.RB(1.8,0.03,1.0,0.01),boardM,"Carte","",{p:V(0,-0.015,0)}));
   function block(x,z,w,d,c,lab,info,txt){var b=part(api.RB(w,0.08,d,0.012),M({c:c,r:0.35,cc:0.6}),lab,info,{p:V(x,0.04,z)});g.add(b);var t=text(txt,0.05,"#fff");t.rotation.x=-Math.PI/2;t.position.set(x,0.082,z);g.add(t);return b;}
   var uc=block(-0.35,-0.2,0.42,0.22,"#2E5BA8","Unité de commande","Elle lit l'instruction en mémoire, la décode et pilote les autres unités (cycle chercher → décoder → exécuter).","UC");
   var ual=block(-0.35,0.12,0.42,0.22,"#C0392B","UAL (unité arithmétique et logique)","Elle fait les calculs (+, −, ×, comparaisons) et les opérations logiques (ET, OU, NON).","UAL");
   var reg=block(-0.35,0.37,0.42,0.12,"#8E44AD","Registres","Petites mémoires ultra-rapides dans le processeur : accumulateur, compteur de programme (adresse de la prochaine instruction)…","Registres");
   var mem=block(0.45,-0.05,0.4,0.6,"#1F7A4D","Mémoire (RAM)","Elle contient À LA FOIS le programme et les données : c'est l'idée clé de von Neumann (1945).","Mémoire");
   var inp=block(-0.65,-0.42,0.22,0.1,"#555","Entrées","Clavier, souris, capteurs…","Entrées");var out=block(0.45,-0.42,0.22,0.1,"#555","Sorties","Écran, imprimante, haut-parleur…","Sorties");
   var cpu=part(api.RB(0.56,0.01,0.86,0.02),M({c:"#C9CDD2",m:0.9,r:0.35,op:0.35}),"Processeur (CPU)","UC + UAL + registres = le processeur.",{p:V(-0.35,0.003,0.08)});g.add(cpu);
   var busC=[["Bus de données","#F5B800",0.0,"Transporte les valeurs (dans les deux sens)."],["Bus d'adresses","#3FA7FF",0.06,"Indique quelle case mémoire lire ou écrire."],["Bus de contrôle","#E5484D",-0.06,"Signaux : lecture, écriture, horloge."]];
   var paths=[];busC.forEach(function(b){var pts=[V(-0.12,0.02,b[2]),V(0.25,0.02,b[2])];g.add(tube(pts,0.008,4,M({c:b[1],r:0.3,m:0.6,em:b[1],ei:0.15}),b[0],b[3]));paths.push([pts,b[1]]);});
   var pk=[];for(var i=0;i<6;i++){var p=part(api.RB(0.03,0.02,0.02,0.004),M({c:busC[i%3][1],em:busC[i%3][1],ei:1}),"Paquet de bits","",{np:1});g.add(p);pk.push(p);}
   var ST=["1. CHERCHER : l'UC envoie l'adresse (compteur de programme) sur le bus d'adresses","2. La mémoire renvoie l'instruction sur le bus de données","3. DÉCODER : l'UC comprend l'instruction","4. EXÉCUTER : l'UAL calcule, le résultat va dans un registre ou en mémoire"];
   return {group:g,speed:1,th:0,ph:0.85,anim:function(t){var ph=Math.floor((t*0.35)%4);pk.forEach(function(p,i){var b=i%3,dir=(ph===1&&b===0)?-1:1,k=((t*0.5+i/6)%1);var pts=paths[b][0];p.position.lerpVectors(dir>0?pts[0]:pts[1],dir>0?pts[1]:pts[0],k);p.position.y=0.04;p.visible=(ph<2)||(ph===3&&b!==1);});
       [uc,ual,reg,mem].forEach(function(o,j){o.material.emissive.set(((ph===2&&j===0)||(ph===3&&j===1)||(ph<2&&j===3))?"#333333":"#000000");});api.status(ST[ph]);},
     tags:[tag("UC",uc),tag("UAL",ual),tag("Registres",reg),tag("Mémoire",mem),{l:"Bus",o:null,p:V(0.06,0.05,0)}],note:"Chaque instruction suit le cycle chercher → décoder → exécuter, rythmé par l'horloge (plusieurs milliards de fois par seconde)."};}},
 {id:"gates",name:"Portes logiques (touche les entrées)",build:function(){var g=new T.Group(),Lm=[];
   function sym(kind){return tex(256,160,function(x,w,h){x.fillStyle="#F4F1E8";x.fillRect(0,0,w,h);x.strokeStyle="#111";x.lineWidth=6;x.beginPath();
     if(kind==="ET"){x.moveTo(70,25);x.lineTo(130,25);x.arc(130,80,55,-Math.PI/2,Math.PI/2);x.lineTo(70,135);x.closePath();}
     else if(kind==="OU"){x.moveTo(60,25);x.quadraticCurveTo(150,25,195,80);x.quadraticCurveTo(150,135,60,135);x.quadraticCurveTo(95,80,60,25);}
     else{x.moveTo(70,25);x.lineTo(175,80);x.lineTo(70,135);x.closePath();x.stroke();x.beginPath();x.arc(186,80,10,0,7);}
     x.stroke();x.fillStyle="#111";x.font="bold 30px sans-serif";x.fillText(kind,kind==="NON"?82:88,92);});}
   function gate(kind,x,nIn){var gg=new T.Group(),inp=[],state=[0,0];var face=new T.Mesh(new T.PlaneGeometry(0.26,0.163),new T.MeshStandardMaterial({map:sym(kind),roughness:0.5}));face.rotation.x=-Math.PI/2;face.position.y=0.061;face.userData.noPick=true;gg.add(face);var body=part(api.RB(0.3,0.06,0.22,0.015),M({c:"#2B2F36",r:0.4,cc:0.4}),"Porte "+kind,
       kind==="ET"?"Sortie à 1 seulement si TOUTES les entrées sont à 1 (S = A·B).":kind==="OU"?"Sortie à 1 si AU MOINS UNE entrée est à 1 (S = A + B).":"Elle inverse : S = 1 si A = 0, et inversement (S = Ā).");gg.add(body);
     var led=part(new T.SphereGeometry(0.035,24,16),M({c:"#552222",r:0.2,cc:1}),"Sortie S","Allumée = 1, éteinte = 0.",{p:V(0.24,0.04,0)});gg.add(led);
     function upd(){var o=kind==="ET"?state[0]&&state[1]:kind==="OU"?state[0]||state[1]:!state[0];led.material.color.set(o?"#FF3B3B":"#552222");led.material.emissive.set(o?"#FF2020":"#000");led.material.emissiveIntensity=o?1.4:0;
       inp.forEach(function(b,i){b.material.color.set(state[i]?"#30A46C":"#8A8F96");b.material.emissive.set(state[i]?"#1E7A44":"#000");b.userData.label="Entrée "+"AB"[i]+" = "+state[i];});
       api.status("Porte "+kind+" : "+(kind==="NON"?"A = "+state[0]:"A = "+state[0]+", B = "+state[1])+" → S = "+(o?1:0));}
     for(var i=0;i<nIn;i++){(function(i){var b=part(cyl(0.035,0.035,0.03,24),M({c:"#8A8F96",r:0.35}),"Entrée","Touche pour passer de 0 à 1.",{p:V(-0.24,0.03,nIn===1?0:(i?-0.06:0.06))});b.userData.onTap=function(){state[i]=state[i]?0:1;upd();};gg.add(b);inp.push(b);})(i);}
     gg.position.x=x;g.add(gg);upd();Lm.push(gg);return gg;}
   gate("ET",-0.55,2);gate("OU",0,2);gate("NON",0.55,1);
   var tt=text("Touche les boutons gris (entrées) pour changer 0 ↔ 1",0.035,"#111");tt.position.set(0,-0.08,0.2);tt.rotation.x=-0.6;g.add(tt);
   return {group:g,th:0,ph:0.55,tags:[{l:"ET",o:null,p:V(-0.55,0.1,0)},{l:"OU",o:null,p:V(0,0.1,0)},{l:"NON",o:null,p:V(0.55,0.1,0)}],note:"Tables de vérité — ET : 1 seulement pour 1·1. OU : 0 seulement pour 0+0. NON : inverse. Avec ces trois portes, on peut construire tout circuit de calcul."};}},
 {id:"net",name:"Réseau : du PC à Internet",build:function(){var g=new T.Group(),desk=M({c:"#C9A27A",r:0.7,tx:"wood",rep:[3,1]});g.add(part(api.RB(2.0,0.03,0.7,0.01),desk,"Table","",{p:V(0,-0.015,0)}));
   function pc(x,z,ip){var p=new T.Group();p.add(part(api.RB(0.22,0.14,0.012,0.006),M({c:"#15171A",r:0.3,cc:0.6}),"Ordinateur "+ip,"Adresse IP locale "+ip+" : elle identifie la machine sur le réseau.",{p:V(0,0.13,0)}));
     p.add(part(new T.PlaneGeometry(0.2,0.12),M({c:"#2E6BD6",em:"#2E6BD6",ei:0.35,r:0.2}),"Écran","",{p:V(0,0.13,0.0065)}));p.add(part(cyl(0.008,0.008,0.06,12),M({c:"#888",m:1,r:0.3}),"Pied","",{p:V(0,0.03,-0.01)}));p.add(part(api.RB(0.2,0.008,0.07,0.003),M({c:"#2B2F36",r:0.5}),"Clavier","",{p:V(0,0.004,0.08)}));p.position.set(x,0,z);g.add(p);return p;}
   var p1=pc(-0.8,0.1,"192.168.1.10"),p2=pc(-0.8,-0.2,"192.168.1.11");
   var sw=part(api.RB(0.3,0.04,0.14,0.006),M({c:"#3A3F48",m:0.6,r:0.35,tx:"brushed"}),"Commutateur (switch)","Il relie les machines du même réseau local et envoie chaque trame uniquement vers le bon port (grâce aux adresses MAC).",{p:V(-0.25,0.02,0)});g.add(sw);
   for(var k=0;k<8;k++)g.add(part(new T.BoxGeometry(0.008,0.006,0.002),M({c:k<3?"#30FF60":"#224422",em:k<3?"#30FF60":"#000",ei:1}),"Voyant de port","",{p:V(-0.37+k*0.032,0.034,0.071),np:1}));
   var rt=new T.Group();rt.add(part(api.RB(0.24,0.05,0.16,0.012),M({c:"#F2F2F0",r:0.35,cc:0.5}),"Routeur (box)","Il relie le réseau local à Internet et choisit le chemin des paquets d'après l'adresse IP de destination.",{p:V(0,0.025,0)}));[-0.08,0.08].forEach(function(x){rt.add(part(cyl(0.006,0.006,0.16,12),M({c:"#222"}),"Antenne Wi-Fi","",{p:V(x,0.13,-0.06)}));});rt.position.set(0.3,0,0);g.add(rt);
   var cloud=new T.Group(),cm=M({c:"#EAF2FB",r:0.6,sh:0.5});[[0,0,0.1],[0.1,0.03,0.08],[-0.1,0.02,0.08],[0.04,0.08,0.08]].forEach(function(s){cloud.add(part(new T.SphereGeometry(s[2],24,16),cm,"Internet","Réseau mondial de réseaux. Les données y circulent en paquets, chacun pouvant suivre un chemin différent (protocole TCP/IP).",{p:V(s[0],s[1],0)}));});cloud.position.set(0.85,0.25,0);g.add(cloud);
   var cab=M({c:"#2D6CDF",r:0.5});function cable(a,b){g.add(tube([a,a.clone().lerp(b,0.5).setY(-0.005),b],0.006,30,cab,"Câble Ethernet (RJ45)","Paires torsadées de cuivre : jusqu'à 1 Gbit/s sur 100 m."));}
   cable(V(-0.8,0.01,0.05),V(-0.33,0.01,0.07));cable(V(-0.8,0.01,-0.25),V(-0.28,0.01,0.07));cable(V(-0.12,0.01,0),V(0.18,0.01,0));g.add(tube([V(0.42,0.04,0),V(0.6,0.2,0),V(0.75,0.25,0)],0.005,30,M({c:"#F5B800"}),"Fibre / ligne vers le fournisseur d'accès",""));
   var path=new T.CatmullRomCurve3([V(-0.8,0.05,0.05),V(-0.33,0.05,0.07),V(-0.12,0.05,0),V(0.3,0.08,0),V(0.6,0.2,0),V(0.85,0.25,0)]),pkt=part(api.RB(0.05,0.03,0.03,0.006),M({c:"#FFD23F",em:"#FFB000",ei:1.2}),"Paquet IP","En-tête (adresses source et destination) + données.",{np:1});g.add(pkt);
   var ST=["Le PC 192.168.1.10 découpe le message en paquets","Le switch envoie la trame vers le port du routeur","Le routeur traduit l'adresse locale (NAT) et envoie vers Internet","Les routeurs d'Internet transmettent jusqu'au serveur"];
   return {group:g,speed:1,th:0.3,ph:1.0,anim:function(t){var k=(t*0.18)%1;pkt.position.copy(path.getPoint(k));api.status(ST[Math.min(3,Math.floor(k*4))]);},
     tags:[tag("PC",p1,V(-0.8,0.25,0.1)),tag("Switch",sw),tag("Routeur",rt,V(0.3,0.12,0)),tag("Internet",cloud,V(0.85,0.4,0))],note:"Réseau local (LAN) : PC + switch. Le routeur fait le lien avec Internet (WAN). Chaque machine a une adresse IP ; le DNS traduit les noms (myfutur.vercel.app) en adresses IP."};}},
 {id:"disk",name:"Disque dur et SSD en coupe",build:function(){var g=new T.Group(),ex=[],alu=M({c:"#AEB4BB",m:1,r:0.32,tx:"brushed",rep:[2,2]});
   var hd=new T.Group();hd.add(part(api.RB(0.6,0.06,0.42,0.02),alu,"Boîtier du disque dur","Bloc d'aluminium fermé hermétiquement : la moindre poussière peut abîmer les plateaux.",{p:V(0,0,0)}));
   var plat=new T.Group();for(var i=0;i<2;i++)plat.add(part(cyl(0.18,0.18,0.006,96),M({c:"#E9EDF2",m:1,r:0.05}),"Plateau magnétique","Disque de verre ou d'aluminium couvert d'une couche magnétique : les bits sont de minuscules zones aimantées. Il tourne à 7 200 tours/min.",{p:V(0,0.04+i*0.018,0)}));
   plat.add(part(cyl(0.03,0.03,0.05,32),alu,"Axe moteur","",{p:V(0,0.05,0)}));plat.position.set(-0.08,0,0);hd.add(plat);
   var arm=new T.Group();arm.add(part(api.RB(0.25,0.006,0.03,0.003),M({c:"#C9CDD2",m:1,r:0.25}),"Bras de lecture","Il déplace la tête au-dessus de la bonne piste en quelques millisecondes.",{p:V(-0.12,0,0)}));arm.add(part(new T.BoxGeometry(0.012,0.006,0.012),M({c:"#333"}),"Tête de lecture/écriture","Elle vole à quelques nanomètres au-dessus du plateau, sans le toucher.",{p:V(-0.245,-0.004,0)}));
   arm.add(part(cyl(0.035,0.035,0.03,24),M({c:"#333",m:0.6,r:0.4}),"Actionneur","Bobine dans un aimant (voice coil) qui fait pivoter le bras.",{}));arm.position.set(0.2,0.062,0.12);hd.add(arm);hd.position.set(-0.45,0,0);g.add(hd);ex.push(hd);
   var sd=new T.Group();sd.add(part(api.RB(0.3,0.008,0.08,0.003),M({c:"#ffffff",tx:"pcb",rep:[1,0.4],r:0.5}),"Carte du SSD M.2","Format 22 × 80 mm. Aucune pièce mobile : accès 100 fois plus rapide qu'un disque dur.",{}));
   sd.add(chip(0.05,0.05,"Contrôleur","Petit processeur qui répartit les écritures (usure égale des cellules) et corrige les erreurs.","#2B2F36").translateX(-0.09).translateY(0.01));
   sd.add(chip(0.04,0.04,"Cache DRAM","Mémoire rapide qui garde la table des emplacements.","#1E2A44").translateX(-0.03).translateY(0.01));
   [0.04,0.1].forEach(function(x){sd.add(chip(0.05,0.06,"Puce de mémoire flash NAND","Les bits sont stockés sous forme de charges électriques piégées dans des transistors : la donnée reste sans courant.").translateX(x).translateY(0.01));});
   sd.add(part(new T.BoxGeometry(0.02,0.004,0.06),M({c:"#D4AF37",m:1,r:0.2}),"Connecteur M.2","",{p:V(-0.16,0,0)}));sd.scale.setScalar(1.4);sd.position.set(0.45,0.02,0);g.add(sd);ex.push(sd);
   return {group:g,exp:ex,expK:0.4,speed:1,th:0.2,ph:0.8,anim:function(t){plat.rotation.y=t*6;arm.rotation.y=Math.sin(t*1.3)*0.25;},tags:[tag("Disque dur (HDD)",hd,V(-0.45,0.12,0)),tag("SSD",sd,V(0.45,0.06,0)),tag("Tête de lecture",arm,V(-0.27,0.08,0.12))],
     note:"HDD : grande capacité, peu cher, mais lent (≈ 150 Mo/s) et fragile aux chocs. SSD : jusqu'à 7 000 Mo/s, silencieux, résistant."};}},
 {id:"mobo",name:"Carte mère détaillée",build:function(){var g=new T.Group(),bd=part(api.RB(0.9,0.012,0.92,0.006),M({c:"#ffffff",tx:"pcb",rep:[2,2],r:0.5,cc:0.4}),"Carte mère (format ATX)","Circuit imprimé à plusieurs couches de cuivre qui relie tous les composants.",{});g.add(bd);
   var hs=M({c:"#3A3F48",m:0.8,r:0.35,tx:"brushed"});function at(o,x,z,y){o.position.set(x,y||0.012,z);g.add(o);return o;}
   var sock=at(part(api.RB(0.2,0.02,0.2,0.006),M({c:"#C9CDD2",m:0.9,r:0.3}),"Socket du processeur","Support à contacts où l'on pose le processeur, maintenu par un levier.",{}),-0.05,-0.12,0.016);
   var ram=new T.Group();for(var i=0;i<4;i++){ram.add(part(new T.BoxGeometry(0.012,0.02,0.4),M({c:i%2?"#1E1F24":"#444",r:0.4}),"Emplacement de mémoire (DIMM)","On y insère les barrettes de RAM, de préférence par paires (double canal).",{p:V(i*0.03,0.01,0)}));}at(ram,0.18,-0.12);
   var vrm=at(part(api.RB(0.36,0.05,0.05,0.008),hs,"Dissipateur des VRM","Les VRM abaissent le 12 V à ≈ 1 V pour le processeur ; ils chauffent.",{}),-0.05,-0.33,0.035);
   var chs=at(part(api.RB(0.16,0.03,0.16,0.01),hs,"Chipset (sous son radiateur)","Il gère les ports USB, SATA et une partie des lignes PCIe.",{}),0.15,0.25,0.025);
   var pcie=new T.Group();[0,1].forEach(function(k){pcie.add(part(new T.BoxGeometry(0.5,0.02,0.012),M({c:"#1E1F24",r:0.4}),k?"Port PCIe x4":"Port PCIe x16","Emplacement pour carte graphique (x16) ou cartes d'extension.",{p:V(0,0.01,k*0.12)}));});at(pcie,-0.1,0.12);
   var m2=at(part(api.RB(0.25,0.006,0.05,0.002),M({c:"#203A6B",r:0.4}),"Emplacement M.2","Pour SSD NVMe ultra-rapide, relié directement en PCIe.",{}),-0.12,0.32,0.016);
   var sata=new T.Group();for(var s=0;s<4;s++)sata.add(part(new T.BoxGeometry(0.03,0.02,0.015),M({c:"#2D6CDF",r:0.4}),"Ports SATA","Pour disques durs et SSD 2,5 pouces.",{p:V(0,0.01,s*0.022)}));at(sata,0.42,0.12);
   var atx=at(part(new T.BoxGeometry(0.03,0.03,0.12),M({c:"#EDEDED",r:0.5}),"Connecteur d'alimentation 24 broches","Il reçoit le 12 V, 5 V et 3,3 V de l'alimentation.",{}),0.42,-0.15,0.027);
   var io=at(part(api.RB(0.06,0.08,0.4,0.006),hs,"Ports arrière (I/O)","USB, réseau RJ45, audio, vidéo…",{}),-0.42,-0.15,0.05);
   var bat=at(part(cyl(0.022,0.022,0.006,32),M({c:"#D9DDE2",m:1,r:0.2}),"Pile CR2032","Elle garde l'heure et les réglages du BIOS quand le PC est débranché.",{}),0.28,0.38,0.016);
   for(var c=0;c<12;c++)at(part(cyl(0.008,0.008,0.022,16),M({c:"#202A3A",m:0.6,r:0.3}),"Condensateur","Il lisse la tension d'alimentation.",{}),-0.27+c*0.03,-0.26,0.023);
   for(var sc=0;sc<6;sc++){var px=[-0.42,0.42,-0.42,0.42,0,0][sc],pz=[-0.43,-0.43,0.43,0.43,-0.43,0.43][sc];at(part(cyl(0.008,0.008,0.004,6),M({c:"#C9CDD2",m:1,r:0.25}),"Vis de fixation","",{}),px,pz,0.014);}
   return {group:g,exp:[ram,vrm,chs,pcie,m2,sata,atx,io,sock],expK:0.5,th:0.4,ph:0.75,tags:[tag("Socket CPU",sock),tag("RAM",ram,V(0.22,0.03,-0.12)),tag("PCIe x16",pcie,V(-0.1,0.03,0.12)),tag("Chipset",chs),tag("M.2",m2),tag("SATA",sata),tag("Pile BIOS",bat)],note:"Tout passe par la carte mère : alimentation, données entre processeur, mémoire, stockage et cartes d'extension."};}}];});

/* ================================================================ ARCHITECTURE (niveaux en plus) */
add("archi",function(api){var M=api.M,wood=function(r){return M({c:"#9A6B3F",r:0.7,tx:"wood",rep:r||[1,0.25]});},conc=function(op){return M({c:"#BDB8AE",r:0.88,tx:"concrete",rep:[2,2],tint:"#E4E0D8",op:op});},steel=M({c:"#6E6660",m:0.9,r:0.45,tx:"brushed",rep:[6,1]});
 function bar(a,b,r,lab,info){return between(a,b,r||0.008,steel,lab||"Barre HA (haute adhérence)",info||"Acier à nervures : il adhère au béton et reprend la traction.");}
 function soil(w,d,h){var g=new T.Group(),lay=[["Terre végétale","#5B3A22",0.15,"À enlever avant de construire : elle se tasse et pourrit."],["Argile","#9C6B3F",0.5,"Sol qui gonfle avec l'eau et se rétracte en séchant."],["Sable et graviers","#C9B27A",0.6,"Bon sol porteur quand il est compact."],["Roche (bon sol)","#7E7A72",0.6,"Le meilleur appui pour les fondations."]],y=0;
   lay.forEach(function(l){var m=part(api.RB(w,l[2],d,0.01),M({c:l[1],r:0.95,tx:"concrete",rep:[2,1],tint:l[1],op:0.42}),l[0],l[3],{p:V(0,y-l[2]/2,0)});m.material.depthWrite=false;m.userData.noShadow=true;g.add(m);y-=l[2];});return g;}
 return [
 {id:"roof",name:"Charpente traditionnelle",build:function(){var g=new T.Group(),W=4,D=3,rh=1.3,ex=[];
   [-1,1].forEach(function(s){g.add(part(api.RB(W+0.2,0.6,0.2,0.01),M({c:"#E9E2D3",r:0.92,tx:"concrete",rep:[3,1],tint:"#F4EFE4"}),"Haut de mur + chaînage","",{p:V(0,-0.3,s*D/2)}));g.add(part(new T.BoxGeometry(W+0.3,0.08,0.1),wood(),"Sablière","Pièce posée sur le mur qui reçoit le pied des chevrons.",{p:V(0,0.04,s*D/2)}));});
   for(var i=0;i<3;i++){var x=-W/2+0.3+i*(W-0.6)/2,f=new T.Group();f.add(between(V(0,0.08,-D/2),V(0,0.08+rh,0),0.05,wood(),"Arbalétrier","Pièce inclinée de la ferme : elle porte les pannes."));f.add(between(V(0,0.08,D/2),V(0,0.08+rh,0),0.05,wood(),"Arbalétrier",""));
     f.add(between(V(0,0.08,-D/2),V(0,0.08,D/2),0.05,wood(),"Entrait","Tirant horizontal : il empêche les arbalétriers d'écarter les murs."));f.add(between(V(0,0.08,0),V(0,0.08+rh,0),0.045,wood(),"Poinçon","Pièce verticale centrale qui relie le faîte à l'entrait."));
     f.add(between(V(0,0.4,0),V(0,0.08+rh*0.55,-D/4),0.035,wood(),"Contrefiche","Elle soulage l'arbalétrier à mi-portée."));f.add(between(V(0,0.4,0),V(0,0.08+rh*0.55,D/4),0.035,wood(),"Contrefiche",""));f.position.x=x;f.userData.expDir=[0,0,0];g.add(f);}
   var pannes=new T.Group();g.add(pannes);g.add(part(new T.BoxGeometry(W+0.4,0.12,0.1),wood([1,0.2]),"Faîtage (panne faîtière)","Poutre du sommet du toit.",{p:V(0,0.08+rh+0.06,0)}));
   [0.35,0.7].forEach(function(k){[-1,1].forEach(function(s){pannes.add(part(new T.BoxGeometry(W+0.4,0.1,0.08),wood([1,0.2]),"Panne","Poutre horizontale portée par les fermes ; elle porte les chevrons.",{p:V(0,0.08+rh*k+0.06,s*D/2*(1-k))}));});});
   var slope=Math.atan2(rh,D/2),sl=Math.hypot(rh,D/2),chev=new T.Group(),lit=new T.Group();
   for(var c=0;c<11;c++){var xx=-W/2+c*W/10;[-1,1].forEach(function(s){chev.add(part(new T.BoxGeometry(0.05,0.07,sl+0.3),wood([1,0.2]),"Chevron","Pièce dans le sens de la pente, tous les 50 cm environ : il porte les liteaux.",{p:V(xx,0.08+rh/2+0.13,s*(D/4+0.05)),r:[s*slope,0,0]}));});}
   for(var l=0;l<8;l++){var k2=(l+0.5)/8;[-1,1].forEach(function(s){lit.add(part(new T.BoxGeometry(W+0.3,0.025,0.04),wood([1,0.1]),"Liteau","Fine latte sur laquelle on accroche les tuiles.",{p:V(0,0.08+rh*(1-k2)+0.2,s*(D/2*k2+0.03))}));});}
   g.add(chev);g.add(lit);chev.userData.expDir=[0,1,0];lit.userData.expDir=[0,2,0];pannes.userData.expDir=[0,0.5,0];ex.push(pannes,chev,lit);
   return {group:g,exp:ex,expK:0.6,th:0.7,ph:1.2,tags:[{l:"Ferme",o:null,p:V(-W/2+0.3,0.6,0)},{l:"Faîtage",o:null,p:V(0,rh+0.2,0)},tag("Pannes",pannes,V(1.6,0.6,0.9)),{l:"Chevrons",o:null,p:V(1.8,0.95,0.6)},{l:"Sablière",o:null,p:V(1.8,0.05,D/2)}],note:"Le poids de la couverture descend : tuiles → liteaux → chevrons → pannes → fermes → murs → fondations."};}},
 {id:"stair",name:"Escalier droit en béton",build:function(){var g=new T.Group(),n=16,hh=0.17,gg=0.28,w=1.0;
   for(var i=0;i<n;i++){g.add(part(api.RB(w,hh,gg+0.02,0.006),conc(),"Marche","Hauteur h = 17 cm, giron g = 28 cm. Formule de Blondel : 2h + g = 62 cm (entre 60 et 64 cm = escalier confortable).",{p:V(0,hh/2+i*hh,-i*gg)}));}
   var L=Math.hypot(n*hh,n*gg),ang=Math.atan2(n*hh,n*gg);g.add(part(api.RB(w,0.15,L,0.01),conc(),"Paillasse","Dalle inclinée en béton armé qui porte les marches.",{p:V(0,n*hh/2-0.12,-n*gg/2+0.1),r:[ang,0,0]}));
   var rail=new T.Group(),inox=M({c:"#C9CDD2",m:1,r:0.2,tx:"brushed"});for(var p=0;p<n;p+=3)rail.add(part(cyl(0.012,0.012,0.9,12),inox,"Poteau de garde-corps","",{p:V(w/2-0.05,hh*(p+1)+0.45,-p*gg)}));
   rail.add(between(V(w/2-0.05,hh+0.9,0),V(w/2-0.05,hh*(n-1)+0.9,-(n-1)*gg),0.02,inox,"Main courante","Hauteur ≈ 90 cm au-dessus du nez de marche."));g.add(rail);
   g.add(part(api.RB(w+0.2,0.16,1.2,0.01),conc(),"Palier","Plateforme de repos (au moins tous les 18 à 20 marches).",{p:V(0,n*hh+0.08-0.16,-n*gg-0.5)}));
   return {group:g,th:1.2,ph:1.15,tags:[{l:"Marche (h = 17, g = 28)",o:null,p:V(-0.3,hh*3,-gg*2)},tag("Main courante",rail,V(0.45,1.8,-2)),{l:"Palier",o:null,p:V(0,n*hh+0.05,-n*gg-0.5)}],note:"Hauteur totale 2,72 m = 16 × 17 cm. Échappée (hauteur libre au-dessus des marches) : au moins 2 m."};}},
 {id:"rebar",name:"Ferraillage : poteau et semelle",build:function(){var g=new T.Group(),ex=[],a=0.6,hs=0.3,hp=1.4,c=0.05;
   var sem=part(api.RB(a*2,hs,a*2,0.01),conc(0.3),"Semelle isolée (béton)","Elle élargit l'appui du poteau pour que le sol supporte la charge.",{p:V(0,hs/2,0),dir:[0,-0.5,0]});g.add(sem);ex.push(sem);
   var col=part(api.RB(0.25,hp,0.25,0.01),conc(0.3),"Poteau 25 × 25 (béton)","",{p:V(0,hs+hp/2,0),dir:[0,0.8,0]});g.add(col);ex.push(col);
   var mesh=new T.Group();for(var i=0;i<8;i++){var t=-a+c+i*(2*a-2*c)/7;mesh.add(bar(V(-a+c,c,t),V(a-c,c,t),0.007,"Nappe inférieure de la semelle (HA12 tous les 15 cm)","En bas de la semelle, le béton est tendu : un quadrillage d'acier reprend la traction."));mesh.add(bar(V(t,c+0.015,-a+c),V(t,c+0.015,a-c),0.007,"Nappe inférieure de la semelle",""));}g.add(mesh);
   var st=new T.Group();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(p){var x=p[0]*0.09,z=p[1]*0.09;st.add(bar(V(x,c+0.03,z),V(x,hs+hp+0.4,z),0.008,"Barre longitudinale HA14","4 barres aux angles : elles reprennent la compression et la flexion. Elles dépassent en haut pour la liaison avec l'étage (attentes)."));st.add(bar(V(x,c+0.03,z),V(x+p[0]*0.2,c+0.03,z+p[1]*0.2),0.008,"Retour d'ancrage","Le crochet en pied ancre la barre dans la semelle."));});
   for(var k=0;k<12;k++){var y=hs+0.08+k*0.12;st.add(tube([V(-0.1,y,-0.1),V(0.1,y,-0.1),V(0.1,y,0.1),V(-0.1,y,0.1)],0.004,40,steel,"Cadre HA6 (tous les 12 cm)","Il tient les barres longitudinales et empêche le flambement ; il reprend l'effort tranchant.",true));}
   g.add(st);
   return {group:g,exp:ex,expK:1,th:0.7,ph:1.15,tags:[tag("Semelle",sem,V(0.55,hs,0.55)),tag("Nappe d'acier",mesh,V(-0.3,0.06,0.5)),tag("Cadres",st,V(0.11,1,0.11)),{l:"Attentes",o:null,p:V(0.09,hs+hp+0.35,0.09)}],note:"Enrobage : au moins 3 à 5 cm de béton autour des aciers, pour les protéger de la rouille et du feu."};}},
 {id:"found",name:"Types de fondations",build:function(){var g=new T.Group(),ex=[];var s=soil(3.6,1.2,1.85);s.position.y=0;g.add(s);
   function cut(t,x,lab){var tt=text(t,0.1,"#111","rgba(255,255,255,.85)");tt.position.set(x,0.35,0.62);g.add(tt);}
   var si=new T.Group();si.add(part(api.RB(0.6,0.3,0.6,0.01),conc(),"Semelle isolée","Sous chaque poteau. Pour un bon sol peu profond et des charges ponctuelles.",{p:V(0,-0.75,0)}));si.add(part(api.RB(0.25,0.9,0.25,0.01),conc(),"Poteau","",{p:V(0,-0.2,0)}));si.position.x=-1.3;g.add(si);cut("Semelle isolée",-1.3);
   var sf=new T.Group();sf.add(part(api.RB(0.9,0.3,0.5,0.01),conc(),"Semelle filante","Bande continue sous les murs porteurs : la plus courante pour une maison.",{p:V(0,-0.75,0)}));sf.add(part(api.RB(0.9,0.9,0.2,0.01),M({c:"#E9E2D3",r:0.92,tx:"concrete",rep:[2,2],tint:"#F4EFE4"}),"Mur","",{p:V(0,-0.2,0)}));sf.position.x=-0.4;g.add(sf);cut("Semelle filante",-0.4);
   var rd=part(api.RB(0.8,0.25,1.1,0.01),conc(),"Radier","Dalle épaisse sous tout le bâtiment : répartit la charge quand le sol est mauvais.",{p:V(0.5,-0.2,0)});g.add(rd);cut("Radier",0.5);
   var pi=new T.Group();pi.add(part(api.RB(0.7,0.3,0.6,0.01),conc(),"Longrine / chevêtre","Poutre qui relie les têtes de pieux.",{p:V(0,-0.2,0)}));[-0.2,0.2].forEach(function(x){pi.add(part(cyl(0.09,0.09,1.6,24),conc(),"Pieu","Il va chercher le bon sol en profondeur, quand le sol de surface est trop faible (pieux forés jusqu'à plusieurs dizaines de mètres).",{p:V(x,-1.15,0)}));});pi.position.x=1.35;g.add(pi);cut("Pieux",1.35);
   ex.push(si,sf,rd,pi);return {group:g,exp:ex,expK:0.3,th:0,ph:1.45,tags:[{l:"Terre végétale",o:null,p:V(-1.7,-0.07,0.6)},{l:"Argile",o:null,p:V(-1.7,-0.4,0.6)},{l:"Sable et graviers",o:null,p:V(-1.7,-0.95,0.6)},{l:"Roche",o:null,p:V(-1.7,-1.5,0.6)}],
     note:"Le choix dépend du sol (étude géotechnique) et des charges. Fondation hors gel : au moins 50 à 80 cm sous le terrain selon la région."};}},
 {id:"wall",name:"Mur isolé en coupe",build:function(){var g=new T.Group(),ex=[],H2=1.2,W=0.9;
   function layer(x,t,m,lab,info,dir){var p=part(api.RB(t,H2,W,Math.min(0.004,t/3)),m,lab,info,{p:V(x,0,0),dir:dir});g.add(p);ex.push(p);return p;}
   var e1=layer(-0.17,0.015,M({c:"#E8DFCF",r:0.95,tx:"concrete",rep:[2,2],tint:"#F1E9DB"}),"Enduit extérieur (1,5 cm)","Il protège le mur de la pluie tout en le laissant respirer.",[-1.2,0,0]);
   var blk=new T.Group();for(var r=0;r<6;r++)for(var c=0;c<2;c++){var off=r%2?0.25:0;var bb=part(api.RB(0.2,0.19,0.49,0.005),M({c:"#BDB8AE",r:0.9,tx:"concrete",rep:[1,1],tint:"#D8D4CC"}),"Parpaing creux (20 cm)","Bloc de béton à alvéoles : il porte les charges.",{p:V(-0.06,-H2/2+0.1+r*0.2,-W/2+0.25+c*0.5-off)});if(Math.abs(bb.position.z)+0.245<=W/2+0.01)blk.add(bb);}
   blk.userData={label:"Parpaings",info:""};blk.userData.expDir=[-0.6,0,0];g.add(blk);ex.push(blk);
   var iso=layer(0.1,0.1,M({c:"#F2C94C",r:1,sh:1,shc:"#FFE6A0",tx:"frosted",rep:[3,3]}),"Isolant laine de verre (10 cm)","Il emprisonne de l'air immobile : il freine les échanges de chaleur. Résistance thermique R ≈ 3 m²·K/W.",[0.4,0,0]);
   var pv=layer(0.153,0.002,M({c:"#7FB2E5",r:0.3,op:0.7}),"Pare-vapeur","Film qui empêche l'humidité intérieure de mouiller l'isolant.",[0.8,0,0]);
   var pl=layer(0.17,0.013,M({c:"#F4F4F2",r:0.9}),"Plaque de plâtre (BA13)","Parement intérieur, prêt à peindre.",[1.2,0,0]);
   var hot=arrow(api.M,V(0.5,0.3,0),V(0.25,0.3,0),"#E5484D","Flux de chaleur","La chaleur passe toujours du chaud (intérieur) vers le froid (extérieur). L'isolant la freine.",0.01);g.add(hot);
   var t1=text("Intérieur 20 °C",0.06,"#C0392B");t1.position.set(0.45,0.5,0.3);g.add(t1);var t2=text("Extérieur 5 °C",0.06,"#2D6CDF");t2.position.set(-0.45,0.5,0.3);g.add(t2);
   return {group:g,exp:ex,expK:0.4,th:0.35,ph:1.25,tags:[tag("Enduit",e1),tag("Parpaings",blk,V(-0.06,0,W/2)),tag("Isolant",iso),tag("Plâtre",pl)],note:"Isolation par l'intérieur. Plus la résistance thermique R est grande, mieux le mur isole (R = épaisseur / conductivité)."};}},
 {id:"plan",name:"Plan d'une maison (coupe horizontale à 1 m)",build:function(){var g=new T.Group(),H2=1.0,t=0.2,wm=M({c:"#F4EFE4",r:0.9,tx:"concrete",rep:[3,1],tint:"#FAF6EE"}),fl=M({c:"#D7C3A3",r:0.7,tx:"wood",rep:[6,6],tint:"#E8D3B0"});
   g.add(part(api.RB(10,0.1,8,0.01),fl,"Dalle et revêtement de sol","",{p:V(0,-0.05,0)}));
   function wall(x1,z1,x2,z2,lab){var len=Math.hypot(x2-x1,z2-z1),m=part(api.RB(len+t,H2,t,0.01),wm,lab||"Mur","Coupe à 1 m de haut : on voit l'épaisseur des murs et les ouvertures.",{p:V((x1+x2)/2,H2/2,(z1+z2)/2),r:[0,-Math.atan2(z2-z1,x2-x1),0]});g.add(m);}
   wall(-5,-4,5,-4,"Mur extérieur (20 cm)");wall(-5,4,-1.2,4,"Mur extérieur");wall(0,4,5,4,"Mur extérieur");wall(-5,-4,-5,4,"Mur extérieur");wall(5,-4,5,4,"Mur extérieur");
   wall(0.5,-4,0.5,-0.6,"Cloison (10 cm)");wall(0.5,0.4,0.5,4,"Cloison");wall(0.5,0,1.8,0,"Cloison");wall(2.8,0,5,0,"Cloison");wall(-5,0.5,-2.5,0.5,"Cloison");wall(-1.5,0.5,0.5,0.5,"Cloison");
   [["Séjour 28 m²",-2.3,-1.8],["Cuisine",-2.6,2.3],["Chambre 1",2.8,-2],["Chambre 2",2.8,2],["SdB",-0.3,2.3]].forEach(function(r){var tt=text(r[0],0.35,"#3A2E22");tt.rotation.x=-Math.PI/2;tt.position.set(r[1],0.01,r[2]);g.add(tt);});
   var door=part(api.RB(1.0,2.0,0.05,0.01),M({c:"#7A4E2A",r:0.6,tx:"wood",rep:[1,2]}),"Porte d'entrée (90 cm)","Ouverture dans le mur : on dessine le battant d'ouverture sur le plan.",{p:V(-0.6,1.0,4.3),r:[0,0.9,0]});g.add(door);
   var sofa=part(api.RB(2,0.45,0.8,0.12),M({c:"#5B6B7F",r:0.9,sh:1,shc:"#8FA2B8"}),"Canapé","Le mobilier aide à vérifier que les pièces sont assez grandes.",{p:V(-2.5,0.22,-3.2)});g.add(sofa);
   var bed=part(api.RB(1.6,0.5,2,0.06),M({c:"#EDE8E0",r:0.9,sh:0.8}),"Lit 160 × 200","",{p:V(3.4,0.25,-2.4)});g.add(bed);
   return {group:g,th:0.4,ph:0.7,tags:[{l:"Séjour",o:null,p:V(-2.3,0.4,-1.8)},{l:"Chambre 1",o:null,p:V(2.8,0.4,-2)},{l:"Porte d'entrée",o:null,p:V(-0.6,1.2,4.2)}],note:"Un plan est une coupe horizontale vue de dessus, à environ 1 m du sol. Échelle courante : 1/50 (1 cm sur le papier = 50 cm en vrai)."};}},
 {id:"truss",name:"Pont en treillis : descente de charges",build:function(){var g=new T.Group(),L=6,h=1,n=6,W=1.2,red=M({c:"#D9534F",m:0.6,r:0.4}),blue=M({c:"#3B78C2",m:0.6,r:0.4}),grey=M({c:"#8A8F96",m:0.7,r:0.4,tx:"brushed"});
   [-1,1].forEach(function(s){var z=s*W/2;for(var i=0;i<n;i++){var x0=-L/2+i*L/n,x1=x0+L/n;g.add(between(V(x0,0,z),V(x1,0,z),0.04,red,"Membrure inférieure (tendue)","En bas, les barres sont étirées : traction (en rouge)."));
       if(i>0)g.add(between(V(x0,h,z),V(Math.min(x1,L/2-L/n),h,z),0.045,blue,"Membrure supérieure (comprimée)","En haut, les barres sont écrasées : compression (en bleu)."));
       var up=i%2===0;g.add(between(V(up?x0:x1,0,z),V(up?x1:x0,h,z).setX(Math.max(-L/2+L/n,Math.min(L/2-L/n,up?x1:x0))),0.03,up?blue:red,up?"Diagonale comprimée":"Diagonale tendue","Les diagonales transmettent les charges vers les appuis, en alternant traction et compression (treillis Warren)."));}
     });
   for(var i=0;i<=n;i++){var x=-L/2+i*L/n;g.add(between(V(x,0,-W/2),V(x,0,W/2),0.03,grey,"Entretoise","Elle relie les deux poutres et porte le tablier."));}
   g.add(part(api.RB(L,0.06,W,0.01),M({c:"#555",r:0.9,tx:"concrete",rep:[6,1]}),"Tablier (chaussée)","Surface de roulement.",{p:V(0,0.06,0)}));
   [-1,1].forEach(function(s){g.add(part(api.RB(0.6,1.2,W+0.4,0.02),M({c:"#BDB8AE",r:0.9,tx:"concrete",rep:[1,2],tint:"#DCD8D0"}),"Culée (appui)","Massif en béton qui reçoit les réactions d'appui et les transmet au sol.",{p:V(s*(L/2+0.2),-0.6,0)}));});
   var truck=new T.Group();truck.add(part(api.RB(0.9,0.35,0.5,0.05),M({c:"#E8A33A",r:0.4,cc:0.6}),"Camion (charge mobile)","Son poids descend : tablier → entretoises → nœuds du treillis → barres → appuis → sol.",{p:V(0,0.3,0)}));truck.add(part(api.RB(0.3,0.3,0.48,0.05),M({c:"#C0392B",r:0.4,cc:0.6}),"Cabine","",{p:V(0.55,0.28,0)}));
   [-0.3,0.3,0.6].forEach(function(x){[-0.2,0.2].forEach(function(z){truck.add(part(cyl(0.08,0.08,0.06,24),M({c:"#1D1D1D",r:0.8}),"Roue","",{p:V(x,0.13,z),r:[Math.PI/2,0,0]}));});});g.add(truck);
   var RA=arrow(M,V(-L/2,-1.0,0.9),V(-L/2,-0.2,0.9),"#30A46C","Réaction d'appui A","",0.025),RB2=arrow(M,V(L/2,-1.0,0.9),V(L/2,-0.2,0.9),"#30A46C","Réaction d'appui B","",0.025);g.add(RA);g.add(RB2);
   return {group:g,speed:1,th:0.5,ph:1.25,anim:function(t){var k=(Math.sin(t*0.3)+1)/2,x=-L/2+0.6+k*(L-1.2);truck.position.x=x;var b=(x+L/2)/L;RA.scale.setScalar(0.4+(1-b)*0.8);RB2.scale.setScalar(0.4+b*0.8);api.status("Réactions d'appui : A ≈ "+Math.round((1-b)*100)+" % · B ≈ "+Math.round(b*100)+" % de la charge du camion");},
     tags:[{l:"Compression",o:null,p:V(0,h,W/2)},{l:"Traction",o:null,p:V(-1,0,W/2)},tag("Camion",truck,V(0,0.7,0)),{l:"Culée",o:null,p:V(L/2+0.2,-0.2,0.8)}],note:"Le treillis transforme la flexion en efforts simples de traction et de compression dans des barres : très léger pour sa résistance."};}}];});

/* ================================================================ ORGANES EN COUPE (anatomie fine) */
/* plaque : contour 2D extrudé vers l'arrière, face coupée à z = z0 */
function slab(pts,depth,z0,mat,label,info,bev){var s=new T.Shape();pts.forEach(function(p,i){if(i)s.lineTo(p[0],p[1]);else s.moveTo(p[0],p[1]);});var bt=bev||0;
  var geo=new T.ExtrudeGeometry(s,{depth:depth,bevelEnabled:!!bev,bevelThickness:bt,bevelSize:bt*0.6,bevelSegments:4,curveSegments:24});geo.translate(0,0,z0-depth-bt);return part(geo,mat,label,info);}
function bean(cx,cy,rx,ry,notch,n){var p=[];n=n||64;for(var i=0;i<n;i++){var a=i/n*Math.PI*2,r=1-notch*Math.pow(Math.max(0,-Math.cos(a)),6);p.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry]);}return p;}
function ell(cx,cy,rx,ry,n){var p=[];n=n||40;for(var i=0;i<n;i++){var a=i/n*Math.PI*2;p.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]);}return p;}
B.tissus=function(api){A=api;var M=api.M;return levels(api,[
 {id:"rein",name:"Rein en coupe",build:function(){var g=new T.Group(),ex=[];
   var caps=slab(bean(0,0,0.42,0.6,0.42),0.22,0,M({c:"#8E3B33",r:0.45,cc:0.5,sh:0.4,shc:"#d98a80"}),"Capsule rénale","Fine enveloppe fibreuse qui protège le rein.",0.08);g.add(caps);
   var cor=slab(bean(0,0,0.4,0.58,0.42),0.02,0.002,M({c:"#B4524A",r:0.6,tx:"skin",rep:[2,2],tint:"#C25C52"}),"Cortex rénal","Zone externe : elle contient les glomérules, où le sang est filtré.");g.add(cor);
   var pyr=new T.Group();for(var i=0;i<7;i++){var a=Math.PI*(0.62+i*0.125),cx=Math.cos(a)*-0.26,cy=Math.sin(a)*0.42-0.0,ix=Math.cos(a)*-0.08,iy=Math.sin(a)*0.13;
     var nx=-(cy-iy),ny=(cx-ix),nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;pyr.add(slab([[cx+nx*0.075,cy+ny*0.075],[cx-nx*0.075,cy-ny*0.075],[ix,iy]],0.02,0.004,M({c:"#7A2A27",r:0.55,tx:"frosted",rep:[1,3],tint:"#8B302B"}),"Pyramide de Malpighi (médulla)","Zone striée : les tubes collecteurs y concentrent l'urine. Sa pointe (papille) déverse l'urine dans un calice."));}
   g.add(pyr);
   var pel=slab(bean(-0.13,0,0.15,0.3,0.1),0.03,0.006,M({c:"#E7D3B0",r:0.5,cc:0.3}),"Bassinet (pelvis rénal)","Entonnoir qui collecte l'urine des calices et la conduit vers l'uretère.");g.add(pel);
   var ur=tube([V(-0.2,-0.12,-0.05),V(-0.42,-0.3,-0.05),V(-0.45,-0.7,-0.05),V(-0.4,-1.0,-0.05)],0.035,40,M({c:"#E7D3B0",r:0.5,cc:0.3}),"Uretère","Tube de 25 à 30 cm qui conduit l'urine jusqu'à la vessie.");g.add(ur);
   var art=tube([V(-0.18,0.1,-0.09),V(-0.45,0.12,-0.09),V(-0.8,0.15,-0.09)],0.045,30,M({c:"#C62828",r:0.35,cc:0.6}),"Artère rénale","Elle apporte le sang à filtrer : environ 1,2 litre par minute pour les deux reins.");g.add(art);
   var vei=tube([V(-0.18,0.0,-0.14),V(-0.45,0.0,-0.14),V(-0.8,-0.02,-0.14)],0.055,30,M({c:"#2F4FA2",r:0.35,cc:0.6}),"Veine rénale","Elle ramène le sang épuré vers la veine cave.");g.add(vei);
   var supr=slab([[0.05,0.55],[0.3,0.5],[0.25,0.72],[0.05,0.75]],0.12,-0.02,M({c:"#D9A441",r:0.6,sh:0.5}),"Glande surrénale","Posée sur le rein, elle produit l'adrénaline et le cortisol.",0.03);g.add(supr);
   ex.push(art,vei,ur,supr);art.userData.expDir=[-1,0.3,0];vei.userData.expDir=[-1,-0.2,0];ur.userData.expDir=[-0.3,-1,0];supr.userData.expDir=[0.3,1,0];
   return {group:g,exp:ex,expK:0.3,th:0,ph:1.45,tags:[tag("Cortex",cor,V(0.35,0.25,0)),{l:"Pyramides",o:null,p:V(0.23,-0.15,0.01)},tag("Bassinet",pel,V(-0.13,0,0.01)),tag("Uretère",ur,V(-0.45,-0.6,0)),tag("Artère rénale",art,V(-0.6,0.13,0)),tag("Veine rénale",vei,V(-0.62,-0.01,0))],
     note:"Chaque rein contient environ 1 million de néphrons. Ils filtrent ≈ 180 L de plasma par jour, mais ne rejettent qu'≈ 1,5 L d'urine : presque tout est réabsorbé."};}},
 {id:"nephron",name:"Néphron : l'unité de filtration",build:function(){var g=new T.Group(),tm=function(c){return M({c:c,r:0.4,cc:0.4,sh:0.3});};
   var bow=part(new T.SphereGeometry(0.16,48,32,0,Math.PI*2,0,Math.PI*0.8),M({c:"#E8C9A8",r:0.3,op:0.45,ds:true,cc:0.5}),"Capsule de Bowman","Coupe qui recueille le liquide filtré (urine primitive).",{p:V(-0.6,0.5,0),r:[Math.PI*0.9,0,0.3]});g.add(bow);
   var glo=new T.Group(),gm=M({c:"#C62828",r:0.35,cc:0.6});for(var i=0;i<9;i++){var p=[];for(var k=0;k<6;k++)p.push(V(Math.sin(i*1.7+k)*0.09,Math.cos(i*2.3+k*1.3)*0.09,Math.sin(i+k*2.1)*0.09));glo.add(tube(p,0.012,30,gm,"Glomérule","Pelote de capillaires sous pression : l'eau, le sel, le glucose et l'urée passent dans la capsule ; les cellules et les grosses protéines restent dans le sang."));}
   glo.position.set(-0.6,0.5,0);g.add(glo);
   g.add(tube([V(-0.95,0.75,0),V(-0.75,0.6,0),V(-0.62,0.52,0)],0.02,20,gm,"Artériole afférente","Elle amène le sang au glomérule."));
   g.add(tube([V(-0.58,0.52,0),V(-0.45,0.72,0),V(-0.2,0.85,0)],0.016,20,gm,"Artériole efférente","Elle repart du glomérule, plus étroite : cela maintient la pression de filtration."));
   var prox=tube([V(-0.48,0.42,0),V(-0.3,0.55,0.05),V(-0.2,0.35,-0.05),V(-0.05,0.5,0.05),V(0.05,0.32,0),V(0.12,0.45,-0.04),V(0.2,0.3,0)],0.03,80,tm("#E0A458"),"Tubule contourné proximal","Il réabsorbe ≈ 65 % de l'eau et du sel, et tout le glucose.");g.add(prox);
   var hen=tube([V(0.2,0.3,0),V(0.22,-0.2,0),V(0.24,-0.75,0),V(0.32,-0.85,0),V(0.4,-0.75,0),V(0.42,-0.2,0),V(0.42,0.25,0)],0.024,80,tm("#7BAE5B"),"Anse de Henle","Elle plonge dans la médulla et crée un milieu très salé qui permet de concentrer l'urine.");g.add(hen);
   var dist=tube([V(0.42,0.25,0),V(0.5,0.45,0.05),V(0.6,0.3,-0.05),V(0.68,0.45,0),V(0.78,0.4,0)],0.028,60,tm("#5B8DD6"),"Tubule contourné distal","Réglage fin du sel et de l'eau, sous le contrôle d'hormones (aldostérone).");g.add(dist);
   var col=tube([V(0.78,0.4,0),V(0.86,0.2,0),V(0.88,-0.4,0),V(0.88,-1.0,0)],0.04,40,tm("#9A6FC6"),"Tube collecteur","Il récupère l'urine de plusieurs néphrons ; l'hormone ADH y règle la quantité d'eau réabsorbée.");g.add(col);
   var drops=[];for(var d=0;d<10;d++){var dp=part(new T.SphereGeometry(0.014,12,8),M({c:"#F7E36B",em:"#F7C21B",ei:0.6}),"Urine en formation","",{np:1});g.add(dp);drops.push(dp);}
   var path=new T.CatmullRomCurve3([V(-0.6,0.45,0),V(-0.48,0.42,0),V(-0.2,0.35,-0.05),V(0.2,0.3,0),V(0.24,-0.75,0),V(0.4,-0.75,0),V(0.42,0.25,0),V(0.78,0.4,0),V(0.88,-1.0,0)]);
   return {group:g,speed:1,th:0,ph:1.5,anim:function(t){drops.forEach(function(p,i){p.position.copy(path.getPoint(((t*0.06)+i/10)%1));});},
     tags:[tag("Glomérule",glo,V(-0.6,0.62,0)),tag("Capsule de Bowman",bow,V(-0.72,0.38,0)),tag("Tubule proximal",prox,V(-0.1,0.55,0)),tag("Anse de Henle",hen,V(0.32,-0.5,0)),tag("Tubule distal",dist,V(0.6,0.5,0)),tag("Tube collecteur",col,V(0.88,-0.5,0))],
     note:"Trois étapes : filtration (glomérule) → réabsorption (tubules) → sécrétion. Résultat : l'urine, faite d'eau, d'urée, de sels et de déchets."};}},
 {id:"os",name:"Os long en coupe",build:function(){var g=new T.Group(),prof=[],N=60;
   function R(y){var e=Math.abs(y);return e<0.3?0.075:0.075+Math.pow((e-0.3)/0.32,2)*0.1;}
   for(var i=0;i<=N;i++){var y=-0.62+i*1.24/N;prof.push([R(y),y]);}
   var lp=prof.map(function(p){return new T.Vector2(p[0],p[1]);});lp.unshift(new T.Vector2(0.001,-0.63));lp.push(new T.Vector2(0.001,0.63));
   var shell=part(new T.LatheGeometry(lp,64,Math.PI/2,Math.PI),M({c:"#EFE6D2",r:0.55,cc:0.25,tx:"frosted",rep:[2,4],tint:"#F2EADA",ds:true}),"Périoste","Membrane qui entoure l'os : elle contient des vaisseaux et des nerfs, et permet à l'os de grossir et de se réparer.");g.add(shell);
   var outline=prof.map(function(p){return [p[0],p[1]];}).concat(prof.slice().reverse().map(function(p){return [-p[0],p[1]];}));
   g.add(slab(outline,0.004,0.001,M({c:"#E9DFC6",r:0.5,cc:0.3}),"Os compact (cortical)","Os dense et très dur, organisé en ostéons : il donne la solidité à la diaphyse."));
function spongy(sg){var pts=[],yy=[];for(var j=0;j<=N;j++){var y=-0.62+j*1.24/N;if(sg*y>0.3)yy.push(y);}
       yy.forEach(function(y){pts.push([R(y)-0.012,y]);});yy.slice().reverse().forEach(function(y){pts.push([-(R(y)-0.012),y]);});
       var sm=new T.MeshStandardMaterial({map:tex(256,256,function(x,w,h){x.fillStyle="#B8433A";x.fillRect(0,0,w,h);x.fillStyle="#EBDCBF";for(var k=0;k<260;k++){x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,3+Math.random()*7,2+Math.random()*4,Math.random()*3,0,7);x.fill();}
         x.strokeStyle="#EBDCBF";x.lineWidth=3;for(var q=0;q<90;q++){x.beginPath();var a=Math.random()*w,b=Math.random()*h;x.moveTo(a,b);x.lineTo(a+(Math.random()-0.5)*40,b+(Math.random()-0.5)*40);x.stroke();}}),roughness:0.7});
       var m=slab(pts,0.004,0.003,sm,"Os spongieux + moelle rouge","Travées d'os en réseau, légères et solides. Entre elles, la moelle rouge fabrique les globules rouges, les globules blancs et les plaquettes.");
       var uv=m.geometry.attributes.uv;for(var u=0;u<uv.count;u++)uv.setXY(u,uv.getX(u)*4,uv.getY(u)*4);m.material.map.wrapS=m.material.map.wrapT=T.RepeatWrapping;return m;}
   var spA=spongy(1),spB=spongy(-1);g.add(spA);g.add(spB);
   var cav=slab([[-0.05,-0.36],[0.05,-0.36],[0.05,0.36],[-0.05,0.36]],0.004,0.003,M({c:"#F2C14E",r:0.6,sh:0.6,shc:"#FFE2A0"}),"Cavité médullaire (moelle jaune)","Canal central rempli de graisse (moelle jaune) : réserve d'énergie.");g.add(cav);
   var cart=new T.Group();[-1,1].forEach(function(s){var pts=[];for(var j=0;j<=20;j++){var x=-0.17+j*0.017;pts.push([x,s*(0.62+0.03*Math.cos(x/0.17*Math.PI/2))]);}for(var j2=20;j2>=0;j2--){var x2=-0.17+j2*0.017;pts.push([x2,s*(0.6+0.0*x2)]);}
     cart.add(slab(s>0?pts:pts.reverse(),0.06,0.004,M({c:"#CFE3EE",r:0.25,cc:0.8,op:0.9}),"Cartilage articulaire","Revêtement lisse et glissant au bout de l'os : il permet à l'articulation de bouger sans frottement."));});g.add(cart);
   [-1,1].forEach(function(s){g.add(slab([[-0.079,s*0.4],[0.079,s*0.4],[0.079,s*0.41],[-0.079,s*0.41]],0.004,0.0045,M({c:"#8FB3C9",r:0.4}),"Ligne de croissance (cartilage de conjugaison)","Chez l'enfant et l'adolescent, c'est un disque de cartilage qui fait grandir l'os en longueur. Il s'ossifie vers 18 à 25 ans."));});
   var nut=tube([V(0.3,0.05,-0.02),V(0.09,0.02,0),V(0.02,0,0.005)],0.008,20,M({c:"#C62828",r:0.35}),"Artère nourricière","Elle traverse l'os compact pour nourrir la moelle.");g.add(nut);
   return {group:g,th:0.15,ph:1.5,tags:[{l:"Épiphyse",o:null,p:V(0,0.5,0.01)},{l:"Diaphyse",o:null,p:V(0.08,-0.2,0.01)},tag("Moelle jaune",cav,V(0,0.1,0.01)),tag("Os spongieux",spA,V(0.1,0.5,0.01)),tag("Cartilage",cart,V(0.12,0.64,0)),{l:"Os compact",o:null,p:V(0.07,0.15,0.01)}],
     note:"L'os est vivant : il se renouvelle sans cesse (≈ 10 % du squelette par an). Il stocke 99 % du calcium du corps."};}},
 {id:"dent",name:"Dent en coupe (molaire)",build:function(){var g=new T.Group();
   var outer=[[-0.3,0.55],[-0.22,0.68],[-0.1,0.6],[0,0.66],[0.1,0.6],[0.22,0.68],[0.3,0.55],[0.32,0.3],[0.27,0.1],[0.24,-0.2],[0.2,-0.6],[0.14,-0.72],[0.08,-0.6],[0.05,-0.38],[-0.05,-0.38],[-0.08,-0.6],[-0.14,-0.72],[-0.2,-0.6],[-0.24,-0.2],[-0.27,0.1],[-0.32,0.3]];
   function shrink(pts,k,dy){return pts.map(function(p){return [p[0]*k,p[1]*k+(dy||0)];});}
   var bone=slab([[-0.6,0.05],[-0.3,0.05],[-0.25,-0.85],[0.25,-0.85],[0.3,0.05],[0.6,0.05],[0.6,-1.0],[-0.6,-1.0]],0.3,-0.002,M({c:"#E6D7B8",r:0.8,tx:"frosted",rep:[3,3],tint:"#E9DCC0"}),"Os de la mâchoire (alvéolaire)","La racine est plantée dans une cavité de l'os : l'alvéole.");g.add(bone);
   var gum=slab([[-0.6,0.22],[-0.32,0.28],[-0.27,0.05],[-0.3,0.05],[-0.6,0.05]],0.3,-0.001,M({c:"#E58A92",r:0.45,sh:0.8,shc:"#ffc0c8",cc:0.3}),"Gencive","Elle entoure le collet et protège l'os. Elle saigne si elle est enflammée (gingivite).");var gum2=gum.clone();gum2.scale.x=-1;g.add(gum);g.add(gum2);
   var en=slab([[-0.32,0.3],[-0.3,0.55],[-0.22,0.68],[-0.1,0.6],[0,0.66],[0.1,0.6],[0.22,0.68],[0.3,0.55],[0.32,0.3],[0.29,0.15],[-0.29,0.15]],0.28,0,M({c:"#F7F5EE",r:0.12,cc:1,ccr:0.05}),"Émail","Le tissu le plus dur du corps (96 % de minéraux). Il ne se répare pas : protège-le avec le fluor et le brossage.");
   g.add(en);
   var dentin=slab(shrink(outer,0.88,0.0),0.28,0.002,M({c:"#EAD9A8",r:0.5,tx:"frosted",rep:[4,4],tint:"#F0E0B0"}),"Dentine (ivoire)","Sous l'émail, plus tendre et sensible : elle est parcourue de minuscules canaux reliés au nerf.");g.add(dentin);
   var pulp=slab([[-0.14,0.42],[-0.06,0.5],[0,0.44],[0.06,0.5],[0.14,0.42],[0.15,0.15],[0.12,-0.05],[0.12,-0.55],[0.1,-0.62],[0.085,-0.55],[0.07,-0.06],[-0.07,-0.06],[-0.085,-0.55],[-0.1,-0.62],[-0.12,-0.55],[-0.12,-0.05],[-0.15,0.15]],0.28,0.004,M({c:"#D8505A",r:0.5,sh:0.6,shc:"#ff9aa2"}),"Pulpe (nerf et vaisseaux)","Cœur vivant de la dent. Si une carie l'atteint : forte douleur, il faut soigner le canal (dévitalisation).");g.add(pulp);
   var cem=slab(outer.filter(function(p){return p[1]<0.1;}).map(function(p){return [p[0]*1.04,p[1]*1.01];}),0.27,-0.0005,M({c:"#D9C9A0",r:0.7}),"Cément","Fine couche qui couvre la racine ; le ligament s'y accroche.");g.add(cem);
   var lig=slab(outer.filter(function(p){return p[1]<0.1;}).map(function(p){return [p[0]*1.1,p[1]*1.03];}),0.26,-0.001,M({c:"#C46A6A",r:0.6}),"Ligament alvéolo-dentaire","Petites fibres qui amortissent la mastication et tiennent la dent dans l'os.");g.add(lig);
   var nv=new T.Group();[[-0.1,"#C62828"],[0.1,"#2F4FA2"]].forEach(function(v){nv.add(tube([V(v[0],-0.62,0.006),V(v[0]*1.2,-0.8,0.006),V(v[0]*2,-0.95,0.006)],0.012,20,M({c:v[1],r:0.4}),v[1]==="#C62828"?"Artère dentaire":"Veine dentaire","Elle entre par l'apex (bout de la racine)."));});
   nv.add(tube([V(0,-0.62,0.008),V(0.02,-0.85,0.008),V(0,-1.0,0.008)],0.009,20,M({c:"#F2D24B",r:0.4}),"Nerf dentaire","Il transmet le chaud, le froid et la douleur."));g.add(nv);
   return {group:g,th:0.25,ph:1.45,tags:[tag("Émail",en,V(-0.2,0.6,0.01)),tag("Dentine",dentin,V(0.2,0.2,0.01)),tag("Pulpe",pulp,V(0,0.3,0.01)),{l:"Couronne",o:null,p:V(0.35,0.5,0)},{l:"Racine",o:null,p:V(0.3,-0.4,0)},tag("Gencive",gum,V(-0.45,0.15,0.01))],
     note:"Un adulte a 32 dents (dont 4 dents de sagesse). La carie vient des acides produits par les bactéries qui mangent le sucre."};}},
 {id:"peau",name:"Peau en coupe",build:function(){var g=new T.Group(),W=1.2,D=0.6,ex=[];
   var epi=part(api.RB(W,0.06,D,0.01),M({c:"#E8B795",r:0.6,sh:0.6,shc:"#f6d2b8",tx:"skin",rep:[3,1.5]}),"Épiderme","Couche externe (≈ 0,1 mm) : ses cellules naissent en bas et meurent en surface. Elle se renouvelle en ≈ 4 semaines. La mélanine colore la peau et la protège des UV.",{p:V(0,0.47,0),dir:[0,0.6,0]});g.add(epi);ex.push(epi);
   var derm=part(api.RB(W,0.42,D,0.01),M({c:"#E79B95",r:0.7,tx:"frosted",rep:[3,2],tint:"#EBA49E"}),"Derme","Tissu solide et élastique (collagène, élastine) : il contient les vaisseaux, les nerfs, les poils et les glandes.",{p:V(0,0.23,0)});g.add(derm);
   var hyp=new T.Group();hyp.add(part(api.RB(W,0.36,D,0.01),M({c:"#F3D27A",r:0.8,op:0.55}),"Hypoderme","Couche de graisse : isolant thermique, réserve d'énergie et amortisseur.",{p:V(0,-0.16,0)}));
   for(var i=0;i<34;i++){var r0=0.045+((i*37)%10)/400;hyp.add(part(new T.SphereGeometry(r0,20,14),M({c:"#F6D77F",r:0.35,cc:0.6,sh:0.5}),"Lobule de graisse (adipocytes)","Cellules remplies d'une goutte de graisse.",{p:V(-W/2+0.06+(i%9)*0.135,-0.27+Math.floor(i/9)*0.075,-D/2+0.08+((i*7)%5)*0.11)}));}g.add(hyp);hyp.userData.expDir=[0,-0.6,0];ex.push(hyp);
   var hair=new T.Group(),hm=M({c:"#3A2A1E",r:0.35,cc:0.5});hair.add(part(cyl(0.008,0.01,0.75,12),hm,"Poil","Fait de kératine, il pousse depuis le bulbe à la base du follicule.",{p:V(0,0.36,0),r:[0,0,-0.25]}));
   hair.add(part(new T.SphereGeometry(0.035,20,14),M({c:"#9B5E3F",r:0.5}),"Bulbe pileux","Zone vivante où les cellules se divisent pour faire pousser le poil.",{p:V(0.05,0.02,0)}));hair.add(part(new T.CylinderGeometry(0.025,0.03,0.42,16,1,true),M({c:"#C97F6A",r:0.6,op:0.6,ds:true}),"Follicule pileux","Gaine où est planté le poil.",{p:V(0.03,0.22,0),r:[0,0,-0.25]}));
   var seb=new T.Group();for(var s=0;s<4;s++)seb.add(part(new T.SphereGeometry(0.025,16,12),M({c:"#F5E6A8",r:0.4,cc:0.5}),"Glande sébacée","Elle fabrique le sébum, une graisse qui assouplit la peau et le poil.",{p:V(0.08+s%2*0.03,0.28+Math.floor(s/2)*0.03,0.01)}));hair.add(seb);
   hair.add(between(V(0.14,0.15,0),V(0.03,0.3,0),0.01,M({c:"#B5443B",r:0.6}),"Muscle arrecteur du poil","Quand il se contracte (froid, peur), le poil se dresse : c'est la « chair de poule »."));hair.position.set(-0.3,0,0);g.add(hair);
   var sw=new T.Group(),swm=M({c:"#7FB2E5",r:0.35,cc:0.5});sw.add(tube(helix(0.035,0.05,4).map(function(p){return p.clone().add(V(0,-0.02,0));}),0.012,80,swm,"Glande sudoripare","Elle produit la sueur (eau + sels) qui refroidit le corps en s'évaporant."));
   sw.add(tube([V(0.035,0.03,0),V(0.03,0.2,0),V(0.05,0.35,0),V(0.04,0.5,0)],0.008,30,swm,"Canal sudoripare","Il débouche à la surface par un pore."));sw.position.set(0.25,0,0.1);g.add(sw);
   var vas=new T.Group();vas.add(tube([V(-W/2,0.1,0.2),V(-0.2,0.14,0.2),V(0.2,0.08,0.2),V(W/2,0.12,0.2)],0.018,40,M({c:"#C62828",r:0.35,cc:0.5}),"Artériole","Elle apporte l'oxygène ; elle se dilate quand on a chaud (on rougit)."));vas.add(tube([V(-W/2,0.06,0.24),V(-0.2,0.04,0.24),V(0.2,0.1,0.24),V(W/2,0.05,0.24)],0.02,40,M({c:"#2F4FA2",r:0.35,cc:0.5}),"Veinule",""));
   for(var c=0;c<5;c++){var x=-0.45+c*0.22;vas.add(tube([V(x,0.13,0.2),V(x+0.03,0.38,0.2),V(x+0.06,0.4,0.22),V(x+0.09,0.36,0.24),V(x+0.1,0.08,0.24)],0.006,30,M({c:"#D9534F",r:0.4}),"Capillaires","Minuscules vaisseaux qui nourrissent l'épiderme."));}g.add(vas);
   var pac=new T.Group();for(var l=0;l<5;l++)pac.add(part(new T.SphereGeometry(0.03+l*0.008,24,16),M({c:"#F3EEE6",r:0.3,op:0.35+l*0.05,cc:0.6}),"Corpuscule de Pacini","Capteur en pelures d'oignon : il sent la pression forte et les vibrations."));pac.scale.set(1,1.8,1);pac.position.set(0.45,-0.05,-0.05);g.add(pac);
   var mei=part(new T.SphereGeometry(0.022,20,14),M({c:"#F0DCC0",r:0.4,cc:0.5}),"Corpuscule de Meissner","Capteur du toucher fin, juste sous l'épiderme (très nombreux au bout des doigts).",{p:V(0.05,0.41,-0.1),s:V(1,1.6,1)});g.add(mei);
   var nerf=tube([V(W/2,-0.05,-0.05),V(0.45,-0.05,-0.05),V(0.2,0.2,-0.1),V(0.05,0.38,-0.1)],0.01,40,M({c:"#F2D24B",r:0.4}),"Fibre nerveuse","Elle porte les messages du toucher, de la douleur et de la température vers la moelle épinière.");g.add(nerf);
   return {group:g,exp:ex,expK:0.6,th:0.6,ph:1.25,tags:[tag("Épiderme",epi,V(-0.5,0.5,D/2)),tag("Derme",derm,V(-0.5,0.25,D/2)),{l:"Hypoderme",o:null,p:V(-0.5,-0.15,D/2)},tag("Poil",hair,V(-0.4,0.75,0)),tag("Glande sudoripare",sw,V(0.25,0.02,0.1)),tag("Pacini",pac)],
     note:"La peau est le plus grand organe : ≈ 2 m² et 4 kg chez l'adulte. Elle protège, régule la température et informe le cerveau (toucher)."};}},
 {id:"muscle",name:"Muscle : du biceps à la fibre",build:function(){var g=new T.Group(),ex=[];
   var prof=[];for(var i=0;i<=40;i++){var y=-0.8+i*1.6/40,r=0.22*Math.pow(Math.cos(y/0.8*Math.PI/2),0.8)+0.01;prof.push(new T.Vector2(r,y));}
   var bel=part(new T.LatheGeometry(prof,64,Math.PI*0.25,Math.PI*1.5),M({c:"#B23A3A",r:0.45,cc:0.4,sh:0.6,shc:"#ff8f8f",tx:"frosted",rep:[1,6],tint:"#BC4242",ds:true}),"Muscle (ventre musculaire)","Entouré d'une gaine (épimysium). Il se raccourcit en se contractant et tire sur l'os par le tendon.");g.add(bel);
   [-1,1].forEach(function(s){g.add(part(cyl(0.02,0.045,0.35,24),M({c:"#EDE6D6",r:0.3,cc:0.7}),"Tendon","Cordon très résistant de collagène qui relie le muscle à l'os.",{p:V(0,s*0.95,0),r:[s>0?Math.PI:0,0,0]}));});
   var fas=new T.Group();for(var f=0;f<14;f++){var a=f/14*Math.PI*2,rr=f<6?0.06:0.14;var fc=part(cyl(0.035,0.035,0.25+((f*13)%7)/40,16),M({c:"#C64B4B",r:0.4,cc:0.5}),"Faisceau musculaire","Paquet de fibres entouré d'une gaine (périmysium).",{p:V(Math.cos(a)*rr*0.9,0.35+((f*5)%4)/40,Math.sin(a)*rr*0.9)});fas.add(fc);}
   fas.position.set(0.55,-0.4,0);fas.rotation.z=-0.2;g.add(fas);ex.push(fas);
   var fib=new T.Group();for(var k=0;k<7;k++){var a2=k/7*Math.PI*2,fr=part(cyl(0.022,0.022,0.5,24),new T.MeshStandardMaterial({map:tex(64,256,function(x,w,h){for(var j=0;j<32;j++){x.fillStyle=j%2?"#E28B8B":"#9A2F2F";x.fillRect(0,j*h/32,w,h/32);}}),roughness:0.45}),"Fibre musculaire (cellule)","Une seule cellule très longue (jusqu'à plusieurs cm) avec plusieurs noyaux. Ses stries viennent des sarcomères alignés.",{p:V(Math.cos(a2)*0.05,0,Math.sin(a2)*0.05)});fib.add(fr);}
   fib.position.set(1.0,-0.3,0);g.add(fib);ex.push(fib);
   return {group:g,exp:ex,expK:0.3,th:0.2,ph:1.4,tags:[tag("Muscle",bel,V(0.1,0.2,0.15)),{l:"Tendon",o:null,p:V(0,0.95,0)},tag("Faisceaux",fas,V(0.55,-0.05,0)),tag("Fibres striées",fib,V(1.0,0,0))],note:"Muscle → faisceaux → fibres (cellules) → myofibrilles → sarcomères. Le corps compte plus de 600 muscles."};}},
 {id:"sarco",name:"Sarcomère : la contraction (animée)",build:function(){var g=new T.Group(),act=[],mys=new T.Group(),am=M({c:"#4F9D69",r:0.35,cc:0.4}),zm=M({c:"#2B2F36",r:0.4,m:0.4});
   var zL=part(api.RB(0.03,0.7,0.7,0.01),zm,"Strie Z","Limite du sarcomère. Les filaments fins d'actine y sont accrochés.",{});var zR=zL.clone();g.add(zL);g.add(zR);
   for(var i=0;i<5;i++)for(var j=0;j<5;j++){var y=-0.24+i*0.12,z=-0.24+j*0.12;if((i+j)%2===0){var m=part(cyl(0.028,0.028,0.9,12),M({c:"#7A4FA8",r:0.4,cc:0.4}),"Myosine (filament épais)","Ses têtes s'accrochent à l'actine et la tirent vers le centre, en consommant de l'ATP.",{p:V(0,y,z),r:[0,0,Math.PI/2]});mys.add(m);
       for(var h=0;h<12;h++){var hx=(h<6?-0.42:0.07)+(h%6)*0.07,an=h*1.3;mys.add(part(new T.SphereGeometry(0.018,10,8),M({c:"#A07BD0",r:0.4}),"Tête de myosine","",{p:V(hx,y+Math.cos(an)*0.035,z+Math.sin(an)*0.035),np:1}));}}}
   g.add(mys);var aL=new T.Group(),aR=new T.Group();
   for(var i2=0;i2<5;i2++)for(var j2=0;j2<5;j2++){if((i2+j2)%2===1){var y2=-0.24+i2*0.12,z2=-0.24+j2*0.12;[aL,aR].forEach(function(gg){var ac=part(cyl(0.012,0.012,0.8,10),am,"Actine (filament fin)","Filament fin tiré par les têtes de myosine : les filaments glissent les uns sur les autres sans se raccourcir.",{p:V(0,y2,z2),r:[0,0,Math.PI/2]});gg.add(ac);});}}
   g.add(aL);g.add(aR);zL.position.x=-1.15;zR.position.x=1.15;aL.position.x=-0.74;aR.position.x=0.74;
   return {group:g,speed:1,th:0.5,ph:1.3,anim:function(t){var k=reducedK(t),half=1.15-0.3*k;zL.position.x=-half;zR.position.x=half;aL.position.x=-half+0.41;aR.position.x=half-0.41;
       api.status("Longueur du sarcomère ≈ "+(2*half*1.1).toFixed(1)+" µm — "+(k>0.5?"contraction (Ca²⁺ + ATP)":"relâchement"));},
     tags:[tag("Strie Z",zL,V(-1.15,0.4,0)),{l:"Myosine",o:null,p:V(0,0.32,0)},{l:"Actine",o:null,p:V(-0.6,-0.32,0)},{l:"Ligne M",o:null,p:V(0,-0.4,0)}],
     note:"Le signal nerveux libère du calcium : les têtes de myosine tirent l'actine, les stries Z se rapprochent, le muscle se raccourcit. C'est la théorie des filaments glissants."};}},
 {id:"oreille",name:"Oreille : externe, moyenne, interne",build:function(){var g=new T.Group(),ex=[],skin=M({c:"#E4A98A",r:0.55,sh:0.7,shc:"#f6c9ae",tx:"skin",rep:[2,2]});
   var pts=[];for(var i=0;i<48;i++){var a=i/48*Math.PI*2,r=1+0.15*Math.sin(a*2)-(Math.cos(a)>0.6?0.35*(Math.cos(a)-0.6)/0.4:0);pts.push([Math.cos(a)*0.32*r,Math.sin(a)*0.5*r]);}
   var pav=slab(pts,0.05,0,skin,"Pavillon","Il capte les sons et les dirige vers le conduit auditif.",0.03);pav.rotation.y=-0.7;pav.position.set(-0.85,0.05,0.25);g.add(pav);ex.push(pav);pav.userData.expDir=[-1,0,0.3];
   var can=tube([V(-0.8,0,0.1),V(-0.55,0.02,0.05),V(-0.3,-0.02,0),V(-0.1,0,0)],0.07,40,M({c:"#D99A80",r:0.5,op:0.55,ds:true,sh:0.5}),"Conduit auditif externe","Tube d'≈ 2,5 cm ; ses poils et le cérumen arrêtent les poussières.");g.add(can);
   var tym=part(new T.ConeGeometry(0.085,0.025,48,1,true),M({c:"#EFD9C7",r:0.3,op:0.85,ds:true,cc:0.6}),"Tympan","Membrane fine qui vibre avec le son.",{p:V(-0.08,0,0),r:[0,0,Math.PI/2]});g.add(tym);
   var osM=M({c:"#F1E9D6",r:0.45,cc:0.5}),oss=new T.Group();
   oss.add(part(new T.CapsuleGeometry(0.014,0.1,6,12),osM,"Marteau","Collé au tympan, il transmet la vibration à l'enclume.",{p:V(-0.04,0.03,0),r:[0,0,0.15]}));
   oss.add(part(new T.CapsuleGeometry(0.016,0.05,6,12),osM,"Enclume","Os intermédiaire de la chaîne.",{p:V(0.0,0.08,0),r:[0,0,1.2]}));
   var st=new T.Group();st.add(part(new T.TorusGeometry(0.025,0.006,8,24,Math.PI),osM,"Étrier","Le plus petit os du corps (≈ 3 mm). Sa base pousse sur la fenêtre ovale de la cochlée.",{r:[0,0,-Math.PI/2]}));st.add(part(api.RB(0.008,0.05,0.03,0.003),osM,"Étrier","",{p:V(0.02,0,0)}));st.position.set(0.04,0.04,0);oss.add(st);g.add(oss);ex.push(oss);oss.userData.expDir=[0,0.4,0.5];
   var cav=part(new T.SphereGeometry(0.11,32,24),M({c:"#F4D7C9",r:0.5,op:0.15,ds:true}),"Caisse du tympan (oreille moyenne)","Cavité remplie d'air qui contient les osselets.",{p:V(-0.01,0.04,0),np:1});g.add(cav);
   var eus=tube([V(0,-0.05,0),V(0.08,-0.25,0.05),V(0.2,-0.5,0.1)],0.02,30,M({c:"#D98C8C",r:0.5,op:0.7}),"Trompe d'Eustache","Elle relie l'oreille moyenne à la gorge et équilibre la pression (les oreilles qui « se débouchent » en avion).");g.add(eus);
   var inner=new T.Group(),lab=M({c:"#E9D8B8",r:0.3,cc:0.6,sh:0.3});
   var vest=part(new T.SphereGeometry(0.045,24,16),lab,"Vestibule","Il sent la position de la tête et l'accélération.",{p:V(0.12,0.05,0)});inner.add(vest);
   var coP=[];for(var c=0;c<=110;c++){var tt=c/110,a3=tt*Math.PI*5,rr=0.08*(1-tt*0.7);coP.push(V(0.2+Math.cos(a3)*rr*0+tt*0.02,-0.03+Math.sin(a3)*rr,Math.cos(a3)*rr).applyAxisAngle(V(0,1,0),0));}
   var coc=part(new T.TubeGeometry(new T.CatmullRomCurve3(coP),220,0.022,12,false),M({c:"#F0C8A0",r:0.35,cc:0.6,sh:0.4}),"Cochlée (limaçon)","Tube enroulé (≈ 2,5 tours) rempli de liquide. Ses ≈ 15 000 cellules ciliées transforment la vibration en signal électrique.");
   coc.position.set(0.04,-0.02,0);inner.add(coc);
   var canals=new T.Group();[[0,0,0],[Math.PI/2,0,0],[0,Math.PI/2,0]].forEach(function(r,idx){canals.add(part(new T.TorusGeometry(0.06,0.01,10,48,Math.PI*1.6),M({c:["#E8B04B","#5BA0D6","#7BC47F"][idx],r:0.35,cc:0.6}),"Canal semi-circulaire","Trois canaux dans trois directions : le liquide qui bouge dedans renseigne sur les rotations de la tête (équilibre).",{r:r}));});
   canals.position.set(0.15,0.15,0);inner.add(canals);
   inner.add(tube([V(0.16,0.0,0),V(0.3,0.05,0),V(0.55,0.1,0)],0.022,30,M({c:"#F2D24B",r:0.4}),"Nerf auditif (cochléo-vestibulaire)","Il envoie les sons et les informations d'équilibre au cerveau."));
   g.add(inner);ex.push(inner);inner.userData.expDir=[1,0,0];
   return {group:g,exp:ex,expK:0.35,th:0.25,ph:1.35,tags:[tag("Pavillon",pav,V(-0.85,0.45,0.25)),tag("Conduit auditif",can,V(-0.45,0.1,0.05)),tag("Tympan",tym,V(-0.08,0.1,0)),tag("Osselets",oss,V(0,0.14,0)),tag("Cochlée",coc,V(0.24,-0.12,0)),tag("Canaux semi-circulaires",canals,V(0.15,0.24,0)),{l:"Trompe d'Eustache",o:null,p:V(0.2,-0.5,0.1)}],
     note:"Le son : pavillon → conduit → tympan → marteau, enclume, étrier (ils amplifient ≈ 20 fois) → cochlée → nerf auditif → cerveau."};}}]);};
function reducedK(t){return A&&A.reduced&&A.reduced()?0.5:(Math.sin(t*1.2)+1)/2;}

/* ================================================================ MAQUETTES SUR MESURE (B.AI décrit, le moteur construit — aucun code exécuté) */
MOD.SPEC_PROMPT="Tu es B.AI, tuteur scientifique de My Futur. Tu conçois une maquette 3D pédagogique pour l'étudiant. Réponds UNIQUEMENT par un objet JSON valide (aucun texte autour, pas de code JavaScript), au format :\n"+
'{"titre":"…","domaine":"physique|chimie|biologie|anatomie|informatique|architecture|ingénierie|autre","note":"phrase-clé à retenir","niveaux":[{"nom":"…","note":"…","pieces":[{"id":"p1","forme":"boite|cylindre|sphere|cone|tore|tube|capsule|texte|fleche","taille":[…],"pos":[x,y,z],"rot":[degX,degY,degZ],"matiere":"metal|acier|cuivre|or|plastique|verre|liquide|bois|beton|tissu|chair|os|caoutchouc|ceramique|lumiere","couleur":"#RRGGBB","nom":"nom court","info":"explication simple et exacte (1 à 2 phrases)","groupe":"nom de groupe facultatif","points":[[x,y,z],…],"texte":"…"}],"anim":[{"cible":"id ou groupe","type":"rotation|translation","axe":"x|y|z","vitesse":1,"amplitude":0.2}]}]}\n'+
"Règles : unités en mètres, maquette tenant dans un cube de 2 m centré en (0,0,0), y vers le haut. taille : boite [largeur,hauteur,profondeur] ; cylindre [rayon,hauteur] ou [rayonHaut,rayonBas,hauteur] ; sphere [rayon] ; cone [rayon,hauteur] ; tore [rayon,épaisseur] ; capsule [rayon,longueur] ; tube et fleche : [rayon] avec points (au moins 2) ; texte : [hauteur] avec texte. "+
"Sois bref pour tenir dans la réponse : JSON compact sur une seule ligne, sans espaces inutiles, omets les champs vides ou par défaut (rot nul, groupe, texte), 1 à 3 niveaux, 8 à 30 pièces par niveau, info de 25 mots au plus. Chaque pièce importante a un nom et une info. Faits scientifiques exacts uniquement ; si la demande est hors science ou dangereuse, fais une maquette éducative neutre sur le sujet scientifique le plus proche.";
var MATS={metal:{c:"#B8BEC6",m:1,r:0.3,tx:"brushed"},acier:{c:"#8C939B",m:0.9,r:0.4,tx:"brushed"},cuivre:{c:"#C87533",m:1,r:0.3},or:{c:"#D4AF37",m:1,r:0.2},plastique:{c:"#3B78C2",r:0.4,cc:0.5},verre:{c:"#ffffff",r:0.04,tr:1,th:0.02,ior:1.5},liquide:{c:"#4FA3E0",r:0.08,tr:0.55,th:0.05,ior:1.33,op:0.88},
  bois:{c:"#9A6B3F",r:0.7,tx:"wood"},beton:{c:"#BDB8AE",r:0.9,tx:"concrete"},tissu:{c:"#5B6B7F",r:0.9,sh:1},chair:{c:"#C9655B",r:0.5,sh:0.6,shc:"#ff9f94",cc:0.3},os:{c:"#EFE6D2",r:0.55,cc:0.3},caoutchouc:{c:"#1D1D1D",r:0.85},ceramique:{c:"#F4F1EA",r:0.2,cc:0.8},lumiere:{c:"#FFE9A8",em:"#FFC24B",ei:1.6}};
var FORMES=["boite","cylindre","sphere","cone","tore","tube","capsule","texte","fleche"];
function cl(n,lo,hi,d){n=+n;return isFinite(n)?Math.max(lo,Math.min(hi,n)):d;}
function str(s,n){return typeof s==="string"?s.replace(/[\u0000-\u001f<>]/g," ").trim().slice(0,n):"";}
function vec(a,n,d){var o=[];for(var i=0;i<n;i++)o.push(cl(Array.isArray(a)?a[i]:null,-50,50,d));return o;}
/* répare un JSON coupé (réponse tronquée) : ferme les chaînes, enlève la fin incomplète, ferme les crochets */
function repair(t){var st=[],inS=false,esc=false,lastOk=-1,depth=0;for(var i=0;i<t.length;i++){var c=t[i];if(inS){if(esc)esc=false;else if(c==="\\")esc=true;else if(c==='"')inS=false;continue;}
    if(c==='"')inS=true;else if(c==="{"||c==="["){st.push(c==="{"?"}":"]");depth=Math.max(depth,st.length);}else if(c==="}"||c==="]"){st.pop();if(!st.length)return {txt:t.slice(0,i+1),depth:depth};}else if(c===",")lastOk=i;}
  if(lastOk<0)return null;var cut=t.slice(0,lastOk),s2=[],in2=false,e2=false;for(var j=0;j<cut.length;j++){var d=cut[j];if(in2){if(e2)e2=false;else if(d==="\\")e2=true;else if(d==='"')in2=false;continue;}if(d==='"')in2=true;else if(d==="{"||d==="[")s2.push(d==="{"?"}":"]");else if(d==="}"||d==="]")s2.pop();}
  return {txt:cut+s2.reverse().join(""),depth:depth};}
MOD.parseSpec=function(text){if(typeof text!=="string"||!text)return null;text=text.slice(0,120000);var a=text.indexOf("{");if(a<0)return null;var t=text.slice(a),obj=null;
  for(var k=0;k<40&&t.length>2;k++){var r=repair(t);if(!r)return null;if(r.depth>9)return null;try{obj=JSON.parse(r.txt);break;}catch(e){var li=r.txt.lastIndexOf(",",r.txt.length-2);if(li<0)return null;t=r.txt.slice(0,li);}}
  if(!obj||typeof obj!=="object")return null;var lv=Array.isArray(obj.niveaux)?obj.niveaux:Array.isArray(obj.pieces)?[{nom:obj.titre,pieces:obj.pieces,anim:obj.anim}]:[];
  var out={titre:str(obj.titre,80)||"Maquette",domaine:str(obj.domaine,30),note:str(obj.note,400),niveaux:[]},total=0;
  lv.slice(0,6).forEach(function(l,li){if(!l||typeof l!=="object")return;var ps=[];(Array.isArray(l.pieces)?l.pieces:[]).forEach(function(p){if(!p||typeof p!=="object"||total>=300)return;var f=FORMES.indexOf(p.forme)>=0?p.forme:"boite";
      var q={id:str(p.id,40),forme:f,taille:vec(p.taille,3,0).map(function(x){return Math.abs(x);}),pos:vec(p.pos,3,0),rot:vec(p.rot,3,0).map(function(x){return cl(x,-360,360,0);}),matiere:MATS[p.matiere]?p.matiere:"plastique",
        couleur:/^#[0-9a-fA-F]{6}$|^#[0-9a-fA-F]{3}$/.test(p.couleur||"")?p.couleur:"",nom:str(p.nom,60),info:str(p.info,500),groupe:str(p.groupe,40),texte:str(p.texte,80),points:[]};
      if(Array.isArray(p.points))p.points.slice(0,40).forEach(function(v){q.points.push(vec(v,3,0));});
      if((f==="tube"||f==="fleche")&&q.points.length<2)return;if(f==="texte"&&!q.texte)return;ps.push(q);total++;});
    var an=[];(Array.isArray(l.anim)?l.anim:[]).slice(0,12).forEach(function(x){if(!x||typeof x!=="object")return;an.push({cible:str(x.cible,40),type:x.type==="translation"?"translation":"rotation",axe:["x","y","z"].indexOf(x.axe)>=0?x.axe:"y",vitesse:cl(x.vitesse,-10,10,1),amplitude:cl(x.amplitude,0,5,0.2)});});
    if(ps.length)out.niveaux.push({nom:str(l.nom,80)||("Niveau "+(li+1)),note:str(l.note,400),pieces:ps,anim:an});});
  return out.niveaux.length?out:null;};
var EXEMPLE={titre:"Lampe torche en coupe",domaine:"physique",note:"Circuit fermé : pile → interrupteur → ampoule → retour à la pile. L'énergie chimique devient énergie électrique puis lumineuse.",niveaux:[
  {nom:"Vue en coupe",pieces:[{id:"corps",forme:"cylindre",taille:[0.12,0.12,1.1],pos:[0,0,0],rot:[0,0,90],matiere:"metal",couleur:"#3A3F48",nom:"Corps en aluminium",info:"Tube qui protège les piles et sert de conducteur pour le retour du courant."},
   {id:"tete",forme:"cone",taille:[0.18,0.25],pos:[0.66,0,0],rot:[0,0,90],matiere:"metal",couleur:"#3A3F48",nom:"Tête",info:"Elle contient le réflecteur."},
   {id:"verre",forme:"cylindre",taille:[0.17,0.01],pos:[0.79,0,0],rot:[0,0,90],matiere:"verre",nom:"Vitre",info:"Protège l'ampoule et laisse passer la lumière."},
   {id:"refl",forme:"cone",taille:[0.16,0.14],pos:[0.7,0,0],rot:[0,0,90],matiere:"metal",couleur:"#E9EDF2",nom:"Réflecteur parabolique",info:"Miroir courbe : il renvoie la lumière en un faisceau parallèle."},
   {id:"led",forme:"sphere",taille:[0.03],pos:[0.64,0,0],matiere:"lumiere",nom:"LED",info:"Diode électroluminescente : elle émet de la lumière quand le courant la traverse dans le bon sens."},
   {id:"pile1",forme:"cylindre",taille:[0.09,0.42],pos:[0.18,0,0],rot:[0,0,90],matiere:"plastique",couleur:"#C0392B",nom:"Pile 1,5 V",info:"Réaction chimique entre zinc et dioxyde de manganèse : elle pousse les électrons dans le circuit.",groupe:"piles"},
   {id:"pile2",forme:"cylindre",taille:[0.09,0.42],pos:[-0.26,0,0],rot:[0,0,90],matiere:"plastique",couleur:"#C0392B",nom:"Pile 1,5 V",info:"Deux piles en série : 1,5 + 1,5 = 3 V.",groupe:"piles"},
   {id:"ressort",forme:"tube",taille:[0.01],points:[[-0.5,0,0],[-0.52,0.05,0.03],[-0.54,-0.05,-0.03],[-0.56,0.05,0.03],[-0.58,0,0]],matiere:"acier",nom:"Ressort de contact",info:"Il presse les piles l'une contre l'autre pour assurer le contact électrique."},
   {id:"bouton",forme:"boite",taille:[0.08,0.04,0.06],pos:[0.45,0.13,0],matiere:"caoutchouc",nom:"Interrupteur",info:"Il ouvre ou ferme le circuit : pas de circuit fermé, pas de courant."},
   {id:"fl",forme:"fleche",taille:[0.012],points:[[0.85,0,0],[1.2,0,0]],matiere:"lumiere",nom:"Faisceau lumineux",info:"Lumière dirigée vers l'avant."},
   {id:"t1",forme:"texte",taille:[0.06],pos:[0,0.3,0],texte:"3 V = 2 × 1,5 V",couleur:"#111111"}],anim:[]}]};
B.perso=function(api){A=api;var M=api.M,spec=MOD.parseSpec(JSON.stringify((api.perso()&&api.perso().s)||EXEMPLE))||MOD.parseSpec(JSON.stringify(EXEMPLE));
  function mat(p){var b=MATS[p.matiere]||MATS.plastique,o={};for(var k in b)o[k]=b[k];if(p.couleur){o.c=p.couleur;if(p.matiere==="lumiere")o.em=p.couleur;}if(o.tx)o.rep=[2,2];return M(o);}
  function geo(p){var s=p.taille,mx=function(v,d){return Math.max(0.002,Math.min(3,v||d));};
    switch(p.forme){case "cylindre":return s[2]?cyl(mx(s[0],0.1),mx(s[1],0.1),mx(s[2],0.2),40):cyl(mx(s[0],0.1),mx(s[0],0.1),mx(s[1],0.2),40);
      case "sphere":return new T.SphereGeometry(mx(s[0],0.1),40,28);case "cone":return new T.ConeGeometry(mx(s[0],0.1),mx(s[1],0.2),40);
      case "tore":return new T.TorusGeometry(mx(s[0],0.2),mx(s[1],0.03),16,64);case "capsule":return new T.CapsuleGeometry(mx(s[0],0.05),mx(s[1],0.2),8,20);
      default:return api.RB(mx(s[0],0.2),mx(s[1],0.2),mx(s[2],0.2),Math.min(mx(s[0],0.2),mx(s[1],0.2),mx(s[2],0.2))*0.08);}}
  var D2R=Math.PI/180;
  function build(l){var g=new T.Group(),groups={},byId={},tags=[];
    l.pieces.forEach(function(p){var o,lab=p.nom||"",inf=p.info||"";var P=function(v){return V(v[0],v[1],v[2]);};
      if(p.forme==="texte"){o=text(p.texte,Math.max(0.02,Math.min(0.5,p.taille[0]||0.06)),p.couleur||"#111");o.position.copy(P(p.pos));}
      else if(p.forme==="tube"){o=tube(p.points.map(P),Math.max(0.002,Math.min(0.3,p.taille[0]||0.01)),Math.min(200,p.points.length*16),mat(p),lab,inf);}
      else if(p.forme==="fleche"){var pts=p.points.map(P);o=arrow(M,pts[0],pts[pts.length-1],p.couleur||"#E5484D",lab,inf,Math.max(0.003,Math.min(0.2,p.taille[0]||0.012)));}
      else{o=part(geo(p),mat(p),lab,inf,{p:P(p.pos),r:[p.rot[0]*D2R,p.rot[1]*D2R,p.rot[2]*D2R]});}
      
      if(p.groupe){if(!groups[p.groupe]){groups[p.groupe]=grp(p.groupe,"");g.add(groups[p.groupe]);}groups[p.groupe].add(o);}else g.add(o);
      if(p.id)byId[p.id]=o;if(lab&&tags.length<10&&p.forme!=="texte")tags.push({l:lab,o:o,p:null});});
    var bx=new T.Box3().setFromObject(g),c=bx.getCenter(V(0,0,0)),sz=bx.getSize(V(0,0,0)),k=Math.max(sz.x,sz.y,sz.z)||1;
    var wrap=new T.Group();g.position.sub(c);wrap.add(g);if(k>3||k<0.3)wrap.scale.setScalar(1.6/k);wrap.updateMatrixWorld(true);
    tags.forEach(function(t){t.p=new T.Box3().setFromObject(t.o).getCenter(V(0,0,0));t.o=null;});
    var an=(l.anim||[]).map(function(a){var o=byId[a.cible]||groups[a.cible];if(!o)return null;return {o:o,a:a,r0:o.rotation.clone(),p0:o.position.clone()};}).filter(Boolean);
    var ex=Object.keys(groups).map(function(k2){return groups[k2];});
    return {group:wrap,exp:ex.length>1?ex:null,expK:0.4,th:0.6,ph:1.15,speed:an.length?1:0,anim:an.length?function(t){an.forEach(function(x){var v=x.a.vitesse,ax=x.a.axe;
        if(x.a.type==="rotation")x.o.rotation[ax]=x.r0[ax]+t*v;else x.o.position[ax]=x.p0[ax]+Math.sin(t*v)*x.a.amplitude;});}:null,
      tags:tags,note:l.note||spec.note||""};}
  return levels(api,spec.niveaux.map(function(l,i){return {id:"pm"+i,name:l.nom,build:function(){return build(l);}};}));};
};
