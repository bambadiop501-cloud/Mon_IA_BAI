function md(t){
  t=String(t||"");
  t=t.replace(/\$\$([\s\S]+?)\$\$/g,function(a,b){return "$$"+b.replace(/\n/g," ")+"$$";}).replace(/\\\[([\s\S]+?)\\\]/g,function(a,b){return "\\["+b.replace(/\n/g," ")+"\\]";});
  var codes=[];t=t.replace(/```[a-zA-Z0-9+#-]*\n?([\s\S]*?)(```|$)/g,function(a,b){codes.push(b.replace(/\n$/,""));return "\n\u0001C"+(codes.length-1)+"\u0001\n";});
  var out="",list=null,tbl=null;
  function inl(x){return x.replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s.,;:!?)]|$)/g,"$1<em>$2</em>").replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');}
  function closeList(){if(list){out+="</"+list+">";list=null;}}
  function closeTbl(){if(tbl){out+=tbl+"</tbody></table>";tbl=null;}}
  esc(t).split("\n").forEach(function(l){
    var cm=l.match(/^\u0001C(\d+)\u0001$/);
    if(cm){closeList();closeTbl();out+="<pre><code>"+esc(codes[+cm[1]])+"</code></pre>";return;}
    if(/^\s*\|.*\|\s*$/.test(l)){
      closeList();var cells=l.trim().slice(1,-1).split("|").map(function(c){return c.trim();});
      if(cells.every(function(c){return /^:?-{2,}:?$/.test(c);}))return;
      if(!tbl){tbl="<table><thead><tr>"+cells.map(function(c){return "<th>"+inl(c)+"</th>";}).join("")+"</tr></thead><tbody>";return;}
      tbl+="<tr>"+cells.map(function(c){return "<td>"+inl(c)+"</td>";}).join("")+"</tr>";return;
    }
    closeTbl();
    var ul=l.match(/^\s*[-*•]\s+(.*)/),ol=l.match(/^\s*\d+[.)]\s+(.*)/);
    if(ul||ol){var k=ul?"ul":"ol";if(list!==k){closeList();out+="<"+k+">";list=k;}out+="<li>"+inl((ul||ol)[1])+"</li>";return;}
    closeList();
    var h=l.match(/^#+\s*(.*)/);
    if(h)out+="<h4>"+inl(h[1])+"</h4>";else if(l.trim())out+="<p>"+inl(l)+"</p>";
  });
  closeList();closeTbl();
  return out;
}
