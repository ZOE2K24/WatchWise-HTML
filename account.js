// account.js
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut, sendEmailVerification } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDx4r-HGvs0cWfCYnTosPg11eOMImZSIv4",
  authDomain: "watchwise-fa0ae.firebaseapp.com",
  projectId: "watchwise-fa0ae",
  storageBucket: "watchwise-fa0ae.appspot.com",
  messagingSenderId: "241435004708",
  appId: "1:241435004708:web:eb861df53ef5fca4b0adb1",
  measurementId: "G-WLL17TTRLZ"
};
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const $ = (s,el=document)=>el.querySelector(s);
const toast=(m)=>{ const el=$("#toast"); el.textContent=m; el.classList.add("show"); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove("show"),1600); };

onAuthStateChanged(auth, (user)=>{
  if(!user){
    // not signed in → go to login
    location.href = "./auth.html#login";
    return;
  }

  const name = user.displayName || (user.email? user.email.split("@")[0] : "Account");
  $("#accName").textContent = name;

  const photo = user.photoURL || `https://ui-avatars.com/api/?background=0D8ABC&color=fff&name=${encodeURIComponent(name)}`;
  $("#accPhoto").src = photo;
  $("#accPhoto").alt = name;

  const verified = user.emailVerified || user.providerData[0]?.providerId !== "password";
  const prov = user.providerData.map(p=>p.providerId).join(", ");
  $("#accMeta").textContent = `${user.email || "No email"} • ${verified? "Verified" : "Not verified"} • ${prov}`;

  const vbtn = $("#verifyBtn");
  vbtn.hidden = verified;
  vbtn.onclick = async ()=>{
    try{ await sendEmailVerification(user); toast("Verification email sent."); }
    catch(e){ console.error(e); toast(e.message); }
  };

  $("#logoutBtn").onclick = ()=>signOut(auth);
});

import { updateProfile, deleteUser } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { collection, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

// after onAuthStateChanged sets user:
const form = document.getElementById('profileForm');
const dn   = document.getElementById('displayName');
const pu   = document.getElementById('photoURL');

dn.value = user.displayName || '';
pu.value = user.photoURL || '';

form.onsubmit = async (e)=>{
  e.preventDefault();
  try{
    await updateProfile(user, { displayName: dn.value.trim() || null, photoURL: pu.value.trim() || null });
    toast('Profile updated'); location.reload();
  }catch(err){ console.error(err); toast(err.message); }
};

// Delete account + clean Firestore
document.getElementById('deleteAccount').onclick = async ()=>{
  if(!confirm("Delete your account and all saved data? This cannot be undone.")) return;
  try{
    // cleanup Firestore
    for (const col of ['watchlist','watched','lists']){
      const snap = await getDocs(collection(db, `users/${user.uid}/${col}`));
      await Promise.all(snap.docs.map(d=>deleteDoc(doc(db, d.ref.path))));
    }
    await deleteUser(user);
    toast('Account deleted');
    setTimeout(()=>location.href='./index.html',800);
  }catch(err){ console.error(err); toast(err.message); }
};

