// pos.js - FULL modernized with:
// - editable price in-cart
// - barcode scanner input (keyboard-emulating scanners)
// - invoice number auto-generation
// - dark/light mode toggle (localStorage)
// - formatted sales receipt print
//
// Keep your firebase import below as before:
import { db } from "./firebase.js";
import {
  ref,
  get,
  push,
  update,
  onValue,
  set
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

/* ===================== DOM REFERENCES ===================== */
const productIdInput = document.getElementById("productId");
const barcodeInput = document.getElementById("barcodeInput"); // optional: scanner field
const productNameInput = document.getElementById("productName");
const priceInput = document.getElementById("price");
const qtyInput = document.getElementById("qty");
const saleDateInput = document.getElementById("saleDate");
const discountInput = document.getElementById("discount");
const taxInput = document.getElementById("tax");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const cartBody = document.getElementById("cartBody");

const customerPhoneInput = document.getElementById("customerPhone");
const customerNameInput = document.getElementById("customerName");

const invoiceNumberEl = document.getElementById("invoiceNumber"); // optional display
const themeToggleBtn = document.getElementById("themeToggle");     // optional toggle

/* ===================== STATE ===================== */
let cart = [];
let productList = [];
let invoiceNumber = null;

/* ===================== SET TODAY AS DEFAULT DATE ===================== */
(function setTodayDate() {
  const today = new Date().toISOString().split("T")[0];
  if (saleDateInput) saleDateInput.value = today;
})();

/* ===================== TOAST ===================== */
function showToast(message, type = "info", ms = 2500) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.className = `toast show ${type}`;
  toast.textContent = message;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.className = "toast";
  }, ms);
}

/* ===================== PRODUCT CACHE LOAD ===================== */
const productListRef = ref(db, "products");
onValue(productListRef, (snapshot) => {
  productList = [];
  snapshot.forEach(childSnap => {
    const id = childSnap.key;
    const data = childSnap.val() || {};
    productList.push({
      id,
      name: data.item || "",
      price: Number(data.price) || 0,
      quantity: Number(data.quantity) || 0
    });
  });
});

/* ===================== INVOICE NUMBER GENERATION ===================== */
function genInvoiceNumber() {
  // Format: INV-YYYYMMDD-XXXX where XXXX is short hex from timestamp/random
  const date = new Date();
  const ymd = date.toISOString().split("T")[0].replace(/-/g, "");
  const suffix = Math.floor((Math.random() * 0xffff)).toString(16).toUpperCase().padStart(4, "0");
  return `INV-${ymd}-${suffix}`;
}
function createNewInvoiceNumber() {
  invoiceNumber = genInvoiceNumber();
  if (invoiceNumberEl) invoiceNumberEl.textContent = invoiceNumber;
}
createNewInvoiceNumber();

/* ===================== THEME (dark/light) ===================== */
function applyTheme(theme) {
  // theme: 'dark' or 'light'
  if (theme === "dark") {
    document.documentElement.classList.add("dark-mode");
    localStorage.setItem("pos_theme", "dark");
  } else {
    document.documentElement.classList.remove("dark-mode");
    localStorage.setItem("pos_theme", "light");
  }
}
(function initTheme() {
  const saved = localStorage.getItem("pos_theme") || "light";
  applyTheme(saved);
})();
if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const current = localStorage.getItem("pos_theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
    showToast("Theme changed", "info", 1200);
  });
}

/* ===================== PRODUCT ID / BARCODE HANDLING ===================== */
// When typing product id and leaving: fill productName & price (local-first)
productIdInput && productIdInput.addEventListener("blur", async () => {
  const id = productIdInput.value.trim();
  if (!id) return;

  const local = productList.find(p => p.id.toLowerCase() === id.toLowerCase());
  if (local) {
    productNameInput.value = local.name || "";
    priceInput.value = local.price || 0;
    return;
  }

  try {
    const snap = await get(ref(db, "products/" + id));
    if (snap.exists()) {
      const data = snap.val();
      productNameInput.value = data.item || "";
      priceInput.value = data.price || 0;
    } else {
      productNameInput.value = "";
      priceInput.value = "";
      showToast("❌ Product ID not found", "error");
    }
  } catch (e) {
    showToast("❌ Product fetch failed", "error");
  }
});

