/**
 * ARENA57 — Konfigurasi Firebase untuk SMPN 57 Surabaya
 */

(function (global) {
  "use strict";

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

      app = firebase.apps && firebase.apps.length
        ? firebase.app()
        : firebase.initializeApp(firebaseConfig);

      if (typeof firebase.database === "function") {
        db = firebase.database();
      }

      if (typeof firebase.auth === "function") {
        auth = firebase.auth();
      }

      isReady = Boolean(app && db);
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

  global.FIREBASE_CONFIG = firebaseConfig;
  global.ArenaFirebase = ArenaFirebase;
  if (global.db === undefined) {
    global.db = ArenaFirebase.db;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
```[cite: 24]

---

### Urutan Tag `<script>` yang Disarankan pada `admin.html` & `index.html`

Pastikan `<script src="./firebase-config.js"></script>` dimuat **setelah** SDK Firebase (`firebase-app-compat.js`, `firebase-auth-compat.js` di admin, dan `firebase-database-compat.js`) dan **sebelum** kode aplikasi utama:

```html
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>
<script src="./firebase-config.js"></script>
<script src="./data-master.js"></script>
<script src="./arena-guard.js"></script>
<script src="./print-templates.js"></script>
```[cite: 24]

Dan di dalam `admin.html` maupun `index.html`, Anda dapat langsung memakai `window.FIREBASE_CONFIG` dan `window.ArenaFirebase?.db || window.db` sehingga tidak perlu menulis ulang kredensial Firebase di dalam HTML. Jangan lupa tambahkan `"./firebase-config.js"` ke `STATIC_ASSETS` di `service-worker.js` agar ikut ter-cache dengan rapi.

Semua berkas utama **ARENA57** sudah kita urutkan dan selaraskan satu per satu. Apakah ada bagian tertentu yang ingin Anda coba langsung di lokal atau di-push ke GitHub & Vercel terlebih dahulu?
