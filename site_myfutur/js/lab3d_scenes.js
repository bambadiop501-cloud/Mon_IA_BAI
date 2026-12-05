/* My Futur : maquettes 3D procédurales des TP (biologie, chimie, électronique, informatique, architecture, ingénierie). */
window.MFLab3DScenes=function(T){"use strict";
var V=function(x,y,z){return new T.Vector3(x,y,z);};
var rnd=(function(){var s=7;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};})();
function part(g,mat,label,info,o){var m=new T.Mesh(g,mat);m.userData={label:label,info:info||""};if(o){if(o.p)m.position.copy(o.p);if(o.r)m.rotation.set(o.r[0],o.r[1],o.r[2]);if(o.s)m.scale.copy(o.s);if(o.np)m.userData.noPick=true;if(o.dir)m.userData.expDir=o.dir;}return m;}
function grp(label,info){var g=new T.Group();g.userData={label:label,info:info||""};return g;}
function tag(l,o,p){return {l:l,o:o,p:p||new T.Box3().setFromObject(o).getCenter(new T.Vector3())};}
function tex(w,h,draw){var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");draw(x,w,h);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function tube(pts,r,seg,mat,label,info,closed){var cu=new T.CatmullRomCurve3(pts,!!closed);return part(new T.TubeGeometry(cu,seg||64,r,10,!!closed),mat,label,info);}
function cyl(r1,r2,h,seg){return new T.CylinderGeometry(r1,r2,h,seg||32);}
function between(a,b,r,mat,label,info){var d=b.clone().sub(a),m=part(cyl(r,r,d.length(),16),mat,label,info);m.position.copy(a).add(b).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
var EXTRA={},curId="";
function levels(api,defs){/* chaque niveau construit son groupe à la demande */var root=new T.Group(),made={};defs=defs.concat((EXTRA[curId]||[]).map(function(f){return f(api);}).reduce(function(a,b){return a.concat(b);},[]));
  var out={root:root,levels:defs.map(function(d,i){return {id:d.id,name:d.name,go:function(){Object.keys(made).forEach(function(k){made[k].group.visible=false;});
    if(!made[i]){made[i]=d.build();made[i].group.userData.noPick=false;root.add(made[i].group);}made[i].group.visible=true;api.apply(made[i]);}};})};
  return out;}

/* ================================================================ BIOLOGIE */
function cellule(api){var M=api.M;return levels(api,[
 {id:"cell",name:"Cellule animale (coupe)",build:function(){var g=new T.Group(),ex=[],tags=[];
   var mem=part(new T.SphereGeometry(1,96,64,0.4,Math.PI*1.55),M({c:"#E9A9A0",r:0.35,cc:0.6,sh:0.6,shc:"#ffd9d2",op:0.55,ds:true}),"Membrane plasmique","Double couche de phospholipides avec des protéines : elle laisse entrer et sortir les substances de façon sélective.");g.add(mem);
   var cyto=part(new T.SphereGeometry(0.985,64,48,0.4,Math.PI*1.55),M({c:"#F4D7C9",r:0.6,op:0.18,ds:true}),"Cytoplasme","Gel aqueux (cytosol) où baignent les organites ; c'est là que se déroule la glycolyse.",{np:1});g.add(cyto);
   var nuc=grp("Noyau","Contient l'ADN (les chromosomes). Il commande la cellule en choisissant quels gènes sont lus.");
   nuc.add(part(new T.SphereGeometry(0.34,64,48,0.6,Math.PI*1.5),M({c:"#6F4AA8",r:0.4,cc:0.5,op:0.8,ds:true}),"Enveloppe nucléaire","Double membrane percée de pores qui laissent passer les ARN messagers."));
   nuc.add(part(new T.SphereGeometry(0.12,32,24),M({c:"#3B1F66",r:0.5}),"Nucléole","Il fabrique les ribosomes.",{p:V(0.05,0.04,0)}));
   var chrom=new T.MeshStandardMaterial({color:"#9C7BD0",roughness:0.6});for(var i=0;i<14;i++){var a=rnd()*6.28,b=rnd()*3.14,rr=0.12+rnd()*0.15,p=[];for(var k=0;k<7;k++)p.push(V(Math.cos(a+k*0.5)*rr*Math.sin(b),Math.sin(b+k*0.4)*rr,Math.sin(a+k*0.5)*rr*Math.cos(b)));var tt=tube(p,0.008,40,chrom,"Chromatine","L'ADN enroulé autour de protéines (histones). Avant la division, il se condense en chromosomes.");nuc.add(tt);}
   nuc.position.set(-0.1,0.05,0);g.add(nuc);ex.push(nuc);tags.push(tag("Noyau",nuc));
   // réticulum endoplasmique rugueux autour du noyau
   var rerM=M({c:"#4F7CC7",r:0.45,cc:0.4,ds:true}),rer=grp("Réticulum endoplasmique rugueux","Réseau de sacs aplatis couverts de ribosomes : il fabrique les protéines destinées à sortir de la cellule.");
   for(var j=0;j<5;j++){var tg=new T.TorusGeometry(0.42+j*0.06,0.012,8,80,Math.PI*1.1);var m=part(tg,rerM,"Réticulum endoplasmique rugueux",rer.userData.info,{r:[Math.PI/2+0.25*j,0.3*j,0.2]});m.scale.set(1,1,3.2);rer.add(m);}
   var ribG=new T.SphereGeometry(0.008,6,4),ribI=new T.InstancedMesh(ribG,new T.MeshStandardMaterial({color:"#2B2B6B"}),900),d=new T.Object3D();
   for(var q=0;q<900;q++){var th=rnd()*6.28,ph=rnd()*3.14,r2=0.45+rnd()*0.4;d.position.set(Math.cos(th)*Math.sin(ph)*r2,Math.cos(ph)*r2*0.8,Math.sin(th)*Math.sin(ph)*r2);if(d.position.x>0.25&&d.position.z>0)continue;d.updateMatrix();ribI.setMatrixAt(q,d.matrix);}
   ribI.userData={label:"Ribosomes",info:"Petites machines (ARN + protéines) qui lisent l'ARN messager et assemblent les acides aminés en protéines."};rer.add(ribI);rer.position.copy(nuc.position);g.add(rer);ex.push(rer);tags.push(tag("Réticulum",rer,V(0.25,0.45,-0.2)));
   // golgi
   var gol=grp("Appareil de Golgi","Il trie, modifie et emballe les protéines dans des vésicules (la « poste » de la cellule).");var gm=M({c:"#E0A230",r:0.4,cc:0.5,ds:true});
   for(var k2=0;k2<6;k2++){var gg=new T.SphereGeometry(0.3-k2*0.012,40,8,0,Math.PI*2,0.35,0.45);var gp=part(gg,gm,gol.userData.label,gol.userData.info,{p:V(0,-k2*0.035,0)});gp.scale.set(1,0.25,0.55);gol.add(gp);}
   for(var v=0;v<8;v++)gol.add(part(new T.SphereGeometry(0.022,12,8),gm,"Vésicule","Petit sac qui transporte des protéines vers la membrane ou les lysosomes.",{p:V(0.3*(rnd()-0.5),0.1+rnd()*0.1,0.15*(rnd()-0.5))}));
   gol.position.set(0.45,-0.2,-0.3);gol.rotation.set(0.3,0.6,0.4);g.add(gol);ex.push(gol);tags.push(tag("Golgi",gol));
   // mitochondries
   var mm=M({c:"#D9622B",r:0.4,cc:0.5,sh:0.3});for(var n=0;n<7;n++){var mi=part(new T.CapsuleGeometry(0.06,0.16,8,16),mm,"Mitochondrie","Centrale énergétique : elle fabrique l'ATP par la respiration cellulaire (glucose + O₂ → CO₂ + H₂O + énergie).");
     var a2=rnd()*6.28,r3=0.55+rnd()*0.3;mi.position.set(Math.cos(a2)*r3,(rnd()-0.5)*0.9,Math.sin(a2)*r3*0.9);if(mi.position.x>0.3&&mi.position.z>0.1)mi.position.x*=-1;mi.rotation.set(rnd()*3,rnd()*3,rnd()*3);g.add(mi);ex.push(mi);if(n===0)tags.push(tag("Mitochondrie",mi));}
   // lysosomes, centrioles, REL
   var lm=M({c:"#4E9A5B",r:0.4,cc:0.4});for(var z=0;z<6;z++){var ly=part(new T.SphereGeometry(0.045,20,14),lm,"Lysosome","Sac d'enzymes digestives : il recycle les déchets et les organites usés.",{p:V(-0.6+rnd()*0.4,-0.5+rnd()*0.9,-0.4+rnd()*0.3)});g.add(ly);ex.push(ly);if(!z)tags.push(tag("Lysosome",ly));}
   var cen=grp("Centrosome","Deux centrioles perpendiculaires (9 triplets de microtubules) : ils organisent le fuseau pendant la division.");var cm=M({c:"#9AA5B1",r:0.4,m:0.1});
   [0,1].forEach(function(o){var c1=new T.Group();for(var t=0;t<9;t++){var tb=part(cyl(0.006,0.006,0.09,8),cm,cen.userData.label,cen.userData.info);var an=t/9*6.28;tb.position.set(Math.cos(an)*0.028,0,Math.sin(an)*0.028);c1.add(tb);}if(o)c1.rotation.z=Math.PI/2;c1.position.x=o*0.07;cen.add(c1);});
   cen.position.set(0.2,0.45,-0.35);g.add(cen);ex.push(cen);tags.push(tag("Centrioles",cen));
   var relM=M({c:"#6BB3C9",r:0.45,cc:0.3});var rel=tube([V(-0.7,-0.3,0.3),V(-0.55,-0.45,0.1),V(-0.35,-0.5,0.3),V(-0.2,-0.65,0.1),V(0,-0.6,-0.2)],0.018,80,relM,"Réticulum endoplasmique lisse","Tubes sans ribosomes : il fabrique les lipides et détoxifie (très développé dans le foie).");g.add(rel);ex.push(rel);
   return {group:g,exp:ex,expK:0.9,tags:tags,note:"Coupe d'une cellule animale (environ 20 µm). Les proportions des organites sont respectées à peu près ; les ribosomes sont agrandis pour être visibles."};}},
 {id:"mito",name:"Mitochondrie en coupe",build:function(){var g=new T.Group(),ex=[];
   var outer=part(new T.CapsuleGeometry(0.5,1.4,16,48),M({c:"#E07B3F",r:0.35,cc:0.6,op:0.45,ds:true}),"Membrane externe","Lisse et perméable aux petites molécules.");outer.rotation.z=Math.PI/2;g.add(outer);
   var inner=part(new T.CapsuleGeometry(0.44,1.3,16,48),M({c:"#C9512A",r:0.5,op:0.35,ds:true}),"Espace intermembranaire","Les protons (H⁺) y sont pompés : ce gradient fait tourner l'ATP synthase.",{np:1});inner.rotation.z=Math.PI/2;g.add(inner);
   var cm=M({c:"#F2A65A",r:0.45,cc:0.5,ds:true});for(var i=0;i<9;i++){var x=-0.8+i*0.2,h=0.42+0.1*Math.sin(i);var cr=part(new T.CapsuleGeometry(0.02,h,4,12),cm,"Crête mitochondriale","Replis de la membrane interne qui multiplient la surface : c'est là que se fait la chaîne respiratoire.",{p:V(x,(i%2?0.12:-0.12),0)});cr.scale.set(1,1,14);g.add(cr);ex.push(cr);}
   var mat=part(new T.SphereGeometry(0.008,6,4),M({c:"#7A2E12"}),"Matrice","Liquide interne : cycle de Krebs, ADN et ribosomes propres à la mitochondrie.");mat.visible=false;
   var dna=part(new T.TorusGeometry(0.12,0.01,8,48),M({c:"#5B3FA8",r:0.4}),"ADN mitochondrial","Petit ADN circulaire (37 gènes chez l'humain), hérité de la mère.",{p:V(0.6,0.2,0.1),r:[1,0.3,0]});g.add(dna);ex.push(dna);
   var at=new T.InstancedMesh(new T.SphereGeometry(0.018,8,6),M({c:"#FFE08A",r:0.3,em:"#6b4a00",ei:0.3}),120),d=new T.Object3D();for(var k=0;k<120;k++){var ci=k%9;d.position.set(-0.8+ci*0.2+0.025,(rnd()-0.5)*0.6,(rnd()-0.5)*0.65);d.updateMatrix();at.setMatrixAt(k,d.matrix);}
   at.userData={label:"ATP synthase",info:"Petite turbine moléculaire : le flux de protons la fait tourner et elle fabrique l'ATP (environ 100 molécules par seconde)."};g.add(at);
   return {group:g,exp:ex,expK:0.6,tags:[tag("Membrane externe",outer,V(0,0.5,0.2)),tag("Crêtes",ex[3]),tag("ATP synthase",at,V(-0.38,0.2,0.3)),tag("ADN",dna)],note:"Une mitochondrie mesure environ 1 à 2 µm."};}},
 {id:"dna",name:"ADN : double hélice",build:function(){var g=new T.Group(),bp=24,rise=0.034*3,turn=2*Math.PI/10.5,R=0.1*3,pts1=[],pts2=[];
   var col={A:"#E5484D",T:"#3E8ED0",G:"#30A46C",C:"#F5B800"},seq="ATGCGTACCTGAAGTCCATGGCTA";
   for(var i=0;i<=bp*4;i++){var t=i/4,a=t*turn,y=t*rise-bp*rise/2;pts1.push(V(Math.cos(a)*R,y,Math.sin(a)*R));pts2.push(V(Math.cos(a+2.4)*R,y,Math.sin(a+2.4)*R));}
   var bb=M({c:"#C9CED6",r:0.3,m:0.2,cc:0.6});g.add(tube(pts1,0.028,400,bb,"Squelette sucre-phosphate","Alternance désoxyribose + phosphate ; les deux brins sont antiparallèles (5'→3' et 3'→5')."));g.add(tube(pts2,0.028,400,bb,"Squelette sucre-phosphate","Alternance désoxyribose + phosphate ; les deux brins sont antiparallèles."));
   var comp={A:"T",T:"A",G:"C",C:"G"};
   for(var b=0;b<bp;b++){var a2=b*turn,y2=b*rise-bp*rise/2,p1=V(Math.cos(a2)*R,y2,Math.sin(a2)*R),p2=V(Math.cos(a2+2.4)*R,y2,Math.sin(a2+2.4)*R),mid=p1.clone().lerp(p2,0.5),x=seq[b],c2=comp[x];
     var n1={A:"Adénine",T:"Thymine",G:"Guanine",C:"Cytosine"};var inf="Paire "+x+"–"+c2+" : "+(x==="A"||x==="T"?"2 liaisons hydrogène (A s'apparie toujours avec T).":"3 liaisons hydrogène (G s'apparie toujours avec C), plus solide.");
     g.add(between(p1,mid,0.018,M({c:col[x],r:0.4,cc:0.4}),n1[x],inf));g.add(between(mid,p2,0.018,M({c:col[c2],r:0.4,cc:0.4}),n1[c2],inf));}
   return {group:g,tags:[{l:"A – T",o:null,p:V(R,-bp*rise/2,0)},{l:"Squelette",o:null,p:pts1[40]},{l:"G – C",o:null,p:V(-R*0.2,-bp*rise/2+3*rise,0.1)}],
     anim:function(t){g.rotation.y=t*0.25;},note:"Un tour d'hélice = 10,5 paires de bases = 3,4 nm ; diamètre 2 nm. Séquence affichée : ATGCGTACC…"};}},
 {id:"neuron",name:"Neurone et synapse",build:function(){var g=new T.Group(),ex=[],cm=M({c:"#E7B6C9",r:0.4,cc:0.4,sh:0.4,shc:"#fff"});
   var soma=part(new T.IcosahedronGeometry(0.28,4),cm,"Corps cellulaire","Contient le noyau ; il additionne les signaux reçus par les dendrites.");soma.scale.set(1,0.85,1);g.add(soma);
   g.add(part(new T.SphereGeometry(0.1,24,16),M({c:"#6F4AA8",r:0.4}),"Noyau","ADN du neurone.",{p:V(0.02,0.02,0.18)}));
   function den(p,d,len,depth){var e=p.clone().add(d.clone().multiplyScalar(len));g.add(tube([p,p.clone().lerp(e,0.5).add(V(rnd()-0.5,rnd()-0.5,rnd()-0.5).multiplyScalar(len*0.2)),e],0.03*Math.pow(0.65,3-depth),24,cm,"Dendrite","Branche qui reçoit les messages des autres neurones."));
     if(depth>0)for(var i=0;i<2;i++){var nd=d.clone().add(V(rnd()-0.5,rnd()-0.5,rnd()-0.5)).normalize();den(e,nd,len*0.65,depth-1);}}
   for(var i=0;i<6;i++){var dd=V(-0.6-rnd()*0.4,(rnd()-0.5)*1.6,(rnd()-0.5)*1.4).normalize();den(dd.clone().multiplyScalar(0.25),dd,0.5,2);}
   var ax=part(cyl(0.03,0.03,3.2,16),M({c:"#E7B6C9",r:0.5}),"Axone","Long prolongement qui conduit le potentiel d'action jusqu'aux terminaisons (jusqu'à 1 m de long !).",{p:V(1.85,0,0),r:[0,0,Math.PI/2]});g.add(ax);
   var my=M({c:"#F5F0E1",r:0.35,cc:0.5,sh:0.4});for(var k=0;k<6;k++){var s=part(cyl(0.075,0.075,0.42,24),my,"Gaine de myéline","Isolant fabriqué par les cellules de Schwann : l'influx « saute » de nœud en nœud et va jusqu'à 100 fois plus vite.",{p:V(0.55+k*0.5,0,0),r:[0,0,Math.PI/2]});g.add(s);ex.push(s);}
   g.add(part(new T.SphereGeometry(0.035,12,8),M({c:"#E0457B",em:"#ff3a7a",ei:0.3}),"Nœud de Ranvier","Zone nue entre deux manchons de myéline, où le signal se régénère.",{p:V(0.8,0,0)}));
   var term=grp("Terminaison synaptique","Le bouton synaptique libère des neurotransmetteurs dans la fente synaptique (20 nm).");
   for(var b=0;b<4;b++){var a=(b-1.5)*0.35,tp=V(3.45+Math.cos(a)*0.3,Math.sin(a)*0.3,0);term.add(tube([V(3.4,0,0),tp],0.02,8,cm,term.userData.label,term.userData.info));term.add(part(new T.SphereGeometry(0.07,20,14),M({c:"#D77AA0",r:0.4,cc:0.4}),term.userData.label,term.userData.info,{p:tp}));}
   g.add(term);ex.push(term);
   var sig=part(new T.SphereGeometry(0.06,16,12),M({c:"#FFD23F",em:"#FFB000",ei:1.5}),"Potentiel d'action","Onde électrique (≈ +30 mV au sommet) qui parcourt l'axone.",{np:1});g.add(sig);
   return {group:g,exp:ex,expK:0.5,tags:[tag("Corps cellulaire",soma),tag("Axone",ax),tag("Myéline",ex[0]),tag("Synapse",term)],anim:function(t){var k=(t*0.6)%1;sig.position.set(0.3+k*3.1,0.1,0);},
     note:"Le signal (point jaune) avance plus vite sur un axone myélinisé (jusqu'à 120 m/s)."};}}]);}

/* ================================================================ CHIMIE */
var CPK={H:["#F2F2F2",0.12],C:["#333438",0.17],O:["#E0301E",0.16],N:["#3050F8",0.16],Cl:["#1FA34A",0.2],Na:["#AB5CF2",0.2],S:["#F0C419",0.19]};
var NOM={H:"Hydrogène",C:"Carbone",O:"Oxygène",N:"Azote",Cl:"Chlore",Na:"Sodium",S:"Soufre"};
function molecule(api,atoms,bonds,name,info){var g=new T.Group(),M=api.M;g.userData={label:name,info:info};
  atoms.forEach(function(a){var c=CPK[a[0]];g.add(part(new T.SphereGeometry(c[1],32,24),M({c:c[0],r:0.25,cc:0.8,ccr:0.15}),NOM[a[0]]+" ("+a[0]+")",name+" : "+info,{p:V(a[1],a[2],a[3])}));});
  bonds.forEach(function(b){var A=V(atoms[b[0]][1],atoms[b[0]][2],atoms[b[0]][3]),B=V(atoms[b[1]][1],atoms[b[1]][2],atoms[b[1]][3]),n=b[2]||1,d=B.clone().sub(A),off=d.clone().cross(Math.abs(d.y)<0.9*d.length()?V(0,1,0):V(1,0,0)).normalize().multiplyScalar(0.045);
    for(var k=0;k<n;k++){var o=off.clone().multiplyScalar(k-(n-1)/2);g.add(between(A.clone().add(o),B.clone().add(o),0.03,M({c:"#B9BEC5",r:0.3,m:0.3}),n===1?"Liaison simple":n===2?"Liaison double":"Liaison triple",n===1?"Un doublet d'électrons partagé.":n===2?"Deux doublets partagés : liaison plus courte et plus rigide.":"Trois doublets partagés."));}});
  return g;}
function chimie(api){var M=api.M;return levels(api,[
 {id:"titr",name:"Montage de titrage",build:function(){var g=new T.Group(),ex=[],glass=M({c:"#ffffff",r:0.05,tr:1,th:0.02,ior:1.5,ds:true}),steel=M({c:"#B8BDC4",r:0.25,m:1});
   var bench=part(api.RB(1.1,0.04,0.7,0.01),M({c:"#E9E6DF",r:0.6,tx:"concrete",rep:[2,2],tint:"#F2EFE8",bs:0.3}),"Paillasse","Plan de travail résistant aux produits chimiques.",{p:V(0.05,-0.02,0)});g.add(bench);
   var base=part(api.RB(0.5,0.03,0.32,0.008),M({c:"#2B2F36",r:0.6}),"Socle du support","Base lourde qui stabilise la potence.",{p:V(0,0.015,0)});g.add(base);
   var rod=part(cyl(0.008,0.008,1.1),steel,"Tige de la potence","Tige en acier sur laquelle on serre la pince.",{p:V(-0.18,0.55,-0.08)});g.add(rod);
   g.add(part(new T.BoxGeometry(0.2,0.02,0.02),steel,"Pince à burette","Elle tient la burette parfaitement verticale.",{p:V(-0.09,0.82,-0.04)}));
   var grad=tex(64,1024,function(x,w,h){x.clearRect(0,0,w,h);x.fillStyle="#123";x.font="bold 20px sans-serif";for(var i=0;i<=50;i++){var y=40+i*(h-80)/50;x.fillRect(0,y,i%5?18:34,i%5?2:3);if(i%10===0)x.fillText(String(i),36,y+7);}});
   var bur=part(cyl(0.012,0.012,0.62,32,1,true),M({c:"#fff",r:0.05,tr:1,th:0.01,ds:true}),"Burette graduée (50 mL)","Elle verse la solution titrante goutte à goutte ; on lit le volume au bas du ménisque, l'œil à hauteur. Précision ±0,05 mL.",{p:V(0,0.86,-0.04)});g.add(bur);
   var lbl=new T.Mesh(new T.CylinderGeometry(0.0125,0.0125,0.58,32,1,true,-0.6,1.2),new T.MeshBasicMaterial({map:grad,transparent:true,depthWrite:false}));lbl.position.copy(bur.position);lbl.userData.noPick=true;g.add(lbl);
   var men=part(new T.SphereGeometry(0.0105,24,8,0,Math.PI*2,Math.PI/2,Math.PI/2),M({c:"#2F6FD6",r:0.05,tr:0.5,op:0.85}),"Ménisque","Surface courbée du liquide : on lit le volume au bas du ménisque, l'œil à la même hauteur.",{p:V(0,1.16,-0.04),s:V(1,0.35,1)});g.add(men);
   var liq=part(cyl(0.0105,0.0105,0.4,24),M({c:"#2F6FD6",r:0.1,tr:0.6,th:0.02,op:0.85}),"Solution titrante","Solution de concentration connue (ex. soude NaOH à 0,10 mol/L).",{p:V(0,0.96,-0.04)});g.add(liq);
   g.add(part(cyl(0.004,0.002,0.05),glass,"Pointe de la burette","",{p:V(0,0.53,-0.04)}));g.add(part(new T.BoxGeometry(0.03,0.012,0.012),M({c:"#3A6BB8",r:0.4}),"Robinet","On le tourne pour régler le débit, puis goutte à goutte près de l'équivalence.",{p:V(0,0.565,-0.04)}));
   var er=[];for(var i=0;i<=20;i++){var t=i/20;er.push(new T.Vector2(t<0.7?0.075-0.002*t:0.075-(t-0.7)/0.3*0.055,t*0.16));}er.push(new T.Vector2(0.018,0.2));
   var erl=part(new T.LatheGeometry(er,48),glass,"Erlenmeyer","Il contient la solution à doser + quelques gouttes d'indicateur coloré. Sa forme évite les projections quand on agite.",{p:V(0,0.075,-0.04)});g.add(erl);
   var lq=[];for(var j=0;j<=8;j++){var tt=j/8;lq.push(new T.Vector2(0.072-0.002*tt,tt*0.06));}lq.push(new T.Vector2(0,0.06));
   var sol=part(new T.LatheGeometry(lq,48),M({c:"#E6559C",r:0.1,tr:0.5,th:0.05,op:0.9}),"Solution à doser + phénolphtaléine","Avec la phénolphtaléine, la solution devient rose quand le milieu est basique (pH > 8,2) : le changement de couleur repère l'équivalence.",{p:V(0,0.077,-0.04)});g.add(sol);
   var ag=part(new T.BoxGeometry(0.22,0.06,0.22),M({c:"#E8E9EC",r:0.4}),"Agitateur magnétique","Un barreau aimanté tourne dans l'erlenmeyer pour mélanger en continu.",{p:V(0,0.045,-0.04)});g.add(ag);erl.position.y+=0.06;sol.position.y+=0.06;
   var bar=part(new T.CapsuleGeometry(0.006,0.03,6,12),M({c:"#fff",r:0.3}),"Barreau aimanté","",{p:V(0,0.143,-0.04),r:[0,0,Math.PI/2]});g.add(bar);
   var drop=part(new T.SphereGeometry(0.006,12,8),M({c:"#2F6FD6",r:0.05,tr:0.5}),"Goutte","Une goutte ≈ 0,05 mL.",{np:1});g.add(drop);
   var bec=part(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(0.06,0),new T.Vector2(0.06,0.13),new T.Vector2(0.064,0.135)],48),glass,"Bécher de rinçage","Pour rincer la burette avec la solution titrante avant de la remplir.",{p:V(0.2,0.03,0.08)});g.add(bec);
   ex.push(bur,lbl,liq,erl,sol,bar);
   return {group:g,tags:[tag("Burette",bur),tag("Erlenmeyer",erl),tag("Agitateur",ag),tag("Potence",rod)],anim:function(t){var k=(t*0.8)%1;drop.position.set(0,0.52-k*0.3,-0.04);drop.visible=k<0.95;bar.rotation.y=t*8;},
     note:"À l'équivalence : n(acide) = n(base), donc Ca × Va = Cb × Vb,éq. On repère Vb,éq au changement de couleur (ou au saut de pH avec un pH-mètre)."};}},
 {id:"mol",name:"Molécules (modèle compact)",build:function(){var g=new T.Group(),tags=[];
   var w=molecule(api,[["O",0,0,0],["H",0.24,0.19,0],["H",-0.24,0.19,0]],[[0,1],[0,2]],"Eau H₂O","Molécule coudée (104,5°), polaire : d'où ses liaisons hydrogène et ses propriétés de solvant.");w.position.set(-1.6,0,0);g.add(w);tags.push({l:"H₂O",o:null,p:V(-1.6,-0.35,0)});
   var co=molecule(api,[["C",0,0,0],["O",0.29,0,0],["O",-0.29,0,0]],[[0,1,2],[0,2,2]],"Dioxyde de carbone CO₂","Molécule linéaire (180°) : ses deux liaisons doubles C=O se compensent, elle est apolaire.");co.position.set(-0.8,0,0);g.add(co);tags.push({l:"CO₂",o:null,p:V(-0.8,-0.35,0)});
   var me=molecule(api,[["C",0,0,0],["H",0.21,0.21,0.21],["H",-0.21,-0.21,0.21],["H",-0.21,0.21,-0.21],["H",0.21,-0.21,-0.21]],[[0,1],[0,2],[0,3],[0,4]],"Méthane CH₄","Géométrie tétraédrique : angles de 109,5° entre les liaisons C–H.");g.add(me);tags.push({l:"CH₄",o:null,p:V(0,-0.4,0)});
   var et=molecule(api,[["C",0,0,0],["C",0.3,0.17,0],["O",0.6,0,0],["H",0.82,0.12,0],["H",-0.05,-0.12,0.24],["H",-0.05,-0.12,-0.24],["H",-0.25,0.12,0],["H",0.35,0.3,0.24],["H",0.35,0.3,-0.24]],
     [[0,1],[1,2],[2,3],[0,4],[0,5],[0,6],[1,7],[1,8]],"Éthanol C₂H₅OH","Alcool : le groupe –OH (hydroxyle) le rend soluble dans l'eau.");et.position.set(0.8,0,0);g.add(et);tags.push({l:"C₂H₅OH",o:null,p:V(1.1,-0.35,0)});
   var bz=[],bb=[];for(var i=0;i<6;i++){var a=i*Math.PI/3;bz.push(["C",Math.cos(a)*0.28,Math.sin(a)*0.28,0]);}for(var j=0;j<6;j++){var a2=j*Math.PI/3;bz.push(["H",Math.cos(a2)*0.5,Math.sin(a2)*0.5,0]);bb.push([j,(j+1)%6,j%2?1:2]);bb.push([j,j+6]);}
   var ben=molecule(api,bz,bb,"Benzène C₆H₆","Cycle plan de 6 carbones ; les électrons sont délocalisés (toutes les liaisons C–C ont la même longueur, 140 pm).");ben.position.set(2.1,0,0);g.add(ben);tags.push({l:"C₆H₆",o:null,p:V(2.1,-0.6,0)});
   return {group:g,tags:tags,exp:[w,co,me,et,ben],expK:0.4,anim:function(t){g.children.forEach(function(c,i){c.rotation.y=t*0.5+i;});},note:"Couleurs conventionnelles (CPK) : C noir, H blanc, O rouge, N bleu. Rayons à l'échelle approximative."};}},
 {id:"atom",name:"Atome de carbone (modèle de Bohr)",build:function(){var g=new T.Group(),pr=M({c:"#E5484D",r:0.3,cc:0.6}),ne=M({c:"#8D99A6",r:0.3,cc:0.6}),nuc=grp("Noyau (6 protons, 6 neutrons)","Le noyau concentre presque toute la masse ; il est 100 000 fois plus petit que l'atome.");
   for(var i=0;i<12;i++){var p=V(rnd()-0.5,rnd()-0.5,rnd()-0.5).normalize().multiplyScalar(0.11*Math.cbrt(rnd()+0.2));nuc.add(part(new T.SphereGeometry(0.07,20,14),i%2?pr:ne,i%2?"Proton":"Neutron",i%2?"Charge +1, masse ≈ 1,67×10⁻²⁷ kg. Leur nombre (Z = 6) définit l'élément carbone.":"Charge nulle, masse proche du proton. Le carbone 12 a 6 neutrons, le carbone 14 en a 8.",{p:p}));}
   g.add(nuc);var em=M({c:"#3FA7FF",em:"#3FA7FF",ei:0.8,r:0.2}),orbM=new T.MeshBasicMaterial({color:"#7FB8E6",transparent:true,opacity:0.5}),els=[];
   [[0.55,2],[1.0,4]].forEach(function(sh,k){var o=new T.Mesh(new T.TorusGeometry(sh[0],0.004,6,160),orbM);o.rotation.x=Math.PI/2;o.userData={label:k?"Couche L (n = 2)":"Couche K (n = 1)",info:k?"4 électrons de valence : le carbone forme 4 liaisons covalentes.":"Couche interne complète : 2 électrons.",noPick:true};g.add(o);
     for(var e=0;e<sh[1];e++){var el=part(new T.SphereGeometry(0.045,16,12),em,"Électron","Charge −1, 1 836 fois plus léger qu'un proton. Structure électronique du carbone : (K)²(L)⁴.");el.userData.sh=sh[0];el.userData.ph=e/sh[1]*6.28;el.userData.sp=k?0.8:1.3;g.add(el);els.push(el);}});
   return {group:g,tags:[tag("Noyau",nuc),{l:"Couche K",o:null,p:V(0.55,0,0)},{l:"Couche L",o:null,p:V(-1,0,0)}],anim:function(t){els.forEach(function(e){var a=e.userData.ph+t*e.userData.sp;e.position.set(Math.cos(a)*e.userData.sh,0,Math.sin(a)*e.userData.sh);});nuc.rotation.y=t*0.2;},
     note:"Modèle de Bohr : simple et utile au lycée. En réalité les électrons forment des nuages de probabilité (orbitales)."};}},
 {id:"nacl",name:"Cristal de sel NaCl",build:function(){var g=new T.Group(),n=4,a=0.28,na=M({c:"#AB5CF2",r:0.3,cc:0.6}),cl=M({c:"#1FA34A",r:0.3,cc:0.6});
   for(var x=0;x<n;x++)for(var y=0;y<n;y++)for(var z=0;z<n;z++){var isNa=(x+y+z)%2===0;g.add(part(new T.SphereGeometry(isNa?0.07:0.12,20,14),isNa?na:cl,isNa?"Ion sodium Na⁺":"Ion chlorure Cl⁻",isNa?"Na a perdu un électron. Chaque Na⁺ est entouré de 6 Cl⁻.":"Cl a gagné un électron. Chaque Cl⁻ est entouré de 6 Na⁺.",{p:V((x-1.5)*a,(y-1.5)*a,(z-1.5)*a)}));}
   return {group:g,tags:[{l:"Cl⁻",o:null,p:V(-1.5*a,-1.5*a,1.5*a)},{l:"Na⁺",o:null,p:V(-0.5*a,-1.5*a,1.5*a)}],note:"Réseau cubique à faces centrées : arête de la maille 564 pm. Cohésion assurée par l'attraction électrique entre ions."};}}]);}

