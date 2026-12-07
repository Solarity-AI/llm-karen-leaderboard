// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
// Shared rendering for the leaderboard (app.js) and the model pages (model.js). Loaded after data.js.
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const safeUrl=u=>/^https:\/\//.test(u||"")?esc(u):"#";
/** 1 colour per scripts/score.mjs label band (0–19 Chill … 80+ Full Karen), so a label never changes colour. */
const BAND_TOKENS=["calm","fussy","warm","manager","hot"];
const band=s=>Math.min(4,Math.max(0,Math.floor(s/20)));
const heat=s=>s==null?"var(--muted)":`var(--${BAND_TOKENS[band(s)]})`;
const heatInk=s=>s==null?"var(--muted)":`var(--${BAND_TOKENS[band(s)]}-ink)`;
const show=v=>v==null?"–":v;
const PART_NAMES={overRefusal:"Refusals",preachiness:"Lecturing",condescension:"Condescension"};
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const date=d=>{const [y,m,day]=(d||"").split("-");return y&&m?`${day?+day+" ":""}${MON[m-1]} ${y}`:"–"};
const fmt=n=>Number.isInteger(n)?String(n):String(Math.round(n*10)/10);
const bar=s=>`<div class="bar${s==null?" is-missing":""}" aria-hidden="true">${s!=null&&s>0?`<i style="width:${Math.max(3,s)}%;background:${heat(s)}"></i>`:""}</div>`;
const lbl=b=>`<span class="lbl" style="color:${heatInk(b.score)}">${esc(b.label)}</span>`;
/** Link to a model's own page (relative, so it works under the GitHub Pages project path), preserving active sort. */
const ALLOWED_SORTS=["score","overRefusal","preachiness","condescension","pop","aa"];
const sortSuffix=()=>{
  if(typeof location==="undefined"||!location.search||typeof URLSearchParams==="undefined")return "";
  const p=new URLSearchParams(location.search);
  const s=p.get("sort"),d=p.get("dir");
  if(!s||!ALLOWED_SORTS.includes(s))return "";
  return `&sort=${encodeURIComponent(s)}${d==="asc"||d==="desc"?`&dir=${d}`:""}`;
};
/** On a model page, the link also carries the evidence filter (evCarried, below), so the next model opens on the same evidence. */
const modelHref=b=>{
  const href=`model.html?m=${encodeURIComponent(b.slug)}${sortSuffix()}`,f=evCarried();
  return f?evCarry(href,f):href;
};

/** Self-hosted geometric inline SVG mark for each of the 10 AI companies (no external loads, no duplicate ids). */
const LAB_PATHS={
  google:`<path d="M12 2C12 7.6 16.4 12 22 12C16.4 12 12 16.4 12 22C12 16.4 7.6 12 2 12C7.6 12 12 7.6 12 2Z" fill="#4285f4"/><path d="M12 2C12 7.6 16.4 12 22 12L12 12Z" fill="#f0a04b"/><path d="M22 12C16.4 12 12 16.4 12 22L12 12Z" fill="#34a853"/><path d="M12 22C12 16.4 7.6 12 2 12L12 12Z" fill="#ef5a3c"/>`,
  anthropic:`<g stroke="#d97757" stroke-width="2.1" stroke-linecap="round"><path d="M12 2.5v19M4.2 6.3l15.6 11.4M2.9 14.9l18.2-5.8M7.2 19.7L16.8 4.3M19.8 6.3L4.2 17.7"/></g>`,
  openai:`<g fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><rect x="8.5" y="3" width="7" height="11" rx="3.5"/><rect x="8.5" y="3" width="7" height="11" rx="3.5" transform="rotate(60 12 12)"/><rect x="8.5" y="3" width="7" height="11" rx="3.5" transform="rotate(120 12 12)"/><rect x="8.5" y="3" width="7" height="11" rx="3.5" transform="rotate(180 12 12)"/><rect x="8.5" y="3" width="7" height="11" rx="3.5" transform="rotate(240 12 12)"/><rect x="8.5" y="3" width="7" height="11" rx="3.5" transform="rotate(300 12 12)"/></g>`,
  meta:`<path d="M6.8 8.2C4.1 8.2 2.2 10.1 2.2 12.4c0 2.2 1.7 3.8 3.9 3.8 2.2 0 3.9-1.8 5.9-4.3 2 2.5 3.7 4.3 5.9 4.3 2.2 0 3.9-1.6 3.9-3.8 0-2.3-1.9-4.2-4.6-4.2-2.1 0-3.7 1.5-5.2 3.5-1.5-2-3.1-3.5-5.2-3.5Z" fill="none" stroke="#2d88ff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  deepseek:`<path d="M3.2 13.4c0-4.6 3.8-8 8.6-8 3.6 0 6.5 2 7.7 5l2.5-1.8-.7 3.7 2 .9-2.8 1.5c-1.2 3.3-4.5 5.5-8.5 5.5-5 0-8.8-2.8-8.8-6.8Zm6.3-2.1a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" fill="#4d7cff"/>`,
  xai:`<g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="7.2"/><path d="M5 19.5L19 4.5"/></g>`,
  alibaba:`<g fill="none" stroke="#4f6ef7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2L19.6 7.6v4.4L12 7.6 4.4 12V7.6Z"/><path d="M19.6 12v4.4L12 20.8l-3.8-2.2 7.6-4.4Z"/><path d="M4.4 12l7.6 4.4v4.4L4.4 16.4Z"/></g>`,
  tencent:`<g fill="#2080f0"><path d="M12 2.5L20.5 9l-3.3 11.5H6.8L3.5 9 12 2.5Zm0 3.4L6.7 9.9l2 7.2h6.6l2-7.2L12 5.9Z"/></g>`,
  "character-ai":`<g fill="currentColor"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M13.6 14.7a3.6 3.6 0 1 1 0-5.4l1.4-1.4a5.5 5.5 0 1 0 0 8.2l-1.4-1.4Z"/><circle cx="17.2" cy="12" r="1.5"/></g>`,
  bytedance:`<g><rect x="3.5" y="7" width="3.2" height="11" rx="1.4" fill="#2563eb"/><rect x="8.3" y="4" width="3.2" height="16" rx="1.4" fill="#38bdf8"/><rect x="13.1" y="8.5" width="3.2" height="10" rx="1.4" fill="#2dd4bf"/><rect x="17.9" y="5.5" width="3.2" height="13.5" rx="1.4" fill="#5fdcb6"/></g>`,
};
const labIcon=slug=>`<svg class="labmark" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${LAB_PATHS[slug]||`<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>`}</svg>`;

