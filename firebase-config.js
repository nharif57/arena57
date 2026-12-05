// Konfigurasi Firebase untuk ARENA57
const firebaseConfig = {
  apiKey: "TEMPEL_API_KEY_DISINI",
  authDomain: "TEMPEL_AUTH_DOMAIN_DISINI",
  databaseURL: "TEMPEL_DATABASE_URL_DISINI",
  projectId: "TEMPEL_PROJECT_ID_DISINI",
  storageBucket: "TEMPEL_STORAGE_BUCKET_DISINI",
  messagingSenderId: "TEMPEL_MESSAGING_SENDER_ID_DISINI",
  appId: "TEMPEL_APP_ID_DISINI"
};

// Inisialisasi Firebase & Realtime Database
let db = null;
if (typeof firebase !== "undefined") {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  db = firebase.database();
}
