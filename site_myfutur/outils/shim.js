/* My Futur hors Claude : l'assistant passe par /api/chat (DeepSeek, clé cachée sur le serveur). */
(function(){
  function err(code){var e=new Error(code);e.code=code;return e;}
  function toMsgs(input,opts){
    var m=[];
    if(opts&&opts.system)m.push({role:"system",content:String(opts.system)});
    if(typeof input==="string")m.push({role:"user",content:input});
    else (input||[]).forEach(function(t){var c=t.content;if(Array.isArray(c))c=c.map(function(p){return typeof p==="string"?p:(p&&p.text)||"";}).join("\n");m.push({role:t.role==="assistant"?"assistant":"user",content:String(c||"")});});
    return m;
  }
  async function call(body,signal){
    var r;
    try{r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:signal});}
    catch(e){if(e&&e.name==="AbortError")throw err("aborted");throw err("network");}
    if(r.status===402){var j={};try{j=await r.json();}catch(e){}if(window.MFPro)MFPro.open(j.error==="busy"?"busy":"quota");throw err(j.error==="busy"?"busy":"quota");}
    if(!r.ok){var c=r.status===413?"prompt_too_large":r.status===429?"rate_limited":r.status===400?"invalid_request":"server_error";throw err(c);}
    return r.json();
  }
  async function sample(input,opts){
    opts=opts||{};
    var msgs=toMsgs(input,opts),tools=opts.tools||null,map={};
    var defs=tools?tools.map(function(t){map[t.name]=t;return {type:"function",function:{name:t.name,description:t.description||"",parameters:t.inputSchema||{type:"object",properties:{}}}};}):null;
    for(var round=0;round<6;round++){
      var d=await call({device:window.MFPro?MFPro.device():"",messages:msgs,tools:defs},opts.signal);
      if(d&&d.quota&&window.MFPro)MFPro.note(d.quota);
      var msg=d&&d.message||{};
      if(msg.tool_calls&&msg.tool_calls.length&&defs){
        msgs.push({role:"assistant",content:msg.content||"",tool_calls:msg.tool_calls});
        for(var i=0;i<msg.tool_calls.length;i++){
          var tc=msg.tool_calls[i],t=map[tc.function&&tc.function.name],out;
          try{var a=JSON.parse(tc.function.arguments||"{}");out=t?await t.execute(a):{error:"unknown tool"};}
          catch(e){out={error:String(e&&e.message||e)};}
          msgs.push({role:"tool",tool_call_id:tc.id,content:typeof out==="string"?out:JSON.stringify(out===undefined?{ok:true}:out)});
        }
        continue;
      }
      var text=String(msg.content||"");
      if(opts.onText)try{opts.onText({text:text});}catch(e){}
      return {text:text};
    }
    throw err("server_error");
  }
  sample.json=async function(prompt,opts){
    var r=await sample(String(prompt)+"\n\nRéponds uniquement avec du JSON valide, sans texte autour.",Object.assign({},opts,{_json:false}));
    var t=r.text.replace(/^\s*```(?:json)?/i,"").replace(/```\s*$/,"").trim();
    var a=t.search(/[\[{]/);if(a>0)t=t.slice(a);
    try{return JSON.parse(t);}catch(e){throw err("invalid_json");}
  };
  sample.limits=async function(){return {tools:true,images:false};};
  window.claude={use:function(n){return Promise.resolve(n==="sample"?sample:null);}};
})();