// Barcode scanner input: many scanners send code + Enter. We'll listen for Enter.
if (barcodeInput) {
  barcodeInput.addEventListener("keydown", async (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      const code = barcodeInput.value.trim();
      if (!code) { showToast("Scan returned empty", "error"); return; }
      // Find local product by id or by barcode field (if your DB stores barcode key)
      // We'll try id match first
      const local = productList.find(p => p.id.toLowerCase() === code.toLowerCase());
      if (local) {
        // add 1 qty by default
        cart.push({ id: local.id, name: local.name, qty: 1, price: Number(local.price) });
        renderCart();
        barcodeInput.value = "";
        showToast(`Added ${local.name} (x1)`, "success", 1000);
        return;
      }

      // fallback to DB lookup by key
      try {
        const snap = await get(ref(db, "products/" + code));
        if (snap.exists()) {
          const data = snap.val();
          cart.push({ id: code, name: data.item || "", qty: 1, price: Number(data.price) || 0 });
          renderCart();
          barcodeInput.value = "";
          showToast(`Added ${data.item} (x1)`, "success", 1000);
          return;
        } else {
          showToast("❌ Scanned product not found", "error");
        }
      } catch (err) {
        showToast("❌ Barcode lookup failed", "error");
      }
    }
  });
}

// Also allow pressing Enter on productIdInput to add the product quickly
productIdInput && productIdInput.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter") {
    ev.preventDefault();
    // If price and qty present, simulate Add to Cart
    const id = productIdInput.value.trim();
    const name = productNameInput.value.trim();
    const qty = parseInt(qtyInput.value) || 1;
    const price = parseFloat(priceInput.value) || 0;
    if (!id || !name || qty <= 0 || price <= 0) {
      showToast("⚠️ Provide product id, name, qty and price", "error");
      return;
    }
    cart.push({ id, name, qty, price });
    renderCart();
    // clear inputs
    productIdInput.value = "";
    productNameInput.value = "";
    priceInput.value = "";
    qtyInput.value = "";
    showToast("Added to cart", "success", 900);
  }
});

/* ===================== CUSTOMER LOOKUP (debounced + cache) ===================== */
let customerCache = {};
let customerTimer = null;
customerPhoneInput && customerPhoneInput.addEventListener("input", () => {
  clearTimeout(customerTimer);
  customerTimer = setTimeout(async () => {
    const phone = customerPhoneInput.value.trim();
    if (!phone) return;
    if (customerCache[phone]) {
      customerNameInput.value = customerCache[phone].name || "";
      showToast("✅ Existing customer (cached)", "info", 900);
      return;
    }
    try {
      const snap = await get(ref(db, "customers/" + phone));
      if (snap.exists()) {
        const data = snap.val();
        customerCache[phone] = data;
        customerNameInput.value = data.name || "";
        showToast("✅ Existing customer found", "info", 900);
      } else {
        customerNameInput.value = "";
      }
    } catch (err) {
      showToast("❌ Customer lookup failed", "error");
    }
  }, 420);
});

/* ===================== ADD TO CART (via button) ===================== */
const addBtn = document.getElementById("addToCartBtn");
if (addBtn) {
  addBtn.addEventListener("click", () => {
    const id = productIdInput.value.trim();
    const name = productNameInput.value.trim();
    const qty = parseInt(qtyInput.value.trim()) || 1;
    const price = parseFloat(priceInput.value.trim()) || 0;
    if (!id || !name || qty <= 0 || price <= 0) {
      showToast("⚠️ Enter valid values (id, name, qty, price)", "error");
      return;
    }
    cart.push({ id, name, qty, price });
    renderCart();
    productIdInput.value = "";
    productNameInput.value = "";
    priceInput.value = "";
    qtyInput.value = "";
  });
}