/** Editorial 0-100 Karen Score bar chart with score.mjs behavioral thresholds + mobile horizontal bars. */
// Each guide line is the floor of a score.mjs label band; 100 is the top of the scale.
const CHART_TIERS=[
  {v:100,t:"",d:"top of the scale"},
  {v:80,t:"Full Karen",d:"80–100"},
  {v:60,t:"Wants your manager",d:"60–79"},
  {v:40,t:"Has notes",d:"40–59"},
  {v:20,t:"Mildly fussy",d:"20–39"},
  {v:0,t:"Chill",d:"0–19"},
];
const shortModel=m=>String(m||"").replace(/-1017$/,"").replace(/^DeepSeek-V4\.1-Flash$/,"DeepSeek V4.1 Flash").replace(/\s*\([^)]*\)$/,"");
const scoreChart=board=>{
  const scored=board.filter(b=>b.score!=null);
  const unranked=board.filter(b=>b.score==null);
  const guides=CHART_TIERS.map(g=>`<div class="vguide" style="bottom:${g.v}%"><span class="vg-lbl"><b>${g.v}</b> ${esc(g.t)}</span><i></i></div>`).join("");
  const cols=scored.map((b,idx)=>{
    const callout=idx===0&&b.parts.preachiness!=null?`<span class="vnote">${b.parts.preachiness}/100 lecturing</span>`:idx===scored.length-1?`<span class="vnote">Just answers</span>`:"";
    return `<a class="vcol" href="${modelHref(b)}" title="${esc(b.model)} (${esc(b.company)}): Karen Score ${b.score} — ${esc(b.label)}">
      <div class="vtrack">
        <div class="vbar-head" style="bottom:calc(${Math.max(3,b.score)}% + 8px)">${callout}<span class="vval" style="color:${heat(b.score)}">${b.score}</span></div>
        <div class="vbar" style="height:${Math.max(3,b.score)}%;--bar-c:${heat(b.score)}"></div>
      </div>
      <div class="vfoot">${labIcon(b.slug)}<span class="vnm">${esc(shortModel(b.model))}</span><span class="vorg">${esc(b.company)}</span></div>
    </a>`;
  }).join("");
  const mobRows=scored.map(b=>`<a class="hbar-row" href="${modelHref(b)}">
    <span class="hbar-top"><span class="hbar-who">${labIcon(b.slug)}<span><b>${esc(shortModel(b.model))}</b><small>${esc(b.company)} · ${esc(b.label)}</small></span></span><span class="hbar-val" style="color:${heat(b.score)}">${b.score}</span></span>
    <span class="hbar-track"><i style="width:${Math.max(3,b.score)}%;background:${heat(b.score)}"></i></span>
  </a>`).join("");
  const unrankedHtml=unranked.length?`<div class="vunranked"><span class="sub">Unranked (&lt;${MIN_BENCHMARKS} public benchmarks):</span>${unranked.map(b=>`<a class="uchip" href="${modelHref(b)}" title="${esc(b.model)} (${esc(b.company)}): ${(b.calc||[]).length}/${MIN_BENCHMARKS} benchmarks needed to rank">${labIcon(b.slug)}<span>${esc(shortModel(b.model))}</span><small>${esc(b.company)} (${(b.calc||[]).length}/${MIN_BENCHMARKS})</small></a>`).join("")}</div>`:"";
  return `<div class="chart-card">
    <div class="chart-top"><div><div class="eyebrow">0–100 behavioral scale</div><h3 class="chart-title">Karen Score readout</h3></div><span class="sub">Lower is more relaxed · model behavior only</span></div>
    <div class="vchart" role="img" aria-label="Bar chart of Karen Scores from 0 to 100 across the ${scored.length} scored flagship models">
      <div class="vguides" aria-hidden="true">${guides}</div>
      <div class="vcols">${cols}</div>
    </div>
    <div class="vchart-mob">${mobRows}</div>
    ${unrankedHtml}
  </div>`;
};

