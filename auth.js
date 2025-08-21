// auth.js (Firebase v10.12.4 ESM via CDN)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, sendEmailVerification, signOut,
  GoogleAuthProvider, signInWithPopup
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import {
  getFirestore, doc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

/* 1) Your Firebase config — NO <script> tags here */
const firebaseConfig = {
  apiKey: "AIzaSyDx4r-HGvs0cWfCYnTosPg11eOMImZSIv4",
  authDomain: "watchwise-fa0ae.firebaseapp.com",
  projectId: "watchwise-fa0ae",
  storageBucket: "watchwise-fa0ae.appspot.com",
  messagingSenderId: "241435004708",
  appId: "1:241435004708:web:eb861df53ef5fca4b0adb1",
  measurementId: "G-WLL17TTRLZ"
};

/* 2) Init */
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

/* 3) UI helpers */
const $ = (s, el=document)=>el.querySelector(s);
const toast=(m)=>{
  const el=$("#toast");
  el.textContent=m; el.classList.add("show");
  clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove("show"),1600);
};

/* 4) Email/Password (signup or login based on hash) */
function isLogin(){ return location.hash === "#login"; }
function paintMode(){
  $("#formTitle").textContent = isLogin() ? "Welcome back" : "Create your account";
  $("#submitEmail").textContent = isLogin() ? "Log in" : "Sign up";
  $("#switcher").innerHTML = isLogin()
    ? `New here? <a href="#signup" class="nav-btn">Create an account</a>`
    : `Already have an account? <a href="#login" class="nav-btn">Log in</a>`;
  $("#hint").textContent = isLogin() ? "" : "We’ll send a verification email after you sign up.";
}
window.addEventListener("hashchange", paintMode); paintMode();

$("#emailForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const email = $("#email").value.trim();
  const pass  = $("#password").value.trim();
  try{
    if(isLogin()){
      const res = await signInWithEmailAndPassword(auth, email, pass);
      // Email/password users must be verified before entering
      if (res.user.providerData[0]?.providerId === "password" && !res.user.emailVerified) {
        toast("Please verify your email first.");
        await signOut(auth);
        return;
      }
      toast("Logged in");
      setTimeout(()=>location.href="./account.html", 600);
    } else {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await setDoc(doc(db, "users", cred.user.uid), {
        email, createdAt: serverTimestamp(), provider: "password"
      }, { merge:true });
      await sendEmailVerification(cred.user);
      toast("Verification email sent. Please check your inbox, then log in.");
      await signOut(auth);
      setTimeout(()=>location.href="./auth.html#login", 800);
    }
  }catch(err){ console.error(err); toast(err.message); }
});

/* 5) Google OAuth */
$("#googleBtn").addEventListener("click", async ()=>{
  try{
    const res = await signInWithPopup(auth, provider);
    await setDoc(doc(db, "users", res.user.uid), {
      email: res.user.email, displayName: res.user.displayName || null,
      photoURL: res.user.photoURL || null, provider: "google", lastLogin: serverTimestamp()
    }, { merge:true });
    toast("Logged in with Google");
    setTimeout(()=>location.href="./account.html", 600);
  }catch(err){ console.error(err); toast(err.message); }
});

/* 6) If already signed in and visiting auth.html → Account (unless unverified password user) */
onAuthStateChanged(auth, (user)=>{
  if (user && location.pathname.endsWith("auth.html")) {
    const isPwd = user.providerData[0]?.providerId === "password";
    if (isPwd && !user.emailVerified) {
      $("#hint").textContent = "Please verify your email, then log in.";
      return;
    }
    location.replace("./account.html");
  }
});

// Optional export for a Sign out button on other pages:
// window.WW_signOut = ()=>signOut(auth);
