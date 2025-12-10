import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCTcxGAA1vUrOJTakmvjhqKQzbiEI6-uN8",
  authDomain: "clothingshopapp-f4c29.firebaseapp.com",
  databaseURL: "https://clothingshopapp-f4c29-default-rtdb.firebaseio.com",
  projectId: "clothingshopapp-f4c29",
  storageBucket: "clothingshopapp-f4c29.appspot.com",
  messagingSenderId: "560267590458",
  appId: "1:560267590458:web:80bfe4551814fc90bcae03",
};

// Initialize
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

export { db, auth };