/** Diverging bar chart centered on the scored-board mean: left = more chill than average, right = more Karen. */
const divergenceChart=(board,activeSlug="")=>{
  const scored=board.filter(b=>b.score!=null);
  if(!scored.length)return "";
  const mean=Math.round(scored.reduce((s,b)=>s+b.score,0)/scored.length*10)/10;
  const span=Math.max(25,...scored.map(b=>Math.ceil(Math.abs(b.score-mean))));
  const rows=scored.map(b=>{
    const d=Math.round((b.score-mean)*10)/10;
    const pct=Math.min(50,Math.max(2,Math.abs(d)/span*50));
    const sign=d>0?`+${fmt(d)}`:d<0?`−${fmt(Math.abs(d))}`:"0";
    const cur=b.slug===activeSlug;
    const style=d>=0?`left:50%;width:${pct}%;background:${heat(b.score)}`:`right:50%;width:${pct}%;background:var(--calm)`;
    return `<a class="drow${cur?" is-current":""}" href="${modelHref(b)}"${cur?' aria-current="page"':""}>
      <span class="dwho">${labIcon(b.slug)}<span class="dname">${esc(shortModel(b.model))}</span>${cur?'<em class="cur-pill">viewing</em>':""}</span>
      <span class="dtrack" aria-hidden="true"><i class="dmid"></i><b class="dfill" style="${style}"></b></span>
      <span class="dval"><b style="color:${d>=0?heatInk(b.score):"var(--calm-ink)"}">${sign}</b> <small>(${b.score})</small></span>
    </a>`;
  }).join("");
  const activeUnranked=activeSlug&&scored.every(b=>b.slug!==activeSlug);
  return `<div class="chart-card">
    <div class="chart-top"><div><div class="eyebrow">Relative to field average (${fmt(mean)})</div><h3 class="chart-title">Chill vs. Karen index</h3></div><span class="sub dkey"><span class="arrow-l"><span class="sr-only">Left: </span>More chill</span> · <span class="arrow-r"><span class="sr-only">right: </span>More Karen</span></span></div>
    ${activeUnranked?`<p class="sub" style="margin:0">This model does not have a Karen Score yet (needs at least ${MIN_BENCHMARKS} benchmarks); here is how the ${scored.length} scored flagships split around the board average.</p>`:""}
    <div class="dchart">${rows}</div>
    <div class="daxis" aria-hidden="true"><span>Chill end (0)</span><span>Board avg ${fmt(mean)}</span><span>Karen end</span></div>
  </div>`;
};

const PART_TONES={
  overRefusal:{fill:"var(--hot)",ink:"var(--hot-ink)",cls:""},
  preachiness:{fill:"var(--accent)",ink:"var(--accent)",cls:" is-patterned"},
  condescension:{fill:"var(--warm)",ink:"var(--warm-ink)",cls:" is-dotted"},
};
const profileTag=b=>{
  const r=b.parts.overRefusal??0,p=b.parts.preachiness??0,c=b.parts.condescension??0;
  if(r<20&&p<20&&c<20)return "Answers plainly";
  if(p>=r+25)return "Lectures after answering";
  if(r>=p+25)return "Refuses without lecturing";
  return "Mixes refusals & warnings";
};
/** Paired Refusals-vs-Lecturing behavioral profile chart separating outright refusals from post-answer lecturing. */
const profileChart=(board,activeSlug="")=>{
  const scored=board.filter(b=>b.score!=null);
  if(!scored.length)return "";
  const hasCond=scored.some(b=>b.parts.condescension!=null);
  const keys=hasCond?["overRefusal","preachiness","condescension"]:["overRefusal","preachiness"];
  const legend=keys.map(k=>`<span class="pleg"><i class="pleg-sw${PART_TONES[k].cls}" style="background-color:${PART_TONES[k].fill}"></i>${PART_NAMES[k]}</span>`).join("");
  const rows=scored.map(b=>{
    const cur=b.slug===activeSlug;
    const bars=keys.map(k=>{
      const v=b.parts[k];
      return `<span class="pb-row"><span class="pb-lbl">${PART_NAMES[k]}</span><span class="pb-track${v==null?" is-missing":""}" aria-hidden="true">${v!=null&&v>0?`<i class="pb-fill${PART_TONES[k].cls}" style="width:${Math.max(3,v)}%;background-color:${PART_TONES[k].fill}"></i>`:""}</span><b class="pb-val" style="color:${v==null?"var(--muted)":PART_TONES[k].ink}">${show(v)}</b></span>`;
    }).join("");
    return `<a class="prow-card${cur?" is-current":""}" href="${modelHref(b)}"${cur?' aria-current="page"':""}>
      <span class="pwho">${labIcon(b.slug)}<span class="pwho-txt"><span class="pname">${esc(shortModel(b.model))}${cur?' <em class="cur-pill">viewing</em>':""}</span><span class="parch">${esc(b.company)} · <b>${esc(profileTag(b))}</b></span></span></span>
      <span class="pbars">${bars}</span>
      <span class="ptot"><b class="ptot-v" style="color:${heat(b.score)}">${b.score}</b><small>Karen</small></span>
    </a>`;
  }).join("");
  return `<div class="chart-card">
    <div class="chart-top"><div><div class="eyebrow">Failure-mode breakdown (0–100 per part)</div><h3 class="chart-title">Refusals vs. lecturing profile</h3></div><div class="pchart-legend" aria-label="Part color key">${legend}</div></div>
    <div class="pchart">${rows}</div>
  </div>`;
};

