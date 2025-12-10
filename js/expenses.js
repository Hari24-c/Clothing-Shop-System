import { db } from "./firebase.js";
import {
  ref,
  push,
  set,
  onValue,
  remove
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

const dateInput = document.getElementById("expenseDate");
const categoryInput = document.getElementById("expenseCategory");
const amountInput = document.getElementById("expenseAmount");
const noteInput = document.getElementById("expenseNote");
const addBtn = document.getElementById("addExpenseBtn");

const totalToday = document.getElementById("totalToday");
const expenseTableBody = document.getElementById("expenseTableBody");
const filterDate = document.getElementById("filterDate");
const filterBtn = document.getElementById("filterBtn");

const expensesRef = ref(db, "expenses");

// Add expense
addBtn.onclick = async () => {
  const date = dateInput.value;
  const category = categoryInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const note = noteInput.value.trim();

  if (!date || !category || isNaN(amount)) {
    alert("Please fill all required fields.");
    return;
  }

  const newRef = push(expensesRef);
  await set(newRef, {
    date,
    category,
    amount,
    note
  });

  dateInput.value = categoryInput.value = amountInput.value = noteInput.value = "";
};

// Render all expenses
onValue(expensesRef, snapshot => {
  renderTable(snapshot);
  renderTodayTotal(snapshot);
});

// Render today's total
function renderTodayTotal(snapshot) {
  const today = new Date().toISOString().split("T")[0];
  let total = 0;
  snapshot.forEach(child => {
    const data = child.val();
    if (data.date === today) {
      total += parseFloat(data.amount || 0);
    }
  });
  totalToday.textContent = total.toFixed(2);
}

// Render table
function renderTable(snapshot, filter = "") {
  expenseTableBody.innerHTML = "";
  snapshot.forEach(child => {
    const data = child.val();
    if (!filter || data.date === filter) {
      expenseTableBody.innerHTML += `
        <tr>
          <td>${data.date}</td>
          <td>${data.category}</td>
          <td>₹${data.amount}</td>
          <td>${data.note || ""}</td>
          <td><button onclick="deleteExpense('${child.key}')">❌</button></td>
        </tr>
      `;
    }
  });
}

// Filter by date
filterBtn.onclick = () => {
  const selectedDate = filterDate.value;
  onValue(expensesRef, snapshot => {
    renderTable(snapshot, selectedDate);
  }, { onlyOnce: true });
};

// Delete function
window.deleteExpense = async (id) => {
  if (confirm("Delete this expense?")) {
    await remove(ref(db, "expenses/" + id));
  }
};
