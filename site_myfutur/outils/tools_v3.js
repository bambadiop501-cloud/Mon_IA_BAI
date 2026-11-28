,
   {name:"remember",description:"Saves one short durable fact about the student to B.AI's memory: class, track, strong or weak subjects, city, plans, preferences, constraints. Never save passwords, ID numbers, health or intimate details. Call it FIRST, before answering, every time the student's message reveals such a fact that is not already in memory (one call per fact).",
    inputSchema:{type:"object",properties:{fact:{type:"string",description:"One short sentence in the student's language, e.g. « Est en Terminale S2 à Thiès »"}},required:["fact"]},
    execute:function(i){if(!window.MFMem||!MFMem.on())return "memory is turned off by the student";MFMem.add(i.fact);note(L("Retenu : ","Remembered: ")+String(i.fact||"").slice(0,70));return "ok";}},
   {name:"forget_memory",description:"Deletes memory entries that contain the given words, when the student asks B.AI to forget something.",
    inputSchema:{type:"object",properties:{about:{type:"string"}},required:["about"]},
    execute:function(i){var n=window.MFMem?MFMem.forget(i.about):0;note(L("Mémoire : ","Memory: ")+n+L(" élément(s) oublié(s)"," item(s) forgotten"));return {deleted:n};}},
   {name:"web_search",description:"Searches the web (and Wikipedia as a fallback) for anything you are not sure about or that may have changed: news, recent events, exam or competition dates, schools and admissions, prices, people, places, definitions, figures. Returns numbered sources with extracts. Base your answer on them and cite them as [1], [2].",
    inputSchema:{type:"object",properties:{query:{type:"string",description:"Short keywords, in the student's language, with the country or year when useful"},news:{type:"boolean",description:"true for recent news (last 30 days)"}},required:["query"]},
    execute:async function(i){
      var r;try{r=await fetch("/api/search",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q:String(i.query||""),news:i.news===true,lang:lang(),device:window.MFPro?MFPro.device():""})});}catch(e){return {error:"no connection"};}
      if(!r.ok)return {error:"search unavailable"};
      var j=await r.json(),res=(j.results||[]).slice(0,3),base=ui.links.filter(function(l){return /^\[\d+\]/.test(l.label||"");}).length;
      return {results:res.map(function(x,k){var n=base+k+1;if(!ui.links.some(function(l){return l.u===x.url;}))ui.links.push({kind:"url",u:x.url,label:"["+n+"] "+x.title});return {n:n,title:x.title,url:x.url,extract:x.extract};})};}}