/* ================================================================ ÉLECTRONIQUE */
function elec(api){var M=api.M;return levels(api,[
 {id:"bb",name:"Circuit sur plaque d'essai",build:function(){var g=new T.Group(),ex=[],tags=[];
   var holes=tex(1024,360,function(x,w,h){x.fillStyle="#F2F0EA";x.fillRect(0,0,w,h);x.fillStyle="#3a3a3a";for(var c=0;c<30;c++)for(var r=0;r<14;r++){var yy=r<2?16+r*22:r<12?88+(r-2)*22+(r>6?24:0):h-60+(r-12)*22;x.fillRect(22+c*33,yy,8,8);}
     x.fillStyle="#D33";x.fillRect(10,10,w-20,3);x.fillStyle="#36C";x.fillRect(10,58,w-20,3);x.fillStyle="#bbb";x.fillRect(0,h/2-6,w,12);});
   var board=part(new T.BoxGeometry(1.65,0.06,0.58),[M({c:"#EEECE6",r:0.6}),M({c:"#EEECE6",r:0.6}),new T.MeshStandardMaterial({map:holes,roughness:0.7}),M({c:"#EEECE6"}),M({c:"#EEECE6"}),M({c:"#EEECE6"})],"Plaque d'essai (breadboard)","Les trous d'une même colonne de 5 sont reliés à l'intérieur ; les lignes + et − sur les bords servent d'alimentation. On monte sans soudure.");g.add(board);
   var bat=new T.Group();bat.add(part(api.RB(0.26,0.45,0.17,0.02),M({c:"#1D1F24",r:0.5,cc:0.4}),"Pile 9 V","Générateur : il impose une tension de 9 V entre ses bornes. Le courant sort par la borne +.",{p:V(0,0.225,0)}));
   bat.add(part(new T.BoxGeometry(0.262,0.2,0.172),M({c:"#C9A227",r:0.35,m:0.4}),"Pile 9 V","",{p:V(0,0.08,0)}));bat.add(part(cyl(0.025,0.025,0.03,6),M({c:"#C9CDD2",m:1,r:0.3}),"Borne −","",{p:V(-0.05,0.465,0)}));bat.add(part(cyl(0.02,0.02,0.03,24),M({c:"#C9CDD2",m:1,r:0.3}),"Borne +","",{p:V(0.05,0.465,0)}));
   bat.position.set(-1.05,0,0);g.add(bat);ex.push(bat);tags.push(tag("Pile 9 V",bat));
   // résistance 330 Ω : orange orange marron or
   var res=new T.Group(),body=M({c:"#D8C59A",r:0.5,cc:0.3});res.add(part(new T.CapsuleGeometry(0.035,0.12,8,16),body,"Résistance 330 Ω","Elle limite le courant pour protéger la DEL : I = (9 − 2) / 330 ≈ 21 mA. Code couleur : orange (3), orange (3), marron (×10), or (±5 %).",{r:[0,0,Math.PI/2]}));
   ["#F28C28","#F28C28","#7B4A2A","#D4AF37"].forEach(function(cc,i){res.add(part(cyl(0.037,0.037,0.012,24),M({c:cc,r:0.4,m:i===3?0.8:0}),"Résistance 330 Ω","Code couleur : orange (3), orange (3), marron (×10), or (±5 %) → 33 × 10 = 330 Ω.",{p:V(-0.05+i*0.03+(i===3?0.015:0),0,0),r:[0,0,Math.PI/2]}));});
   var leadM=M({c:"#C9CDD2",m:1,r:0.25});res.add(part(cyl(0.004,0.004,0.12),leadM,"Patte","",{p:V(-0.13,-0.05,0),r:[0,0,0.9]}));res.add(part(cyl(0.004,0.004,0.12),leadM,"Patte","",{p:V(0.13,-0.05,0),r:[0,0,-0.9]}));
   res.position.set(-0.2,0.1,0.05);g.add(res);ex.push(res);tags.push(tag("Résistance",res));
   var led=new T.Group(),lm=M({c:"#FF2A2A",r:0.08,tr:0.6,th:0.05,em:"#FF1A1A",ei:0.9});led.add(part(new T.CapsuleGeometry(0.028,0.04,10,24),lm,"DEL rouge","Diode électroluminescente : elle ne laisse passer le courant que de l'anode (patte longue) vers la cathode (méplat). Tension de seuil ≈ 2 V.",{p:V(0,0.1,0)}));
   led.add(part(cyl(0.032,0.032,0.012,24),lm,"DEL rouge","Le bord plat (méplat) indique la cathode.",{p:V(0,0.065,0)}));led.add(part(cyl(0.003,0.003,0.11),leadM,"Anode (+)","Patte la plus longue.",{p:V(0.012,0.01,0)}));led.add(part(cyl(0.003,0.003,0.09),leadM,"Cathode (−)","Patte la plus courte.",{p:V(-0.012,0.02,0)}));
   var glow=new T.PointLight(0xff2a2a,0.6,0.6);glow.position.y=0.12;led.add(glow);led.position.set(0.35,0.03,0.05);g.add(led);ex.push(led);tags.push(tag("DEL",led));
   var wm=[M({c:"#D62828",r:0.5}),M({c:"#1D1D1D",r:0.5}),M({c:"#2D6CDF",r:0.5})];
   g.add(tube([V(-0.99,0.47,0),V(-0.9,0.6,0),V(-0.6,0.4,0.05),V(-0.33,0.06,0.05)],0.012,40,wm[0],"Fil rouge (+)","Relie la borne + de la pile à la résistance."));
   g.add(tube([V(-0.32,0.06,0.05),V(-0.32,0.06,0.18),V(0.0,0.06,0.18)],0.01,20,wm[2],"Fil de liaison","Relie la résistance à l'anode de la DEL.").translateY(0));
   g.add(tube([V(0.34,0.04,0.05),V(0.5,0.12,0.15),V(0,0.4,0.3),V(-1.1,0.6,0.1),V(-1.1,0.47,0)],0.012,60,wm[1],"Fil noir (−)","Retour du courant de la cathode vers la borne − de la pile."));
   return {group:g,exp:ex,expK:0.5,tags:tags,note:"Loi d'Ohm : U = R × I. Loi des mailles : 9 V = U(R) + U(DEL) ≈ 7 V + 2 V."};}},
 {id:"res",name:"Résistance en coupe",build:function(){var g=new T.Group(),ex=[];
   var core=part(cyl(0.18,0.18,1.2,48),M({c:"#F3EEE4",r:0.7}),"Support en céramique","Isolant électrique qui supporte la couche résistive et évacue la chaleur.",{r:[0,0,Math.PI/2]});g.add(core);ex.push(core);
   var pts=[];for(var i=0;i<=300;i++){var t=i/300,a=t*Math.PI*2*9;pts.push(V(-0.5+t,Math.cos(a)*0.186,Math.sin(a)*0.186));}
   var film=tube(pts,0.012,600,M({c:"#2E2A26",r:0.5,m:0.3}),"Couche de carbone (ou film métallique)","Film résistif gravé en spirale : plus la spirale est longue et fine, plus la résistance est grande (R = ρ × L / S).");g.add(film);ex.push(film);
   [-1,1].forEach(function(s){var cap=part(cyl(0.21,0.21,0.14,48),M({c:"#C9CDD2",m:1,r:0.25}),"Capuchon métallique","Il fait le contact entre le film et la patte.",{p:V(s*0.6,0,0),r:[0,0,Math.PI/2],dir:[s*0.6,0,0]});g.add(cap);ex.push(cap);
     var lead=part(cyl(0.025,0.025,0.8),M({c:"#C9CDD2",m:1,r:0.2}),"Patte (fil étamé)","",{p:V(s*1.06,0,0),r:[0,0,Math.PI/2],dir:[s,0,0]});g.add(lead);ex.push(lead);});
   var coat=part(new T.CylinderGeometry(0.23,0.23,1.15,48,1,true,0,Math.PI*1.3),M({c:"#D8C59A",r:0.5,op:0.5,ds:true}),"Vernis de protection","Enrobage isolant sur lequel sont peints les anneaux de couleur.",{r:[0,0,Math.PI/2],dir:[0,0.7,0]});g.add(coat);ex.push(coat);
   return {group:g,exp:ex,expK:0.6,tags:[tag("Spirale résistive",film,V(0,0.2,0.1)),tag("Céramique",core,V(-0.3,-0.18,0.1)),tag("Capuchon",ex[2])]};}},
 {id:"led",name:"DEL en coupe",build:function(){var g=new T.Group(),ex=[],met=M({c:"#C9CDD2",m:1,r:0.25});
   var dome=part(new T.CapsuleGeometry(0.28,0.5,16,48),M({c:"#ff5a5a",r:0.05,tr:0.85,th:0.3,ior:1.5,op:0.6}),"Lentille en époxy","Résine transparente qui protège la puce et concentre la lumière.",{p:V(0,0.55,0),dir:[0,0.9,0]});g.add(dome);ex.push(dome);
   var cath=new T.Group();cath.add(part(new T.BoxGeometry(0.08,1.1,0.05),met,"Cathode (−) : enclume","Grande électrode qui porte la puce dans une coupelle réfléchissante.",{p:V(-0.1,0.05,0)}));
   cath.add(part(new T.CylinderGeometry(0.13,0.07,0.08,32,1,true),M({c:"#E9ECEF",m:1,r:0.1,ds:true}),"Coupelle réfléchissante","Elle renvoie la lumière vers le haut.",{p:V(-0.06,0.62,0)}));g.add(cath);ex.push(cath);
   var chip=part(new T.BoxGeometry(0.06,0.03,0.06),M({c:"#FF2020",em:"#FF2020",ei:2,r:0.3}),"Puce semi-conductrice (jonction PN)","Les électrons et les trous se recombinent à la jonction et émettent des photons. La couleur dépend du matériau (rouge : AlGaInP).",{p:V(-0.06,0.6,0),dir:[0,0.25,0]});g.add(chip);ex.push(chip);
   var anode=part(new T.BoxGeometry(0.05,1.25,0.05),met,"Anode (+) : poteau","Patte la plus longue, reliée à la puce par un fil d'or.",{p:V(0.12,-0.02,0),dir:[0.4,0,0]});g.add(anode);ex.push(anode);
   var wire=tube([V(-0.06,0.62,0),V(0.02,0.75,0),V(0.12,0.6,0)],0.006,24,M({c:"#E8C35A",m:1,r:0.2}),"Fil d'or","Fil de 25 µm qui relie la puce à l'anode.");g.add(wire);
   var light=new T.PointLight(0xff3030,1.2,2);light.position.set(-0.06,0.7,0);g.add(light);
   return {group:g,exp:ex,expK:0.6,tags:[tag("Puce",chip),tag("Époxy",dome,V(0.2,0.8,0)),tag("Anode",anode),tag("Cathode",cath)]};}}]);}

