// /js/dashboard.js
import { db, auth } from './firebase.js';
import { ref, onValue } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";
import { signOut } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";

// Summary
onValue(ref(db, 'dashboard/revenue'), snap => {
  document.getElementById('revenue').textContent = snap.val() || '0';
});
onValue(ref(db, 'dashboard/sold'), snap => {
  document.getElementById('sold').textContent = snap.val() || '0';
});
onValue(ref(db, 'dashboard/profit'), snap => {
  document.getElementById('profit').textContent = snap.val() || '0';
});
onValue(ref(db, 'products'), snap => {
  let lowStock = [];
  snap.forEach(item => {
    const val = item.val();
    if (val.quantity < 5) lowStock.push(val.name);
  });
  document.getElementById('stockAlert').textContent = lowStock.length;

  const list = document.getElementById('lowStockList');
  list.innerHTML = '';
  lowStock.forEach(name => {
    const li = document.createElement('li');
    li.textContent = name;
    list.appendChild(li);
  });
});

// Recent Sales
onValue(ref(db, 'sales'), snap => {
  const list = document.getElementById('recentSalesList');
  list.innerHTML = '';
  let count = 0;
  snap.forEach(item => {
    if (count++ >= 5) return;
    const val = item.val();
    const li = document.createElement('li');
    li.textContent = `${val.invoiceNo} - ₹${val.total}`;
    list.appendChild(li);
  });
});

// Sales Chart
new Chart(document.getElementById('salesChart'), {
  type: 'line',
  data: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{
      label: 'Sales',
      data: [100, 200, 300, 250, 400, 500, 600],
      borderWidth: 2,
      borderColor: '#2980b9'
    }]
  }
});

// Category Chart
new Chart(document.getElementById('categoryChart'), {
  type: 'doughnut',
  data: {
    labels: ['Men', 'Women', 'Kids'],
    datasets: [{
      label: 'Category Sales',
      data: [40, 35, 25],
      backgroundColor: ['#3498db', '#9b59b6', '#f1c40f']
    }]
  }
});

// Logout
window.logout = () => {
  signOut(auth).then(() => window.location.href = 'index.html');
}
