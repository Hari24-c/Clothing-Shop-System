// js/auth.js
import { auth } from './firebase.js';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js';

// Login
const loginBtn = document.getElementById("login-btn");
if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const message = document.getElementById("login-message");

    signInWithEmailAndPassword(auth, email, password)
      .then(() => {
        message.style.color = "green";
        message.innerText = "Login successful!";
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 1000);
      })
      .catch(error => {
        message.innerText = error.message;
      });
  });
}

// Signup
const signupBtn = document.getElementById("signup-btn");
if (signupBtn) {
  signupBtn.addEventListener("click", () => {
    const email = document.getElementById("signup-email").value;
    const password = document.getElementById("signup-password").value;
    const message = document.getElementById("signup-message");

    createUserWithEmailAndPassword(auth, email, password)
      .then(() => {
        message.style.color = "green";
        message.innerText = "Signup successful!";
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 1000);
      })
      .catch(error => {
        message.innerText = error.message;
      });
  });
}
