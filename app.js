// app.js — Home page logic

import { TMDB } from "./tmdb.js";

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const toast = (m)=>{ const el=$("#toast"); el.textContent=m; el.classList.add("show"); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove("show"),1400); };

/* ---------- storage ---------- */
const WL_KEY="watchwise_watchlist";
const getWL=()=>{ try{return JSON.parse(localStorage.getItem(WL_KEY))??[]}catch{return[]} };
const setWL=(v)=>localStorage.setItem(WL_KEY,JSON.stringify(v));
const inWL=(id,t)=>getWL().some(x=>x.id===id&&x.media_type===t);
const toggleWL=(it)=>{
  const list=getWL();
  const i=list.findIndex(x=>x.id===it.id&&x.media_type===it.media_type);
  if(i>=0){ list.splice(i,1); toast("Removed from Watchlist"); }
  else{ list.unshift({ id:it.id, media_type:it.media_type, title:it.title||it.name, poster_path:it.poster_path }); toast("Added to Watchlist"); }
  setWL(list); renderWatchlist(); loadRecs();
};

/* ---------- cards ---------- */
const ratingToDeg=(v)=>Math.round(360*((Math.round((v||0)*10))/100));
function card(item){
  const title=item.title||item.name||"Untitled";
  const type=item.media_type||(item.first_air_date?"tv":"movie");
  const score=Math.round((item.vote_average||0)*10)/10;
  const a=document.createElement("article");
  a.className="card";
  a.innerHTML=`
    <button class="add ${inWL(item.id,type)?"active":""}" title="Add to Watchlist">
      <svg viewBox="0 0 24 24"><path d="M12 4c.6 0 1 .4 1 1v6h6a1 1 0 010 2h-6v6a1 1 0 01-2 0v-6H5a1 1 0 010-2h6V5c0-.6.4-1 1-1z"/></svg>
    </button>
    <img class="poster" loading="lazy" alt="${title} poster" src="${TMDB.img(item.poster_path,'w342')}">
    <div class="card-body">
      <h3 class="title" title="${title}">${title}</h3>
      <div class="meta">
        <span class="badge">${type.toUpperCase()}</span>
        <span class="rate" style="--p:${ratingToDeg(item.vote_average)}deg" data-score="${(score||0).toFixed(1)}"></span>
      </div>
    </div>`;
  a.querySelector(".add").addEventListener("click",(e)=>{ e.currentTarget.classList.toggle("active"); toggleWL({id:item.id,media_type:type,title,poster_path:item.poster_path}); });
  a.addEventListener("click",(e)=>{ if(e.target.closest(".add")) return;
    // go to details page
    window.location.href=`./details.html?type=${type}&id=${item.id}`;
  });
  return a;
}

/* ---------- rows ---------- */
const mountRow=(c,items)=>{ c.innerHTML=""; const f=document.createDocumentFragment(); items.forEach(i=>f.appendChild(card(i))); c.appendChild(f); };
const skeleton=(n=8)=>Array.from({length:n}).map(()=>{ const d=document.createElement("div"); d.className="card"; d.innerHTML=`<div class="poster skel"></div><div class="card-body"><div class="skel" style="height:16px;width:70%;border-radius:8px;margin-bottom:8px"></div><div class="skel" style="height:12px;width:40%;border-radius:8px"></div></div>`; return d; });

async function loadTrending(){ const row=$("#row-trending"); row.replaceChildren(...skeleton()); try{ const r=await TMDB.trending(); mountRow(row, r.results.filter(i=>i.poster_path)); }catch{ row.textContent="Failed to load trending."; } }
async function loadPopular(){ const row=$("#row-popular"); row.replaceChildren(...skeleton()); try{ const r=await TMDB.popularMovies(); mountRow(row, r.results.filter(i=>i.poster_path)); }catch{ row.textContent="Failed to load popular."; } }
async function loadRecs(){
  const row=$("#row-recs"); row.replaceChildren(...skeleton(6));
  const wl=getWL(); const hint=$("#rec-hint");
  if(!wl.length){ hint.textContent="(add a few titles to your watchlist)"; row.innerHTML=""; return;}
  try{ const seed=wl[0]; hint.textContent=`(because you added “${seed.title}”)`; const r=await TMDB.recommendations(seed.media_type, seed.id);
    const items=r.results?.filter(i=>i.poster_path)??[]; if(!items.length) row.textContent="No recommendations yet."; else mountRow(row, items);
  }catch{ row.textContent="Failed to load recommendations."; }
}

