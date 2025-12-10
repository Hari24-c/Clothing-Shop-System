import { db } from "./firebase.js";
import {
  ref, onValue
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

// Get today's date
const today = new Date().toISOString().split("T")[0];

function updateCard(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.innerHTML = value + "<br/><span>" + element.querySelector("span").innerText + "</span>";
  }
}

// Load Total Sales
onValue(ref(db, "sales"), (snapshot) => {
  let total = 0;
  snapshot.forEach(child => {
    const sale = child.val();
    if (sale.saleDate === today) {
      total += parseFloat(sale.total || 0);
    }
  });
  updateCard("totalSales", "₹" + total.toFixed(2));
});

// Load Total Expenses
onValue(ref(db, "expenses"), (snapshot) => {
  let total = 0;
  snapshot.forEach(child => {
    const expense = child.val();
    if (expense.date === today) {
      total += parseFloat(expense.amount || 0);
    }
  });
  updateCard("totalExpenses", "₹" + total.toFixed(2));
});

// Load Total Customers
onValue(ref(db, "customers"), (snapshot) => {
  if (snapshot.exists()) {
    const count = Object.keys(snapshot.val()).length;
    updateCard("totalCustomers", count);
  } else {
    updateCard("totalCustomers", 0);
  }
});

// Load Low Stock Alerts
// Load Low Stock Alerts
// Load Low Stock Alerts
onValue(ref(db, "products"), (snapshot) => {
  let lowStockCount = 0;
  snapshot.forEach(child => {
    const item = child.val();
    let quantity = parseFloat(item.quantity);
    if (!isNaN(quantity) && quantity < 2) {
      lowStockCount++;
    }
  });
  updateCard("lowStock", lowStockCount);
});


