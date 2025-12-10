import { db } from "./firebase.js";
import {
  ref,
  get,
  remove,
  onValue,
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

const searchPhone = document.getElementById("searchPhone");
const searchBtn = document.getElementById("searchBtn");
const custDetails = document.getElementById("customerDetails");
const historyDiv = document.getElementById("purchaseHistory");
const allCustomers = document.getElementById("allCustomers");
const deleteBtn = document.getElementById("deleteCustomerBtn");

let currentPhone = null;

searchBtn.onclick = () => {
  const term = searchPhone.value.trim().toLowerCase();
  if (!term) return alert("Please enter a phone number or name.");

  fetchCustomer(term);
};

async function fetchCustomer(term) {
  const snapshot = await get(ref(db, "customers"));
  let found = false;
  snapshot.forEach((child) => {
    const data = child.val();
    if (
      data.phone === term ||
      data.name.toLowerCase().includes(term)
    ) {
      currentPhone = data.phone;
      renderCustomer(data);
      renderHistory(data.phone);
      deleteBtn.style.display = "block";
      found = true;
    }
  });

  if (!found) {
    custDetails.innerHTML = "<p>❌ No customer found.</p>";
    historyDiv.innerHTML = "";
    deleteBtn.style.display = "none";
  }
}

deleteBtn.onclick = async () => {
  if (!currentPhone) return;
  if (!confirm("Are you sure you want to delete this customer?")) return;

  await remove(ref(db, "customers/" + currentPhone));
  alert("✅ Customer deleted.");
  custDetails.innerHTML = "";
  historyDiv.innerHTML = "";
  deleteBtn.style.display = "none";
  loadAllCustomers();
};

async function renderCustomer(data) {
  const total = await calculateTotal(data.phone);
  custDetails.innerHTML = `
    <div class="customer-card">
      <h3>${data.name} (${data.phone})</h3>
      <p><strong>Last Visit:</strong> ${data.lastVisit || "-"}</p>
      <p><strong>Total Purchase:</strong> ₹${total.toFixed(2)}</p>
    </div>
  `;
}

async function calculateTotal(phone) {
  const snap = await get(ref(db, "sales"));
  let sum = 0;
  snap.forEach((child) => {
    const sale = child.val();
    if (sale.customerPhone === phone) {
      sum += parseFloat(sale.total || 0);
    }
  });
  return sum;
}

function renderHistory(phone) {
  onValue(ref(db, "sales"), (snap) => {
    let html = `<h3>🛒 Purchase History</h3><table>
      <tr><th>Date</th><th>Item</th><th>Qty</th><th>Total</th></tr>`;
    let any = false;
    snap.forEach((child) => {
      const sale = child.val();
      if (sale.customerPhone === phone) {
        html += `<tr>
          <td>${sale.saleDate}</td>
          <td>${sale.item}</td>
          <td>${sale.quantity}</td>
          <td>₹${sale.total}</td>
        </tr>`;
        any = true;
      }
    });
    html += "</table>";
    historyDiv.innerHTML = any ? html : "<p>No purchase history found.</p>";
  });
}

function loadAllCustomers() {
  onValue(ref(db, "customers"), (snap) => {
    allCustomers.innerHTML = "";
    snap.forEach((child) => {
      const d = child.val();
      allCustomers.innerHTML += `
        <div class="customerCard">
          <p><strong>${d.name}</strong><br>${d.phone}</p>
          <button onclick="viewCustomer('${d.phone}')">View ➤</button>
        </div>`;
    });
  });
}

// Expose function globally
window.viewCustomer = (phone) => {
  searchPhone.value = phone;
  fetchCustomer(phone);
};

loadAllCustomers();
