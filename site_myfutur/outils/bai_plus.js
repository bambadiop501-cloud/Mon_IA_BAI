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
