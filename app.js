const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F={q:"",n:null,tags:new Set()};
let games=[];
const EXTRA=["Alter","Dauer","Material","Ort","Vorbereitung"];

function parseCSV(text){
  const rows=[];let row=[],cell="",quoted=false;
  text=text.replace(/^﻿/,"");
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c!=='"')cell+=c;
      else if(text[i+1]==='"'){cell+='"';i++;}
      else quoted=false;
    }else if(c==='"')quoted=true;
    else if(c===","){row.push(cell);cell="";}
    else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell="";}
    else if(c!=="\r")cell+=c;
  }
  if(cell||row.length){row.push(cell);rows.push(row);}
  return rows;
}
function fromSheet(text){
  const [head,...rows]=parseCSV(text);
  const col=n=>head.findIndex(h=>h.trim().toLowerCase()===n);
  const c={name:col("name"),min:col("min"),max:col("max"),desc:col("beschreibung"),tags:col("tags")};
  if(c.name<0)throw new Error("Spalte Name fehlt");
  return rows.filter(r=>(r[c.name]||"").trim()).map(r=>({
    name:r[c.name].trim(),
    min:Math.max(1,parseInt(r[c.min])||1),
    max:parseInt(r[c.max])||0,
    desc:(r[c.desc]||"").trim(),
    tags:[...new Set((r[c.tags]||"").split(",").map(t=>t.trim()).filter(Boolean))],
    extra:EXTRA.map(n=>[n,(r[col(n.toLowerCase())]||"").trim()]).filter(e=>e[1])
  }));
}
function sizeText(g){return g.max?(g.min===g.max?g.min+" Personen":g.min+" bis "+g.max+" Personen"):"ab "+g.min+" Personen";}
function renderTagbar(){
  const all=[...new Set(games.flatMap(g=>g.tags))];
  $("tagbar").innerHTML=all.map(t=>`<button class="chip" aria-pressed="${F.tags.has(t)}" data-t="${esc(t)}">${esc(t)}</button>`).join("");
}
function renderList(){
  const q=F.q.trim().toLowerCase();
  const res=games.filter(g=>{
        if(q&&!q.split(/\s+/).every(w=>new RegExp("(^|[^\\p{L}\\p{N}])"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"u").test((g.name+" "+g.desc+" "+g.tags.join(" ")+" "+(g.extra||[]).map(e=>e[1]).join(" ")).toLowerCase())))return false;
    if(F.n&&!(F.n>=g.min&&(!g.max||F.n<=g.max)))return false;
    return [...F.tags].every(t=>g.tags.includes(t));
  }).sort((a,b)=>a.name.localeCompare(b.name,"de"));
  $("count").textContent=res.length+(res.length===1?" Spiel":" Spiele")+" gefunden";
  $("list").innerHTML=res.length?res.map(g=>`<article class="game"><h3>${esc(g.name)}</h3><div class="meta">${sizeText(g)}${(g.extra||[]).map(([n,v])=>" · "+n+": "+esc(v)).join("")}</div>${g.desc?`<p>${esc(g.desc)}</p>`:""}<div class="tags">${g.tags.map(t=>`<span class="chip">${esc(t)}</span>`).join("")}</div></article>`).join(""):`<div class="empty">Keine Spiele passen zu dieser Auswahl.</div>`;
}
function render(){renderTagbar();renderList();}

$("q").oninput=e=>{F.q=e.target.value;renderList();};
$("n").oninput=e=>{F.n=parseInt(e.target.value)||null;renderList();};
$("tagbar").onclick=e=>{const b=e.target.closest("[data-t]");if(!b)return;const t=b.dataset.t;F.tags.has(t)?F.tags.delete(t):F.tags.add(t);render();};
$("reset").onclick=()=>{F.q="";F.n=null;F.tags.clear();$("q").value="";$("n").value="";render();};

async function load(){
  try{
    if(!TABELLE_CSV){games=JSON.parse($("seed").textContent);$("status").textContent="Noch keine Tabelle verbunden: Du siehst den Stand vom 15.12.2026.";}
    else{
      const r=await fetch(TABELLE_CSV,{cache:"no-store"});
      if(!r.ok)throw new Error(r.status);
      games=fromSheet(await r.text());
    }
  }catch(e){
    games=JSON.parse($("seed").textContent);
    $("status").textContent="Die Tabelle ist gerade nicht erreichbar. Du siehst einen älteren Stand.";
  }
  render();
}
load();