/* ===================== RENDER CART (editable qty & price) ===================== */
function renderCart() {
  cartBody.innerHTML = "";
  cart.forEach((item, index) => {
    const total = Number(item.qty) * Number(item.price);
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td class="td-id">${escapeHtml(item.id)}</td>
      <td class="td-name">${escapeHtml(item.name)}</td>
      <td class="td-qty"><input data-idx="${index}" class="cart-qty" type="number" min="1" value="${escapeHtml(item.qty)}" style="width:70px;padding:6px;border-radius:6px;border:1px solid #ddd;"></td>
      <td class="td-price"><input data-idx="${index}" class="cart-price" type="number" min="0" step="0.01" value="${Number(item.price).toFixed(2)}" style="width:100px;padding:6px;border-radius:6px;border:1px solid #ddd;text-align:right;"></td>
      <td class="td-total">₹${Number(total).toFixed(2)}</td>
      <td class="td-del"><button data-idx="${index}" class="deleteBtn">❌</button></td>
    `;
    cartBody.appendChild(tr);
  });

  // wire qty change handlers
  cartBody.querySelectorAll(".cart-qty").forEach(inp => {
    inp.addEventListener("change", (ev) => {
      const idx = Number(ev.target.dataset.idx);
      const val = Math.max(1, parseInt(ev.target.value) || 1);
      cart[idx].qty = val;
      renderCart();
    });
  });

  // wire price change handlers (editable price)
  cartBody.querySelectorAll(".cart-price").forEach(inp => {
    inp.addEventListener("change", (ev) => {
      const idx = Number(ev.target.dataset.idx);
      let val = parseFloat(ev.target.value);
      if (isNaN(val) || val < 0) val = 0;
      cart[idx].price = val;
      renderCart();
    });
  });

  // wire delete
  cartBody.querySelectorAll(".deleteBtn").forEach(btn => {
    btn.addEventListener("click", (ev) => {
      const idx = Number(ev.target.dataset.idx);
      cart.splice(idx, 1);
      renderCart();
    });
  });
}

/* ===================== SUBMIT SALE (with invoice number) ===================== */
const submitBtn = document.getElementById("submitSaleBtn");
if (submitBtn) {
  submitBtn.addEventListener("click", async () => {
    if (!cart.length) {
      showToast("⚠️ Cart is empty", "error");
      return;
    }
    const phone = customerPhoneInput.value.trim();
    const name = customerNameInput.value.trim();
    if (!phone || !name) {
      showToast("⚠️ Enter customer phone & name", "error");
      return;
    }

    const salesRef = ref(db, "sales");
    const date = saleDateInput.value || new Date().toISOString().split("T")[0];
    const timestamp = new Date().toISOString();
    const discount = parseFloat(discountInput.value) || 0;
    const tax = parseFloat(taxInput.value) || 0;

    let totalAmount = 0;
    const purchases = [];

    try {
      // iterate cart and push sale entries
      for (const item of cart) {
        const prodRef = ref(db, "products/" + item.id);
        const prodSnap = await get(prodRef);
        if (!prodSnap.exists()) {
          showToast(`⚠️ Product ${item.id} not found (skipped)`, "error");
          continue;
        }
        const productData = prodSnap.val();
        // update stock
        const newQty = Math.max(0, (productData.quantity || 0) - item.qty);
        await update(prodRef, { quantity: newQty });

        const baseTotal = item.qty * item.price;
        const totalAfterTax = baseTotal + (baseTotal * tax / 100) - discount;
        totalAmount += totalAfterTax;

        // push sale
        await push(salesRef, {
          invoice: invoiceNumber,
          item: item.name,
          price: item.price,
          quantity: item.qty,
          total: totalAfterTax.toFixed(2),
          timestamp,
          saleDate: date,
          productId: item.id,
          tax,
          discount,
          customerPhone: phone,
          customerName: name
        });

        purchases.push({
          item: item.name,
          qty: item.qty,
          price: item.price,
          total: totalAfterTax.toFixed(2)
        });
      }

      // update / upsert customer record
      const custRef = ref(db, "customers/" + phone);
      const custSnap = await get(custRef);
      let prevTotal = 0;
      let prevHistory = [];
      if (custSnap.exists()) {
        const d = custSnap.val();
        prevTotal = Number(d.totalPurchase || 0);
        prevHistory = d.history || [];
      }
      const newCustData = {
        name,
        phone,
        lastVisit: date,
        lastAmount: totalAmount.toFixed(2),
        totalPurchase: (prevTotal + totalAmount).toFixed(2),
        history: [...prevHistory, ...purchases]
      };
      await set(custRef, newCustData);
      customerCache[phone] = newCustData; // update local cache

      // success
      showToast(`✅ Sale recorded (${invoiceNumber})`, "success", 2200);

      // clear cart + generate next invoice
      cart = [];
      renderCart();
      document.getElementById("grandTotalSummary").innerHTML = "";
      // generate new invoice for next sale
      createNewInvoiceNumber();
    } catch (err) {
      showToast("❌ Error: " + (err.message || err), "error", 3500);
    }
  });
}

/* ===================== PRODUCT SEARCH (local) ===================== */
searchInput && searchInput.addEventListener("input", () => {
  const keyword = searchInput.value.trim().toLowerCase();
  if (!searchResults) return;
  searchResults.innerHTML = "";
  if (!keyword) return;

  const filtered = productList.filter(p => (p.name || "").toLowerCase().includes(keyword)).slice(0, 30);
  filtered.forEach(p => {
    const li = document.createElement("li");
    li.textContent = `${p.name} (${p.id})`;
    li.addEventListener("click", () => {
      productIdInput.value = p.id;
      productNameInput.value = p.name;
      priceInput.value = p.price;
      searchResults.innerHTML = "";
    });
    searchResults.appendChild(li);
  });
});

/* ===================== GRAND TOTAL CALC ===================== */
const grandBtn = document.getElementById("grandTotalBtn");
if (grandBtn) {
  grandBtn.addEventListener("click", () => {
    const discount = parseFloat(discountInput.value) || 0;
    const tax = parseFloat(taxInput.value) || 0;
    let subtotal = 0;
    cart.forEach(it => subtotal += it.qty * it.price);
    const taxAmount = (subtotal * tax) / 100;
    const grandTotal = subtotal + taxAmount - discount;
    document.getElementById("grandTotalSummary").innerHTML = `
      📄 <strong>Billing Summary</strong><br/>
      ➤ Subtotal: ₹${subtotal.toFixed(2)}<br/>
      ➤ Tax (${tax}%): ₹${taxAmount.toFixed(2)}<br/>
      ➤ Discount: ₹${discount.toFixed(2)}<br/>
      <hr/>
      💰 <strong>Grand Total: ₹${grandTotal.toFixed(2)}</strong>
    `;
  });
}

/* ===================== PRINT RECEIPT (formatted) ===================== */
const printBtn = document.getElementById("printInvoiceBtn");
if (printBtn) {
  printBtn.addEventListener("click", () => {
    // Build printable HTML
    const date = saleDateInput.value || new Date().toISOString().split("T")[0];
    const phone = customerPhoneInput.value.trim() || "-";
    const name = customerNameInput.value.trim() || "-";
    const title = "Sales Receipt";

    const styles = `
      <style>
        body{ font-family: Arial, sans-serif; color:#111; padding:18px; }
        .receipt { max-width:720px; margin:0 auto; }
        .header { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
        .brand {font-size:18px;font-weight:700;}
        .meta {text-align:right; font-size:13px; }
        table{ width:100%; border-collapse: collapse; margin-top:12px; }
        th, td{ padding:8px 6px; border-bottom:1px solid #e6e6e6; text-align:left; font-size:13px; }
        th{ background:#f4f4f4; font-weight:700; }
        .totals { margin-top:12px; float:right; width:320px; }
        .totals table td { border:none; padding:6px 4px; }
        .foot { margin-top:40px; font-size:12px; color:#666; text-align:center; }
        @media print {
          .no-print { display:none; }
        }
      </style>
    `;

    // items rows
    let subtotal = 0;
    const rowsHtml = cart.map(it => {
      const line = it.qty * it.price;
      subtotal += line;
      return `<tr>
                <td>${escapeHtml(it.id)}</td>
                <td>${escapeHtml(it.name)}</td>
                <td style="text-align:center">${it.qty}</td>
                <td style="text-align:right">₹${Number(it.price).toFixed(2)}</td>
                <td style="text-align:right">₹${Number(line).toFixed(2)}</td>
              </tr>`;
    }).join("");

    const tax = parseFloat(taxInput.value) || 0;
    const discount = parseFloat(discountInput.value) || 0;
    const taxAmount = (subtotal * tax) / 100;
    const grandTotal = subtotal + taxAmount - discount;

    // invoice header and body
    const html = `
      <html><head><title>${title}</title>${styles}</head><body>
      <div class="receipt">
        <div class="header">
          <div class="brand">Clothing Shop</div>
          <div class="meta">
            <div>Invoice: <strong>${invoiceNumber || "-"}</strong></div>
            <div>Date: ${escapeHtml(date)}</div>
            <div>Customer: ${escapeHtml(name)}</div>
            <div>Phone: ${escapeHtml(phone)}</div>
          </div>
        </div>

        <table>
          <thead><tr><th style="width:12%">ID</th><th>Product</th><th style="width:10%">Qty</th><th style="width:16%;text-align:right">Price</th><th style="width:18%;text-align:right">Total</th></tr></thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="5" style="text-align:center;color:#999">No items</td></tr>'}
          </tbody>
        </table>

        <div class="totals">
          <table>
            <tr><td>Subtotal</td><td style="text-align:right">₹${subtotal.toFixed(2)}</td></tr>
            <tr><td>Tax (${tax}%)</td><td style="text-align:right">₹${taxAmount.toFixed(2)}</td></tr>
            <tr><td>Discount</td><td style="text-align:right">- ₹${discount.toFixed(2)}</td></tr>
            <tr><td><strong>Grand Total</strong></td><td style="text-align:right"><strong>₹${grandTotal.toFixed(2)}</strong></td></tr>
          </table>
        </div>

        <div style="clear:both"></div>
        <div class="foot">Thank you for your purchase! Visit again.</div>
      </div>
      <script>
        window.onload = function(){ window.print(); setTimeout(()=>window.close(), 600); };
      </script>
      </body></html>
    `;

    const w = window.open('', '_blank', 'width=800,height=900');
    w.document.write(html);
    w.document.close();
  });
}

/* ===================== EXPORT PDF (unchanged) ===================== */
const exportBtn = document.getElementById("exportPdfBtn");
if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    const rows = cart.map(item => [
      item.id,
      item.name,
      item.qty.toString(),
      Number(item.price).toFixed(2),
      (item.qty * item.price).toFixed(2)
    ]);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.text("POS Invoice", 14, 20);
    doc.autoTable({
      head: [['Product ID', 'Product Name', 'Qty', 'Price', 'Total']],
      body: rows,
      startY: 30
    });
    doc.save("invoice.pdf");
  });
}

/* ===================== UTIL ===================== */
function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* ===================== END OF pos.js ===================== */
