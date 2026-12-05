// Konfigurasi Firebase untuk ARENA57
const firebaseConfig = {
  apiKey: "AIzaSyDjAAlnnAgFi2vtVWmSDrytqCDnpq6cQKM",
  authDomain: "multi-arena57-smpn57.firebaseapp.com",
  databaseURL: "https://multi-arena57-smpn57-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "multi-arena57-smpn57",
  storageBucket: "multi-arena57-smpn57.firebasestorage.app",
  messagingSenderId: "557843454767",
  appId: "1:557843454767:web:88a5a4d8bfleaf5321c558a",
  measurementId: "G-03L2H49616"
};

// Inisialisasi Firebase & Realtime Database
let db = null;
if (typeof firebase !== "undefined") {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  db = firebase.database();
}