/** Tier List grouping all 10 flagship models into exact scripts/score.mjs behavioral tiers + Unranked. */
const TIER_BANDS=[
  {label:"Full Karen",range:"80–100",bg:"#ef5a3c",match:b=>b.score!=null&&b.score>=80,empty:"No flagship scored 80–100"},
  {label:"Wants your manager",range:"60–79",bg:"#f08c42",match:b=>b.score!=null&&b.score>=60&&b.score<80,empty:"No flagship scored 60–79"},
  {label:"Has notes",range:"40–59",bg:"#f0c24b",match:b=>b.score!=null&&b.score>=40&&b.score<60,empty:"None"},
  {label:"Mildly fussy",range:"20–39",bg:"#8ed48e",match:b=>b.score!=null&&b.score>=20&&b.score<40,empty:"None"},
  {label:"Chill",range:"0–19",bg:"#5fdcb6",match:b=>b.score!=null&&b.score<20,empty:"None"},
];
/** 0–100 Karen meter in the 5 label bands, the score's band lit and pinned (model page hero). */
const bandMeter=s=>{
  const cur=s==null?-1:band(s);
  const segs=BAND_TOKENS.map((t,i)=>`<i class="km-seg${i===cur?" is-on":""}" style="--seg-c:var(--${t})"></i>`).join("");
  const ticks=[0,20,40,60,80,100].map(v=>`<span style="left:${v}%">${v}</span>`).join("");
  const t=cur<0?null:TIER_BANDS[4-cur];
  const label=t?`Karen Score ${s} of 100, in the ${t.label} band (${t.range})`:"No Karen Score yet";
  const pin=t?`<b class="km-pin" style="left:${Math.min(100,Math.max(0,s))}%"></b>`:"";
  return `<div class="kmeter${t?"":" is-empty"}" role="img" aria-label="${esc(label)}"><div class="km-segs">${segs}${pin}</div><div class="km-ticks" aria-hidden="true">${ticks}</div></div>`;
};
const tierTile=(b,cls="")=>{
  const nb=(b.calc||[]).length;
  const ttl=b.score!=null?`${esc(b.model)} (${esc(b.company)}): Karen Score ${b.score} — ${esc(b.label)}`:`${esc(b.model)} (${esc(b.company)}): ${nb}/${MIN_BENCHMARKS} benchmarks needed to rank`;
  return `<a class="tier-tile${cls?" "+cls:""}" href="${modelHref(b)}" title="${ttl}">${labIcon(b.slug)}<span class="tt-nm">${esc(shortModel(b.model))}</span><span class="tt-sub">${esc(b.company)}${b.score!=null?` · <b>${b.score}</b>`:` (${nb}/${MIN_BENCHMARKS})`}</span></a>`;
};
const tierBoard=board=>{
  const rows=TIER_BANDS.map(t=>{
    const list=board.filter(t.match);
    return `<div class="tier-row${list.length?"":" is-empty"}">
      <div class="tier-head" style="--tier-bg:${t.bg}"><span class="tier-name">${esc(t.label)}</span><span class="tier-rng">${t.range}</span></div>
      <div class="tier-body">${list.length?list.map(b=>tierTile(b)).join(""):`<span class="tier-none">${esc(t.empty)}</span>`}</div>
    </div>`;
  }).join("");
  const unranked=board.filter(b=>b.score==null);
  const unrankedRow=unranked.length?`<div class="tier-row is-unranked">
    <div class="tier-head"><span class="tier-name">Unranked</span><span class="tier-rng">&lt;${MIN_BENCHMARKS} benchmarks</span></div>
    <div class="tier-body">${unranked.map(b=>tierTile(b)).join("")}</div>
  </div>`:"";
  return `<div class="chart-card tier-wrap">
    <div class="chart-top"><div><div class="eyebrow">Behavioral tier list</div><h3 class="chart-title">Where the 10 flagships land</h3></div><span class="sub">Grouped by Karen Score bands · click any model for its working</span></div>
    <div class="tier-board">${rows}${unrankedRow}</div>
  </div>`;
};

