import { db } from "./firebase.js";
import {
  ref, push, set, onValue, remove, update
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

const supplierList = document.getElementById("supplierList");

window.addSupplier = async function () {
  const company = document.getElementById("company").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const invoice = document.getElementById("invoice").value.trim();
  const amount = parseFloat(document.getElementById("amount").value.trim());
  const date = document.getElementById("date").value;

  if (!company || !phone || !invoice || !amount || !date) {
    return alert("Please fill all fields.");
  }

  const supplierRef = push(ref(db, "suppliers"));
  await set(supplierRef, {
    id: supplierRef.key,
    company, phone, invoice, amount, date,
    paid: false,
    paymentDate: "",
    paymentMode: ""
  });

  clearForm();
  loadSuppliers();
};

function clearForm() {
  document.getElementById("company").value = "";
  document.getElementById("phone").value = "";
  document.getElementById("invoice").value = "";
  document.getElementById("amount").value = "";
  document.getElementById("date").value = "";
}

window.loadSuppliers = function () {
  const searchTerm = document.getElementById("searchCompany").value.toLowerCase();
  const fromDate = document.getElementById("fromDate").value;
  const toDate = document.getElementById("toDate").value;
  const paidFilter = document.getElementById("paidFilter").value; // "all", "paid", "unpaid"

  onValue(ref(db, "suppliers"), (snapshot) => {
    supplierList.innerHTML = "";

    snapshot.forEach(child => {
      const data = child.val();
      const matchSearch = data.company.toLowerCase().includes(searchTerm);
      const matchDate = (!fromDate || data.date >= fromDate) &&
                        (!toDate || data.date <= toDate);
      const matchPaid = paidFilter === "all" ||
                        (paidFilter === "paid" && data.paid) ||
                        (paidFilter === "unpaid" && !data.paid);

      if (matchSearch && matchDate && matchPaid) {
        supplierList.innerHTML += renderSupplierCard(data);
      }
    });
  });
};

function renderSupplierCard(data) {
  const paidDetails = data.paid
    ? `<p><strong>Paid on:</strong> ${data.paymentDate || "-"}<br><strong>Mode:</strong> ${data.paymentMode || "-"}</p>`
    : "";

  const paidToggle = `
    <label class="toggle-paid">
      <input type="checkbox" ${data.paid ? "checked" : ""} onchange="togglePaid('${data.id}', this.checked)">
      Paid
    </label>`;

  return `
    <div class="supplierCard" id="supplier-${data.id}">
      <p><strong>Company:</strong> ${data.company}</p>
      <p><strong>Phone:</strong> ${data.phone}</p>
      <p><strong>Invoice:</strong> ${data.invoice}</p>
      <p><strong>Amount:</strong> ₹${data.amount}</p>
      <p><strong>Date:</strong> ${data.date}</p>
      ${paidToggle}
      ${paidDetails}
      <button onclick="editSupplier('${data.id}')">✏️ Edit</button>
      <button onclick="deleteSupplier('${data.id}')">🗑️ Delete</button>
    </div>`;
}

window.togglePaid = async function (id, isPaid) {
  const updates = { paid: isPaid };

  if (isPaid) {
    const date = prompt("Enter payment date (YYYY-MM-DD):");
    const mode = prompt("Enter mode of payment (Cash, UPI, Netbanking, Other):");

    if (!date || !mode) {
      alert("Payment details required.");
      return;
    }

    updates.paymentDate = date;
    updates.paymentMode = mode;
  } else {
    updates.paymentDate = "";
    updates.paymentMode = "";
  }

  await update(ref(db, "suppliers/" + id), updates);
};

window.deleteSupplier = function (id) {
  if (confirm("Delete this supplier?")) {
    remove(ref(db, "suppliers/" + id));
  }
};

window.editSupplier = async function (id) {
  const card = document.getElementById("supplier-" + id);
  const name = prompt("Edit Company Name", card.querySelector("p:nth-child(1)").innerText.split(": ")[1]);
  const phone = prompt("Edit Phone", card.querySelector("p:nth-child(2)").innerText.split(": ")[1]);
  const invoice = prompt("Edit Invoice", card.querySelector("p:nth-child(3)").innerText.split(": ")[1]);
  const amount = prompt("Edit Amount", card.querySelector("p:nth-child(4)").innerText.split(": ")[1]);
  const date = prompt("Edit Date", card.querySelector("p:nth-child(5)").innerText.split(": ")[1]);

  if (name && phone && invoice && amount && date) {
    await update(ref(db, "suppliers/" + id), {
      company: name,
      phone: phone,
      invoice: invoice,
      amount: parseFloat(amount),
      date: date
    });
  }
};

loadSuppliers();
