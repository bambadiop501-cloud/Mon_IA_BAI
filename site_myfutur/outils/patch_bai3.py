import pathlib
SP=pathlib.Path(__file__).parent
def apply(src):
    def rep(a,b,count=1):
        nonlocal src
        n=src.count(a)
        if n!=count: raise SystemExit("PATCH B.AI v3 : attendu %d, trouvé %d : %r"%(count,n,a[:80]))
        src=src.replace(a,b)
    # 1. affichage riche
    i=src.index("function md(t){"); j=src.index("function plain(t)")
    src=src[:i]+(SP/"md_v3.js").read_text()+src[j:]
    # 2. mode Prof pas à pas
    rep('["libre",L("Libre","Open"),"sparkle"],','["libre",L("Libre","Open"),"sparkle"],["prof",L("Prof pas à pas","Step-by-step tutor"),"cap"],')
    rep('["libre","orient","budget","revis","dossier"].indexOf(m)','["libre","prof","orient","budget","revis","dossier"].indexOf(m)')
    rep('function suggestions(mode){\n  var p=S.profile;','''function suggestions(mode){
  var p=S.profile;
  if(mode==="prof")return [L("Apprends-moi les équations du second degré","Teach me quadratic equations"),L("Je ne comprends pas la mitose, guide-moi","I don't get mitosis, guide me"),
    L("Aide-moi sur mon exercice sans me donner la réponse","Help me with my exercise without giving the answer"),L("Teste-moi sur les dates de l'histoire du Sénégal","Quiz me on key dates in Senegal's history")];''')
    rep('  if(m==="dossier")return "Sujet choisi','''  if(m==="prof")return "Mode Prof pas à pas : tu es un tuteur patient, pas un distributeur de réponses. D'abord, demande en une seule question ce que l'élève sait déjà ou ce qu'il a essayé. Ensuite, explique UNE étape à la fois, avec un exemple concret de la vie courante, et termine chaque message par une petite question pour vérifier qu'il a compris avant de passer à la suite. Pour un exercice ou un devoir, ne donne pas la réponse finale tout de suite : guide-le avec des indices de plus en plus précis ; donne la solution complète seulement s'il la demande après avoir essayé, ou après deux indices. Dis précisément ce qui est juste, corrige les erreurs sans jugement. Quand une notion est comprise, propose un mini-quiz de 3 questions (create_quiz) puis dis ce qu'il maîtrise et ce qu'il doit revoir. 80 mots au plus par message.\\n";
  if(m==="dossier")return "Sujet choisi''')
    # 3. consignes : mémoire, recherche avec sources, maths, questions de suite
    EXTRA=("\" Mémoire : dès que le message de l'élève contient un fait durable sur lui (classe, série, ville, matières fortes ou faibles, projet d'études ou de métier, contraintes, goûts) qui n'est pas déjà dans ce que tu sais de lui, appelle d'abord remember (un appel par fait, phrase courte), puis réponds normalement ; jamais de mot de passe, de numéro de pièce, de santé ni de détail intime. S'il te demande d'oublier quelque chose, appelle forget_memory."
           " Recherche : pour l'actualité, une date (examens, concours, inscriptions), un prix, une école, une définition, un chiffre, une personne, un lieu ou tout fait dont tu n'es pas certain ou qui a pu changer, appelle web_search (news: true pour l'actualité récente), appuie-toi sur les résultats et cite la source entre crochets [1], [2] ; ne cite que des sources renvoyées par l'outil."
           " Maths et sciences : écris les formules en LaTeX entre \\\\( et \\\\), ou entre \\\\[ et \\\\] pour une formule seule sur sa ligne. Pour comparer plusieurs éléments, un petit tableau Markdown est permis."
           " Pour finir : ajoute toujours une toute dernière ligne qui commence par >>> suivie de 2 ou 3 courtes questions que l'élève pourrait te poser ensuite, séparées par |, écrites comme s'il parlait (exemple : >>> Tu peux me donner un exemple ? | Fais-moi un quiz). Cette ligne devient des boutons.\"")
    rep('''  (lang()==="en"?"\\nReply in English unless the user writes in another language.":"\\nRéponds en français simple, sauf si la personne écrit dans une autre langue.");\n}''',
        '''  (ui.toolsOk?'''+EXTRA+''':"")+(window.MFMem?MFMem.prompt():"")+
  (lang()==="en"?"\\nReply in English unless the user writes in another language.":"\\nRéponds en français simple, sauf si la personne écrit dans une autre langue.");\n}''')
    # 4. nouveaux outils
    i=src.index("function actionTools"); j=src.index("\n  ];\n}",i)
    src=src[:j]+(SP/"tools_v3.js").read_text()+src[j:]
    # 5. questions de suite : retirées du texte, gardées comme boutons
    rep('''onText:function(u){ui.partial=u.text;var b=document.getElementById("live");if(b){b.innerHTML=md(u.text);scrollEnd();}}''',
        '''onText:function(u){var tx=String(u.text||"").replace(/\\n?[ \\t]*>>>[\\s\\S]*$/,"");ui.partial=tx;var b=document.getElementById("live");if(b){b.innerHTML=md(tx);scrollEnd();}}''')
    rep('''    var txt=String(r&&r.text||"").trim();''','''    var txt=String(r&&r.text||"").trim(),nx=[];
    txt=txt.replace(/\\n?[ \\t]*>>>[ \\t]*([^\\n]*)\\s*$/,function(a,b){nx=b.split("|").map(function(q){return q.trim().replace(/^[-•]\\s*/,"");}).filter(function(q){return q.length>1&&q.length<120;}).slice(0,3);return "";}).trim();''')
    rep('''if(ui.newQuiz)am.quiz=ui.newQuiz;S.chat.push(am);}''','''if(ui.newQuiz)am.quiz=ui.newQuiz;if(nx.length)am.next=nx;
      if(am.links){var cited=(txt.match(/\\[(\\d+)\\]/g)||[]).map(function(x){return x.replace(/\\D/g,"");});am.links=am.links.filter(function(k){var m=/^\\[(\\d+)\\]/.exec(k.label||"");return !m||cited.indexOf(m[1])>=0;});if(!am.links.length)delete am.links;}
      S.chat.push(am);}''')
    # 6. écran : modifier la question, questions de suite, bouton mémoire
    rep('''    if(m.role==="user")return '<div class="mrow me"><div class="msg me">'+esc(m.content)+'</div></div>';''',
        '''    if(m.role==="user")return '<div class="mrow me"><div class="msg me">'+esc(m.content)+'</div></div>'+(!ui.busy&&(i===S.chat.length-1||i===S.chat.length-2)?'<div class="editq"><button type="button" class="mini" data-act="editq" data-m="'+i+'">'+ic("pen")+'<span>'+L("Modifier","Edit")+'</span></button></div>':'');''')
    rep('''    return h+'<div class="under">'+under+'</div>';''','''    return h+'<div class="under">'+under+'</div>'+(i===S.chat.length-1&&!ui.busy&&m.next&&m.next.length?'<div class="nextq" role="group" aria-label="'+L("Questions de suite","Follow-up questions")+'">'+m.next.map(function(q){return '<button type="button" data-act="ask" data-q="'+esc(q)+'">'+esc(q)+'</button>';}).join("")+'</div>':'');''')
    rep('''(S.chat.length&&!ui.busy?'<button type="button" class="tbtn" data-act="clearchat"''','''('<button type="button" class="tbtn" data-act="memory" aria-label="'+L("Ce que B.AI retient de toi","What B.AI remembers about you")+'" title="'+L("Mémoire de B.AI","B.AI memory")+'">'+ic("pin")+'</button>')+(S.chat.length&&!ui.busy?'<button type="button" class="tbtn" data-act="clearchat"''')
    rep('''    case "ask":sendChat(d.q);break;''','''    case "ask":sendChat(d.q);break;
    case "editq":(function(){if(ui.busy)return;var k=Number(d.m),m=S.chat[k];if(!m||m.role!=="user")return;var tx=m.content;S.chat=S.chat.slice(0,k);queueSave();render();var bx=document.getElementById("chatbox");if(bx){bx.value=tx;bx.focus();try{bx.setSelectionRange(tx.length,tx.length);}catch(e){}}})();break;
    case "memory":if(window.MFPro)MFPro.open(null,"space");break;
    case "photo":if(window.MFAttach)MFAttach.pick();break;
    case "unphoto":if(window.MFAttach){MFAttach.clear();render();}break;
    case "deep":if(window.MFDeep)MFDeep.toggle();break;''')
    rep('''L(" Je peux aussi agir dans l'appli (noter une dépense, fixer une limite, mettre ton profil à jour, créer des fiches ou un quiz) et te préparer un PDF ou un PowerPoint."," I can also act in the app (log an expense, set a limit, update your profile, make flashcards or a quiz) and prepare a PDF or a PowerPoint for you.")''',
        '''L(" Je peux agir dans l'appli (dépenses, limites, profil, fiches, quiz), te préparer un PDF ou un PowerPoint, chercher une info avec ses sources et retenir ce qui compte pour toi. Pour comprendre une notion, essaie le mode **Prof pas à pas**. Tu peux aussi me parler au micro."," I can act in the app (expenses, limits, profile, flashcards, quizzes), prepare a PDF or a PowerPoint, look things up with sources and remember what matters to you. To learn a topic, try **Step-by-step tutor** mode. You can also talk to me with the mic.")''')
    # 7. v4 : pont vers les modules ajoutés (la page vit dans une fonction fermée)
    rep('''var S=defaults();''','''var S=defaults();
window.MFApp={getS:function(){return S;},setS:function(v){S=v;},render:function(){render();},save:function(){queueSave();},normalize:function(o){return normalize(o);}};''')
    # photo, réfléchir plus, historique
    rep('''case "clearchat":S.chat=[];''','''case "clearchat":if(window.MFHist)MFHist.archive();S.chat=[];''')
    rep('''  text=(text||"").trim();
  if(!text||ui.busy)return;''','''  text=(text||"").trim();
  if(!text&&window.MFAttach&&MFAttach.img)text=L("Aide-moi avec ce que montre la photo.","Help me with what this photo shows.");
  if(!text||ui.busy)return;''')
    rep('''ui.chatErr="";S.chat.push({role:"user",content:text});''','''ui.chatErr="";S.chat.push(Object.assign({role:"user",content:text},window.MFAttach&&MFAttach.thumb?{thumb:MFAttach.thumb}:{}));''')
    rep('''  var opts={cache:false,signal:ui.ctl.signal,''','''  if(window.MFAttach&&MFAttach.img){var lt=turns[turns.length-1];turns[turns.length-1]={role:"user",content:[{type:"text",text:String(lt.content)},{type:"image_url",image_url:{url:MFAttach.img}}]};MFAttach.clear();}
  var opts={cache:false,signal:ui.ctl.signal,''')
    rep('''<div class="msg me">'+esc(m.content)+'</div>''','''<div class="msg me">'+(m.thumb&&/^data:image\\/jpeg;base64,/.test(m.thumb)?'<img class="uthumb" src="'+m.thumb+'" alt="'+L("Photo jointe","Attached photo")+'">':'')+esc(m.content)+'</div>''')
    rep('''<form class="composer" data-form="chat">''',''''+(window.MFExtras&&!ui.busy?MFExtras():'')+'<form class="composer" data-form="chat">''')
    rep('''<textarea id="chatbox" rows="1"''','''<button class="mic" type="button" data-act="photo" aria-label="'+L("Joindre une photo d\\'exercice ou de cours","Attach a photo of an exercise or notes")+'" title="'+L("Photo","Photo")+'">'+ic("upload")+'</button><textarea id="chatbox" rows="1"''')
    return src
