const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F={q:"",n:null,tags:new Set()};
let games=[];
const EXTRA=["Alter","Dauer","Material","Ort","Vorbereitung"];
window.TR=window.TR||{};
const DE={label:"Deutsch",locale:"de",ui:{title:"Spielesammlung Spielwagen",sub:"Finde Spiele nach Gruppengröße und Thema.",search:"Suche",searchPh:"Name oder Stichwort",size:"Gruppengröße",sizePh:"z. B. 12",reset:"Zurücksetzen",themes:"Themen",loading:"Spiele werden geladen …",found1:"1 Spiel gefunden",foundN:"{n} Spiele gefunden",empty:"Keine Spiele passen zu dieser Auswahl.",sizeFrom:"ab {a} Personen",sizeExact:"{a} Personen",sizeRange:"{a} bis {b} Personen",none:"keins",extra:{Alter:"Alter",Dauer:"Dauer",Material:"Material",Ort:"Ort",Vorbereitung:"Vorbereitung"},statusOffline:"Die Tabelle ist gerade nicht erreichbar. Du siehst einen älteren Stand.",statusNoTable:"Noch keine Tabelle verbunden: Du siehst den Stand vom 15.12.2026.",lang:"Sprache"},tags:{},games:{}};
const LANGS=["de","en","es"];
const dict=l=>l==="de"?DE:(window.TR[l]||DE);
let LANG="de";
try{const p=new URLSearchParams(location.search).get("lang"),s=localStorage.getItem("lang");LANG=LANGS.includes(p)?p:LANGS.includes(s)?s:"de";}catch(e){}
let statusKey="";
const L=()=>dict(LANG);
const U=(k,v)=>String((L().ui[k]??DE.ui[k])).replace(/\{(\w+)\}/g,(m,x)=>v[x]);
const tagName=t=>L().tags[t]||t;
function view(g){
  const tr=L().games[g.name]||{};
  const ex=(g.extra||[]).map(([n,v])=>{
    let val=v;
    if(LANG!=="de"){
      if(n==="Material"&&tr.m)val=tr.m;
      else if(v.toLowerCase()==="keins")val=U("none");
    }
    return [(L().ui.extra||DE.ui.extra)[n]||n,val];
  });
  return {name:tr.n||g.name,desc:tr.d!==undefined?tr.d:g.desc,extra:ex};
}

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
function sizeText(g){return g.max?(g.min===g.max?U("sizeExact",{a:g.min}):U("sizeRange",{a:g.min,b:g.max})):U("sizeFrom",{a:g.min});}
function renderTagbar(){
  const all=[...new Set(games.flatMap(g=>g.tags))];
  $("tagbar").innerHTML=all.map(t=>`<button class="chip" aria-pressed="${F.tags.has(t)}" data-t="${esc(t)}">${esc(tagName(t))}</button>`).join("");
}
function renderList(){
  const q=F.q.trim().toLowerCase();
  const items=games.map(g=>({g,v:view(g)}));
  const res=items.filter(({g,v})=>{
    if(q&&!q.split(/\s+/).every(w=>new RegExp("(^|[^\\p{L}\\p{N}])"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"u").test((v.name+" "+v.desc+" "+g.tags.map(tagName).join(" ")+" "+v.extra.map(e=>e[1]).join(" ")).toLowerCase())))return false;
    if(F.n&&!(F.n>=g.min&&(!g.max||F.n<=g.max)))return false;
    return [...F.tags].every(t=>g.tags.includes(t));
  }).sort((a,b)=>a.v.name.localeCompare(b.v.name,L().locale));
  $("count").textContent=res.length===1?U("found1"):U("foundN",{n:res.length});
  $("list").innerHTML=res.length?res.map(({g,v})=>`<article class="game"><h3>${esc(v.name)}</h3><div class="meta">${sizeText(g)}${v.extra.map(([n,x])=>" · "+esc(n)+": "+esc(x)).join("")}</div>${v.desc?`<p>${esc(v.desc)}</p>`:""}<div class="tags">${g.tags.map(t=>`<span class="chip">${esc(tagName(t))}</span>`).join("")}</div></article>`).join(""):`<div class="empty">${U("empty")}</div>`;
}
function renderLang(){
  $("lang").innerHTML=LANGS.map(l=>`<button type="button" data-l="${l}" lang="${dict(l).locale}" aria-pressed="${l===LANG}">${esc(dict(l).label)}</button>`).join("");
}
function applyUI(){
  document.documentElement.lang=L().locale;
  document.title=U("title");
  $("h1").textContent=U("title");$("sub").textContent=U("sub");
  $("lq").textContent=U("search");$("q").placeholder=U("searchPh");
  $("ln").textContent=U("size");$("n").placeholder=U("sizePh");
  $("reset").textContent=U("reset");$("tagbar").setAttribute("aria-label",U("themes"));
  $("status").textContent=statusKey?U(statusKey):"";
  if(!games.length)$("count").textContent=U("loading");
  renderLang();
}
function render(){renderTagbar();renderList();}
function setLang(l){LANG=l;try{localStorage.setItem("lang",l);}catch(e){}applyUI();render();}
$("lang").onclick=e=>{const b=e.target.closest("[data-l]");if(b)setLang(b.dataset.l);};

$("q").oninput=e=>{F.q=e.target.value;renderList();};
$("n").oninput=e=>{F.n=parseInt(e.target.value)||null;renderList();};
$("tagbar").onclick=e=>{const b=e.target.closest("[data-t]");if(!b)return;const t=b.dataset.t;F.tags.has(t)?F.tags.delete(t):F.tags.add(t);render();};
$("reset").onclick=()=>{F.q="";F.n=null;F.tags.clear();$("q").value="";$("n").value="";render();};

async function load(){
  try{
    if(!TABELLE_CSV){games=JSON.parse($("seed").textContent);statusKey="statusNoTable";}
    else{
      const r=await fetch(TABELLE_CSV,{cache:"no-store"});
      if(!r.ok)throw new Error(r.status);
      games=fromSheet(await r.text());
    }
  }catch(e){
    games=JSON.parse($("seed").textContent);
    statusKey="statusOffline";
  }
  applyUI();render();
}
applyUI();
load();
