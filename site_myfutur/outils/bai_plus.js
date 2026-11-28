/* B.AI v3 : mémoire (comme ChatGPT et Claude), formules de maths (KaTeX), styles des nouveaux éléments. */
(function(){
  function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
  function set(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}}
  /* ---- mémoire : faits durables sur l'élève, visibles et effaçables ---- */
  function load(){try{var a=JSON.parse(get("mf.memory")||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}}
  function save(a){set("mf.memory",JSON.stringify(a.slice(-40)));}
  window.MFMem={
    on:function(){return get("mf.memoryOff")!=="1";},
    setOn:function(b){set("mf.memoryOff",b?null:"1");},
    list:function(){return load();},
    add:function(t){t=String(t||"").replace(/\s+/g," ").trim().slice(0,200);if(!t)return false;var a=load();
      var low=t.toLowerCase();if(a.some(function(x){return x.t.toLowerCase()===low;}))return true;a.push({t:t,d:new Date().toISOString().slice(0,10)});save(a);return true;},
    forget:function(q){q=String(q||"").toLowerCase().trim();var a=load(),n=a.length;a=a.filter(function(x){return x.t.toLowerCase().indexOf(q)<0;});save(a);return n-a.length;},
    del:function(i){var a=load();a.splice(i,1);save(a);},
    clear:function(){save([]);},
    prompt:function(){if(!this.on())return "";var a=load();if(!a.length)return "";
      return "\nCe que tu sais déjà de l'élève (mémoire, à utiliser naturellement sans le répéter) :\n- "+a.map(function(x){return x.t;}).join("\n- ")+"\n";}
  };
  /* ---- formules de maths : KaTeX chargé seulement quand une formule apparaît ---- */
  var KV="0.16.9",CDN="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/"+KV+"/",loading=null;
  function loadKatex(){
    if(window.renderMathInElement)return Promise.resolve();
    if(loading)return loading;
    loading=new Promise(function(res,rej){
      var l=document.createElement("link");l.rel="stylesheet";l.href=CDN+"katex.min.css";document.head.appendChild(l);
      var s=document.createElement("script");s.src=CDN+"katex.min.js";s.onload=function(){var a=document.createElement("script");a.src=CDN+"contrib/auto-render.min.js";a.onload=res;a.onerror=rej;document.head.appendChild(a);};s.onerror=rej;document.head.appendChild(s);
    });
    return loading;
  }
  var MATH=/\\\(|\\\[|\$\$|\$[^$\n]+\$/;
  function renderMath(){
    var els=document.querySelectorAll(".msg.ai:not([data-math])");
    var todo=[];Array.prototype.forEach.call(els,function(e){if(e.id==="live")return;if(MATH.test(e.textContent))todo.push(e);else e.setAttribute("data-math","0");});
    if(!todo.length)return;
    loadKatex().then(function(){todo.forEach(function(e){try{renderMathInElement(e,{delimiters:[{left:"$$",right:"$$",display:true},{left:"\\[",right:"\\]",display:true},{left:"\\(",right:"\\)",display:false},{left:"$",right:"$",display:false}],throwOnError:false});}catch(x){}e.setAttribute("data-math","1");});}).catch(function(){});
  }
  var t=null;new MutationObserver(function(){clearTimeout(t);t=setTimeout(renderMath,120);}).observe(document.documentElement,{childList:true,subtree:true});
  /* ---- styles ---- */
  var css=
  ".msg.ai table{border-collapse:collapse;margin:8px 0;font-size:.92em;display:block;overflow-x:auto;max-width:100%}"+
  ".msg.ai th,.msg.ai td{border:1px solid rgba(1,47,73,.25);padding:6px 9px;text-align:left;vertical-align:top}.msg.ai th{background:rgba(1,47,73,.08);font-weight:700}"+
  ".msg.ai pre{background:#012F49;color:#FEF0D5;border-radius:12px;padding:10px 12px;overflow-x:auto;font-size:.86em;line-height:1.45;margin:8px 0}"+
  ".msg.ai code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em}.msg.ai :not(pre)>code{background:rgba(1,47,73,.1);padding:1px 5px;border-radius:6px}"+
  ".msg.ai h3,.msg.ai h4{margin:10px 0 4px;font-size:1.02em}.msg.ai ol{padding-left:22px}.msg.ai a{color:inherit;text-decoration:underline}"+
  ".msg.ai .katex-display{overflow-x:auto;overflow-y:hidden;padding:4px 0}"+
  "@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .nextq button{background:#012F49;color:#FEF0D5;border-color:#689ABC}}:root[data-theme=dark] .nextq button{background:#012F49;color:#FEF0D5;border-color:#689ABC}"+
  "@media(max-width:430px){.chathead a.tbtn{display:none}}"+
  ".mfstep{font-size:.9em;opacity:.8;font-style:italic;margin-top:4px}"+
  ".nextq{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin:6px 0 2px 40px}"+
  ".nextq{position:relative;z-index:2}.nextq button{border:1.5px solid #012F49;background:#FEF0D5;color:#012F49;box-shadow:0 2px 0 rgba(1,47,73,.18);border-radius:16px;padding:8px 12px;font:inherit;font-size:.9em;text-align:left;cursor:pointer;min-height:40px;opacity:.9}"+
  ".nextq button::before{content:'↳ ';opacity:.6}"+
  ".editq{display:flex;justify-content:flex-end;margin:2px 4px 0}"+
  ".mini.src{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}";
  var st=document.createElement("style");st.textContent=css;(document.head||document.documentElement).appendChild(st);
})();
/* B.AI v4 : photo d'exercice, « Réfléchir plus », historique des discussions, sauvegarde liée au compte. */
(function(){
  function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
  function set(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}}
  function app(){return window.MFApp||null;}
  function curS(){var a=app();return a?a.getS():null;}
  function en(){try{var s=curS();return !!(s&&s.settings&&s.settings.lang==="en");}catch(e){return false;}}
  function L(f,e){return en()?e:f;}
  function rerender(){try{var a=app();if(a)a.render();}catch(e){}}
  /* ---- photo : réduite sur le téléphone avant l'envoi (moins de données) ---- */
  function shrink(file,max,q){return new Promise(function(res,rej){
    var fr=new FileReader();fr.onerror=rej;fr.onload=function(){var im=new Image();im.onerror=rej;im.onload=function(){
      var k=Math.min(1,max/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k);
      var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);
      res(c.toDataURL("image/jpeg",q));};im.src=fr.result;};fr.readAsDataURL(file);});}
  window.MFAttach={img:null,thumb:null,
    pick:function(){var i=document.createElement("input");i.type="file";i.accept="image/*";i.onchange=function(){var f=i.files&&i.files[0];if(!f)return;
      Promise.all([shrink(f,1280,0.78),shrink(f,112,0.6)]).then(function(r){MFAttach.img=r[0];MFAttach.thumb=r[1];rerender();var b=document.getElementById("chatbox");if(b)b.focus();})
      .catch(function(){alert(L("Cette photo n'a pas pu être lue. Essaie une autre image.","This photo couldn't be read. Try another image."));});};i.click();},
    clear:function(){this.img=null;this.thumb=null;}};
  /* ---- « Réfléchir plus » (modèle plus puissant, abonnés Pro) ---- */
  window.MFDeep={on:function(){return get("mf.deep")==="1";},set:function(b){set("mf.deep",b?"1":null);rerender();},
    toggle:function(){if(this.on())return this.set(false);var st=window.MFPro&&MFPro.state&&MFPro.state();if(st&&!st.pro){MFPro.open("deep");return;}this.set(true);}};
  window.MFExtras=function(){
    var h='<div class="cmpx">';
    if(MFAttach.thumb)h+='<span class="attach"><img src="'+MFAttach.thumb+'" alt=""><span>'+L("Photo jointe","Photo attached")+'</span><button type="button" data-act="unphoto" aria-label="'+L("Retirer la photo","Remove photo")+'">×</button></span>';
    h+='<button type="button" class="deepbtn" data-act="deep" aria-pressed="'+MFDeep.on()+'" title="'+L("Modèle plus puissant pour les problèmes difficiles (Pro)","Stronger model for hard problems (Pro)")+'"><span class="dot" aria-hidden="true"></span>'+L("Réfléchir plus","Think harder")+'</button>';
    return h+'</div>';
  };
  /* ---- historique des discussions ---- */
  function convs(){try{var a=JSON.parse(get("mf.convs")||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}}
  function saveConvs(a){set("mf.convs",JSON.stringify(a.slice(0,30)));}
  window.MFHist={
    list:convs,
    archive:function(){var S=curS();if(!S||!S.chat||!S.chat.length)return;var first=S.chat.filter(function(m){return m.role==="user";})[0];
      var a=convs();a.unshift({id:Date.now().toString(36),t:String(first?first.content:"Discussion").slice(0,70),d:new Date().toISOString().slice(0,10),chat:S.chat.map(function(m){var o=Object.assign({},m);delete o.links;return o;})});saveConvs(a);},
    open:function(id){var a=convs(),k=a.findIndex(function(c){return c.id===id;});if(k<0)return;var c=a.splice(k,1)[0];saveConvs(a);this.archive();var S=curS();if(S){S.chat=c.chat||[];app().save();}rerender();},
    del:function(id){saveConvs(convs().filter(function(c){return c.id!==id;}));}
  };
  /* ---- sauvegarde liée au compte ---- */
  var lastSig="",busy=false;
  function payload(){var st=null;try{st=JSON.parse(JSON.stringify(curS()));}catch(e){}
    if(st&&st.chat)st.chat=st.chat.map(function(m){var o=Object.assign({},m);delete o.links;return o;});
    return {state:st,memory:window.MFMem?MFMem.list():[],convs:convs().slice(0,15)};}
  async function call(body){var r=await fetch("/api/pro",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.assign({device:window.MFPro?MFPro.device():""},body))});return r.json();}
  window.MFSync={
    pull:async function(){
      if(busy)return;busy=true;
      try{var r=await call({action:"sync_get"});
        if(r&&r.ok&&r.data&&r.updated_at>Number(get("mf.syncAt")||0)){
          var d=r.data;
          if(d.state&&app()){var a=app();a.setS(a.normalize(d.state));a.save();}
          if(Array.isArray(d.memory))set("mf.memory",JSON.stringify(d.memory));
          if(Array.isArray(d.convs))saveConvs(d.convs);
          set("mf.syncAt",String(r.updated_at));lastSig=JSON.stringify(payload());rerender();
        }else if(r&&r.ok&&!r.data){await MFSync.push(true);}
      }catch(e){}busy=false;},
    push:async function(force){
      var p=payload(),sig=JSON.stringify(p);if(!force&&sig===lastSig)return;
      var ts=Date.now();
      try{var r=await call({action:"sync_put",updated_at:ts,data:p});if(r&&r.ok){lastSig=sig;set("mf.syncAt",String(ts));}}catch(e){}
    }
  };
  setInterval(function(){var st=window.MFPro&&MFPro.state&&MFPro.state();if(st&&st.account&&!document.hidden)MFSync.push();},20000);
  document.addEventListener("visibilitychange",function(){var st=window.MFPro&&MFPro.state&&MFPro.state();if(st&&st.account){if(document.hidden)MFSync.push();else MFSync.pull();}});
  var css=".cmpx{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 2px 6px;position:relative;z-index:2}"+
  ".cmpx .attach{display:inline-flex;align-items:center;gap:8px;background:#fff;border:1.5px solid #012F49;border-radius:14px;padding:4px 4px 4px 4px;color:#012F49;font-weight:600;font-size:.9em}"+
  ".cmpx .attach img{width:40px;height:40px;object-fit:cover;border-radius:10px}.cmpx .attach button{border:0;background:none;font-size:22px;width:36px;height:36px;cursor:pointer;color:#012F49}"+
  ".deepbtn{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;border:1.5px solid #012F49;background:#FEF0D5;color:#012F49;font:inherit;font-weight:700;font-size:.9em;cursor:pointer}"+
  ".deepbtn .dot{width:12px;height:12px;border-radius:50%;border:2px solid currentColor}.deepbtn[aria-pressed=true]{background:#780001;color:#FEF0D5;border-color:#780001}.deepbtn[aria-pressed=true] .dot{background:#FEF0D5}"+
  ".uthumb{display:block;width:96px;height:96px;object-fit:cover;border-radius:12px;margin-bottom:6px}";
  var st=document.createElement("style");st.textContent=css;(document.head||document.documentElement).appendChild(st);
})();
