/* =========================================
   SELLER BOY - ADMIN LOGIC
   ========================================= */

let currentUser = JSON.parse(localStorage.getItem('sb_user'));

// DOM Elements
const loginScreen = document.getElementById('adminLoginScreen');
const dashboard = document.getElementById('adminDashboard');
const toastEl = document.getElementById('toast');

// Tables
const productTable = document.getElementById('adminProductTable');
const orderTable = document.getElementById('adminOrderTable');
const userTable = document.getElementById('adminUserTable');

// Stats
const statRevenue = document.getElementById('statRevenue');
const statOrders = document.getElementById('statOrders');
const statUsers = document.getElementById('statUsers');
const statProducts = document.getElementById('statProducts');

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    
    // Login Form
    document.getElementById('adminLoginForm')?.addEventListener('submit', handleAdminLogin);
    
    // Logout
    document.getElementById('adminLogoutBtn')?.addEventListener('click', () => {
        currentUser = null;
        localStorage.removeItem('sb_user');
        window.location.href = 'index.html';
    });
    
    // Navigation Tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.admin-tab').forEach(t => t.style.display = 'none');
            
            e.target.classList.add('active');
            document.getElementById(e.target.dataset.target).style.display = 'block';
        });
    });

    // Product Form
    document.getElementById('productForm')?.addEventListener('submit', handleProductSubmit);
});

function checkAuth() {
    if (currentUser && currentUser.role === 'admin') {
        showDashboard();
    } else {
        loginScreen.style.display = 'flex';
        dashboard.style.display = 'none';
    }
}

function handleAdminLogin(e) {
    e.preventDefault();
    const user = document.getElementById('adminUser').value;
    const pass = document.getElementById('adminPass').value;
    
    // Mock Admin Check (since we use localStorage, admin info might not exist yet)
    let users = JSON.parse(localStorage.getItem('sb_users')) || [];
    let foundUser = users.find(u => u.email === user && u.password === pass && u.role === 'admin');
    
    // Fallback default admin credentials
    if (user === 'admin' && pass === 'admin') {
        foundUser = { id: 'admin123', name: 'Super Admin', email: 'admin@sellerboy.com', role: 'admin' };
        
        // Ensure admin is in DB
        if (!users.find(u => u.email === foundUser.email)) {
            users.push(foundUser);
            localStorage.setItem('sb_users', JSON.stringify(users));
        }
    }
    
    if (foundUser) {
        currentUser = foundUser;
        localStorage.setItem('sb_user', JSON.stringify(currentUser));
        showToast('Welcome to Admin Portal');
        showDashboard();
    } else {
        document.getElementById('adminError').innerText = 'Access Denied. Invalid Admin Credentials.';
    }
}

function showDashboard() {
    loginScreen.style.display = 'none';
    dashboard.style.display = 'block';
    
    loadData();
}

function loadData() {
    const products = JSON.parse(localStorage.getItem('sb_products')) || [];
    const orders = JSON.parse(localStorage.getItem('sb_orders')) || [];
    const users = JSON.parse(localStorage.getItem('sb_users')) || [];
    
    // Load Stats
    statProducts.innerText = products.length;
    statOrders.innerText = orders.length;
    statUsers.innerText = users.length;
    
    const revenue = orders.reduce((sum, order) => sum + parseFloat(order.total || 0), 0);
    statRevenue.innerText = `$${revenue.toFixed(2)}`;
    
    loadProducts(products);
    loadOrders(orders);
    loadUsers(users);
}

