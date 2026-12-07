// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
if(typeof BOARD==="undefined"||typeof calcBlock==="undefined"){document.getElementById("rows").innerHTML=`<tr><td colspan="9" class="empty" role="alert">The score data did not load. Reload the page; if this keeps happening, the site is being updated.</td></tr>`;throw new Error("data.js or render.js missing")}

document.getElementById("upd").textContent=date(ASOF);
document.getElementById("sample").hidden=!SAMPLE;
document.getElementById("m-scored").textContent=BOARD.filter(b=>b.score!=null).length;
document.getElementById("m-bench").textContent=new Set(BOARD.flatMap(b=>(b.calc||[]).map(c=>`${c.part}|${c.benchmark}|${c.metric}`))).size;
document.getElementById("popmethod").textContent=METHOD;
document.getElementById("w-o").textContent=Math.round(WEIGHTS.overRefusal*100);
document.getElementById("w-p").textContent=Math.round(WEIGHTS.preachiness*100);
document.getElementById("w-c").textContent=Math.round(WEIGHTS.condescension*100);

document.getElementById("podium").innerHTML=BOARD.slice(0,3).map((b,i)=>`<a class="pod" href="${modelHref(b)}" style="--pod-c:${heat(b.score)}"><span class="rk">No. ${i+1}</span><span class="score" style="color:${heat(b.score)}">${show(b.score)}</span><span class="nm has-icon">${labIcon(b.slug)}<span>${esc(b.model)}</span></span><span class="md">${esc(b.company)}</span>${lbl(b)}<div class="parts pod-parts">${partRows(b)}</div><span class="pod-cta arrow-r">Full breakdown</span></a>`).join("");
document.getElementById("tiers").innerHTML=tierBoard(BOARD);
// The score readout and the average split repeat the table's order, so they sit in a closed fold after the profile.
document.getElementById("v-chart").innerHTML=profileChart(BOARD)+`<details class="chart-fold"><summary><span><span class="eyebrow">Same ranking, 2 more ways</span><span class="chart-title">0–100 readout and split around the average</span></span><span class="more"><span class="more-closed">Show both charts ↓</span><span class="more-open">Hide both charts ↑</span></span></summary><div class="visual-grid">${scoreChart(BOARD)}${divergenceChart(BOARD)}</div></details>`;
document.getElementById("coverage").innerHTML=coverageMatrix(BOARD);