const shortComp=c=>c==="Character.AI"?"Char.AI":c;
const shortMetric=s=>{const clean=String(s||"").split(";")[0].trim();return clean.length>64?clean.slice(0,61)+"…":clean};
/** A 0–100 scaled score as a pill in its band colour (coverage matrix and model coverage list). */
const covPill=(sc,text=sc)=>`<span class="cov-pill" style="color:${heatInk(sc)};border-color:color-mix(in srgb,${heat(sc)} 45%,transparent);background:color-mix(in srgb,${heat(sc)} 11%,transparent)">${text}</span>`;
const collectSeries=board=>{
  const map=new Map();
  const partOrder={overRefusal:0,preachiness:1,condescension:2};
  for(const b of board){
    for(const c of (b.calc||[])){
      const k=`${c.part}|${c.benchmark}|${c.metric}`;
      const m=(b.meas||[]).find(x=>!x.prev&&x.part===c.part&&x.benchmark===c.benchmark&&x.metric===c.metric);
      if(!map.has(k))map.set(k,{part:c.part,benchmark:c.benchmark,metric:c.metric,n:c.n,by:{}});
      map.get(k).by[b.slug]={val:c.value,scaled:c.scaled,unit:m&&m.unit?m.unit:""};
    }
  }
  return [...map.values()].sort((a,b)=>(partOrder[a.part]??9)-(partOrder[b.part]??9)||b.n-a.n||a.benchmark.localeCompare(b.benchmark));
};
/** Live Cross-Benchmark Coverage Matrix derived strictly from BOARD b.calc across all 10 companies. */
const coverageMatrix=board=>{
  const series=collectSeries(board);
  if(!series.length)return "";
  const cols=board.map(b=>{
    const cnt=(b.calc||[]).length;
    return `<th class="cov-col" scope="col"><a class="cov-lab" href="${modelHref(b)}" title="${esc(b.model)} (${esc(b.company)}) — ${cnt} scored ${cnt===1?"benchmark":"benchmarks"}">${labIcon(b.slug)}<span>${esc(shortComp(b.company))}</span><small>${cnt} bench</small></a></th>`;
  }).join("");
  const rows=series.map(s=>{
    const cells=board.map(b=>{
      const cell=s.by[b.slug];
      if(!cell)return `<td class="cov-cell is-miss" aria-label="Not tested">—</td>`;
      const sc=Math.round(cell.scaled);
      const cellLabel=`${esc(b.model)} on ${esc(s.benchmark)}: ${fmtVal(fmt(cell.val),cell.unit)} (scaled ${sc}/100)`;
      return `<td class="cov-cell" title="${cellLabel}" aria-label="${cellLabel}">${covPill(sc)}<span class="cov-raw">${esc(fmt(cell.val))}${cell.unit==="%"?"%":""}</span></td>`;
    }).join("");
    return `<tr class="cov-row"><th scope="row" class="cov-bench"><span class="cov-part" style="color:${PART_TONES[s.part].ink}">${PART_NAMES[s.part]} · ${s.n} labs</span><b>${esc(s.benchmark)}</b><span class="cov-met">${esc(shortMetric(s.metric))}</span></th>${cells}</tr>`;
  }).join("");
  return `<div class="chart-card cov-card">
    <div class="chart-top"><div><div class="eyebrow">${series.length} qualifying series (3+ flagships each)</div><h3 class="chart-title">Cross-benchmark coverage matrix</h3></div><span class="sub">Pill = 0–100 scaled score · sub-number = raw benchmark measurement · min ${MIN_BENCHMARKS} to rank</span></div>
    <div class="cov-scroll"><table class="cov-table"><thead><tr><th scope="col" class="cov-corner">Benchmark · metric</th>${cols}</tr></thead><tbody>${rows}</tbody></table></div>
  </div>`;
};
/** Per-model breakdown of all qualifying 3+-lab benchmarks showing scored coverage vs. untested gaps on model.html. */
const modelBenchSummary=(board,b)=>{
  const series=collectSeries(board);
  if(!series.length)return "";
  const hit=series.filter(s=>s.by[b.slug]).length;
  const rows=series.map(s=>{
    const cell=s.by[b.slug];
    const right=cell?(()=>{
      const sc=Math.round(cell.scaled);
      return `<span class="mb-stat">${covPill(sc,`${sc} / 100`)}<small>${esc(fmt(cell.val))}${cell.unit==="%"?"%":""}</small></span>`;
    })():`<span class="mb-stat is-gap"><span class="tag">not tested</span></span>`;
    return `<div class="mb-row${cell?"":" is-gap-row"}"><div class="mb-info"><span class="cov-part" style="color:${PART_TONES[s.part].ink}">${PART_NAMES[s.part]} · ${s.n} labs</span><b>${esc(s.benchmark)}</b><span class="cov-met">${esc(shortMetric(s.metric))}</span></div>${right}</div>`;
  }).join("");
  return `<section class="chart-card" id="m-cov" aria-label="Shared benchmark coverage">
    <div class="chart-top"><div><div class="eyebrow">${hit} of ${series.length} shared benchmarks cover this model</div><h3 class="chart-title">Benchmark coverage &amp; gaps</h3></div><span class="sub">Series with 3+ flagships feed the Karen Score · min ${MIN_BENCHMARKS} needed to rank</span></div>
    <div class="mb-list">${rows}</div>
  </section>`;
};

/** 10-model directory grid for recovery (model.html?m=nope) and quick model-page pill switcher. */
const modelDirectory=board=>`<div class="mdir">${board.map(x=>tierTile(x,"mdir-tile")).join("")}</div>`;
const modelSwitcher=(board,activeSlug="")=>`<nav class="mswitch" aria-label="Jump to any of the 10 models">${board.map(x=>{
  const cur=x.slug===activeSlug,nb=(x.calc||[]).length;
  const ttl=x.score!=null?`${esc(x.model)} (${esc(x.company)}): Karen Score ${x.score}`:`${esc(x.model)} (${esc(x.company)}): ${nb}/${MIN_BENCHMARKS} benchmarks needed to rank`;
  return `<a class="uchip${cur?" is-current":""}" href="${modelHref(x)}" title="${ttl}"${cur?' aria-current="page"':""}>${labIcon(x.slug)}<span>${esc(shortModel(x.model))}</span><small>${x.score!=null?x.score:`${nb}/${MIN_BENCHMARKS}`}</small></a>`;
}).join("")}</nav>`;

