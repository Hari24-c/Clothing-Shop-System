import { db } from "./firebase.js";
import { ref, push, onValue, remove } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

// DOM
const salesRef = ref(db, "sales");
const salesBody = document.getElementById("salesBody");
const saleModal = document.getElementById("saleModal");
const addSaleBtn = document.getElementById("addSaleBtn");
const cancelSaleBtn = document.getElementById("cancelSaleBtn");
const saveSaleBtn = document.getElementById("saveSaleBtn");
const saleItem = document.getElementById("saleItem");
const saleQuantity = document.getElementById("saleQuantity");
const salePrice = document.getElementById("salePrice");
const saleDate = document.getElementById("saleDate");

const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");
const filterBtn = document.getElementById("filterBtn");
const todayBtn = document.getElementById("todayBtn");
const weekBtn = document.getElementById("weekBtn");
const monthBtn = document.getElementById("monthBtn");
const resetBtn = document.getElementById("resetBtn");
const exportBtn = document.getElementById("exportBtn");
const totalSales = document.getElementById("totalSales");

let allSales = [];

// Show modal
addSaleBtn.onclick = () => {
  clearForm();
  saleModal.style.display = "block";
};

// Hide modal
cancelSaleBtn.onclick = () => {
  saleModal.style.display = "none";
};

function clearForm() {
  saleItem.value = "";
  saleQuantity.value = "";
  salePrice.value = "";
  saleDate.value = "";
}

// Save manual sale
saveSaleBtn.onclick = () => {
  const item = saleItem.value.trim();
  const quantity = parseInt(saleQuantity.value.trim());
  const price = parseFloat(salePrice.value.trim());
  const date = saleDate.value;

  if (!item || isNaN(quantity) || isNaN(price) || !date) {
    alert("Please fill in all fields correctly.");
    return;
  }

  const total = price * quantity;

  push(salesRef, {
    item,
    quantity,
    price,
    total,
    date
  });

  saleModal.style.display = "none";
  clearForm();
};

// Load all sales
onValue(salesRef, (snapshot) => {
  allSales = [];
  snapshot.forEach((childSnapshot) => {
    const sale = childSnapshot.val();
    const key = childSnapshot.key;

    const item = sale.item || "N/A";
    const quantity = sale.quantity ?? 0;
    const price = sale.price ?? 0;
    const total = parseFloat(sale.total) || 0;
    const date = sale.date || sale.saleDate || "N/A";

    allSales.push({ key, item, quantity, price, total, date });
  });

  renderSales(allSales);
});

function renderSales(sales) {
  salesBody.innerHTML = "";
  let grandTotal = 0;

  sales.forEach(sale => {
    const row = document.createElement("tr");
    grandTotal += sale.total;

    row.innerHTML = `
      <td>${sale.item}</td>
      <td>${sale.quantity}</td>
      <td>${sale.price}</td>
      <td>${sale.total.toFixed(2)}</td>
      <td>${sale.date}</td>
      <td><button data-key="${sale.key}" class="deleteBtn">Delete</button></td>
    `;

    salesBody.appendChild(row);
  });

  totalSales.textContent = `Total: ₹${grandTotal.toFixed(2)}`;

  document.querySelectorAll(".deleteBtn").forEach((btn) => {
    btn.onclick = () => {
      const key = btn.getAttribute("data-key");
      remove(ref(db, "sales/" + key));
    };
  });
}

// Date Filter
filterBtn.onclick = () => {
  const start = new Date(startDateInput.value);
  const end = new Date(endDateInput.value);

  if (!startDateInput.value || !endDateInput.value) return alert("Select start and end dates.");

  const filtered = allSales.filter(sale => {
    const saleDate = new Date(sale.date);
    return saleDate >= start && saleDate <= end;
  });

  renderSales(filtered);
};

// Today, Week, Month
todayBtn.onclick = () => {
  const today = new Date().toISOString().split("T")[0];
  renderSales(allSales.filter(s => s.date === today));
};

weekBtn.onclick = () => {
  const now = new Date();
  const start = new Date(now.setDate(now.getDate() - now.getDay()));
  const end = new Date();
  renderSales(allSales.filter(s => {
    const d = new Date(s.date);
    return d >= start && d <= end;
  }));
};

monthBtn.onclick = () => {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  renderSales(allSales.filter(s => {
    const d = new Date(s.date);
    return d.getMonth() === month && d.getFullYear() === year;
  }));
};

resetBtn.onclick = () => {
  renderSales(allSales);
};

// Export to Excel
exportBtn.onclick = () => {
  let csv = "Item,Quantity,Price,Total,Date\n";
  allSales.forEach(s => {
    csv += `${s.item},${s.quantity},${s.price},${s.total},${s.date}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "sales_report.csv";
  link.click();
};
