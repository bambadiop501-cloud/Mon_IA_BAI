/* My Futur : transition liquide (chargée après le premier affichage) */
window.MFLiq=function(X){var app=X.app;
var LIQ_C={home:["#C11020","#7FA6C6"],chat:["#2F6FED","#C11020"],fin:["#7FA6C6","#012F49"],quiz:["#E39B17","#C11020"],profil:["#C11020","#2F6FED"],test:["#C11020","#7FA6C6"]};

function liqGeo(dir,p,fy,w,h){var ex=dir>0?w*(1-p):w*p,k=Math.sin(Math.PI*Math.max(0,Math.min(1,p))),A=Math.min(w*0.34,130)*Math.pow(k,0.7),R=110+h*0.22*p+60*k,bx=ex-dir*A,f=function(n){return Math.round(n*10)/10;};
  var bell="L"+f(ex)+" "+f(fy-R)+"C"+f(ex)+" "+f(fy-R*0.45)+" "+f(bx)+" "+f(fy-R*0.5)+" "+f(bx)+" "+f(fy)+"C"+f(bx)+" "+f(fy+R*0.5)+" "+f(ex)+" "+f(fy+R*0.45)+" "+f(ex)+" "+f(fy+R);
  var side=dir>0?w:0;return {ex:ex,bx:bx,R:R,area:"M"+side+" -20L"+f(ex)+" -20"+bell+"L"+f(ex)+" "+(h+20)+"L"+side+" "+(h+20)+"Z",edge:"M"+f(ex)+" -20"+bell+"L"+f(ex)+" "+(h+20)};}
function liqStart(peek,dir){var r=app.getBoundingClientRect(),w=r.width,h=innerHeight,c=LIQ_C[peek.dataset.tab]||LIQ_C.home,ns="http://www.w3.org/2000/svg";
  var sv=document.createElementNS(ns,"svg");sv.id="liq";sv.setAttribute("width",w);sv.setAttribute("height",h);sv.setAttribute("aria-hidden","true");sv.style.left=r.left+"px";
  sv.innerHTML='<defs><linearGradient id="lqf" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="'+c[0]+'" stop-opacity=".75"/><stop offset=".35" stop-color="'+c[1]+'" stop-opacity=".3"/><stop offset="1" stop-color="'+c[1]+'" stop-opacity="0"/></linearGradient>'+
   '<linearGradient id="lqs" gradientUnits="userSpaceOnUse" x1="0" x2="0"><stop offset="0" stop-color="'+c[1]+'"/><stop offset=".5" stop-color="'+c[0]+'"/><stop offset="1" stop-color="'+c[1]+'"/></linearGradient></defs>'+
   '<path class="a" fill="url(#lqf)"/><path class="e" fill="none" stroke="url(#lqs)" stroke-width="7" stroke-linecap="round"/>';
  document.body.appendChild(sv);peek.style.transform="none";peek.style.zIndex="4";
  return {peek:peek,dir:dir,w:w,h:h,sv:sv,a:sv.querySelector(".a"),e:sv.querySelector(".e"),g1:sv.querySelector("#lqf"),g2:sv.querySelector("#lqs"),p:0,fy:h*0.6};}
function liqDraw(L_,p,fy){L_.p=p;L_.fy=fy;var G=liqGeo(L_.dir,p,fy,L_.w,L_.h);L_.peek.style.clipPath="path('"+G.area+"')";L_.peek.style.webkitClipPath="path('"+G.area+"')";
  L_.a.setAttribute("d",G.area);L_.g1.setAttribute("x1",G.bx);L_.g1.setAttribute("x2",G.bx+L_.dir*Math.min(140,L_.w*0.4));L_.g1.setAttribute("y1",0);L_.g1.setAttribute("y2",0);
  L_.g2.setAttribute("y1",fy-G.R);L_.g2.setAttribute("y2",fy+G.R);L_.e.setAttribute("d",G.edge);
  var fade=1-Math.pow(p,3);L_.a.style.opacity=(0.7*fade).toFixed(3);L_.e.style.opacity=(fade).toFixed(3);
  app.style.transform="translate3d("+(-L_.dir*p*L_.w*0.16)+"px,0,0)";}
function liqRun(L_,to,fy1,dur,go){var p0=L_.p,f0=L_.fy,t0=performance.now(),done=false;
  function ease(t){return 1-Math.pow(1-t,3);}
  function fin(){if(done)return;done=true;
    if(go)X.commit(L_.peek.dataset.tab);
    if(L_.peek.parentNode)L_.peek.remove();if(L_.sv.parentNode)L_.sv.remove();
    app.style.transition="none";app.style.transform="";app.classList.remove("dragging");
    requestAnimationFrame(function(){app.style.transition="";X.end();});}
  (function step(now){var t=Math.min(1,(now-t0)/dur),e=ease(t);liqDraw(L_,p0+(to-p0)*e,f0+(fy1-f0)*e);if(t<1)requestAnimationFrame(step);else fin();})(t0);
  setTimeout(fin,dur+400);}
return {start:liqStart,draw:liqDraw,run:liqRun};};
