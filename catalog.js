// catalog.js — Films/Series listing pages
import { TMDB } from './tmdb.js';

// Firebase (for My Watched / Watchlist)
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { getFirestore, getDocs, collection } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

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
const authFB = getAuth(appFB);
const dbFB   = getFirestore(appFB);

const $=(s,e=document)=>e.querySelector(s);
const ratingToDeg = v => Math.round(360*((Math.round((v||0)*10))/100));

function card(item, type){
  const title = item.title || item.name || "Untitled";
  const media = type || item.media_type || (item.first_air_date ? "tv" : "movie");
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

export function bootCatalog(mode){
  const grid = $('#grid');
  const sub  = $('#sub');
  const qEl  = $('#query');

  const params     = new URLSearchParams(location.search);
  const withGenres = params.get('with_genres') || '';
  const labelRaw   = params.get('label') || '';
  const labelLower = labelRaw.toLowerCase();
  const initialQ   = (params.get('q') || '').trim();

  async function popular(){
    const labelText =
      withGenres
        ? `Results: ${$('#genreName')?.textContent || 'Discover'}`
        : (labelRaw || 'Popular');
    if (sub) sub.textContent = labelText;
    grid.innerHTML = '';
    const res = withGenres
      ? (mode==='movie' ? await TMDB.discoverMovies({ with_genres: withGenres })
                        : await TMDB.discoverTV({ with_genres: withGenres }))
      : (mode==='movie' ? await TMDB.popularMovies() : await TMDB.popularTV());
    (res.results||[]).forEach(it=>grid.appendChild(card(it, mode)));
  }

  async function search(q){
    if (sub) sub.textContent = `Results for “${q}”`;
    grid.innerHTML = '';
    const res = await TMDB.search(q); // multi-search
    const items = (res.results||[]).filter(it =>
      mode === 'movie' ? (it.media_type==='movie' || it.title)
                       : (it.media_type==='tv'    || it.name)
    );
    if (!items.length){
      const p=document.createElement('p'); p.className='muted'; p.textContent='No results found.'; grid.appendChild(p);
      return;
    }
    items.forEach(it=>grid.appendChild(card(it, it.media_type || mode)));
  }

  function renderUserCollection(subcol, emptyText){
    if (sub) sub.textContent = `Results: ${subcol === 'watched' ? 'My Watched' : 'Watchlist'}`;
    grid.innerHTML = '';
    onAuthStateChanged(authFB, async user=>{
      if(!user){
        grid.innerHTML = `<p class="muted">Log in to see your ${subcol}.</p>`;
        return;
      }
      const snap = await getDocs(collection(dbFB, `users/${user.uid}/${subcol}`));
      const items = snap.docs.map(d=>d.data()).filter(x=> (mode==='movie' ? x.type==='movie' : x.type==='tv'));
      if(!items.length){
        grid.innerHTML = `<p class="muted">${emptyText}</p>`;
        return;
      }
      items.forEach(it=>grid.appendChild(card(it, it.type)));
    });
  }

  $('#filter')?.addEventListener('submit',(e)=>{
    e.preventDefault();
    const q = (qEl?.value || '').trim();
    q ? search(q) : popular();
  });

  // initial load
  if (initialQ) {
    if (qEl) qEl.value = initialQ;
    search(initialQ);
  } else if (labelLower.includes('watched')) {
    renderUserCollection('watched', `No watched ${mode==='movie'?'movies':'series'} yet.`);
  } else if (labelLower.includes('watchlist')) {
    renderUserCollection('watchlist', `Your watchlist is empty.`);
  } else {
    popular();
  }
}
