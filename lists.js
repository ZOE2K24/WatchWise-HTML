// lists.js — simple personal lists (localStorage)

import { TMDB } from "./tmdb.js";
const $ = (s, el = document) => el.querySelector(s);
const toast = (m) => {
  const el = $("#toast");
  el.textContent = m;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 1400);
};

const LISTS_KEY = "watchwise_lists";
const getLists = () => {
  try {
    return JSON.parse(localStorage.getItem(LISTS_KEY)) ?? {};
  } catch {
    return {};
  }
};
const setLists = (v) => localStorage.setItem(LISTS_KEY, JSON.stringify(v));

function card(it, listName) {
  const title = it.title || it.name || "Untitled";
  const type = it.media_type || (it.first_air_date ? "tv" : "movie");
  const a = document.createElement("article");
  a.className = "card list-card";
  a.innerHTML = `
    <button class="add remove" title="Remove from list">
      <svg viewBox="0 0 24 24"><path d="M6 7h12a1 1 0 110 2H6a1 1 0 110-2zm2 4h8a1 1 0 010 2H8a1 1 0 010-2zm2 4h4a1 1 0 010 2h-4a1 1 0 010-2z"/></svg>
    </button>
    <img class="poster" loading="lazy" alt="${title}" src="${TMDB.img(it.poster_path,'w342')}">
    <div class="card-body">
      <h3 class="title">${title}</h3>
      <div class="meta"><span class="badge">${type.toUpperCase()}</span></div>
    </div>`;
  a.querySelector(".remove").addEventListener("click", (e) => {
    e.stopPropagation();
    const lists = getLists();
    lists[listName] = lists[listName].filter(
      (x) => !(x.id === it.id && x.media_type === it.media_type)
    );
    setLists(lists);
    render();
    toast(`Removed from “${listName}”`);
  });
  a.addEventListener("click", () => {
    location.href = `./details.html?type=${type}&id=${it.id}`;
  });
  return a;
}

function render() {
  const container = $("#listsContainer");
  const data = getLists();
  container.innerHTML = "";

  const names = Object.keys(data);
  if (!names.length) {
    container.innerHTML = `<p class="muted">No lists yet. Create one above and add items from a title’s Details page.</p>`;
    return;
  }

  names.forEach((name) => {
    const sec = document.createElement("section");
    sec.className = "row";
    sec.innerHTML = `<div class="row-head">
        <h3>${name} <small class="muted" style="font-weight:400">(${data[name].length})</small></h3>
        <div>
          <button class="btn danger" data-del="${name}">Delete List</button>
        </div>
      </div>
      <div class="list-grid" id="grid-${name}"></div>`;

    container.appendChild(sec);

    // Fallback if CSS.escape isn't available
    const safeName =
      window.CSS && CSS.escape ? CSS.escape(name) : name.replace(/[^a-z0-9_-]/gi, "_");

    const grid = $(`#grid-${safeName}`);
    (data[name] || []).forEach((item) => grid.appendChild(card(item, name)));

    sec.querySelector(`[data-del="${name}"]`).addEventListener("click", () => {
      if (confirm(`Delete the list “${name}”?`)) {
        const lists = getLists();
        delete lists[name];
        setLists(lists);
        render();
      }
    });
  });
}

$("#createList").addEventListener("click", () => {
  const name = $("#listName").value.trim();
  if (!name) return toast("Enter a list name");
  const lists = getLists();
  if (lists[name]) return toast("List already exists");
  lists[name] = [];
  setLists(lists);
  $("#listName").value = "";
  render();
  toast(`Created “${name}”`);
});

$("#exportLists").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(getLists(), null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "watchwise-lists.json";
  a.click();
  URL.revokeObjectURL(url);
});

$("#toWatchlist").addEventListener("click", () => {
  location.href = "./index.html#watchlist-section";
});

render();
