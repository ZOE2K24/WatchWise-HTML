// auth-client.js — show user menu + intercept login/signup when authed
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDx4r-HGvs0cWfCYnTosPg11eOMImZSIv4",
  authDomain: "watchwise-fa0ae.firebaseapp.com",
  projectId: "watchwise-fa0ae",
  storageBucket: "watchwise-fa0ae.appspot.com",
  messagingSenderId: "241435004708",
  appId: "1:241435004708:web:eb861df53ef5fca4b0adb1",
  measurementId: "G-WLL17TTRLZ"
};
const app  = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const loginBtn  = document.getElementById("navLogin");
const signupBtn = document.getElementById("navSignup");
const userMenu  = document.getElementById("userMenu");

function renderMenu(user){
  const name  = user.displayName || (user.email ? user.email.split("@")[0] : "Account");
  const photo = user.photoURL || "https://ui-avatars.com/api/?background=0D8ABC&color=fff&name="+encodeURIComponent(name);
  userMenu.innerHTML = `
    <button class="user-btn" type="button">
      <img class="avatar" src="${photo}" alt="${name}">
      <span class="nm">${name}</span>
      <svg viewBox="0 0 24 24" class="chev"><path d="M7 10l5 5 5-5H7z"/></svg>
    </button>
    <div class="menu">
      <a href="./account.html">Profile Settings</a>
      <a href="./lists.html">My Lists</a>
      <a href="./films.html?label=My%20Watched">My Watched</a>
      <a href="./films.html?label=Watchlist">Watchlist</a>
      <hr>
      <button id="logout">Logout</button>
    </div>`;
  userMenu.hidden = false;

  const btn  = userMenu.querySelector('.user-btn');
  const menu = userMenu.querySelector('.menu');
  btn.onclick = ()=> menu.classList.toggle('show');
  document.addEventListener('click', (e)=>{ if(!userMenu.contains(e.target)) menu.classList.remove('show'); });
  userMenu.querySelector('#logout').onclick = ()=>signOut(auth);
}

onAuthStateChanged(auth, (user)=>{
  const verified = !!user && (user.emailVerified || user.providerData[0]?.providerId !== "password");
  if(verified){
    if (loginBtn)  loginBtn.style.display  = "none";
    if (signupBtn) signupBtn.style.display = "none";
    renderMenu(user);
    loginBtn?.addEventListener("click",(e)=>{ e.preventDefault(); location.href="./account.html"; });
    signupBtn?.addEventListener("click",(e)=>{ e.preventDefault(); location.href="./account.html"; });
  } else {
    userMenu && (userMenu.hidden = true);
    if (loginBtn)  loginBtn.style.display  = "";
    if (signupBtn) signupBtn.style.display = "";
  }
});
