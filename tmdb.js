// tmdb.js — minimal TMDB client used by all pages
export const TMDB = {
  BASE: "https://api.themoviedb.org/3",
  IMG:  "https://image.tmdb.org/t/p/",
  API_KEY: "a54eb60aad748b681370df4d1b2af31a",
  TOKEN:   "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJhNTRlYjYwYWFkNzQ4YjY4MTM3MGRmNGQxYjJhZjMxYSIsIm5iZiI6MTc1NDQzNjA4NC42NDYwMDAxLCJzdWIiOiI2ODkyOTFmNDVlZDRmMWFkOWYxZDVkMmQiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.gwkNXEXWX7E5ZKBqmpNfmnbzfZDiKq_jZMWxfp_2Peg",
  useBearer: false, // set to true to use TOKEN instead of API key param

  async get(path, params = {}) {
    const url = new URL(this.BASE + path);
    if (!this.useBearer) url.searchParams.set("api_key", this.API_KEY);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const headers = this.useBearer ? { Authorization: `Bearer ${this.TOKEN}` } : {};
    const res = await fetch(url.toString(), { headers });
    if (!res.ok) throw new Error(`TMDB ${res.status}: ${await res.text()}`);
    return res.json();
  },

  img(path, size = "w342") {
    if (!path) return "https://via.placeholder.com/342x513?text=No+Image";
    return `${this.IMG}${size}${path}`;
  },

  /* Home/Discover/Search */
  trending()               { return this.get("/trending/all/day"); },
  discoverByGenre(id,t="movie"){ return this.get(`/discover/${t}`, { with_genres: id, sort_by:"popularity.desc" }); },
  searchMulti(q)           { return this.get("/search/multi", { query:q, include_adult:"false" }); },
  search(q)                { return this.searchMulti(q); }, // <-- alias used by catalog.js

  /* Movies/TV */
  details(type,id)         { return this.get(`/${type}/${id}`); },
  credits(type,id)         { return this.get(`/${type}/${id}/credits`); },
  videos(type,id)          { return this.get(`/${type}/${id}/videos`); },
  similar(type,id)         { return this.get(`/${type}/${id}/similar`); },
  recommendations(type,id) { return this.get(`/${type}/${id}/recommendations`); },

  /* People */
  personDetails(id)        { return this.get(`/person/${id}`); },
  personCredits(id)        { return this.get(`/person/${id}/combined_credits`); },
  searchPeople(q,page=1)   { return this.get(`/search/person`, { query:q, page }); },
  popularPeople(page=1)    { return this.get(`/person/popular`, { page }); },

  /* Catalog helpers */
  discoverMovies(params={}){ return this.get(`/discover/movie`, params); },
  discoverTV(params={})    { return this.get(`/discover/tv`, params); },
  popularMovies(page=1)    { return this.get(`/movie/popular`, { page }); },
  popularTV(page=1)        { return this.get(`/tv/popular`, { page }); },
};
