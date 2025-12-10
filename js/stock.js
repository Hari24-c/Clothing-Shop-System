import { db } from "./firebase.js";
import {
  ref,
  push,
  set,
  onValue,
  remove
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

// DOM Elements
const addBtn = document.getElementById("addProductBtn");
const modal = document.getElementById("productModal");
const saveBtn = document.getElementById("saveBtn");
const cancelBtn = document.getElementById("cancelBtn");
const stockBody = document.getElementById("stockBody");
const stockAlert = document.getElementById("stockAlert");

// Show modal
addBtn.addEventListener("click", () => {
  modal.style.display = "block";
});

// Hide modal
cancelBtn.addEventListener("click", () => {
  modal.style.display = "none";
});

// Save product
saveBtn.addEventListener("click", () => {
  const item = document.getElementById("itemName").value.trim();
  const brand = document.getElementById("brand").value.trim();
  const size = document.getElementById("size").value.trim();
  const color = document.getElementById("color").value.trim();
  const category = document.getElementById("category").value.trim();
  const price = parseFloat(document.getElementById("price").value.trim());
  const quantity = parseInt(document.getElementById("quantity").value.trim());

  if (!item || !brand || !size || !color || isNaN(price) || isNaN(quantity)) {
    alert("Please fill all fields.");
    return;
  }

  const productRef = push(ref(db, "products"));
  set(productRef, {
    item,
    brand,
    size,
    color,
    category,
    price,
    quantity
  })
    .then(() => {
      modal.style.display = "none";
      loadStock();
    })
    .catch((err) => {
      alert("Error saving product: " + err.message);
    });
});

// Load and display stock
function loadStock() {
  const productsRef = ref(db, "products");

  onValue(productsRef, (snapshot) => {
    stockBody.innerHTML = "";
    let lowStockFound = false;

    snapshot.forEach((childSnapshot) => {
      const id = childSnapshot.key;
      const data = childSnapshot.val();
      const isLowStock = data.quantity < 2;

      if (isLowStock) lowStockFound = true;

      const row = document.createElement("tr");
      row.className = isLowStock ? "low-stock" : "";

      row.innerHTML = `
        <td>${id}</td>
        <td>${data.item}</td>
        <td>${data.brand}</td>
        <td>${data.size}</td>
        <td>${data.color}</td>
        <td>${data.category}</td>
        <td>₹${data.price}</td>
        <td>${data.quantity}</td>
        <td><button onclick="deleteProduct('${id}')">🗑️ Delete</button></td>
      `;

      stockBody.appendChild(row);
    });

    stockAlert.classList.toggle("hidden", !lowStockFound);
  });
}

// Delete product
window.deleteProduct = function (id) {
  const productRef = ref(db, "products/" + id);
  remove(productRef)
    .then(() => {
      alert("✅ Product deleted!");
    })
    .catch((err) => {
      alert("❌ Delete failed: " + err.message);
    });
};

// Load stock on page load
window.onload = loadStock;
