// details.js — detail page rendering + watchlist/watched/rating
import { TMDB } from './tmdb.js';

// Firebase
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

const fbCfg = {
  apiKey: "AIzaSyDx4r-HGvs0cWfCYnTosPg11eOMImZSIv4",
  authDomain: "watchwise-fa0ae.firebaseapp.com",
  projectId: "watchwise-fa0ae",
  storageBucket: "watchwise-fa0ae.appspot.com",
  messagingSenderId: "241435004708",
  appId: "1:241435004708:web:eb861df53ef5fca4b0adb1",
  measurementId: "G-WLL17TTRLZ"
};
const appFB = getApps().length ? getApp() : initializeApp(fbCfg);
const auth  = getAuth(appFB);
const db    = getFirestore(appFB);

const $=(s,e=document)=>e.querySelector(s);
const toast=(m)=>{ const el=$("#toast"); if(!el) return; el.textContent=m; el.classList.add("show"); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove("show"),1600); };

// DOM refs (guard — do not crash if missing)
const els = {
  title:     $("#title"),
  kv:        $("#kv"),
  overview:  $("#overview"),
  genres:    $("#genres"),
  poster:    $("#poster"),
  backdrop:  $("#backdrop"),
  cast:      $("#cast"),
  videoWrap: $("#videoWrap"),
  similar:   $("#similar"),
  btnWatchlist: $("#btnWatchlist"),
  btnWatched:   $("#btnWatched"),
  rateBlock:    $("#rateBlock"),
  rateText:     $("#rateText"),
};

const params = new URLSearchParams(location.search);
const id    = params.get('id');
const type  = params.get('type') || 'movie';
if(!id){ toast("Missing id"); throw new Error("Missing id"); }

// small helpers
const year = d => (d||'').slice(0,4);
const minsToH = m => m ? `${Math.floor(m/60)}h ${m%60}m` : '';

function chip(text){
  const s = document.createElement('span');
  s.className = 'chip-genre';
  s.textContent = text;
  return s;
}

function ratingToDeg(v){ return Math.round(360*((Math.round((v||0)*10))/100)); }

function personCard(p){
  const el = document.createElement('div');
  el.className = 'cast-card';
  el.innerHTML = `
    <img alt="${p.name}" src="${TMDB.img(p.profile_path,'w185')}" />
    <div class="nm">${p.name}</div>
    <div class="ch">${p.character||''}</div>`;
  el.addEventListener('click', ()=> location.href = `./person.html?id=${p.id}`);
  return el;
}

function smallCard(item, typeHint){
  const title = item.title || item.name || "Untitled";
  const media = typeHint || item.media_type || (item.first_air_date ? "tv" : "movie");
  const el = document.createElement('article');
  el.className = 'card';
  el.innerHTML = `
    <img class="poster" loading="lazy" alt="${title}" src="${TMDB.img(item.poster_path,'w342')}">
    <div class="card-body">
      <h3 class="title">${title}</h3>
      <div class="meta">
        <span class="badge">${media.toUpperCase()}</span>
        <span class="rate" style="--p:${ratingToDeg(item.vote_average)}deg" data-score="${(item.vote_average||0).toFixed(1)}"></span>
      </div>
    </div>`;
  el.addEventListener('click', ()=>location.href=`./details.html?type=${media}&id=${item.id}`);
  return el;
}

// ---------- Render ----------
async function renderHero(d){
  if (els.title)    els.title.textContent = d.title || d.name || 'Untitled';
  const parts = [];
  parts.push((type==='movie'?'MOVIE':'TV'));
  if (type==='movie') parts.push(year(d.release_date));
  else parts.push(year(d.first_air_date));
  if (type==='movie' && d.runtime) parts.push(minsToH(d.runtime));
  if (els.kv) els.kv.innerHTML = parts.join(' • ');

  if (els.overview) els.overview.textContent = d.overview || '';
  if (els.genres){
    els.genres.innerHTML = '';
    (d.genres||[]).forEach(g=> els.genres.appendChild(chip(g.name)));
  }
  if (els.poster)   els.poster.src = TMDB.img(d.poster_path,'w342');
  if (els.backdrop) els.backdrop.style.backgroundImage = `url(${TMDB.img(d.backdrop_path,'w1280')})`;
}

function renderTrailer(videos){
  if (!els.videoWrap) return;
  els.videoWrap.innerHTML = '';
  const yt = (videos.results||[]).find(v=>v.site==='YouTube' && ['Trailer','Teaser'].includes(v.type));
  if (yt){
    els.videoWrap.innerHTML = `<iframe width="100%" height="100%" src="https://www.youtube.com/embed/${yt.key}" title="Trailer" frameborder="0" allowfullscreen></iframe>`;
  }
}

