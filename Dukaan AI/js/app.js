
// ==========================================
// DUKAAN AI - SHARED JAVASCRIPT
// ==========================================

// Store data in browser LocalStorage

const DB = {
    get(key) {
        return JSON.parse(localStorage.getItem(key) || "[]");
    },

    save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }
};

// Initialize database
const products = () => DB.get("products");
const customers = () => DB.get("customers");
const sales = () => DB.get("sales");
const credits = () => DB.get("credits");

// Format Indian currency
function money(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

// Generate unique ID
function generateId() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

// Display notification
function notify(message) {
    alert(message);
}

// ==========================================
// INVENTORY MANAGEMENT
// ==========================================

function addProduct(event) {
    event.preventDefault();

    const name = document.getElementById("productName").value.trim();
    const category = document.getElementById("productCategory").value;
    const price = Number(document.getElementById("productPrice").value);
    const stock = Number(document.getElementById("productStock").value);

    if (!name || price <= 0 || stock < 0) {
        return notify("Please enter valid product details.");
    }

    const list = products();

    list.push({
        id: generateId(),
        name,
        category,
        price,
        stock
    });

    DB.save("products", list);

    notify("Product added successfully!");
    event.target.reset();
    renderProducts();
}

function renderProducts() {
    const table = document.getElementById("productTable");
    if (!table) return;

    const list = products();

    table.innerHTML = list.map(p => `
        <tr>
            <td>${escapeHTML(p.name)}</td>
            <td>${escapeHTML(p.category)}</td>
            <td>${money(p.price)}</td>
            <td>${p.stock}</td>
            <td>
                ${p.stock <= 5
                    ? '<span class="badge badge-red">Low Stock</span>'
                    : '<span class="badge badge-green">Available</span>'}
            </td>
            <td>
                <button class="btn btn-danger"
                    onclick="deleteProduct(${p.id})">Delete</button>
            </td>
        </tr>
    `).join("") || `
        <tr><td colspan="6" class="empty-state">No products added yet.</td></tr>
    `;
}

function deleteProduct(id) {
    if (!confirm("Delete this product?")) return;

    DB.save("products", products().filter(p => p.id !== id));
    renderProducts();
}

// ==========================================
// CUSTOMER MANAGEMENT
// ==========================================

function addCustomer(event) {
    event.preventDefault();

    const name = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();

    if (!name || !/^[0-9]{10}$/.test(phone)) {
        return notify("Enter a name and valid 10-digit phone number.");
    }

    const list = customers();

    list.push({
        id: generateId(),
        name,
        phone
    });

    DB.save("customers", list);

    notify("Customer added successfully!");
    event.target.reset();
    renderCustomers();
}

function renderCustomers() {
    const table = document.getElementById("customerTable");
    if (!table) return;

    table.innerHTML = customers().map(c => `
        <tr>
            <td>${escapeHTML(c.name)}</td>
            <td>${escapeHTML(c.phone)}</td>
            <td>${money(
                credits()
                .filter(x => x.customerId === c.id && !x.paid)
                .reduce((sum, x) => sum + x.amount, 0)
            )}</td>
        </tr>
    `).join("") || `
        <tr><td colspan="3" class="empty-state">No customers yet.</td></tr>
    `;
}

// ==========================================
// SALES MANAGEMENT
// ==========================================

function addSale(event) {
    event.preventDefault();

    const productId = Number(document.getElementById("saleProduct").value);
    const quantity = Number(document.getElementById("saleQuantity").value);

    const list = products();
    const product = list.find(p => p.id === productId);

    if (!product || !Number.isInteger(quantity) || quantity <= 0) {
        return notify("Please select a valid product and quantity.");
    }

    if (product.stock < quantity) {
        return notify("Not enough stock available!");
    }

    product.stock -= quantity;

    DB.save("products", list);

    const sale = {
        id: generateId(),
        product: product.name,
        quantity,
        total: product.price * quantity,
        date: new Date().toLocaleString("en-IN")
    };

    const listSales = sales();
    listSales.push(sale);

    DB.save("sales", listSales);

    notify("Sale recorded successfully!");

    event.target.reset();

    renderSales();
    renderProducts();
    updateDashboard();
}

function renderSales() {
    const table = document.getElementById("salesTable");
    if (!table) return;

    table.innerHTML = sales().slice().reverse().map(s => `
        <tr>
            <td>${escapeHTML(s.product)}</td>
            <td>${s.quantity}</td>
            <td>${money(s.total)}</td>
            <td>${escapeHTML(s.date)}</td>
        </tr>
    `).join("") || `
        <tr><td colspan="4" class="empty-state">No sales recorded.</td></tr>
    `;
}

// ==========================================
// UDHAR MANAGEMENT
// ==========================================

function addCredit(event) {
    event.preventDefault();

    const customerId = Number(document.getElementById("creditCustomer").value);
    const amount = Number(document.getElementById("creditAmount").value);

    const customer = customers().find(c => c.id === customerId);

    if (!customer || amount <= 0) {
        return notify("Select a customer and enter a valid amount.");
    }

    const list = credits();

    list.push({
        id: generateId(),
        customerId,
        customer: customer.name,
        amount,
        paid: false,
        date: new Date().toLocaleDateString("en-IN")
    });

    DB.save("credits", list);

    notify("Udhaar recorded successfully!");
    event.target.reset();
    renderCredits();
    renderCustomers();
    updateDashboard();
}

function renderCredits() {
    const table = document.getElementById("creditTable");
    if (!table) return;

    table.innerHTML = credits().map(c => `
        <tr>
            <td>${escapeHTML(c.customer)}</td>
            <td>${money(c.amount)}</td>
            <td>${escapeHTML(c.date)}</td>
            <td>
                ${c.paid
                    ? '<span class="badge badge-green">Paid</span>'
                    : '<span class="badge badge-red">Pending</span>'}
            </td>
            <td>
                ${!c.paid
                    ? `<button class="btn btn-success"
                        onclick="markPaid(${c.id})">Mark Paid</button>`
                    : ""}
            </td>
        </tr>
    `).join("") || `
        <tr><td colspan="5" class="empty-state">No credit records.</td></tr>
    `;
}

function markPaid(id) {
    const list = credits();
    const record = list.find(c => c.id === id);

    if (!record || record.paid) return;

    record.paid = true;

    DB.save("credits", list);

    renderCredits();
    renderCustomers();
    updateDashboard();

    notify("Payment marked as received!");
}

// ==========================================
// DASHBOARD
// ==========================================

function updateDashboard() {
    const totalSales = sales().reduce((sum, s) => sum + s.total, 0);

    const totalProducts = products().length;

    const lowStock = products().filter(p => p.stock <= 5).length;

    const pending = credits()
        .filter(c => !c.paid)
        .reduce((sum, c) => sum + c.amount, 0);

    setText("totalSales", money(totalSales));
    setText("totalProducts", totalProducts);
    setText("lowStock", lowStock);
    setText("pendingCredit", money(pending));
    setText("totalCustomers", customers().length);
    setText("totalTransactions", sales().length);
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

// ==========================================
// ALERTS
// ==========================================

function renderAlerts() {
    const container = document.getElementById("alertsList");
    if (!container) return;

    const low = products().filter(p => p.stock <= 5);
    const pending = credits().filter(c => !c.paid);

    let html = "";

    low.forEach(p => {
        html += `
            <div class="panel">
                <span class="badge badge-red">Low Stock</span>
                <p>${escapeHTML(p.name)} has only ${p.stock} units left.</p>
            </div>`;
    });

    pending.forEach(c => {
        html += `
            <div class="panel">
                <span class="badge badge-orange">Pending Payment</span>
                <p>${escapeHTML(c.customer)} owes ${money(c.amount)}.</p>
            </div>`;
    });

    container.innerHTML = html || '<p class="empty-state">All clear! No alerts.</p>';
}

// ==========================================
// REPORTS
// ==========================================

function renderReports() {
    const total = sales().reduce((sum, s) => sum + s.total, 0);

    const count = sales().length;

    const pending = credits()
        .filter(c => !c.paid)
        .reduce((sum, c) => sum + c.amount, 0);

    setText("reportSales", money(total));
    setText("reportTransactions", count);
    setText("reportCredit", money(pending));
}

// ==========================================
// HELPERS AND INITIALIZATION
// ==========================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function populateDropdowns() {
    const productSelect = document.getElementById("saleProduct");

    if (productSelect) {
        productSelect.innerHTML = '<option value="">Select Product</option>' +
            products().map(p =>
                `<option value="${p.id}">${escapeHTML(p.name)} (${p.stock} available)</option>`
            ).join("");
    }

    const customerSelect = document.getElementById("creditCustomer");

    if (customerSelect) {
        customerSelect.innerHTML = '<option value="">Select Customer</option>' +
            customers().map(c =>
                `<option value="${c.id}">${escapeHTML(c.name)}</option>`
            ).join("");
    }
}

document.addEventListener("DOMContentLoaded", function () {
    renderProducts();
    renderCustomers();
    renderSales();
    renderCredits();
    renderAlerts();
    renderReports();
    updateDashboard();
    populateDropdowns();
});
