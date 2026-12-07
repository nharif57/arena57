// Konfigurasi Firebase untuk ARENA57 - SMPN 57 Surabaya
const firebaseConfig = {
  apiKey: "AIzaSyDj4A3anAgFL2vtVMsEDtytqCBtpq6cQKM",
  authDomain: "multi-arena57-smpn57.firebaseapp.com",
  databaseURL: "https://multi-arena57-smpn57-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "multi-arena57-smpn57",
  storageBucket: "multi-arena57-smpn57.firebasestorage.app",
  messagingSenderId: "557943494767",
  appId: "1:557943494767:web:84a5a94bf6eaf5321c559a",
  measurementId: "G-89L2H49616"
};

const ArenaFirebase = (() => {
  let app = null;
  let db = null;
  let auth = null;
  let isReady = false;
  let initError = null;

  try {
    if (typeof firebase === "undefined") {
      throw new Error("SDK Firebase belum dimuat sebelum firebase-config.js.");
    }

    app = firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
    db = firebase.database();

    if (typeof firebase.auth === "function") {
      auth = firebase.auth();
    }

    isReady = true;
  } catch (err) {
    initError = err;
    console.error("[ARENA57 Firebase Init Error]:", err);
  }

  function getStatusRef() {
    if (!db) return null;
    return db.ref(".info/connected");
  }

  return {
    config: firebaseConfig,
    app,
    db,
    auth,
    isReady,
    initError,
    getStatusRef
  };
})();

// Kompatibilitas dengan skrip ARENA57 yang memanggil `db` secara langsung
const db = ArenaFirebase.db;
