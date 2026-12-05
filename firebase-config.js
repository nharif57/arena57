// Konfigurasi Firebase untuk ARENA57
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Inisialisasi Firebase & Realtime Database
let db = null;
if (typeof firebase !== "undefined") {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  db = firebase.database();
}