/* ================================================================ INFORMATIQUE */
function info(api){var M=api.M;return levels(api,[
 {id:"pc",name:"Unité centrale",build:function(){var g=new T.Group(),ex=[],tags=[],alu=M({c:"#6B7380",r:0.38,m:0.75,tx:"brushed",rep:[2,2]}),RB=api.RB;
   var pcb=tex(512,512,function(x,w,h){x.fillStyle="#18321F";x.fillRect(0,0,w,h);x.strokeStyle="#3E7A4E";x.lineWidth=2;for(var i=0;i<120;i++){x.beginPath();var a=rnd()*w,b=rnd()*h;x.moveTo(a,b);x.lineTo(a+(rnd()-0.5)*160,b);x.lineTo(a+(rnd()-0.5)*160,b+(rnd()-0.5)*160);x.stroke();}x.fillStyle="#C9A227";for(var k=0;k<60;k++)x.fillRect(rnd()*w,rnd()*h,6,6);});
   var cas=new T.Group();cas.add(part(new T.BoxGeometry(0.02,0.46,0.45),alu,"Boîtier","Il protège les composants et guide le flux d'air.",{p:V(-0.1,0.23,0)}));cas.add(part(new T.BoxGeometry(0.22,0.02,0.45),alu,"Boîtier","",{p:V(0,0.01,0)}));cas.add(part(new T.BoxGeometry(0.22,0.02,0.45),alu,"Boîtier","",{p:V(0,0.45,0)}));
   cas.add(part(new T.BoxGeometry(0.22,0.46,0.02),alu,"Façade","",{p:V(0,0.23,0.225)}));cas.add(part(new T.BoxGeometry(0.22,0.46,0.02),alu,"Arrière (ports)","",{p:V(0,0.23,-0.225)}));
   var glass=part(new T.BoxGeometry(0.005,0.44,0.43),M({c:"#9FB4C7",r:0.05,tr:0.9,th:0.005,op:0.35}),"Panneau vitré","",{p:V(0.11,0.23,0),dir:[0.8,0,0]});g.add(glass);ex.push(glass);g.add(cas);
   var mb=part(new T.BoxGeometry(0.008,0.3,0.3),[M({c:"#ffffff",r:0.5,tx:"pcb",cc:0.4}),M({c:"#18321F"}),M({c:"#18321F"}),M({c:"#18321F"}),M({c:"#18321F"}),M({c:"#18321F"})],"Carte mère","Elle relie tous les composants par des pistes de cuivre (bus) et distribue l'alimentation.",{p:V(-0.085,0.28,-0.05)});g.add(mb);ex.push(mb);tags.push(tag("Carte mère",mb,V(-0.08,0.38,-0.15)));
   var cool=new T.Group();for(var f=0;f<16;f++)cool.add(part(new T.BoxGeometry(0.07,0.09,0.002),M({c:"#C9CDD2",m:1,r:0.3}),"Ventirad du processeur","Ailettes + ventilateur : il évacue jusqu'à 100 W de chaleur du processeur.",{p:V(0,0,-0.04+f*0.0055)}));
   var fan=part(cyl(0.042,0.042,0.012,24),M({c:"#1B1D21",r:0.5}),"Ventilateur","",{p:V(0.04,0,0),r:[0,0,Math.PI/2]});cool.add(fan);cool.position.set(-0.04,0.34,-0.02);g.add(cool);ex.push(cool);tags.push(tag("Processeur + ventirad",cool));
   var ram=new T.Group();for(var r=0;r<2;r++)ram.add(part(new T.BoxGeometry(0.035,0.006,0.13),M({c:"#2E5BA8",r:0.35,m:0.5}),"Mémoire vive (RAM)","Mémoire rapide mais volatile : elle garde les programmes en cours d'exécution et s'efface à l'extinction.",{p:V(0,r*0.012,0),r:[0,0,Math.PI/2]}));ram.position.set(-0.06,0.34,0.07);g.add(ram);ex.push(ram);tags.push(tag("RAM",ram));
   var gpu=part(RB(0.04,0.11,0.27,0.004),M({c:"#3A3F48",r:0.3,m:0.6}),"Carte graphique","Processeur graphique avec des milliers de petits cœurs : affichage, jeux, calcul d'IA.",{p:V(-0.05,0.18,-0.03),dir:[0.5,0,0]});g.add(gpu);ex.push(gpu);tags.push(tag("Carte graphique",gpu));
   var psu=part(RB(0.15,0.08,0.14,0.006),M({c:"#15171A",r:0.5,m:0.3}),"Alimentation","Elle transforme le 230 V alternatif du secteur en 12 V, 5 V et 3,3 V continus.",{p:V(0,0.06,-0.15)});g.add(psu);ex.push(psu);tags.push(tag("Alimentation",psu));
   var ssd=part(new T.BoxGeometry(0.004,0.022,0.08),M({c:"#203A6B",r:0.4}),"SSD M.2","Stockage permanent sans pièce mobile (mémoire flash) : système, logiciels, fichiers.",{p:V(-0.078,0.22,0.09)});g.add(ssd);ex.push(ssd);tags.push(tag("SSD",ssd));
   return {group:g,exp:ex,expK:1.1,th:1.3,ph:1.25,tags:tags,anim:function(t){fan.rotation.y=t*12;},note:"Chaîne de traitement : l'entrée (clavier) → le processeur calcule avec la RAM → le stockage garde → la sortie (écran)."};}},
 {id:"cpu",name:"Processeur",build:function(){var g=new T.Group(),ex=[];
   var die=tex(512,512,function(x,w,h){x.fillStyle="#2C1B4A";x.fillRect(0,0,w,h);var cols=["#5B4AA0","#7A63C9","#3D6FB0","#9C7A3C"];for(var i=0;i<4;i++)for(var j=0;j<2;j++){x.fillStyle=cols[(i+j)%2];x.fillRect(20+i*120,20+j*150,110,140);x.fillStyle="rgba(255,255,255,.18)";for(var k=0;k<14;k++)x.fillRect(26+i*120,26+j*150+k*10,98,3);}
     x.fillStyle="#9C7A3C";x.fillRect(20,330,470,70);x.fillStyle="#3D6FB0";x.fillRect(20,410,470,80);x.fillStyle="#fff";x.font="bold 22px sans-serif";x.fillText("CŒURS",200,180);x.fillText("CACHE L3",190,372);x.fillText("GPU / CONTRÔLEURS",150,455);});
   var sub=part(new T.BoxGeometry(1.2,0.04,1.2),M({c:"#1F6B3A",r:0.5}),"Substrat","Circuit imprimé multicouche qui relie la puce aux broches.",{p:V(0,0,0)});g.add(sub);
   var pins=new T.InstancedMesh(new T.BoxGeometry(0.012,0.01,0.012),M({c:"#D4AF37",m:1,r:0.2}),1600),d=new T.Object3D(),n=0;for(var i=0;i<40;i++)for(var j=0;j<40;j++){d.position.set(-0.57+i*0.029,-0.025,-0.57+j*0.029);d.updateMatrix();pins.setMatrixAt(n++,d.matrix);}
   pins.userData={label:"Contacts (LGA)","info":"Plus de 1 000 contacts dorés relient le processeur à la carte mère."};g.add(pins);
   var dm=part(new T.BoxGeometry(0.5,0.02,0.5),[M({c:"#222"}),M({c:"#222"}),new T.MeshPhysicalMaterial({map:die,roughness:0.2,metalness:0.3,clearcoat:1}),M({c:"#222"}),M({c:"#222"}),M({c:"#222"})],"Puce (die) en silicium","Environ 100 mm² gravés en quelques nanomètres : des milliards de transistors organisés en cœurs, caches et contrôleurs.",{p:V(0,0.03,0),dir:[0,0.6,0]});g.add(dm);ex.push(dm);
   var ihs=part(new T.BoxGeometry(0.95,0.06,0.95),M({c:"#C9CDD2",m:1,r:0.3}),"Capot (IHS)","Plaque métallique qui répartit la chaleur vers le ventirad.",{p:V(0,0.08,0),dir:[0,1.6,0]});g.add(ihs);ex.push(ihs);
   return {group:g,exp:ex,expK:0.6,depth0:0,tags:[tag("Capot",ihs),tag("Puce",dm),{l:"Substrat",o:null,p:V(0.55,0,0.55)}],note:"Écarte les pièces (vue éclatée) pour voir la puce et ses cœurs."};}},
 {id:"mos",name:"Transistor MOSFET",build:function(){var g=new T.Group(),ex=[];
   var p=part(new T.BoxGeometry(2,0.6,1),M({c:"#7D8FA8",r:0.6}),"Substrat dopé P","Silicium où les porteurs majoritaires sont des « trous ».",{p:V(0,-0.3,0)});g.add(p);
   [-1,1].forEach(function(s){var w=part(new T.BoxGeometry(0.5,0.25,0.9),M({c:"#4F7CC7",r:0.5}),s<0?"Source (N+)":"Drain (N+)",s<0?"Zone riche en électrons d'où ils partent.":"Zone où les électrons sont collectés.",{p:V(s*0.7,-0.12,0)});g.add(w);
     var ct=part(new T.BoxGeometry(0.2,0.5,0.4),M({c:"#C9CDD2",m:1,r:0.25}),s<0?"Contact de source":"Contact de drain","",{p:V(s*0.7,0.25,0),dir:[0,0.8,0]});g.add(ct);ex.push(ct);});
   var ox=part(new T.BoxGeometry(0.9,0.04,0.9),M({c:"#E8F1F8",r:0.1,tr:0.6,op:0.7}),"Oxyde de grille (isolant)","Couche de quelques atomes d'épaisseur qui isole la grille du canal.",{p:V(0,0.02,0),dir:[0,0.6,0]});g.add(ox);ex.push(ox);
   var gate=part(new T.BoxGeometry(0.9,0.25,0.9),M({c:"#B04A3A",r:0.4,m:0.2}),"Grille","Une tension positive sur la grille attire des électrons et crée un canal entre source et drain : le transistor conduit (1). Sans tension, il bloque (0).",{p:V(0,0.17,0),dir:[0,1.2,0]});g.add(gate);ex.push(gate);
   var ch=part(new T.BoxGeometry(0.9,0.04,0.86),M({c:"#3FA7FF",em:"#3FA7FF",ei:0.4,op:0.8}),"Canal N","Fine couche d'électrons qui apparaît sous la grille quand elle est polarisée.",{p:V(0,-0.02,0)});g.add(ch);
   var els=[];for(var e=0;e<12;e++){var el=part(new T.SphereGeometry(0.025,10,8),M({c:"#FFD23F",em:"#FFB000",ei:1}),"Électron","",{np:1});g.add(el);els.push(el);}
   return {group:g,exp:ex,expK:0.6,tags:[tag("Grille",gate),tag("Source",g.children[1]),tag("Drain",g.children[3]),tag("Canal",ch,V(0,-0.02,0.45))],
     anim:function(t){var on=Math.sin(t*0.8)>0;ch.visible=on;api.status(on?"Grille à +1 V : le transistor conduit → 1":"Grille à 0 V : le transistor bloque → 0");els.forEach(function(el,i){var k=((t*0.5+i/12)%1);el.visible=on;el.position.set(-0.7+k*1.4,-0.03,(i%3-1)*0.25);});},
     note:"Un processeur contient des milliards de ces interrupteurs. Combinés, ils forment les portes logiques (ET, OU, NON) qui calculent en binaire."};}}]);}