// --- PRODUCT MANAGEMENT ---
function loadProducts(products) {
    if (!productTable) return;
    productTable.innerHTML = '';
    
    products.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${p.id || '-'}</td>
            <td><div style="width: 40px; height: 40px; border-radius: 4px; background: ${p.img}; background-size: cover;"></div></td>
            <td>${p.title}</td>
            <td style="text-transform: capitalize;">${p.category}</td>
            <td>$${p.price.toFixed(2)}</td>
            <td>
                <button class="action-btn btn-edit" onclick="editProduct('${p.id}')">Edit</button>
                <button class="action-btn btn-delete" onclick="deleteProduct('${p.id}')">Delete</button>
            </td>
        `;
        productTable.appendChild(tr);
    });
}

function openProductModal() {
    document.getElementById('productForm').reset();
    document.getElementById('editProductId').value = '';
    document.getElementById('productModalTitle').innerText = 'Add New Gig Offer';
    document.getElementById('productModal').classList.add('active');
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
}

function handleProductSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('editProductId').value;
    const title = document.getElementById('pTitle').value;
    const category = document.getElementById('pCategory').value;
    const desc = document.getElementById('pDesc').value;
    const price = parseFloat(document.getElementById('pPrice').value);
    const img = document.getElementById('pImg').value;
    
    let products = JSON.parse(localStorage.getItem('sb_products')) || [];
    
    if (id) {
        // Update
        const index = products.findIndex(p => p.id === id);
        if (index > -1) {
            products[index] = { ...products[index], title, category, desc, price, img };
        }
    } else {
        // Add new
        const newProduct = {
            id: 'P' + Date.now().toString().slice(-6),
            title, category, desc, price, img
        };
        products.push(newProduct);
    }
    
    localStorage.setItem('sb_products', JSON.stringify(products));
    closeProductModal();
    loadData();
    showToast('Gig Offer saved successfully.');
}

window.editProduct = function(id) {
    const products = JSON.parse(localStorage.getItem('sb_products')) || [];
    const p = products.find(prod => String(prod.id) === String(id));
    if (!p) return;
    
    document.getElementById('editProductId').value = p.id;
    document.getElementById('pTitle').value = p.title;
    document.getElementById('pCategory').value = p.category;
    document.getElementById('pDesc').value = p.desc;
    document.getElementById('pPrice').value = p.price;
    document.getElementById('pImg').value = p.img;
    
    document.getElementById('productModalTitle').innerText = 'Edit Gig Offer';
    document.getElementById('productModal').classList.add('active');
}

window.deleteProduct = function(id) {
    if (confirm('Are you sure you want to delete this Gig Offer?')) {
        let products = JSON.parse(localStorage.getItem('sb_products')) || [];
        products = products.filter(p => String(p.id) !== String(id));
        localStorage.setItem('sb_products', JSON.stringify(products));
        loadData();
        showToast('Gig Offer deleted.');
    }
}

// --- ORDER MANAGEMENT ---
function loadOrders(orders) {
    if (!orderTable) return;
    orderTable.innerHTML = '';
    
    // Sort orders by most recent
    orders.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    orders.forEach(o => {
        const tr = document.createElement('tr');
        const dateString = new Date(o.date).toLocaleDateString();
        tr.innerHTML = `
            <td style="font-family: monospace;">${o.id}</td>
            <td>${dateString}</td>
            <td>${o.userEmail}</td>
            <td class="gradient-text" style="font-weight: 800;">$${parseFloat(o.total).toFixed(2)}</td>
            <td>
                <span style="background: rgba(16, 185, 129, 0.2); color: #10b981; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; text-transform: uppercase;">
                    ${o.status || 'Completed'}
                </span>
            </td>
        `;
        orderTable.appendChild(tr);
    });
}

// --- USER MANAGEMENT ---
function loadUsers(users) {
    if (!userTable) return;
    userTable.innerHTML = '';
    
    users.forEach(u => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-family: monospace; font-size:0.8rem; color: var(--text-secondary);">${u.id}</td>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>
                <span style="background: ${u.role === 'admin' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(255,255,255,0.1)'}; 
                             color: ${u.role === 'admin' ? '#8b5cf6' : '#94a3b8'}; 
                             padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; text-transform: uppercase;">
                    ${u.role}
                </span>
            </td>
        `;
        userTable.appendChild(tr);
    });
}

// --- TOAST ---
let toastTimeout;
function showToast(message) {
    if (!toastEl) return;
    toastEl.innerText = message;
    toastEl.classList.add('show');
    
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toastEl.classList.remove('show');
    }, 3000);
}
