// global-search.js — routes the hero search to films.html?q=...
const form =
  document.getElementById("globalSearch") ||          // preferred: a real <form id="globalSearch">
  document.querySelector(".hero .search");            // fallback: the existing .search container

const input =
  document.getElementById("globalQuery") ||
  (form ? form.querySelector('input[type="search"], input[type="text"], input') : null);

const btn = form ? form.querySelector("button") : null;

function go() {
  const q = (input?.value || "").trim();
  if (!q) return;
  location.href = `./films.html?q=${encodeURIComponent(q)}`;
}

if (form && input) {
  if (form.tagName === "FORM") {
    form.addEventListener("submit", e => { e.preventDefault(); go(); });
  } else if (btn) {
    btn.addEventListener("click", e => { e.preventDefault(); go(); });
  }
  input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } });
}
