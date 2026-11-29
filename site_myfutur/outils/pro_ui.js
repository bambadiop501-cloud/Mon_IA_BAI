/* B.AI Pro : jauge de crédit (comptée en tokens), code d'activation, parrainage, installation de l'appli. */
(function(){
  /* Liens de paiement : à remplir quand les comptes Wave / Orange Money / carte sont prêts. */
  var PAY={wave:"https://pay.wave.com/m/M_sn_RDp2Lkx-1Qmh/c/sn/?amount=1000",orange:"",card:"",contact:""};
  var PRICE="1 000 FCFA",PRICE_MAX="2 500 FCFA",WAVE_MAX="https://pay.wave.com/m/M_sn_RDp2Lkx-1Qmh/c/sn/?amount=2500",plan="pro";
  function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
  function dev(){
    var d=store("mf.device");
    if(!d||!/^[A-Za-z0-9-]{16,64}$/.test(d)){
      d=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():("d"+Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2));
      store("mf.device",d);
    }
    return d;
  }
  var st={pro:false,left:null,pro_until:null,bonus:0,referrals:0,daily:15};
  function en(){try{return (JSON.parse(store("myfutur.v1")||"{}").settings||{}).lang==="en";}catch(e){return false;}}
  function L(f,e){return en()?e:f;}
  async function post(url,body){
    var r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    var j=null;try{j=await r.json();}catch(e){}
    return {status:r.status,data:j};
  }
  async function refresh(){
    try{var r=await post("/api/pro",{action:"status",device:dev()});if(r.data&&r.data.ok){var had=!!st.account;st.account=null;Object.assign(st,r.data);paint();if(st.pending)poll();if(st.account&&!had&&window.MFSync)MFSync.pull();}}catch(e){}
  }
  function note(q){if(q){st.pro=!!q.pro;if(q.left!=null)st.left=q.left;if(q.pct_left!=null)st.pct_left=q.pct_left;paint();}}
  function fmtDate(s){try{return new Date(s).toLocaleDateString(en()?"en-GB":"fr-FR",{day:"numeric",month:"long"});}catch(e){return "";}}
  function shareUrl(){return location.origin+"/?ref="+encodeURIComponent(dev());}
  var css=".mfpro{font-weight:800!important;font-size:11px!important;letter-spacing:.04em;width:auto!important;min-width:44px;padding:0 9px!important}.top .brand b{white-space:nowrap}@media(max-width:380px){.top .brand b{font-size:.85em}}"+
  ".mfpro.on{background:#780001!important;color:#FEF0D5!important}"+
  "#mfpro .plan{border:1.5px solid rgba(1,47,73,.25);border-radius:20px;padding:12px 14px;margin:10px 0;background:#fff}#mfpro .plan.hl{border-color:#780001;box-shadow:0 0 0 3px rgba(120,0,1,.12)}#mfpro .plan .ph{display:flex;justify-content:space-between;align-items:baseline;gap:8px}#mfpro .plan .ph span{font-weight:800;color:#780001}#mfpro .plan ul{margin:6px 0 10px}"+
  "#mfpro-ov{position:fixed;inset:0;z-index:9999;background:rgba(1,47,73,.55);display:flex;align-items:flex-end;justify-content:center}"+
  "#mfpro-ov[hidden]{display:none}"+
  "#mfpro{background:#FEF0D5;color:#012F49;width:100%;max-width:480px;max-height:92vh;overflow:auto;border-radius:28px 28px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.25);font-family:inherit}"+
  "@media(min-width:600px){#mfpro-ov{align-items:center}#mfpro{border-radius:28px}}"+
  "#mfpro h2{font-family:'Edu NSW ACT Cursive',cursive;font-size:34px;margin:0 0 4px;color:#780001}"+
  "#mfpro .st{background:#012F49;color:#FEF0D5;border-radius:18px;padding:12px 14px;margin:10px 0;font-weight:600}"+
  "#mfpro ul{margin:8px 0 12px 0;padding-left:20px;line-height:1.5}"+
  "#mfpro .pay{display:grid;gap:8px;margin:10px 0}"+
  "#mfpro .b{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:999px;border:0;font:700 15px inherit;font-family:inherit;cursor:pointer;text-decoration:none;padding:0 18px}"+
  "#mfpro .b1{background:#C11020;color:#fff}#mfpro .b2{background:#fff;color:#012F49;border:2px solid #012F49}"+
  "#mfpro .row{display:flex;gap:8px;margin-top:8px}#mfpro input{flex:1;min-width:0;min-height:48px;border-radius:999px;border:2px solid #012F49;padding:0 16px;font:600 16px inherit;font-family:inherit;text-transform:uppercase;background:#fff;color:#012F49}"+
  "#mfpro .msg{min-height:20px;margin:6px 4px;font-weight:600}#mfpro .ok{color:#1d6b3a}#mfpro .ko{color:#C11020}"+
  "#mfpro hr{border:0;border-top:1px dashed rgba(1,47,73,.3);margin:16px 0}"+
  "#mfpro .x{float:right;background:none;border:0;font-size:28px;line-height:1;color:#012F49;cursor:pointer;min-width:44px;min-height:44px}"+
  "#mfpro small{opacity:.8;display:block;line-height:1.4}"+
  "#mfpro .lb{display:block;font-weight:700;margin:12px 4px 6px}#mfpro label+input,#mfpro .lb+input{width:100%;box-sizing:border-box;text-transform:none}"+
  "#mfpro .lnk{background:none;border:0;color:#780001;font:700 15px inherit;font-family:inherit;text-decoration:underline;cursor:pointer;min-height:44px;padding:0 4px}"+
  "#mfpro .acc{margin:6px 0}#mfpro .st.wait{background:#689ABC;color:#012F49}"+
  "#mfpro ol.steps{list-style:none;padding:0;margin:12px 0}#mfpro ol.steps li{display:flex;gap:12px;align-items:flex-start;margin:0 0 12px;line-height:1.45}#mfpro ol.steps .n{flex:none;width:30px;height:30px;border-radius:50%;background:#C11020;color:#fff;display:grid;place-items:center;font-weight:800}"+
  "#mfinst{position:fixed;left:12px;right:12px;z-index:9000;max-width:520px;margin:0 auto;display:flex;align-items:center;gap:10px;background:#012F49;color:#FEF0D5;border-radius:22px;padding:10px 8px 10px 12px;box-shadow:0 10px 30px rgba(1,47,73,.35);font-family:inherit;animation:mfin .35s ease-out}"+
  "#mfinst[hidden]{display:none}#mfinst img{border-radius:10px;flex:none;box-shadow:0 0 0 2px rgba(254,240,213,.45)}#mfinst .t{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}#mfinst .t span{font-size:13px;opacity:.85}"+
  "#mfinst .mfi-go{flex:none;width:auto;min-height:44px;border-radius:999px;border:0;background:#C11020;color:#fff;font:700 15px inherit;font-family:inherit;padding:0 16px;cursor:pointer}"+
  "#mfinst .mfi-no{flex:none;width:44px;height:44px;border:0;background:none;color:#FEF0D5;font-size:24px;cursor:pointer}"+
  "@keyframes mfin{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}@media(prefers-reduced-motion:reduce){#mfinst{animation:none}}"+
  "#mfpro .memlist{list-style:none;padding:0;margin:12px 0}#mfpro .memlist li{display:flex;gap:10px;align-items:center;justify-content:space-between;background:#fff;border-radius:14px;padding:6px 6px 6px 12px;margin-bottom:6px}"+
  "#mfpro .sw{display:flex;align-items:center;gap:10px;font:700 15px inherit;font-family:inherit;color:#012F49;background:none;border:0;min-height:44px;cursor:pointer;padding:0}"+
  "#mfpro .sw .knob{width:46px;height:28px;border-radius:999px;background:#b9c3ca;position:relative;flex:none;transition:background .2s}#mfpro .sw .knob::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}"+
  "#mfpro .sw[aria-checked=true] .knob{background:#1d6b3a}#mfpro .sw[aria-checked=true] .knob::after{transform:translateX(18px)}"+
  "#mfpro details.code{margin-top:12px}#mfpro details.code summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center}";
  function el(h){var d=document.createElement("div");d.innerHTML=h;return d.firstElementChild;}
  var ov,box,lastFocus;
  function build(){
    if(ov)return;
    ov=el('<div id="mfpro-ov" hidden><div id="mfpro" role="dialog" aria-modal="true" aria-labelledby="mfpro-t"></div></div>');
    box=ov.firstChild;document.body.appendChild(ov);
    ov.addEventListener("click",function(e){if(e.target===ov)close();});
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!ov.hidden)close();});
  }
  function fmtPhone(p){p=String(p||"");if(/^221\d{9}$/.test(p)){p=p.slice(3);return p.slice(0,2)+" "+p.slice(2,5)+" "+p.slice(5,7)+" "+p.slice(7);}return "+"+p;}
  function gauge(){
    var p=st.pct_left==null?100:Math.max(0,Math.min(100,st.pct_left)),col=p>40?"#2E9E6A":p>15?"#E0A23B":"#C11020";
    var r=31,c=2*Math.PI*r,off=c*(1-p/100),fs=p>=100?14:16;
    return '<div style="display:flex;align-items:center;gap:14px;margin-top:10px" role="img" aria-label="'+p+L(" % de ton crédit du jour restant"," % of today's credit left")+'">'+
      '<svg width="78" height="78" viewBox="0 0 78 78" aria-hidden="true" style="flex:none"><circle cx="39" cy="39" r="'+r+'" fill="none" stroke="rgba(254,240,213,.22)" stroke-width="8"/>'+
      '<circle cx="39" cy="39" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" transform="rotate(-90 39 39)"/>'+
      '<text x="39" y="44" text-anchor="middle" font-size="'+fs+'" font-weight="800" fill="#FEF0D5" font-family="system-ui,sans-serif">'+p+'%</text></svg>'+
      '<small style="line-height:1.35">'+L("de ton crédit du jour<br>Il se recharge à minuit.","of today's credit<br>It refills at midnight.")+'</small></div>';
  }
  function planCard(id,name,price,items,wave,hl){
    return '<div class="plan'+(hl?' hl':'')+'"><div class="ph"><b>'+name+'</b><span>'+price+L(" / mois"," / month")+'</span></div><ul>'+items.map(function(t){return '<li>'+t+'</li>';}).join("")+'</ul>'+
      '<div class="row"><a class="b b1" href="'+wave+'" target="_blank" rel="noopener" data-wave style="flex:1;text-align:center;white-space:nowrap;justify-content:center">'+L("Payer · Wave","Pay · Wave")+'</a><button class="b b2" type="button" data-go="paid" data-plan="'+id+'" style="flex:1">'+L("J'ai payé","I've paid")+'</button></div></div>';
  }
  function offers(){
    if(st.owner||st.max)return '';
    var pro=planCard("pro","B.AI Pro",PRICE,[L("Un crédit quotidien 5 fois plus grand","A daily credit 5 times bigger"),L("Réponses plus longues et plus détaillées","Longer, more detailed answers"),L("« Réfléchir plus » jusqu'à 25 fois par jour","\"Think harder\" up to 25 times a day")],PAY.wave,false);
    var max=planCard("max","B.AI Pro Max",PRICE_MAX,[L("Un crédit quotidien 3 fois plus grand que le Pro","A daily credit 3 times bigger than Pro"),L("Réponses encore plus longues : mémoires, dossiers, gros PDF","Even longer answers: theses, files, big PDFs"),L("« Réfléchir plus » jusqu'à 80 fois par jour","\"Think harder\" up to 80 times a day"),L("Idéal pour les étudiants et les grosses périodes d'examens","Ideal for university students and exam season")],WAVE_MAX,true);
    return (st.pro?'<b>'+L("Passe à Pro Max","Upgrade to Pro Max")+'</b>'+max:pro+max)+'<small>'+L("Après le paiement Wave, touche « J'ai payé » sous la formule choisie : elle s'activera toute seule ici.","After paying with Wave, tap \"I've paid\" under your plan: it will turn on here by itself.")+'</small>';
  }
  function statusLine(){
    if(st.owner)return L("Créateur de My Futur : B.AI est illimité sur cet appareil.","My Futur creator: B.AI is unlimited on this device.");
    return (st.max?L("Tu es en Pro Max jusqu'au ","You're Pro Max until ")+fmtDate(st.max_until)+".":st.pro?L("Tu es en Pro jusqu'au ","You're Pro until ")+fmtDate(st.pro_until)+".":L("Version gratuite.","Free version."))+gauge();
  }
  var view="main";
  function cardUrl(){if(!PAY.card)return "";return PAY.card+(PAY.card.indexOf("?")<0?"?":"&")+"checkout[custom][device]="+encodeURIComponent(dev());}
  function accountBlock(){
    if(st.account)return '<div class="acc">'+L("Connecté : ","Signed in: ")+'<b>'+esc(st.account.name?st.account.name+" · ":"")+fmtPhone(st.account.phone)+'</b> <button class="lnk" type="button" data-go="logout">'+L("Se déconnecter","Sign out")+'</button></div>';
    return '<div class="acc"><small>'+L("Crée ton compte pour garder ton Pro sur tous tes téléphones, même si tu changes d'appareil.","Create an account to keep Pro on all your phones, even if you switch devices.")+'</small><div class="row"><button class="b b2" type="button" data-go="signup" style="flex:1">'+L("Créer mon compte","Create account")+'</button><button class="b b2" type="button" data-go="login" style="flex:1">'+L("Me connecter","Sign in")+'</button></div></div>';
  }
  function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function render(reason){
    var x='<button class="x" type="button" aria-label="'+L("Fermer","Close")+'" data-x>×</button>';
    if(view==="signup"||view==="login"){
      var su=view==="signup";
      box.innerHTML=x+'<h2 id="mfpro-t">'+(su?L("Créer mon compte","Create account"):L("Me connecter","Sign in"))+'</h2>'+
        '<small>'+L("Ton numéro de téléphone et un code secret de 6 chiffres. Garde ce code pour toi.","Your phone number and a 6-digit secret code. Keep it to yourself.")+'</small>'+
        (su?'<label class="lb" for="mf-name">'+L("Prénom","First name")+'</label><input id="mf-name" autocomplete="given-name" maxlength="40">':'')+
        '<label class="lb" for="mf-phone">'+L("Numéro de téléphone","Phone number")+'</label><input id="mf-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="77 123 45 67">'+
        '<label class="lb" for="mf-pin">'+L("Code secret (6 chiffres)","Secret code (6 digits)")+'</label><input id="mf-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="'+(su?"new-password":"current-password")+'">'+
        '<div class="row"><button class="b b1" type="button" data-auth style="flex:1">'+(su?L("Créer mon compte","Create account"):L("Me connecter","Sign in"))+'</button></div>'+
        '<div class="msg" id="mfpro-msg" role="status"></div><button class="lnk" type="button" data-go="main">← '+L("Retour","Back")+'</button>';
      box.querySelector("[data-auth]").onclick=function(){auth(su);};
    }else if(view==="space"){
      var H=window.MFHist,cv=H?H.list():[];
      box.innerHTML=x+'<h2 id="mfpro-t">'+L("Ton espace B.AI","Your B.AI space")+'</h2>'+
        '<b>'+L("Mes discussions","My chats")+'</b>'+
        (cv.length?'<ul class="memlist">'+cv.map(function(c){return '<li><button type="button" class="lnk cv" data-cv="'+esc(c.id)+'" style="text-decoration:none;text-align:left;flex:1;color:#012F49">'+esc(c.t)+'<br><small>'+esc(c.d)+'</small></button><button type="button" class="lnk" data-cvdel="'+esc(c.id)+'" aria-label="'+L("Supprimer","Delete")+'">×</button></li>';}).join("")+'</ul>'
          :'<p style="margin:10px 2px">'+L("Tes anciennes discussions apparaîtront ici quand tu en commenceras une nouvelle avec le bouton +.","Your past chats will appear here when you start a new one with the + button.")+'</p>')+
        '<hr><b>'+L("Mémoire","Memory")+'</b><small>'+(window.MFMem?MFMem.list().length:0)+L(" chose(s) retenue(s) sur toi"," thing(s) remembered about you")+'</small>'+
        '<div class="row"><button class="b b2" type="button" data-go="memory" style="flex:1">'+L("Ce que B.AI retient","What B.AI remembers")+'</button></div>'+
        '<small style="margin-top:10px">'+(st.account?L("Sauvegardé dans ton compte : tu retrouves tout sur tes autres appareils.","Saved to your account: you'll find everything on your other devices."):L("Crée un compte (bouton PRO) pour retrouver tes discussions, ta mémoire, ton budget et tes révisions sur tous tes appareils.","Create an account (PRO button) to find your chats, memory, budget and revision on all your devices."))+'</small>'+
        '<div class="row"><button class="b b1" type="button" data-x2 style="flex:1">'+L("Fermer","Close")+'</button></div>';
      box.querySelector("[data-x2]").onclick=close;
      Array.prototype.forEach.call(box.querySelectorAll("[data-cv]"),function(b){b.onclick=function(){H.open(b.dataset.cv);close();};});
      Array.prototype.forEach.call(box.querySelectorAll("[data-cvdel]"),function(b){b.onclick=function(){H.del(b.dataset.cvdel);render();};});
    }else if(view==="memory"){
      var M=window.MFMem,items=M?M.list():[],on=M?M.on():false;
      box.innerHTML=x+'<h2 id="mfpro-t">'+L("Ce que B.AI retient","What B.AI remembers")+'</h2>'+
        '<small>'+L("B.AI note ici les faits utiles que tu lui donnes (ta classe, tes matières, ton projet) pour mieux t'aider. Tout reste sur ton téléphone. Tu peux tout effacer.","B.AI keeps useful facts you share (your class, subjects, plans) to help you better. Everything stays on your phone. You can delete anything.")+'</small>'+
        '<div class="row"><button type="button" class="sw" id="mf-memon" role="switch" aria-checked="'+on+'"><span class="knob" aria-hidden="true"></span>'+(on?L("Mémoire activée","Memory on"):L("Mémoire désactivée","Memory off"))+'</button></div>'+
        (items.length?'<ul class="memlist">'+items.map(function(it,k){return '<li><span>'+esc(it.t)+'</span><button type="button" class="lnk" data-memdel="'+k+'" aria-label="'+L("Effacer : ","Delete: ")+esc(it.t)+'">'+L("Effacer","Delete")+'</button></li>';}).join("")+'</ul>'+
          '<div class="row"><button class="b b2" type="button" data-memclear style="flex:1">'+L("Tout effacer","Delete all")+'</button></div>'
         :'<p style="margin:14px 2px">'+L("Rien pour l'instant. Dis par exemple à B.AI : « Je suis en Terminale S2 et je veux faire médecine ».","Nothing yet. Tell B.AI for example: \"I'm in my final year and want to study medicine\".")+'</p>')+
        '<div class="row"><button class="b b1" type="button" data-x2 style="flex:1">'+L("Fermer","Close")+'</button></div>';
      box.querySelector("[data-x2]").onclick=close;
      var cb=box.querySelector("#mf-memon");if(cb)cb.onclick=function(){if(M){M.setOn(!M.on());render();}};
      Array.prototype.forEach.call(box.querySelectorAll("[data-memdel]"),function(b){b.onclick=function(){M.del(Number(b.dataset.memdel));render();};});
      var mc=box.querySelector("[data-memclear]");if(mc)mc.onclick=function(){if(confirm(L("Effacer tout ce que B.AI retient ?","Delete everything B.AI remembers?"))){M.clear();render();}};
    }else if(view==="install"){
      box.innerHTML=x+'<h2 id="mfpro-t">'+L("Installer My Futur","Install My Futur")+'</h2>'+installSteps()+
        (deferred?'<div class="row"><button class="b b1" type="button" data-install style="flex:1">'+L("Installer maintenant","Install now")+'</button></div>':'')+
        '<div class="row"><button class="b b2" type="button" data-x2 style="flex:1">'+L("Compris","Got it")+'</button></div>';
      var ib2=box.querySelector("[data-install]");if(ib2)ib2.onclick=install;
      box.querySelector("[data-x2]").onclick=close;
    }else if(view==="paid"){
      box.innerHTML=x+'<h2 id="mfpro-t">'+L("J'ai payé","I've paid")+(plan==="max"?" · Pro Max":" · Pro")+'</h2>'+
        '<small>'+L("Indique le numéro Wave qui a payé. Dès que le paiement est vérifié, ton Pro s'active tout seul ici, sans code à taper.","Enter the Wave number that paid. Once the payment is checked, Pro turns on here by itself, no code needed.")+'</small>'+
        '<label class="lb" for="mf-phone">'+L("Numéro Wave","Wave number")+'</label><input id="mf-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="77 123 45 67" value="'+esc(st.account?fmtPhone(st.account.phone):"")+'">'+
        '<label class="lb" for="mf-ref">'+L("Référence de la transaction (facultatif)","Transaction reference (optional)")+'</label><input id="mf-ref" maxlength="60">'+
        '<div class="row"><button class="b b1" type="button" data-send style="flex:1">'+L("Envoyer","Send")+'</button></div>'+
        '<div class="msg" id="mfpro-msg" role="status"></div><button class="lnk" type="button" data-go="main">← '+L("Retour","Back")+'</button>';
      box.querySelector("[data-send]").onclick=payreq;
    }else{
      var head=reason==="pro_limit"?L("Tu as atteint la limite Pro du jour. Elle protège le service pour tout le monde et revient demain.","You've reached today's Pro limit. It keeps the service running for everyone and resets tomorrow."):reason==="deep"?L("« Réfléchir plus » utilise un modèle plus puissant pour les problèmes difficiles. Il est inclus dans B.AI Pro.","\"Think harder\" uses a stronger model for hard problems. It's included in B.AI Pro."):reason==="quota"?L("Tu as utilisé ton crédit gratuit du jour.","You've used today's free credit."):reason==="busy"?L("B.AI est très demandé en ce moment. Réessaie dans quelques minutes.","B.AI is very busy right now. Try again in a few minutes."):"";
      var pays=[];
      if(PAY.wave)pays.push('<a class="b b1" href="'+PAY.wave+'" target="_blank" rel="noopener" data-wave>'+L("Payer avec Wave","Pay with Wave")+'</a>');
      if(PAY.orange)pays.push('<a class="b b1" href="'+PAY.orange+'" target="_blank" rel="noopener" data-wave>'+L("Payer avec Orange Money","Pay with Orange Money")+'</a>');
      if(PAY.card)pays.push('<a class="b b2" href="'+esc(cardUrl())+'" target="_blank" rel="noopener">'+L("Payer par carte (activation immédiate)","Pay by card (instant)")+'</a>');
      var wait=st.pending?'<div class="st wait">'+(st.pro?L("Renouvellement en cours de vérification : le mois payé s'ajoutera tout seul à ton Pro.","Renewal being checked: the paid month will be added to your Pro by itself."):L("Paiement en cours de vérification. Ton Pro s'activera tout seul ici, en général dans la journée.","Payment being checked. Pro will turn on here by itself, usually within the day."))+'</div>':'';
      box.innerHTML=x+'<h2 id="mfpro-t">B.AI Pro</h2>'+(head?'<p style="font-weight:700;margin:4px 0">'+head+'</p>':'')+
        '<div class="st">'+statusLine()+(st.bonus&&!st.pro?'<br><small>'+L("Ton crédit inclut un bonus offert par tes invitations.","Your credit includes a bonus from your invites.")+'</small>':'')+'</div>'+wait+
        offers()+
        '<hr><b>'+L("Mon compte","My account")+'</b>'+accountBlock()+
        '<details class="code"><summary>'+L("J'ai un code Pro","I have a Pro code")+'</summary><div class="row"><input id="mfpro-code" autocomplete="one-time-code" placeholder="'+L("Code Pro","Pro code")+'" aria-label="'+L("Code Pro","Pro code")+'"><button class="b b1" type="button" data-redeem>'+L("Activer","Activate")+'</button></div></details>'+
        '<div class="msg" id="mfpro-msg" role="status"></div><hr>'+
        '<b>'+L("Invite tes amis","Invite your friends")+'</b><small>'+L("Pour chaque ami qui ouvre My Futur avec ton lien, vous recevez tous les deux un bonus de crédit.","For each friend who opens My Futur with your link, you both get bonus credit.")+(st.referrals?' '+L("Amis invités : ","Friends invited: ")+st.referrals+'.':'')+'</small>'+
        '<div class="row"><button class="b b2" type="button" data-share style="flex:1">'+L("Partager mon lien","Share my link")+'</button></div>'+
        (installable()?'<hr><b>'+L("Installer l'appli","Install the app")+'</b><small>'+installHelp()+'</small>'+(deferred?'<div class="row"><button class="b b2" type="button" data-install style="flex:1">'+L("Installer My Futur","Install My Futur")+'</button></div>':''):'');
      box.querySelector("[data-redeem]").onclick=redeem;
      box.querySelector("#mfpro-code").onkeydown=function(e){if(e.key==="Enter")redeem();};
      box.querySelector("[data-share]").onclick=share;
      var ib=box.querySelector("[data-install]");if(ib)ib.onclick=install;
      Array.prototype.forEach.call(box.querySelectorAll("[data-wave]"),function(a){a.addEventListener("click",function(){setTimeout(function(){view="paid";render();},800);});});
    }
    box.querySelector("[data-x]").onclick=close;
    Array.prototype.forEach.call(box.querySelectorAll("[data-go]"),function(b){b.onclick=function(){if(b.dataset.go==="logout")return logout();if(b.dataset.plan)plan=b.dataset.plan;view=b.dataset.go;render();var f=box.querySelector("input");if(f)f.focus();};});
  }
  function msg(t,ok){var m=box.querySelector("#mfpro-msg");if(m){m.className="msg "+(ok?"ok":"ko");m.textContent=t;}}
  async function auth(su){
    var ph=(box.querySelector("#mf-phone")||{}).value||"",pin=(box.querySelector("#mf-pin")||{}).value||"",nm=(box.querySelector("#mf-name")||{}).value||"";
    if(!/^\d{6}$/.test(pin)){msg(L("Le code secret doit avoir 6 chiffres.","The secret code must be 6 digits."));return;}
    msg(L("Un instant…","One moment…"),true);
    try{
      var r=await post("/api/pro",{action:su?"signup":"login",device:dev(),phone:ph,pin:pin,name:nm});var d=r.data||{};
      if(d.ok){try{localStorage.removeItem("mf.syncAt");}catch(e){}await refresh();view="main";render();msg(su?L("Compte créé. Ton Pro te suivra sur tous tes téléphones.","Account created. Pro will follow you on all your phones."):L("Connecté.","Signed in."),true);return;}
      msg({phone:L("Ce numéro n'est pas valable.","This number isn't valid."),pin:L("Le code secret doit avoir 6 chiffres.","The secret code must be 6 digits."),exists:L("Ce numéro a déjà un compte. Touche « Me connecter ».","This number already has an account. Tap \"Sign in\"."),locked:L("Trop d'essais. Réessaie dans 15 minutes.","Too many tries. Try again in 15 minutes."),bad:L("Numéro ou code secret incorrect.","Wrong number or secret code.")}[d.reason]||L("Ça n'a pas marché. Réessaie.","That didn't work. Try again."));
    }catch(e){msg(L("Pas de connexion. Réessaie.","No connection. Try again."));}
  }
  async function logout(){try{await post("/api/pro",{action:"logout",device:dev()});}catch(e){}st.account=null;await refresh();render();}
  var sending=false;
  async function payreq(){
    if(sending)return;
    var ph=(box.querySelector("#mf-phone")||{}).value||"",ref=(box.querySelector("#mf-ref")||{}).value||"";
    if(ph.replace(/\D/g,"").length<8){msg(L("Indique le numéro Wave qui a payé.","Enter the Wave number that paid."));return;}
    msg(L("Envoi…","Sending…"),true);sending=true;var sb=box.querySelector("[data-send]");if(sb)sb.disabled=true;
    try{
      var r=await post("/api/pro",{action:"payreq",device:dev(),phone:ph,ref:ref,plan:plan});var d=r.data||{};
      if(d.ok){st.pending=true;view="main";render();poll();return;}
      msg(d.reason==="too_many"?L("Tu as déjà envoyé plusieurs demandes aujourd'hui. Elles vont être vérifiées.","You've already sent several requests today. They'll be checked."):d.reason==="phone"?L("Ce numéro n'est pas valable.","This number isn't valid."):L("Ça n'a pas marché. Réessaie.","That didn't work. Try again."));
    }catch(e){msg(L("Pas de connexion. Réessaie.","No connection. Try again."));}
    finally{sending=false;var sb2=box.querySelector("[data-send]");if(sb2)sb2.disabled=false;}
  }
  var pollT=null;
  function poll(){
    if(pollT)return;
    pollT=setInterval(async function(){
      var was=st.pro;await refresh();
      if(st.pro&&!was){clearInterval(pollT);pollT=null;if(ov&&!ov.hidden){view="main";render();msg(L("Ton paiement est validé : bienvenue en Pro !","Payment confirmed: welcome to Pro!"),true);}else open();}
      if(!st.pending&&!st.pro){clearInterval(pollT);pollT=null;}
    },20000);
  }
  async function redeem(){
    var inp=box.querySelector("#mfpro-code"),c=inp.value.trim();
    if(!c){inp.focus();return;}
    msg(L("Vérification…","Checking…"),true);
    try{
      var r=await post("/api/pro",{action:"redeem",device:dev(),code:c});
      var d=r.data||{};
      if(d.ok){st.pro=true;st.pro_until=d.pro_until;render();paint();msg(L("Bienvenue en Pro ! Valable jusqu'au ","Welcome to Pro! Valid until ")+fmtDate(d.pro_until)+".",true);}
      else msg(d.reason==="too_many"?L("Trop d'essais aujourd'hui. Réessaie demain.","Too many tries today. Try again tomorrow."):d.reason==="used"?L("Ce code a déjà été utilisé sur un autre téléphone.","This code was already used on another phone."):L("Ce code n'est pas valable. Vérifie les lettres.","This code isn't valid. Check the letters."));
    }catch(e){msg(L("Pas de connexion. Réessaie.","No connection. Try again."));}
  }
  async function share(){
    var u=shareUrl(),t=L("Je révise et je prépare mon orientation avec My Futur. Essaie, c'est gratuit : ","I study and plan my future with My Futur. Try it, it's free: ");
    try{if(navigator.share){await navigator.share({title:"My Futur",text:t,url:u});return;}}catch(e){if(e&&e.name==="AbortError")return;}
    try{await navigator.clipboard.writeText(t+u);var m=box.querySelector("#mfpro-msg");m.className="msg ok";m.textContent=L("Lien copié. Colle-le dans WhatsApp.","Link copied. Paste it in WhatsApp.");}
    catch(e){window.open("https://wa.me/?text="+encodeURIComponent(t+u),"_blank","noopener");}
  }
  function open(reason,v){build();view=v||"main";lastFocus=document.activeElement;render(reason);ov.hidden=false;setTimeout(function(){var x=box.querySelector("[data-x]");if(x)x.focus();},30);if(view==="main")refresh().then(function(){if(!ov.hidden&&!reason&&view==="main")render();});}
  function close(){if(!ov)return;ov.hidden=true;try{lastFocus&&lastFocus.focus();}catch(e){}}
  function paint(){Array.prototype.forEach.call(document.querySelectorAll(".mfpro"),function(b){b.classList.toggle("on",!!st.pro);b.textContent=st.owner?"∞":st.max?"MAX":"PRO";b.title=(st.pro?"Pro · ":"")+(st.pct_left!=null?st.pct_left+L(" % de crédit restant"," % credit left"):"");});}
  /* installation */
  var deferred=null;
  window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;});
  function standalone(){return (window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone;}
  function installable(){return !standalone();}
  function installHelp(){
    var ua=navigator.userAgent||"";
    if(/iPhone|iPad|iPod/.test(ua))return L("Sur iPhone : ouvre ce site dans Safari, touche le bouton Partager (carré avec une flèche), puis « Sur l'écran d'accueil ».","On iPhone: open this site in Safari, tap Share (square with arrow), then \"Add to Home Screen\".");
    if(deferred)return L("My Futur s'ajoute à ton écran d'accueil, comme une vraie appli. Il marche aussi sans connexion pour le budget et les révisions.","My Futur is added to your home screen like a real app. Budget and revision also work offline.");
    return L("Dans Chrome : touche les ⋮ en haut à droite, puis « Ajouter à l'écran d'accueil » ou « Installer l'application ».","In Chrome: tap ⋮ at the top right, then \"Add to Home screen\" or \"Install app\".");
  }
  var SHARE='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="vertical-align:-4px"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PLUS='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="vertical-align:-4px"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function ios(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);}
  function installSteps(){
    var li=function(n,t){return '<li><span class="n">'+n+'</span><span>'+t+'</span></li>';};
    if(ios())return '<ol class="steps">'+li(1,L("Ouvre ce site dans <b>Safari</b>.","Open this site in <b>Safari</b>."))+li(2,L("Touche le bouton <b>Partager</b> "+SHARE+" (s'il n'est pas visible, touche d'abord <b>⋯</b> en bas à droite).","Tap <b>Share</b> "+SHARE+" (if you don't see it, tap <b>⋯</b> at the bottom right first)."))+li(3,L("Fais défiler et touche <b>Sur l'écran d'accueil</b> "+PLUS+".","Scroll and tap <b>Add to Home Screen</b> "+PLUS+"."))+li(4,L("Touche <b>Ajouter</b>. L'icône My Futur apparaît sur ton écran d'accueil.","Tap <b>Add</b>. The My Futur icon appears on your home screen."))+'</ol>';
    if(deferred)return '<p>'+L("Touche le bouton ci-dessous : My Futur s'ajoute à ton écran d'accueil comme une vraie appli, et s'ouvre même sans connexion pour le budget et les révisions.","Tap the button below: My Futur is added to your home screen like a real app, and opens offline for budget and revision.")+'</p>';
    return '<ol class="steps">'+li(1,L("Ouvre ce site dans <b>Chrome</b>.","Open this site in <b>Chrome</b>."))+li(2,L("Touche les <b>⋮</b> en haut à droite.","Tap <b>⋮</b> at the top right."))+li(3,L("Touche <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.","Tap <b>Install app</b> or <b>Add to Home screen</b>."))+'</ol>';
  }
  var bar=null;
  function hideBarFor(days){store("mf.installHide",String(Date.now()+days*864e5));if(bar)bar.hidden=true;}
  function barWanted(){
    if(standalone())return false;
    var h=Number(store("mf.installHide")||0);if(h>Date.now())return false;
    var nav=document.querySelector("nav");if(!nav)return false;
    if(document.getElementById("chatbox"))return false;
    if(ov&&!ov.hidden)return false;
    return true;
  }
  function tickBar(){
    var want=barWanted();
    if(!want){if(bar)bar.hidden=true;return;}
    if(!bar){
      bar=el('<div id="mfinst" role="region" aria-label="'+L("Installer l'appli","Install the app")+'"><img src="/icon-192.png" alt="" width="40" height="40"><div class="t"><b>'+L("Installe My Futur","Install My Futur")+'</b><span>'+L("Sur ton écran d'accueil, comme une vraie appli.","On your home screen, like a real app.")+'</span></div><button type="button" class="mfi-go">'+L("Installer","Install")+'</button><button type="button" class="mfi-no" aria-label="'+L("Plus tard","Later")+'">×</button></div>');
      document.body.appendChild(bar);
      bar.querySelector(".mfi-go").onclick=function(){if(deferred&&!ios()){install();}else open(null,"install");};
      bar.querySelector(".mfi-no").onclick=function(){hideBarFor(7);};
    }
    var nav=document.querySelector("nav"),top=nav.getBoundingClientRect().top;
    bar.style.bottom=Math.max(12,Math.round(window.innerHeight-top+10))+"px";
    bar.hidden=false;
  }
  window.addEventListener("appinstalled",function(){hideBarFor(3650);});
  setTimeout(function(){tickBar();setInterval(tickBar,700);},2500);
  async function install(){if(!deferred){open(null,"install");return;}deferred.prompt();var c=null;try{c=await deferred.userChoice;}catch(e){}deferred=null;if(c&&c.outcome==="accepted")hideBarFor(3650);if(ov&&!ov.hidden)render();}
  /* parrainage à la première visite */
  (function(){
    try{
      var p=new URLSearchParams(location.search),ref=p.get("ref");
      var isNew=!store("mf.device");dev();
      if(ref&&isNew&&ref!==dev())post("/api/pro",{action:"referral",device:dev(),ref:ref}).then(refresh);
      if(ref)history.replaceState(null,"",location.pathname+location.hash);
    }catch(e){}
  })();
  if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){});});
  window.MFPro={open:open,close:close,note:note,device:dev,refresh:refresh,state:function(){return st;}};
  (function(){var s=document.createElement("style");s.textContent=css;document.head.appendChild(s);})();
  document.addEventListener("DOMContentLoaded",function(){refresh();});
})();