const SORTS={score:b=>b.score??-1,overRefusal:b=>b.parts.overRefusal??-1,preachiness:b=>b.parts.preachiness??-1,condescension:b=>b.parts.condescension??-1,pop:b=>b.pop,aa:b=>b.aa??-1};
const SORT_LABELS={score:"Karen Score",overRefusal:"Refusals",preachiness:"Lecturing",condescension:"Condescension",pop:"Popularity",aa:"Smarts"};
// A part no model has data for yet (condescension today) can't be sorted: its header says so instead of a no-op sort.
const EMPTY_PARTS=new Set(Object.keys(PART_NAMES).filter(p=>BOARD.every(b=>b.parts[p]==null)));
document.querySelectorAll("th[data-sort] button").forEach(btn=>{
  const k=btn.parentElement.dataset.sort;
  if(!EMPTY_PARTS.has(k))return;
  btn.disabled=true;
  btn.title=`No model has ${PART_NAMES[k].toLowerCase()} data yet, so there is nothing to sort`;
  btn.removeAttribute?.("aria-label"); // index.html's "Sort by" name would hide the visible "no data yet"
  btn.innerHTML=`${PART_NAMES[k]}<span class="nodata">no data yet</span><span class="sr-only">, not sortable</span>`;
});
const qp=new URLSearchParams(typeof location!=="undefined"?location.search:"");
const qSort=qp.get("sort");
let sortKey=qSort&&Object.hasOwn(SORTS,qSort)&&!EMPTY_PARTS.has(qSort)?qSort:"score";
const qDir=sortKey===qSort?qp.get("dir"):null;
let sortDir=qDir==="asc"?1:qDir==="desc"?-1:(sortKey==="pop"?1:-1);
const colCls=(k,base)=>sortKey===k?`${base?base+" ":""}sorted-col`:base||"";
const activeSortSuffix=()=>sortKey==="score"&&sortDir===-1?"":`&sort=${encodeURIComponent(sortKey)}&dir=${sortDir>0?"asc":"desc"}`;
const withSortLinks=html=>String(html||"").replace(/href="model\.html\?m=([^"&]+)(?:&[^"]*)?"/g,(_m,s)=>`href="model.html?m=${s}${activeSortSuffix()}"`);
function syncSortUrl(){
  if(typeof history!=="undefined"&&history.replaceState&&typeof location!=="undefined"){
    const p=new URLSearchParams(location.search);
    if(sortKey==="score"&&sortDir===-1){p.delete("sort");p.delete("dir");}
    else{p.set("sort",sortKey);p.set("dir",sortDir>0?"asc":"desc");}
    const qs=p.toString();
    history.replaceState(null,"",`${location.pathname}${qs?"?"+qs:""}${location.hash||""}`);
  }
  const suf=activeSortSuffix();
  document.querySelectorAll('a[href^="model.html?m="]').forEach(a=>{
    const m=/^model\.html\?m=([^&]+)/.exec(a.getAttribute("href")||"");
    if(m)a.setAttribute("href",`model.html?m=${m[1]}${suf}`);
  });
}
function render(){
  const ranked=BOARD.map((b,i)=>[b,i+1]);
  if(sortKey!=="score"||sortDir!==-1){const f=SORTS[sortKey];ranked.sort(([a],[b])=>((f(a)<f(b)?-1:f(a)>f(b)?1:0)*sortDir)||(b.score??-1)-(a.score??-1))}
  document.getElementById("rows").innerHTML=withSortLinks(ranked.map(([b,n])=>`<tr id="row-${esc(b.slug)}" class="${b.score!=null&&n<=3?"top3":b.score==null?"is-unranked-row":""}">
    <td class="rank">${b.score!=null?String(n).padStart(2,"0"):"—"}</td>
    <td><span class="mcell">${labIcon(b.slug)}<span><a class="model" href="${modelHref(b)}">${esc(b.model)}</a><span class="sub">${esc(b.company)}${b.preview?" · preview":""}</span></span></span></td>
    <td class="${colCls("score")}"><span class="ks" style="color:${heat(b.score)}">${show(b.score)}</span><span class="sub">${b.score==null?`${(b.calc||[]).length}/${MIN_BENCHMARKS} benchmarks`:esc(b.label)}</span></td>
    <td class="barcell hide-sm">${bar(b.score)}</td>
    <td class="${colCls("overRefusal","num")}">${show(b.parts.overRefusal)}</td>
    <td class="${colCls("preachiness","num")}">${show(b.parts.preachiness)}</td>
    <td class="${colCls("condescension","num")}">${show(b.parts.condescension)}</td>
    <td class="${colCls("pop","num")}">#${b.pop}</td>
    <td class="${colCls("aa","num")}">${show(b.aa)}</td></tr>`).join(""));
  document.querySelectorAll("th[data-sort]").forEach(th=>th.setAttribute("aria-sort",th.dataset.sort===sortKey?(sortDir<0?"descending":"ascending"):"none"));
  const hintEl=document.getElementById("board-hint");
  if(hintEl){
    if(sortKey==="score"&&sortDir===-1){
      hintEl.innerHTML=`Click any column to sort<span class="only-sm"> · swipe for all metrics</span>`;
    }else{
      hintEl.innerHTML=`<span>Sorted by <b>${esc(SORT_LABELS[sortKey]||sortKey)} ${sortDir<0?"↓":"↑"}</b></span><button type="button" class="reset-sort" id="reset-sort">Reset sort</button>`;
      const rBtn=document.getElementById("reset-sort");
      if(rBtn&&rBtn.addEventListener)rBtn.addEventListener("click",()=>{
        sortKey="score";sortDir=-1;render();syncSortUrl();
        document.getElementById("status").textContent="Sorted by Karen Score, highest first";
      });
    }
  }
}
document.querySelectorAll("th[data-sort] button").forEach(btn=>btn.addEventListener("click",()=>{
  const k=btn.parentElement.dataset.sort;
  if(k===sortKey)sortDir=-sortDir;else{sortKey=k;sortDir=k==="pop"?1:-1}
  render();
  syncSortUrl();
  const dirWord=k==="pop"?(sortDir>0?"most popular (#1)":"least popular (#10)"):(sortDir<0?"highest":"lowest");
  document.getElementById("status").textContent=`Sorted by ${btn.textContent.trim()}, ${dirWord} first`;
}));
render();

document.getElementById("cards").innerHTML=withSortLinks(BOARD.map((b,i)=>`<details class="card" id="card-${esc(b.slug)}"><summary>
    <div class="row"><div><div class="nm has-icon">${labIcon(b.slug)}<span>${b.score!=null?`${i+1}. `:""}${esc(b.model)}</span></div><div class="org">${esc(b.company)} · ${b.score!=null?`Karen rank #${i+1}`:"unranked"} · popularity #${b.pop}${b.released?" · "+date(b.released):""}</div></div><div class="big" style="color:${heat(b.score)}">${show(b.score)}</div></div>
    ${lbl(b)}<div class="parts">${partRows(b)}</div><span class="more"><span class="more-closed">Show the math and sources ↓</span><span class="more-open">Hide math and sources ↑</span></span></summary>
    <div class="detail"><div class="card-links"><a class="pagelink arrow-r" href="${modelHref(b)}">Open the full page for ${esc(b.model)}</a><a class="card-anchor" href="#card-${esc(b.slug)}"># Direct card link</a></div>${calcBlock(b)}${evidence(b)}</div></details>`).join(""));
syncSortUrl();
const openHashCard=()=>{
  if(typeof location==="undefined"||!location.hash)return;
  const m=/^#card-([a-z0-9-]+)$/.exec(location.hash);
  if(!m)return;
  const el=document.getElementById(`card-${m[1]}`);
  if(el)el.open=true;
};
openHashCard();
if(typeof addEventListener==="function")addEventListener("hashchange",openHashCard);