/* ================================================================ ARCHITECTURE */
function archi(api){var M=api.M;return levels(api,[
 {id:"house",name:"Maison R+1 (structure en couches)",build:function(){var g=new T.Group(),W=8,D=6,H=3,lay=function(n,c){return {id:n,name:n,c:c,objs:[]};},Lf=lay("Fondations","#8C8C8C"),Ls=lay("Structure béton armé","#B9B4A8"),Lw=lay("Murs et cloisons","#D9C9A8"),Lm=lay("Menuiseries","#6B8FB5"),Lr=lay("Toiture","#8E3B2E");
   var conc=M({c:"#B9B4A8",r:0.85,tx:"concrete",rep:[1.5,1.5],tint:"#E4E0D8"}),block=M({c:"#E9E2D3",r:0.92,tx:"concrete",rep:[2,1],tint:"#F4EFE4",bs:0.6}),wood=M({c:"#9A6B3F",r:0.7,tx:"wood",rep:[1,0.3]}),tile=M({c:"#9E4A35",r:0.6,tx:"brick",rep:[3,2],tint:"#C46A4E"}),glass=M({c:"#9FC2DE",r:0.05,tr:0.85,op:0.45}),frame=M({c:"#F0F0F0",r:0.4});
   function add(o,l){g.add(o);l.objs.push(o);return o;}
   // fondations : semelles filantes + longrines
   [[0,-D/2,W,0.6],[0,D/2,W,0.6],[-W/2,0,0.6,D],[W/2,0,0.6,D]].forEach(function(f){add(part(new T.BoxGeometry(f[2],0.4,f[3]),conc,"Semelle filante","Elle répartit le poids du bâtiment sur le sol (≈ 0,8 m sous le terrain fini, hors gel).",{p:V(f[0],-0.6,f[1])}),Lf);});
   add(part(new T.BoxGeometry(W+0.4,0.15,D+0.4),M({c:"#7E7A72",r:0.95}),"Dallage","Dalle de béton sur hérisson de cailloux et film anti-humidité.",{p:V(0,-0.08,0)}),Lf);
   // poteaux + poutres + dalle
   var cols=[[-W/2,-D/2],[0,-D/2],[W/2,-D/2],[-W/2,D/2],[0,D/2],[W/2,D/2]];
   [0,1].forEach(function(lv){cols.forEach(function(c){add(part(new T.BoxGeometry(0.25,H,0.25),conc,"Poteau en béton armé","Il descend les charges verticales vers les fondations (section courante 25 × 25 cm, 4 HA12 + cadres).",{p:V(c[0],lv*H+H/2,c[1]),dir:[0,lv*1.5,0]}),Ls);});
     [[0,-D/2,W,0.25],[0,D/2,W,0.25],[-W/2,0,0.25,D],[W/2,0,0.25,D],[0,0,0.25,D]].forEach(function(b){add(part(new T.BoxGeometry(b[2],0.4,b[3]),conc,"Poutre / chaînage","Elle reprend la dalle et transmet son poids aux poteaux (hauteur ≈ portée / 12).",{p:V(b[0],(lv+1)*H-0.2,b[1]),dir:[0,(lv+1)*1.5,0]}),Ls);});
     if(lv===0)add(part(new T.BoxGeometry(W+0.25,0.16,D+0.25),conc,"Dalle de l'étage","Dalle pleine en béton armé de 16 cm (ou hourdis).",{p:V(0,H-0.08,0),dir:[0,1.5,0]}),Ls);});
   // murs en parpaings avec ouvertures
   function wall(x,z,len,rot,lv,hole){var gw=new T.Group();var seg=hole?[[-len/2,hole[0]],[hole[1],len/2]]:[[-len/2,len/2]];
     seg.forEach(function(s){var l=s[1]-s[0];if(l<=0.01)return;gw.add(part(new T.BoxGeometry(l,H-0.4,0.2),block,"Mur en parpaings","Blocs de béton de 20 cm, enduits ; ils ferment et protègent, la structure porte.",{p:V((s[0]+s[1])/2,(H-0.4)/2,0)}));});
     if(hole){var hw=hole[1]-hole[0];gw.add(part(new T.BoxGeometry(hw,0.9,0.2),block,"Allège","",{p:V((hole[0]+hole[1])/2,0.45,0)}));gw.add(part(new T.BoxGeometry(hw,0.5,0.2),block,"Linteau","Petite poutre au-dessus d'une ouverture.",{p:V((hole[0]+hole[1])/2,H-0.65,0)}));
       var win=new T.Group();win.add(part(new T.BoxGeometry(hw,1.2,0.03),glass,"Fenêtre (vitrage)","Double vitrage : isolation thermique et phonique.",{p:V((hole[0]+hole[1])/2,1.5,0)}));win.add(part(new T.BoxGeometry(hw+0.08,0.06,0.08),frame,"Châssis","",{p:V((hole[0]+hole[1])/2,2.12,0)}));
       gw.add(win);Lm.objs.push(win);}
     gw.position.set(x,lv*H,z);gw.rotation.y=rot;gw.userData.expDir=[0,lv*1.5,0];add(gw,Lw);}
   [0,1].forEach(function(lv){wall(0,D/2,W-0.25,0,lv,[-2.6,-0.8]);wall(0,-D/2,W-0.25,0,lv,[0.8,2.4]);wall(-W/2,0,D-0.25,Math.PI/2,lv,lv?[-1,1]:null);wall(W/2,0,D-0.25,Math.PI/2,lv,[-0.7,0.7]);});
   var door=part(new T.BoxGeometry(1,2.1,0.06),wood,"Porte d'entrée","",{p:V(1.6,1.05,D/2+0.02)});add(door,Lm);
   // toiture : fermes en bois + couverture
   var rh=1.6;for(var i=0;i<=4;i++){var x=-W/2+i*W/4,tr=new T.Group();tr.add(between(V(0,0,-D/2-0.3),V(0,rh,0),0.06,wood,"Arbalétrier","Pièce inclinée de la ferme qui porte les pannes."));tr.add(between(V(0,0,D/2+0.3),V(0,rh,0),0.06,wood,"Arbalétrier",""));
     tr.add(between(V(0,0,-D/2-0.3),V(0,0,D/2+0.3),0.06,wood,"Entrait","Tirant horizontal qui empêche la ferme de s'écarter."));tr.add(between(V(0,0,0),V(0,rh,0),0.05,wood,"Poinçon",""));tr.position.set(x,2*H,0);tr.userData.expDir=[0,4.5,0];add(tr,Lr);}
   var slope=Math.atan2(rh,D/2+0.3),sl=Math.hypot(rh,D/2+0.3);[-1,1].forEach(function(s){var r=part(new T.BoxGeometry(W+0.6,0.05,sl+0.1),tile,"Couverture (tuiles ou tôles)","Pente ≈ 30 % pour évacuer la pluie ; débords de toit pour protéger les façades.",{p:V(0,2*H+rh/2+0.05,s*(D/2+0.3)/2),r:[s*slope,0,0],dir:[0,5,s*0.5]});add(r,Lr);});
   var all=[].concat(Lr.objs,Lw.objs,Ls.objs,Lf.objs);
   return {group:g,layers:[Lr,Lm,Lw,Ls,Lf],exp:all,expK:1,tags:[tag("Toiture",Lr.objs[5]),tag("Poteau",Ls.objs[0]),tag("Dalle",Ls.objs.filter(function(o){return o.userData.label==="Dalle de l'étage";})[0]),tag("Fondations",Lf.objs[0])],
     note:"Règle la profondeur pour enlever la toiture, puis les murs : il reste l'ossature (poteaux, poutres, dalles) qui porte la maison."};}},
 {id:"beam",name:"Poutre en béton armé",build:function(){var g=new T.Group(),ex=[],L2=4,b=0.25,h=0.45,st=M({c:"#6E6660",m:0.9,r:0.45,tx:"brushed",rep:[8,1]});
   var con=part(new T.BoxGeometry(L2,h,b),M({c:"#BDB8AE",r:0.9,op:0.35,tx:"concrete",rep:[4,0.5],tint:"#E0DCD4"}),"Béton","Il résiste très bien à la compression (25 MPa pour un C25/30) mais mal à la traction.",{dir:[0,0.9,0]});g.add(con);ex.push(con);
   var bars=new T.Group();[[-1,-1],[1,-1]].forEach(function(p){bars.add(part(cyl(0.008,0.008,L2-0.06,12),st,"Armatures inférieures (HA14)","En bas, la poutre est tendue : c'est l'acier qui reprend la traction.",{p:V(0,-h/2+0.04,p[0]*(b/2-0.04)),r:[0,0,Math.PI/2]}));});
   [[-1,1],[1,1]].forEach(function(p){bars.add(part(cyl(0.006,0.006,L2-0.06,12),st,"Armatures supérieures (HA10)","Barres de montage qui tiennent les cadres (et reprennent la compression aux appuis).",{p:V(0,h/2-0.04,p[0]*(b/2-0.04)),r:[0,0,Math.PI/2]}));});
   g.add(bars);for(var i=0;i<16;i++){var x=-L2/2+0.12+i*(L2-0.24)/15,pts=[V(x,-h/2+0.03,-b/2+0.03),V(x,h/2-0.03,-b/2+0.03),V(x,h/2-0.03,b/2-0.03),V(x,-h/2+0.03,b/2-0.03)];
     var c=tube(pts,0.004,40,st,"Cadre (étrier HA6)","Il reprend l'effort tranchant ; on les resserre près des appuis où cet effort est maximal.",true);g.add(c);}
   [-1,1].forEach(function(s){g.add(part(new T.BoxGeometry(0.3,0.6,0.3),M({c:"#8C8C8C",r:0.9}),"Appui (poteau)","",{p:V(s*(L2/2-0.15),-h/2-0.3,0)}));});
   var arrows=new T.Group();for(var k=0;k<7;k++){var x2=-1.5+k*0.5;arrows.add(between(V(x2,h/2+0.5,0),V(x2,h/2+0.08,0),0.012,M({c:"#D62828"}),"Charge répartie q","Poids de la dalle + charges d'exploitation (en kN/m)."));}g.add(arrows);
   return {group:g,exp:ex,expK:0.5,tags:[tag("Béton",con,V(-1.6,0.2,0.13)),{l:"Acier tendu",o:null,p:V(0.5,-h/2+0.04,0.12)},{l:"Cadres",o:null,p:V(-1.2,0,0.13)}],note:"Moment maximal au milieu : M = q × L² / 8. Le béton est comprimé en haut, l'acier tendu en bas."};}}]);}