function renderCast(credits){
  if (!els.cast) return;
  els.cast.innerHTML = '';
  (credits.cast||[]).slice(0,16).forEach(p=> els.cast.appendChild(personCard(p)));
}

function renderSimilar(sim){
  if (!els.similar) return;
  els.similar.innerHTML = '';
  (sim.results||[]).slice(0,18).forEach(it=> els.similar.appendChild(smallCard(it, type)));
}

// ---------- Watchlist / Watched / Rating ----------
let authedUser = null;
let current = null;

function docRef(sub){ return doc(db, `users/${authedUser.uid}/${sub}/${type}_${id}`); }

async function loadStateAndPaintButtons(){
  if (!authedUser) return;
  const [wli, wdi] = await Promise.all([ getDoc(docRef('watchlist')), getDoc(docRef('watched')) ]);
  const inWatchlist = wli.exists();
  const isWatched   = wdi.exists();
  if (els.btnWatchlist) els.btnWatchlist.textContent = inWatchlist ? "In Watchlist" : "Add to Watchlist";
  if (els.btnWatched)   els.btnWatched.textContent   = isWatched   ? "Watched"      : "Mark as Watched";
  const rating = wdi.data()?.rating || 0;
  if (els.rateBlock){
    els.rateBlock.hidden = !isWatched;
    highlightStars(rating);
  }
}

function highlightStars(n){
  if (!els.rateBlock) return;
  els.rateBlock.querySelectorAll('button[data-v]').forEach(btn=>{
    const v = Number(btn.dataset.v);
    btn.style.color = v<=n ? '#fbbf24' : '#94a3b8';
  });
  if (els.rateText) els.rateText.textContent = n ? `${n} / 5` : '';
}

async function toggleWatchlist(){
  if(!authedUser) return toast("Please log in first.");
  const ref = docRef('watchlist');
  const snap = await getDoc(ref);
  if (snap.exists()){
    await deleteDoc(ref);
    toast("Removed from watchlist");
  } else {
    await setDoc(ref, {
      id: Number(id),
      type,
      title: current.title || current.name || 'Untitled',
      poster_path: current.poster_path || null,
      vote_average: current.vote_average || 0,
      createdAt: serverTimestamp()
    }, { merge:true });
    toast("Added to watchlist");
  }
  loadStateAndPaintButtons();
}

async function toggleWatched(){
  if(!authedUser) return toast("Please log in first.");
  const ref = docRef('watched');
  const snap = await getDoc(ref);
  if (snap.exists()){
    await deleteDoc(ref);
    toast("Marked as unwatched");
  } else {
    await setDoc(ref, {
      id: Number(id),
      type,
      title: current.title || current.name || 'Untitled',
      poster_path: current.poster_path || null,
      vote_average: current.vote_average || 0,
      rating: 0,
      createdAt: serverTimestamp()
    }, { merge:true });
    toast("Marked as watched");
  }
  loadStateAndPaintButtons();
}

async function setRating(n){
  if(!authedUser) return toast("Please log in first.");
  const ref = docRef('watched');
  const snap = await getDoc(ref);
  if(!snap.exists()){ await toggleWatched(); } // create first
  await setDoc(ref, { rating: n, updatedAt: serverTimestamp() }, { merge:true });
  highlightStars(n);
  toast(`Rated ${n}/5`);
}

// ---------- Boot ----------
async function boot(){
  try{
    current = await TMDB.details(type, id);
    await renderHero(current);

    const [credits, videos, similar] = await Promise.all([
      TMDB.credits(type, id),
      TMDB.videos(type, id),
      TMDB.similar(type, id)
    ]);
    renderCast(credits);
    renderTrailer(videos);
    renderSimilar(similar);
  }catch(err){
    console.error(err);
    toast("Failed to load details");
  }

  $("#gotoWatchlist")?.addEventListener('click', ()=> location.href = './films.html?label=Watchlist');
  els.btnWatchlist?.addEventListener('click', toggleWatchlist);
  els.btnWatched?.addEventListener('click',   toggleWatched);
  els.rateBlock?.querySelectorAll('button[data-v]').forEach(b=>{
    b.addEventListener('click', ()=> setRating(Number(b.dataset.v)));
  });

  onAuthStateChanged(auth, (u)=>{ authedUser = u || null; loadStateAndPaintButtons(); });
}

boot();