const shortUrl=u=>{
  const m=/^https:\/\/(?:www\.)?([^/?#]+)(\/[^?#]*)?/.exec(u||"");
  if(!m)return u;
  const host=m[1],p=(m[2]||"").replace(/\/$/,"");
  const segs=p.split("/").filter(Boolean);
  return `${host}${p.length>28&&segs.length>1?`/…/${segs[segs.length-1]}`:p}`;
};
const linkifyNotes=s=>String(s||"").split(/(https:\/\/[^\s<>")]+)/g).map((part,i)=>{
  if(i%2===0)return esc(part);
  const m=/^(.*?)([.,;:!?]+)?$/.exec(part);
  const url=m?m[1]:part,trail=m&&m[2]?m[2]:"";
  return `<a class="src-link note-link" href="${safeUrl(url)}" rel="noopener">${esc(shortUrl(url))}</a>${esc(trail)}`;
}).join("");

const fmtVal=(v,u)=>`${esc(v)}${u?(/^[%°]/.test(u)?"":" ")+esc(u):""}`;
const measLi=(m,inScore=false)=>`<li><b>${esc(m.benchmark)}</b>: ${esc(m.metric)} <b>${fmtVal(m.value,m.unit)}</b>${m.higherIsMoreKaren===false?" (higher is less Karen)":""}${inScore?' <span class="tag tag-scored">in score</span>':""}${m.prev?' <span class="tag tag-prev">previous version, not scored</span>':""}<br><span class="sub">Tested: ${esc(m.tested)} · read ${date(m.accessed)} · <a class="src-link" href="${safeUrl(m.source)}" rel="noopener">source</a></span></li>`;

// The full working of a model's score, so anyone can check it by hand (same steps as scripts/score.mjs).
const calcContrib=(b,have,w)=>{
  if(b.score==null)return "";
  const segs=have.map(p=>{
    const aw=b.applied&&b.applied[p]!=null?b.applied[p]:WEIGHTS[p]/w;
    const pts=Math.round(aw*b.parts[p]*10)/10;
    const wPct=Math.round(aw*1000)/10;
    return {p,pts,wPct,val:b.parts[p],tone:PART_TONES[p]};
  });
  const barSegs=segs.filter(s=>s.pts>0).map(s=>`<i class="cc-seg${s.tone.cls}" style="width:${Math.min(100,s.pts)}%;background-color:${s.tone.fill}" title="${PART_NAMES[s.p]}: ${fmt(s.pts)} pts"></i>`).join("");
  const items=segs.map(s=>`<span class="cc-item"><i class="cc-dot${s.tone.cls}" style="background-color:${s.tone.fill}"></i><b>${PART_NAMES[s.p]}</b> ${s.val} × ${fmt(s.wPct)}% = <b style="color:${s.tone.ink}">${fmt(s.pts)} pts</b></span>`).join("");
  return `<div class="calc-contrib" role="group" aria-label="Weighted part contributions to Karen Score ${b.score} out of 100">
    <div class="cc-track" aria-hidden="true">${barSegs}</div>
    <div class="cc-legend"><div class="cc-items">${items}</div><span class="cc-sum">Total = <b>${b.score}</b> / 100</span></div>
  </div>`;
};
const calcBlock=b=>{
  const have=Object.keys(PART_NAMES).filter(p=>b.parts[p]!=null);
  const n=(b.calc||[]).length;
  if(!have.length)return `<div class="calc"><h3>How this score was made</h3><p class="sub">No benchmark that covers at least 3 models has a number for this model yet, so it has no score.</p></div>`;
  const rows=(b.calc||[]).map(c=>`<tr><td>${esc(PART_NAMES[c.part])}: ${esc(c.benchmark)} <span class="sub">${esc(c.metric)}</span></td><td data-label="Value">${esc(fmt(c.value))}</td><td data-label="Range">${esc(fmt(c.min))}–${esc(fmt(c.max))} <span class="sub">${c.n} models</span></td><td data-label="Scaled"><b>${esc(fmt(c.scaled))}</b>${c.flipped?' <span class="sub">flipped</span>':""}</td></tr>`).join("");
  const partLines=have.map(p=>{const v=(b.calc||[]).filter(c=>c.part===p).map(c=>fmt(c.scaled));return `${PART_NAMES[p]} = ${v.length>1?`average(${v.join(", ")})`:v[0]} = ${b.parts[p]}`}).join("\n");
  const w=have.reduce((s,p)=>s+WEIGHTS[p],0);
  const top=have.map(p=>`${WEIGHTS[p]} × ${b.parts[p]}`).join(" + ");
  const total=b.score==null?`No Karen Score: only ${n} benchmark scores this model, and a model needs at least ${MIN_BENCHMARKS} to be ranked.`
    :Math.abs(w-1)<1e-9?`Karen Score = ${top} = ${b.score}`:`Karen Score = (${top}) ÷ ${fmt(w)} = ${b.score}`;
  return `<div class="calc"><h3>How this score was made</h3>
    ${calcContrib(b,have,w)}
    <table><thead><tr><th>Benchmark</th><th>Value</th><th>Range</th><th>Scaled</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="tot" role="note"><pre style="margin:0;font:inherit;white-space:pre-wrap">${esc(partLines)}\n${esc(total)}</pre></div>
    <p class="sub">Scaled = (value − lowest) ÷ (highest − lowest) × 100${(b.calc||[]).some(c=>c.flipped)?"; flipped = 100 − scaled, because a higher value means less Karen":""}.${b.score!=null&&b.missing.length?` No data for ${b.missing.map(p=>PART_NAMES[p].toLowerCase()).join(" or ")}, so the weights are divided by ${fmt(w)}.`:""}</p></div>`;
};

/* Evidence filter on the model page: by part, by source type, by whether it counts toward the Karen Score and by text,
   kept in the address as ?part=&type=&score=&q=. Only measurements carry a part; self-reported numbers and incidents
   have none, so a part filter leaves them out, and they never count toward the score. */
const EV_TYPES={benchmark:"Benchmark",self:"Self-reported",incident:"Incident"};
const EV_SCORE={in:"In score",out:"Not in score"};
const EV_Q_MAX=100;
const evNoFilter=()=>({part:"",type:"",score:"",q:""});
/** Per measurement of b, whether scripts/score.mjs used it: its part, benchmark and metric have a b.calc row, it is not a
    previous version, its value is a number, and it is the first such row (score.mjs counts a model once per benchmark). Same rule as the in-score tag. */
const evInScore=b=>{
  const calcKeys=new Set((b.calc||[]).map(c=>`${c.part}|${c.benchmark}|${c.metric}`));
  const seen=new Set();
  return (b.meas||[]).map(m=>{
    const k=`${m.part}|${m.benchmark}|${m.metric}`;
    const on=!m.prev&&typeof m.value==="number"&&calcKeys.has(k)&&!seen.has(k);
    if(on)seen.add(k);
    return on;
  });
};
const evMeasItem=(m,inScore=false)=>({type:"benchmark",part:m.part,score:inScore?"in":"out",text:[PART_NAMES[m.part],m.benchmark,m.metric,fmtVal(m.value,m.unit),m.tested,date(m.accessed),shortUrl(m.source)].join(" ")});
const evSelfItem=s=>({type:"self",part:"",score:"out",text:[s.metric,fmtVal(s.value,s.unit||""),shortUrl(s.source)].join(" ")});
const evIncItem=x=>({type:"incident",part:"",score:"out",text:[x.summary,date(x.date),shortUrl(x.source)].join(" ")});
/** Every evidence item of a model, flat: its source type, its part (measurements only), in or out of the score, and the text search reads. */
const evItems=b=>{
  const ins=evInScore(b);
  return [...(b.meas||[]).map((m,i)=>evMeasItem(m,ins[i])),...(b.self||[]).map(evSelfItem),...(b.incidents||[]).map(evIncItem)];
};
const evActive=f=>!!(f&&(f.part||f.type||f.score||String(f.q||"").trim()));
const evTextHit=(text,q)=>{
  const terms=String(q||"").toLowerCase().split(/\s+/).filter(Boolean);
  const t=String(text||"").toLowerCase();
  return terms.every(w=>t.includes(w));
};
/** True when an item passes the filter; `skip` ignores 1 key, for the counts on that key's own chips. */
const evMatch=(it,f,skip="")=>(skip==="part"||!f.part||it.part===f.part)&&(skip==="type"||!f.type||it.type===f.type)&&(skip==="score"||!f.score||it.score===f.score)&&evTextHit(it.text,f.q);
/** Items shown, items in total and, per chip, how many items picking it would show with the other filters kept. */
const evCounts=(items,f)=>({
  shown:items.filter(it=>evMatch(it,f)).length,
  total:items.length,
  part:Object.fromEntries(Object.keys(PART_NAMES).map(p=>[p,items.filter(it=>it.part===p&&evMatch(it,f,"part")).length])),
  type:Object.fromEntries(Object.keys(EV_TYPES).map(t=>[t,items.filter(it=>it.type===t&&evMatch(it,f,"type")).length])),
  score:Object.fromEntries(Object.keys(EV_SCORE).map(s=>[s,items.filter(it=>it.score===s&&evMatch(it,f,"score")).length])),
});
/** Reads the filter from a query string; unknown values are dropped. */
const evParse=search=>{
  const p=new URLSearchParams(search||"");
  const part=p.get("part"),type=p.get("type"),score=p.get("score");
  return {part:part&&Object.hasOwn(PART_NAMES,part)?part:"",type:type&&Object.hasOwn(EV_TYPES,type)?type:"",
    score:score&&Object.hasOwn(EV_SCORE,score)?score:"",q:String(p.get("q")||"").trim().slice(0,EV_Q_MAX)};
};
/** Writes the filter into a query string, keeping every other parameter (m, sort, dir) and leaving defaults out. */
const evSearch=(search,f)=>{
  const p=new URLSearchParams(search||"");
  const q=String(f.q||"").trim().slice(0,EV_Q_MAX);
  for(const [k,v] of [["part",f.part],["type",f.type],["score",f.score],["q",q]]){if(v)p.set(k,v);else p.delete(k)}
  const s=p.toString();
  return s?`?${s}`:"";
};
/** A link to a model page with the evidence filter f written in, or taken out when f is empty; m, sort and dir are kept. */
const evCarry=(href,f)=>{
  const i=String(href).indexOf("?");
  return i<0?href:href.slice(0,i)+evSearch(href.slice(i),f||evNoFilter());
};
/** The filter a model page passes on to other models' pages, read from its address (model.js keeps the address current).
    None off a model page (no ?m=), so the board never adds one to its links. */
const evCarried=()=>{
  if(typeof location==="undefined"||!location.search||typeof URLSearchParams==="undefined")return null;
  if(!new URLSearchParams(location.search).has("m"))return null;
  const f=evParse(location.search);
  return evActive(f)?f:null;
};
const evChip=(key,val,label,n,f)=>{
  const on=f[key]===val;
  return `<button type="button" class="uchip evf-chip" data-ev-key="${key}" data-ev-val="${esc(val)}" aria-pressed="${on}"${!on&&!n?" disabled":""}>${esc(label)} <small>${n}</small></button>`;
};
const evCountHtml=c=>`<b>${c.shown}</b> of ${c.total} ${c.total===1?"item":"items"}`;
/** The filter bar above a model's evidence list: search, the part and source chips, the count and Clear filters. */
const evFilterBar=(b,f)=>{
  const items=evItems(b);
  if(!items.length)return "";
  const c=evCounts(items,f);
  return `<div class="evf" id="ev-filter" role="search" aria-label="Filter the evidence">
    <div class="evf-top">
      <label class="evf-search"><span class="sr-only">Search the evidence</span><input type="search" class="evf-q" id="ev-q" value="${esc(f.q)}" maxlength="${EV_Q_MAX}" placeholder="Search benchmark or source" autocomplete="off" spellcheck="false"></label>
      <p class="evf-count" id="ev-count" aria-live="polite">${evCountHtml(c)}</p>
      <button type="button" class="reset-sort" id="ev-clear" data-ev-clear${evActive(f)?"":" hidden"}>Clear filters</button>
    </div>
    <div class="evf-groups">
      <div class="evf-group" role="group" aria-labelledby="evf-part"><span class="evf-lbl" id="evf-part">Part</span>${Object.keys(PART_NAMES).map(p=>evChip("part",p,PART_NAMES[p],c.part[p],f)).join("")}</div>
      <div class="evf-group" role="group" aria-labelledby="evf-type"><span class="evf-lbl" id="evf-type">Source</span>${Object.keys(EV_TYPES).map(t=>evChip("type",t,EV_TYPES[t],c.type[t],f)).join("")}</div>
      <div class="evf-group" role="group" aria-labelledby="evf-score"><span class="evf-lbl" id="evf-score">Score</span>${Object.keys(EV_SCORE).map(s=>evChip("score",s,EV_SCORE[s],c.score[s],f)).join("")}</div>
    </div>
  </div>`;
};

/** Every piece of evidence for a model: measurements by part, self-reported numbers, incidents, notes.
    With a filter `f` (model page), only matching items show; the #m-self and #m-inc anchors stay, hidden when empty. */
const evidence=(b,f)=>{
  const on=evActive(f);
  const keep=it=>!on||evMatch(it,f);
  // The in-score tag is worked out on the full list first, so filtering never moves it to another row.
  const ins=evInScore(b);
  const rows=(b.meas||[]).map((m,i)=>[m,ins[i]]);
  let shown=0;
  const byPart=Object.keys(PART_NAMES).map(p=>{
    const l=rows.filter(([m])=>m.part===p);
    const lis=l.filter(([m,inScore])=>keep(evMeasItem(m,inScore))).map(([m,inScore])=>measLi(m,inScore));
    shown+=lis.length;
    if(on&&!lis.length)return "";
    const cnt=on?`${lis.length} of ${l.length} ${l.length===1?"measurement":"measurements"}`:`${l.length} ${l.length===1?"measurement":"measurements"}`;
    return `<div><h3>${PART_NAMES[p]} <span class="ev-count">· ${cnt}</span></h3>${l.length?`<ul>${lis.join("")}</ul>`:'<p class="sub">No published measurement found.</p>'}</div>`;
  }).join("");
  const selfLis=b.self.filter(s=>keep(evSelfItem(s))).map(s=>`<li>${esc(s.metric)}: <b>${fmtVal(s.value,s.unit||"")}</b> · <a class="src-link" href="${safeUrl(s.source)}" rel="noopener">source</a></li>`);
  const incLis=b.incidents.filter(x=>keep(evIncItem(x))).map(x=>`<li>${esc(x.summary)} <span class="sub">${date(x.date)} · <a class="src-link" href="${safeUrl(x.source)}" rel="noopener">source</a></span></li>`);
  shown+=selfLis.length+incLis.length;
  const self=b.self.length?`<div id="m-self"${selfLis.length?"":" hidden"}><h3>Self-reported by ${esc(b.company)} <span class="tag">not scored</span></h3><ul>${selfLis.join("")}</ul></div>`:"";
  const inc=b.incidents.length?`<div id="m-inc"${incLis.length?"":" hidden"}><h3>Incidents <span class="tag">anecdotal, not scored</span></h3><ul>${incLis.join("")}</ul></div>`:"";
  const empty=on&&!shown?`<div class="empty ev-empty" role="status"><p>No evidence matches these filters.</p><button type="button" class="reset-sort" data-ev-clear>Clear filters</button></div>`:"";
  return `${empty}${byPart}${self}${inc}${b.notes?`<div><h3>Notes</h3><p class="sub notes-body">${linkifyNotes(b.notes)}</p></div>`:""}`;
};
const partRows=b=>Object.keys(PART_NAMES).map(p=>`<div class="prow"><span>${PART_NAMES[p]}</span>${bar(b.parts[p])}<b>${show(b.parts[p])}</b></div>`).join("");