/* ---------- search & mood ---------- */
async function doSearch(q){
  const section=$("#search-results"), grid=$("#searchGrid"), h=$("#searchTitle");
  h.textContent=`Results for “${q}”`; section.hidden=false; grid.replaceChildren(...skeleton(10));
  try{ const res=await TMDB.searchMulti(q); const items=(res.results||[]).filter(i=>i.poster_path&&["movie","tv"].includes(i.media_type));
    grid.innerHTML=""; if(!items.length) grid.innerHTML=`<p class="muted">No results found.</p>`; else mountRow(grid, items);
  }catch{ grid.innerHTML=`<p class="muted">Search failed. Try again.</p>`; }
}
async function loadMood(genre){
  const section=$("#search-results"), grid=$("#searchGrid"); $("#searchTitle").textContent="Hand-picked for your mood"; section.hidden=false; grid.replaceChildren(...skeleton(10));
  try{ const r=await TMDB.discoverByGenre(genre,"movie"); grid.innerHTML=""; mountRow(grid, r.results.slice(0,20)); }catch{ grid.innerHTML=`<p class="muted">Couldn’t load mood picks.</p>`; }
}

/* ---------- watchlist ---------- */
function renderWatchlist(){
  const grid=$("#row-watchlist"), wl=getWL(); grid.innerHTML="";
  if(!wl.length){ grid.innerHTML=`<p class="muted">Your watchlist is empty — add something from the rows above.</p>`; return;}
  const f=document.createDocumentFragment(); wl.forEach(i=>f.appendChild(card(i))); grid.appendChild(f);
}

/* ---------- scrollers & events ---------- */
(function wire(){
  $$(".row").forEach(sec=>{ const wrap=sec.querySelector("[data-scrollable]"); if(!wrap) return;
    const step=160*3; sec.querySelector(".scroller.prev")?.addEventListener("click",()=>wrap.scrollBy({left:-step,behavior:"smooth"}));
    sec.querySelector(".scroller.next")?.addEventListener("click",()=>wrap.scrollBy({left:+step,behavior:"smooth"}));
  });
  $("#searchForm").addEventListener("submit",(e)=>{ e.preventDefault(); const q=$("#searchInput").value.trim(); if(q) doSearch(q); });
  $("#clearWatchlist").addEventListener("click",()=>{ if(confirm("Clear your entire watchlist?")){ localStorage.removeItem(WL_KEY); renderWatchlist(); loadRecs(); }});
  $(".nav-links .pill").addEventListener("click",()=>document.getElementById("watchlist-section").scrollIntoView({behavior:"smooth"}));
  // Go to Lists page
  document.querySelector('[data-open="lists"]')?.addEventListener("click",()=>location.href="./lists.html");
})();

/* ---------- boot ---------- */
renderWatchlist();
await Promise.all([loadTrending(), loadPopular()]);
await loadRecs();
$$(".chip").forEach(c=>c.addEventListener("click",()=>loadMood(c.dataset.genre)));

// Mood chips → open Films with a genre filter
document.querySelectorAll('#moodChips .chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const id    = chip.dataset.genre;                 // TMDB genre id
    const label = encodeURIComponent(chip.dataset.label || chip.textContent.trim());
    // Send to Films page; our films.html + catalog.js already read with_genres
    location.href = `./films.html?with_genres=${id}&label=${label}`;
  });
});

