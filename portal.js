/* =========================================
   SELLER BOY - SECURE PORTAL LOGIC
   ========================================= */

// Firebase Status Check
const isFirebaseReady = () => window.sb_firebase && window.sb_firebase.auth && window.sb_firebase.db;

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
    checkPortalAuth();
    
    // Login Form
    document.getElementById('adminLoginForm')?.addEventListener('submit', handlePortalLogin);
    
    // Logout
    document.getElementById('adminLogoutBtn')?.addEventListener('click', () => {
        currentUser = null;
        localStorage.removeItem('sb_user');
        if (isFirebaseReady()) window.sb_firebase.auth.signOut();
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

async function checkPortalAuth() {
    if (currentUser && currentUser.role === 'admin') {
        showPortalDashboard();
    } else if (isFirebaseReady()) {
        // Double check with Firebase Auth
        window.sb_firebase.auth.onAuthStateChanged(async (user) => {
            if (user) {
                const doc = await window.sb_firebase.db.collection('users').doc(user.uid).get();
                if (doc.exists && doc.data().role === 'admin') {
                    currentUser = { id: user.uid, ...doc.data() };
                    localStorage.setItem('sb_user', JSON.stringify(currentUser));
                    showPortalDashboard();
                } else {
                    showLogin();
                }
            } else {
                showLogin();
            }
        });
    } else {
        showLogin();
    }
}

function showLogin() {
    loginScreen.style.display = 'flex';
    dashboard.style.display = 'none';
}

async function handlePortalLogin(e) {
    e.preventDefault();
    const email = document.getElementById('adminUser').value;
    const pass = document.getElementById('adminPass').value;
    
    if (isFirebaseReady()) {
        try {
            const userCredential = await window.sb_firebase.auth.signInWithEmailAndPassword(email, pass);
            const user = userCredential.user;
            const doc = await window.sb_firebase.db.collection('users').doc(user.uid).get();
            
            if (doc.exists && doc.data().role === 'admin') {
                currentUser = { id: user.uid, ...doc.data() };
                localStorage.setItem('sb_user', JSON.stringify(currentUser));
                showToast('Verification Successful.');
                showPortalDashboard();
            } else {
                await window.sb_firebase.auth.signOut();
                throw new Error("Access Denied. Admin privileges required.");
            }
        } catch (error) {
            document.getElementById('adminError').innerText = error.message;
        }
    } else {
        // Mock fallback (Used if Firebase credentials are not yet set in firebase-config.js)
        if ((email === 'admin' && pass === 'admin') || (email === 'boyseller828@gmail.com' && pass === 'admin')) {
            currentUser = { id: 'admin123', name: 'Super Admin', email: 'boyseller828@gmail.com', role: 'admin' };
            localStorage.setItem('sb_user', JSON.stringify(currentUser));
            showToast('Verification Successful (Mock).');
            showPortalDashboard();
        } else {
            document.getElementById('adminError').innerText = 'Access Denied. Invalid Admin Credentials.';
        }
    }
}

function showPortalDashboard() {
    loginScreen.style.display = 'none';
    dashboard.style.display = 'block';
    loadPortalData();
}

async function loadPortalData() {
    let products = [];
    let orders = [];
    let users = [];

    if (isFirebaseReady()) {
        try {
            const pSnap = await window.sb_firebase.db.collection('gigs').get();
            products = pSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            const oSnap = await window.sb_firebase.db.collection('orders').get();
            orders = oSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            const uSnap = await window.sb_firebase.db.collection('users').get();
            users = uSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (e) {
            console.error("Data fetch failed:", e);
        }
    } else {
        products = JSON.parse(localStorage.getItem('sb_products')) || [];
        orders = JSON.parse(localStorage.getItem('sb_orders')) || [];
        users = JSON.parse(localStorage.getItem('sb_users')) || [];
    }
    
    // Load Stats
    statProducts.innerText = products.length;
    statOrders.innerText = orders.length;
    statUsers.innerText = users.length;
    
    const revenue = orders.reduce((sum, order) => sum + parseFloat(order.total || 0), 0);
    statRevenue.innerText = `$${revenue.toFixed(2)}`;
    
    loadProductsTable(products);
    loadOrdersTable(orders);
    loadUsersTable(users);
}

function loadProductsTable(products) {
    if (!productTable) return;
    productTable.innerHTML = '';
    
    products.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${p.id.slice(-6)}</td>
            <td><div style="width: 40px; height: 40px; border-radius: 4px; background: ${p.img}; background-size: cover;"></div></td>
            <td>${p.title}</td>
            <td style="text-transform: capitalize;">${p.category}</td>
            <td>$${(p.price || p.pricing?.basic?.price || 0).toFixed(2)}</td>
            <td>
                <button class="action-btn btn-edit" onclick="editProduct('${p.id}')">Edit</button>
                <button class="action-btn btn-delete" onclick="deleteProduct('${p.id}')">Delete</button>
            </td>
        `;
        productTable.appendChild(tr);
    });
}

async function handleProductSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('editProductId').value;
    const title = document.getElementById('pTitle').value;
    const category = document.getElementById('pCategory').value;
    const desc = document.getElementById('pDesc').value;
    const price = parseFloat(document.getElementById('pPrice').value);
    const img = document.getElementById('pImg').value;
    
    const gigData = { title, category, desc, price, img, updatedAt: new Date().toISOString() };

    if (isFirebaseReady()) {
        try {
            if (id) {
                await window.sb_firebase.db.collection('gigs').doc(id).update(gigData);
            } else {
                await window.sb_firebase.db.collection('gigs').add({ ...gigData, createdAt: new Date().toISOString(), sellerId: 'admin' });
            }
        } catch (e) {
            showToast("Cloud update failed.");
        }
    } else {
        let products = JSON.parse(localStorage.getItem('sb_products')) || [];
        if (id) {
            const index = products.findIndex(p => p.id === id);
            if (index > -1) products[index] = { ...products[index], ...gigData };
        } else {
            products.push({ id: 'P' + Date.now(), ...gigData });
        }
        localStorage.setItem('sb_products', JSON.stringify(products));
    }
    
    closeProductModal();
    loadPortalData();
    showToast('Registry updated.');
}

// Global window functions for table actions
window.deleteProduct = async function(id) {
    if (!confirm('Permanent deletion. Proceed?')) return;
    if (isFirebaseReady()) {
        await window.sb_firebase.db.collection('gigs').doc(id).delete();
    } else {
        let products = JSON.parse(localStorage.getItem('sb_products')) || [];
        products = products.filter(p => p.id !== id);
        localStorage.setItem('sb_products', JSON.stringify(products));
    }
    loadPortalData();
    showToast('Gig removed.');
}

function loadOrdersTable(orders) {
    if (!orderTable) return;
    orderTable.innerHTML = '';
    orders.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
    
    orders.forEach(o => {
        const tr = document.createElement('tr');
        const dateString = new Date(o.createdAt || o.date).toLocaleDateString();
        tr.innerHTML = `
            <td style="font-family: monospace;">#${o.id.slice(-6)}</td>
            <td>${dateString}</td>
            <td>${o.userEmail}</td>
            <td class="gradient-text" style="font-weight: 800;">$${parseFloat(o.total || 0).toFixed(2)}</td>
            <td>
                <span class="badge ${o.status === 'completed' ? 'badge-success' : 'badge-warning'}">
                    ${o.status || 'Pending'}
                </span>
            </td>
        `;
        orderTable.appendChild(tr);
    });
}

function loadUsersTable(users) {
    if (!userTable) return;
    userTable.innerHTML = '';
    users.forEach(u => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-family: monospace; font-size:0.8rem; color: var(--text-secondary);">#${u.id.slice(-6)}</td>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>
                <span class="badge ${u.role === 'admin' ? 'badge-primary' : (u.role === 'seller' ? 'badge-success' : '')}">
                    ${u.role}
                </span>
            </td>
        `;
        userTable.appendChild(tr);
    });
}

function showToast(message) {
    if (!toastEl) return;
    toastEl.innerText = message;
    toastEl.classList.add('show');
    setTimeout(() => toastEl.classList.remove('show'), 3000);
}

// UI Modals
window.openProductModal = function() {
    document.getElementById('productForm').reset();
    document.getElementById('editProductId').value = '';
    document.getElementById('productModal').classList.add('active');
}
window.closeProductModal = function() {
    document.getElementById('productModal').classList.remove('active');
}
