/* My Futur hors Claude : B.AI passe par /api/chat (DeepSeek, clé cachée sur le serveur).
   Réponses en direct, étapes visibles pendant les outils, voix du téléphone (dictée et lecture). */
(function(){
  function err(code){var e=new Error(code);e.code=code;return e;}
  function toMsgs(input,opts){
    var m=[];
    if(opts&&opts.system)m.push({role:"system",content:String(opts.system)});
    if(typeof input==="string")m.push({role:"user",content:input});
    else (input||[]).forEach(function(t){var c=t.content,role=t.role==="assistant"?"assistant":"user";
      if(Array.isArray(c)&&c.some(function(p){return p&&p.type==="image_url";})){m.push({role:role,content:c.map(function(p){return typeof p==="string"?{type:"text",text:p}:p;})});return;}
      if(Array.isArray(c))c=c.map(function(p){return typeof p==="string"?p:(p&&p.text)||"";}).join("\n");m.push({role:role,content:String(c||"")});});
    return m;
  }
  async function quotaFail(r){var j={};try{j=await r.json();}catch(e){}
    if(j.error==="pro_only"||j.error==="deep_limit"){if(window.MFDeep)MFDeep.set(false);if(j.error==="pro_only"&&window.MFPro)MFPro.open("deep");throw err(j.error);}
    var c=j.error==="busy"?"busy":j.error==="pro_limit"?"pro_limit":"quota";if(window.MFPro)MFPro.open(c);throw err(c);}
  function httpErr(r){return err(r.status===413?"prompt_too_large":r.status===429?"rate_limited":r.status===400?"invalid_request":"server_error");}
  async function post(body,signal){
    var r;
    try{r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:signal});}
    catch(e){if(e&&e.name==="AbortError")throw err("cancelled");throw err("network");}
    if(r.status===402)await quotaFail(r);
    if(r.status===503){var j={};try{j=await r.json();}catch(e){}throw err(j.error==="maintenance"?"maintenance":"busy");}
    if(!r.ok)throw httpErr(r);
    return r;
  }
  /* lit le flux SSE : texte + appels d'outils morceau par morceau */
  async function readStream(r,onDelta){
    var reader=r.body.getReader(),dec=new TextDecoder(),buf="",content="",reasoning="",calls=[],quota=null;
    for(;;){
      var x=await reader.read();if(x.done)break;
      buf+=dec.decode(x.value,{stream:true});
      var parts=buf.split("\n");buf=parts.pop();
      for(var i=0;i<parts.length;i++){
        var l=parts[i].trim();if(l.indexOf("data:")!==0)continue;
        var d=l.slice(5).trim();if(!d||d==="[DONE]")continue;
        var j;try{j=JSON.parse(d);}catch(e){continue;}
        if(j.mf_quota){quota=j.mf_quota;continue;}
        var dl=j.choices&&j.choices[0]&&j.choices[0].delta;if(!dl)continue;
        if(dl.reasoning_content){if(!reasoning&&!content)thinking();reasoning+=dl.reasoning_content;}
        if(dl.content){content+=dl.content;onDelta(content);}
        (dl.tool_calls||[]).forEach(function(tc){
          var k=tc.index||0;calls[k]=calls[k]||{id:"",type:"function",function:{name:"",arguments:""}};
          if(tc.id)calls[k].id=tc.id;
          if(tc.function){if(tc.function.name)calls[k].function.name+=tc.function.name;if(tc.function.arguments)calls[k].function.arguments+=tc.function.arguments;}
        });
      }
    }
    return {message:{role:"assistant",content:content,reasoning_content:reasoning,tool_calls:calls.filter(Boolean)},quota:quota};
  }
  var STEP={web_search:["Recherche sur le web…","Searching the web…"],create_pdf:["Préparation du PDF…","Preparing the PDF…"],create_slides:["Préparation du PowerPoint…","Preparing the slides…"],
    create_quiz:["Création du quiz…","Creating the quiz…"],create_flashcards:["Création des fiches…","Creating flashcards…"],get_overview:["Lecture de ton budget…","Reading your budget…"],
    remember:["Je retiens ça…","Saving to memory…"],get_official_sites:["Recherche des sites officiels…","Finding official sites…"]};
  function en(){try{return (JSON.parse(localStorage.getItem("myfutur.v1")||"{}").settings||{}).lang==="en";}catch(e){return false;}}
  function thinking(){var t=window.MFDeep&&MFDeep.on()?(en()?"Thinking it through…":"Réflexion approfondie…"):(en()?"Thinking…":"Je réfléchis…");var el=document.querySelector("#live .shim");if(el)el.textContent=t;}
  function status(name){var s=STEP[name]||["Je m'en occupe…","Working on it…"];var t=s[en()?1:0];var el=document.querySelector("#live .shim");if(el)el.textContent=t;else{var lv=document.getElementById("live");if(lv&&!lv.querySelector(".mfstep"))lv.insertAdjacentHTML("beforeend",'<div class="mfstep">'+t+'</div>');else if(lv)lv.querySelector(".mfstep").textContent=t;}}
  async function sample(input,opts){
    opts=opts||{};
    var msgs=toMsgs(input,opts),tools=opts.tools||null,map={},dev=window.MFPro?MFPro.device():"";
    var defs=tools?tools.map(function(t){map[t.name]=t;return {type:"function",function:{name:t.name,description:t.description||"",parameters:t.inputSchema||{type:"object",properties:{}}}};}):null;
    var shown="";
    for(var round=0;round<6;round++){
      var deep=!!(window.MFDeep&&MFDeep.on());
      var r=await post({device:dev,messages:msgs,tools:defs,stream:true,deep:deep},opts.signal);
      var out;
      try{out=await readStream(r,function(c){if(opts.onText){try{opts.onText({text:shown+c});}catch(e){}}});}
      catch(e){if(e&&e.name==="AbortError")throw err("cancelled");throw err("network");}
      if(out.quota&&window.MFPro)MFPro.note(out.quota);
      var msg=out.message;
      if(msg.tool_calls&&msg.tool_calls.length&&defs){
        if(msg.content)shown+=msg.content+"\n\n";
        var am={role:"assistant",content:msg.content||"",tool_calls:msg.tool_calls};if(msg.reasoning_content)am.reasoning_content=msg.reasoning_content;msgs.push(am);
        for(var i=0;i<msg.tool_calls.length;i++){
          var tc=msg.tool_calls[i],t=map[tc.function&&tc.function.name],res;
          status(tc.function&&tc.function.name);
          try{var a=JSON.parse(tc.function.arguments||"{}");res=t?await t.execute(a):{error:"unknown tool"};}
          catch(e){res={error:String(e&&e.message||e)};}
          msgs.push({role:"tool",tool_call_id:tc.id,content:typeof res==="string"?res:JSON.stringify(res===undefined?{ok:true}:res)});
        }
        continue;
      }
      var text=shown+String(msg.content||"");
      if(opts.onText)try{opts.onText({text:text});}catch(e){}
      return {text:text};
    }
    throw err("server_error");
  }
  sample.json=async function(prompt,opts){
    var r=await sample(String(prompt)+"\n\nRéponds uniquement avec du JSON valide, sans texte autour.",Object.assign({},opts,{onText:null}));
    var t=r.text.replace(/^\s*```(?:json)?/i,"").replace(/```\s*$/,"").trim();
    var a=t.search(/[\[{]/);if(a>0)t=t.slice(a);
    try{return JSON.parse(t);}catch(e){throw err("invalid_json");}
  };
  sample.limits=async function(){return {tools:true,images:false};};

  /* lecture à voix haute avec la voix du téléphone */
  var tts=null;
  if("speechSynthesis" in window&&window.SpeechSynthesisUtterance){
    var ttsCb=null;
    function pickVoice(lg){var v=speechSynthesis.getVoices()||[];var p=lg==="en"?"en":"fr";return v.filter(function(x){return (x.lang||"").toLowerCase().indexOf(p)===0;}).sort(function(a,b){return (b.localService?1:0)-(a.localService?1:0);})[0]||null;}
    tts={
      speak:function(text){return new Promise(function(res,rej){
        try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(String(text));var lg=en()?"en":"fr";u.lang=lg==="en"?"en-GB":"fr-FR";var v=pickVoice(lg);if(v)u.voice=v;u.rate=1.02;
          u.onend=function(){if(ttsCb)ttsCb({state:"idle"});res();};u.onerror=function(e){if(ttsCb)ttsCb({state:"idle"});(e&&(e.error==="interrupted"||e.error==="canceled"))?res():rej(err("tts_failed"));};
          speechSynthesis.speak(u);}catch(e){rej(err("tts_failed"));}});},
      stop:function(){try{speechSynthesis.cancel();}catch(e){}if(ttsCb)ttsCb({state:"idle"});return Promise.resolve();},
      onState:function(cb){ttsCb=cb;}
    };
    try{speechSynthesis.getVoices();}catch(e){}
  }
  /* dictée avec la reconnaissance vocale du téléphone */
  var dict=null,SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(SR){
    var cbP=null,cbF=null,cbS=null,rec=null;
    dict={
      onPartial:function(cb){cbP=cb;},onFinal:function(cb){cbF=cb;},onState:function(cb){cbS=cb;},
      start:function(o){return new Promise(function(res,rej){
        try{
          rec=new SR();rec.lang=(o&&o.language)==="en"?"en-GB":"fr-FR";rec.interimResults=true;rec.continuous=false;
          rec.onstart=function(){if(cbS)cbS({state:"listening"});res();};
          rec.onresult=function(e){var fin="",part="";for(var i=e.resultIndex;i<e.results.length;i++){var t=e.results[i][0].transcript;if(e.results[i].isFinal)fin+=t;else part+=t;}if(part&&cbP)cbP({text:part});if(fin&&cbF)cbF({text:fin.trim()});};
          rec.onerror=function(e){if(cbS)cbS({state:"idle"});if(e&&(e.error==="not-allowed"||e.error==="service-not-allowed"))rej(err("not_granted"));else rej(err(e&&e.error==="aborted"?"dismissed":"failed"));};
          rec.onend=function(){if(cbS)cbS({state:"idle"});};
          if(cbS)cbS({state:"starting"});rec.start();
        }catch(e){rej(err("failed"));}
      });},
      stop:function(){try{rec&&rec.stop();}catch(e){}return Promise.resolve();}
    };
  }
  window.claude={use:function(n){return Promise.resolve(n==="sample"?sample:n==="tts"?tts:n==="dictation"?dict:null);}};
})();