/* ================================================================ INGÉNIERIE */
function meca(api){var M=api.M;return levels(api,[
 {id:"engine",name:"Moteur 4 temps (animé)",build:function(){var g=new T.Group(),ex=[],steel=M({c:"#9AA3AD",m:1,r:0.28,tx:"brushed",rep:[2,2]}),dark=M({c:"#3A3F46",m:0.8,r:0.4}),rC=0.045,lR=0.14;
   var bl=part(new T.CylinderGeometry(0.075,0.075,0.18,48,1,true,0,Math.PI*1.4),M({c:"#7E8790",m:0.7,r:0.4,op:0.55,ds:true}),"Cylindre (bloc moteur)","Le piston y coulisse ; les parois sont refroidies par eau ou par ailettes.",{p:V(0,0.14,0),dir:[0,0,-0.5]});g.add(bl);ex.push(bl);
   var head=part(new T.BoxGeometry(0.2,0.06,0.16),M({c:"#8D959E",m:0.7,r:0.4,op:0.5}),"Culasse","Elle ferme le cylindre et porte les soupapes et la bougie.",{p:V(0,0.262,0),dir:[0,0.8,0]});g.add(head);ex.push(head);
   var pis=new T.Group();pis.add(part(cyl(0.07,0.07,0.07,48),steel,"Piston","Il reçoit la poussée des gaz brûlés et la transmet à la bielle.",{}));for(var s=0;s<3;s++)pis.add(part(new T.TorusGeometry(0.07,0.003,6,48),dark,"Segment","Anneau qui assure l'étanchéité entre piston et cylindre.",{p:V(0,0.025-s*0.012,0),r:[Math.PI/2,0,0]}));g.add(pis);
   var rod=part(new T.BoxGeometry(0.022,lR,0.016),steel,"Bielle","Elle transforme le mouvement de va-et-vient du piston en rotation du vilebrequin.",{});g.add(rod);
   var crank=new T.Group();crank.add(part(cyl(0.015,0.015,0.2),steel,"Vilebrequin","Arbre qui tourne : il envoie le couple vers la boîte de vitesses.",{r:[Math.PI/2,0,0]}));
   [-1,1].forEach(function(sd){var w=part(new T.CylinderGeometry(0.06,0.06,0.016,48,1,false,Math.PI*0.6,Math.PI*0.8),dark,"Masse d'équilibrage","Contrepoids qui équilibre la rotation et limite les vibrations.",{p:V(0,0,sd*0.035),r:[Math.PI/2,0,0]});crank.add(w);});
   var pin=part(cyl(0.012,0.012,0.07),steel,"Maneton","Axe excentré où s'articule la bielle (rayon de manivelle = demi-course).",{p:V(0,rC,0),r:[Math.PI/2,0,0]});crank.add(pin);g.add(crank);
   function valve(x,label,info){var v=new T.Group();v.add(part(cyl(0.004,0.004,0.12),steel,label,info,{p:V(0,0.06,0)}));v.add(part(new T.CylinderGeometry(0.008,0.022,0.01,32),steel,label,info,{}));
     var spr=[];for(var i=0;i<=60;i++){var a=i/60*Math.PI*12;spr.push(V(Math.cos(a)*0.012,0.06+i/60*0.06,Math.sin(a)*0.012));}v.add(tube(spr,0.0018,200,dark,"Ressort de soupape","Il referme la soupape."));v.position.set(x,0.24,0);g.add(v);return v;}
   var vin=valve(-0.035,"Soupape d'admission","Elle s'ouvre pour laisser entrer le mélange air + carburant."),vex=valve(0.035,"Soupape d'échappement","Elle s'ouvre pour évacuer les gaz brûlés.");
   var plug=part(cyl(0.008,0.008,0.07),M({c:"#EDEDED",r:0.3}),"Bougie","Elle produit l'étincelle qui enflamme le mélange comprimé.",{p:V(0,0.31,0.03)});g.add(plug);
   var spark=new T.PointLight(0xffa040,0,0.6);spark.position.set(0,0.235,0.02);g.add(spark);
   var gas=part(cyl(0.068,0.068,1,32),M({c:"#5AA0FF",op:0.35,r:0.2,em:"#000"}),"Gaz dans la chambre","",{np:1});g.add(gas);
   var names=["1. Admission : le piston descend, la soupape d'admission est ouverte.","2. Compression : soupapes fermées, le piston remonte et comprime le mélange.","3. Combustion-détente : l'étincelle enflamme le mélange, les gaz poussent le piston (seul temps moteur).","4. Échappement : la soupape d'échappement s'ouvre, le piston chasse les gaz."];
   function setPose(th){var x=rC*Math.sin(th),y=rC*Math.cos(th),py=y+Math.sqrt(lR*lR-x*x);crank.rotation.z=-th;pis.position.set(0,py,0);var a=V(x,y,0),b=V(0,py,0);rod.position.copy(a).add(b).multiplyScalar(0.5);rod.rotation.z=-Math.atan2(x,py-y);
     var c=((th%(4*Math.PI))+4*Math.PI)%(4*Math.PI),k=Math.floor(c/Math.PI);vin.position.y=0.24-(k===0?Math.sin(c)*0.012:0);vex.position.y=0.24-(k===3?Math.sin(c-3*Math.PI)*0.012:0);
     var top=0.232,bot=pis.position.y+0.035;gas.position.y=(top+bot)/2;gas.scale.y=Math.max(0.001,top-bot);gas.material.color.set(k===0?"#5AA0FF":k===1?"#7A8CFF":k===2?"#FF7A2A":"#8A8A8A");gas.material.emissive.set(k===2?"#FF5A00":"#000000");
     spark.intensity=k===2&&c-2*Math.PI<0.4?3:0;api.status(names[k]);}
   setPose(0.3);
   return {group:g,exp:ex,expK:0.6,speed:0.6,anim:function(t){setPose(t*2.2);},tags:[tag("Piston",pis),tag("Bielle",rod),tag("Vilebrequin",crank,V(0.1,0,0.06)),tag("Soupapes",vin,V(-0.035,0.33,0)),tag("Bougie",plug,V(0,0.35,0.03))],
     note:"Un cycle complet = 2 tours de vilebrequin. Règle la vitesse pour observer chaque temps ; la couleur des gaz change selon le temps."};}},
 {id:"gears",name:"Engrenages et rapport de réduction",build:function(){var g=new T.Group();
   function gear(z,m,th,col){var r=m*z/2,ra=r+m,rf=r-1.25*m,sh=new T.Shape();for(var i=0;i<z;i++){var a0=i/z*2*Math.PI,ta=Math.PI/z;var pts=[[rf,a0-ta*0.55],[r,a0-ta*0.42],[ra,a0-ta*0.22],[ra,a0+ta*0.22],[r,a0+ta*0.42],[rf,a0+ta*0.55]];
       pts.forEach(function(p,k){var x=Math.cos(p[1])*p[0],y=Math.sin(p[1])*p[0];if(i===0&&k===0)sh.moveTo(x,y);else sh.lineTo(x,y);});var nx=(i+1)/z*2*Math.PI-ta*0.55;sh.lineTo(Math.cos(nx)*rf,Math.sin(nx)*rf);}
     var hole=new T.Path();hole.absarc(0,0,r*0.18,0,Math.PI*2,true);sh.holes.push(hole);var geo=new T.ExtrudeGeometry(sh,{depth:th,bevelEnabled:true,bevelSize:m*0.06,bevelThickness:m*0.06,bevelSegments:2,curveSegments:4});geo.translate(0,0,-th/2);
     return part(geo,M({c:col,m:1,r:0.3,tx:"brushed",rep:[3,3]}),"Roue dentée de "+z+" dents","Module m = "+m*1000+" mm ; diamètre primitif d = m × Z = "+Math.round(m*z*1000)+" mm.");}
   var m=0.01,z1=12,z2=36,a=gear(z1,m,0.03,"#C9A227"),b=gear(z2,m,0.03,"#9AA3AD");a.userData.label="Pignon moteur (12 dents)";b.userData.label="Roue menée (36 dents)";var ent=m*(z1+z2)/2;a.position.x=-ent/2;b.position.x=ent/2;b.rotation.z=Math.PI/z2;g.add(a);g.add(b);
   g.add(part(cyl(0.012,0.012,0.12),M({c:"#555",m:1,r:0.3}),"Arbre moteur","",{p:V(-ent/2,0,0),r:[Math.PI/2,0,0]}));g.add(part(cyl(0.025,0.025,0.12),M({c:"#555",m:1,r:0.3}),"Arbre de sortie","",{p:V(ent/2,0,0),r:[Math.PI/2,0,0]}));
   return {group:g,speed:1,anim:function(t){a.rotation.z=t*1.5;b.rotation.z=-t*1.5*z1/z2+Math.PI/z2;},tags:[tag("Pignon Z = 12",a,V(-ent/2,m*z1/2+0.03,0)),tag("Roue Z = 36",b,V(ent/2,m*z2/2+0.03,0))],
     note:"Rapport de réduction r = Z1 / Z2 = 12 / 36 = 1/3 : la sortie tourne 3 fois moins vite mais avec un couple 3 fois plus grand (aux pertes près). Entraxe a = m(Z1+Z2)/2 = 240 mm."};}}]);}

var B={cellule:cellule,chimie:chimie,elec:elec,info:info,archi:archi,meca:meca};
return {B:B,EXTRA:EXTRA,H:{V:V,rnd:rnd,part:part,grp:grp,tag:tag,tex:tex,tube:tube,cyl:cyl,between:between,levels:levels,molecule:molecule,CPK:CPK,NOM:NOM},
  build:async function(id,api){var f=B[id];if(!f)throw 0;curId=id;var o=f(api);api.progress(1);return o;}};
};
