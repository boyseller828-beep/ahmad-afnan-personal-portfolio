/* =========================================
   SELLER BOY - APP LOGIC & MOCK BACKEND
   ========================================= */

// --- STATE MANAGEMENT ---
let currentUser = JSON.parse(localStorage.getItem('sb_user')) || null;
let cart = JSON.parse(localStorage.getItem('sb_cart')) || [];

// Mock Products - Initializes if empty
const defaultProducts = [
    { id: '1', title: 'Cyberpunk Poster Pack', desc: 'High-res poster designs inspired by neon futurism.', price: 29.99, category: 'design', img: 'linear-gradient(45deg, #ff00cc, #333399)' },
    { id: '2', title: 'E-commerce React Template', desc: 'Clean, fast, and responsive React e-commerce template.', price: 149.00, category: 'web', img: 'linear-gradient(45deg, #0cebeb, #20e3b2, #29ffc6)' },
    { id: '3', title: 'AI Promo Video - 30s', desc: 'Custom AI generated promotional video for your brand.', price: 99.00, category: 'video', img: 'linear-gradient(45deg, #f12711, #f5af19)' },
    { id: '4', title: 'Minimalist Branding Kit', desc: 'Logos, fonts, and brand identity templates.', price: 49.00, category: 'design', img: 'linear-gradient(45deg, #1f4037, #99f2c8)' },
    { id: '5', title: 'SaaS Landing Page', desc: 'High-converting HTML/CSS landing page for SaaS setups.', price: 79.50, category: 'web', img: 'linear-gradient(45deg, #654ea3, #eaafc8)' },
    { id: '6', title: 'AI Avatar Bundle', desc: 'Set of 50 custom AI crafted avatars for social media.', price: 19.99, category: 'video', img: 'linear-gradient(45deg, #fc4a1a, #f7b733)' },
];

if (!localStorage.getItem('sb_products')) {
    localStorage.setItem('sb_products', JSON.stringify(defaultProducts));
}
let products = JSON.parse(localStorage.getItem('sb_products'));

// --- UI ELEMENTS ---
const productGrid = document.getElementById('productGrid');
const cartCount = document.getElementById('cartCount');
const cartItemsContainer = document.getElementById('cartItemsContainer');
const cartSubtotal = document.getElementById('cartSubtotal');
const cartTotal = document.getElementById('cartTotal');
const checkoutAmount = document.getElementById('checkoutAmount');
const authActions = document.getElementById('authActions');
const toastEl = document.getElementById('toast');

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
    updateCartUI();
    renderProducts('all');
    
    // Auth Modal Links
    document.getElementById('loginBtn')?.addEventListener('click', () => openModal('authModal', 'login'));
    document.getElementById('registerBtn')?.addEventListener('click', () => openModal('authModal', 'register'));
    document.getElementById('cartBtn')?.addEventListener('click', () => openModal('cartModal'));
    
    // Forms
    document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
    document.getElementById('registerForm')?.addEventListener('submit', handleRegister);
    document.getElementById('checkoutForm')?.addEventListener('submit', handleCheckout);
    
    // Category Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderProducts(e.target.dataset.filter);
        });
    });
});

// --- RENDER PRODUCTS ---
function renderProducts(category) {
    if (!productGrid) return;
    productGrid.innerHTML = '';
    
    const filtered = category === 'all' ? products : products.filter(p => p.category === category);
    
    filtered.forEach(product => {
        const div = document.createElement('div');
        div.className = 'product-card glass fade-up';
        div.innerHTML = `
            <div class="product-img" style="background: ${product.img}">
                <div class="product-badge">${product.category.toUpperCase()}</div>
            </div>
            <div class="product-content">
                <h3 class="product-title">${product.title}</h3>
                <p class="product-desc">${product.desc}</p>
                <div class="product-footer">
                    <span class="product-price">$${product.price.toFixed(2)}</span>
                    <button class="btn btn-outline btn-sm" onclick="addToCart('${product.id}')">Add</button>
                </div>
            </div>
        `;
        productGrid.appendChild(div);
    });
}

// --- CART LOGIC ---
function addToCart(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    cart.push(product);
    saveCart();
    updateCartUI();
    showToast('Added to Cart!');
}

function removeFromCart(index) {
    cart.splice(index, 1);
    saveCart();
    updateCartUI();
}

function saveCart() {
    localStorage.setItem('sb_cart', JSON.stringify(cart));
}

function updateCartUI() {
    if (cartCount) cartCount.innerText = cart.length;
    
    if (cartItemsContainer) {
        cartItemsContainer.innerHTML = '';
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="text-secondary text-center py-4">Your cart is empty.</p>';
        } else {
            cart.forEach((item, index) => {
                const div = document.createElement('div');
                div.className = 'cart-item';
                div.innerHTML = `
                    <div class="cart-item-info">
                        <h4>${item.title}</h4>
                        <span class="text-sm text-secondary">${item.category}</span>
                    </div>
                    <div style="display:flex; align-items:center; gap: 1rem;">
                        <span class="cart-item-price">$${item.price.toFixed(2)}</span>
                        <button class="cart-remove" onclick="removeFromCart(${index})">&times;</button>
                    </div>
                `;
                cartItemsContainer.appendChild(div);
            });
        }
    }
    
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    if (cartSubtotal) cartSubtotal.innerText = `$${total.toFixed(2)}`;
    if (cartTotal) cartTotal.innerText = `$${total.toFixed(2)}`;
    if (checkoutAmount) checkoutAmount.innerText = `$${total.toFixed(2)}`;
}

// --- MODAL UTILS ---
function openModal(id, subTab = null) {
    document.getElementById(id)?.classList.add('active');
    if (subTab) switchAuthTab(subTab);
}

function closeModal(id) {
    document.getElementById(id)?.classList.remove('active');
}

function openCheckout() {
    if (cart.length === 0) {
        showToast('Cart is empty!');
        return;
    }
    if (!currentUser) {
        closeModal('cartModal');
        openModal('authModal', 'login');
        showToast('Please login to checkout.');
        return;
    }
    
    closeModal('cartModal');
    openModal('checkoutModal');
}

// --- AUTH MODAL TABS ---
function switchAuthTab(tab) {
    document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
    document.getElementById('tabRegister').classList.toggle('active', tab === 'register');
    
    document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
    document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
    
    document.getElementById('loginError').innerText = '';
    document.getElementById('registerError').innerText = '';
}

// --- AUTH LOGIC (MOCK BACKEND) ---
function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    
    let users = JSON.parse(localStorage.getItem('sb_users')) || [];
    
    if (users.find(u => u.email === email)) {
        document.getElementById('registerError').innerText = 'Email already exists.';
        return;
    }
    
    const newUser = { id: Date.now().toString(), name, email, password, role: 'user' };
    if (email === 'admin@sellerboy.com') newUser.role = 'admin'; // Auto admin for demo
    
    users.push(newUser);
    localStorage.setItem('sb_users', JSON.stringify(users));
    
    loginUser(newUser);
    closeModal('authModal');
    showToast('Registration successful!');
    e.target.reset();
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    // Add Demo Admin
    if(email === 'admin' && password === 'admin') {
         const adminUser = { id: 'admin123', name: 'Admin', email: 'admin@sellerboy.com', role: 'admin' };
         loginUser(adminUser);
         closeModal('authModal');
         window.location.href = 'admin.html';
         return;
    }

    let users = JSON.parse(localStorage.getItem('sb_users')) || [];
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        loginUser(user);
        closeModal('authModal');
        showToast('Logged in successfully!');
        e.target.reset();
    } else {
        document.getElementById('loginError').innerText = 'Invalid credentials.';
    }
}

function loginUser(user) {
    currentUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    localStorage.setItem('sb_user', JSON.stringify(currentUser));
    updateAuthUI();
}

function logout() {
    currentUser = null;
    localStorage.removeItem('sb_user');
    updateAuthUI();
    showToast('Logged out.');
}

function updateAuthUI() {
    if (!authActions) return;
    
    if (currentUser) {
        let adminLink = currentUser.role === 'admin' ? `<a href="admin.html" class="btn btn-icon" title="Admin Panel"><svg viewBox="0 0 24 24" width="20" height="20" stroke="var(--accent-primary)" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg></a>` : '';
        
        authActions.innerHTML = `
            ${adminLink}
            <div class="flex-between" style="gap: 1rem;">
                <span class="text-sm">Hi, <b>${currentUser.name.split(' ')[0]}</b></span>
                <button class="btn btn-outline" style="padding: 0.5rem 1rem;" onclick="logout()">Logout</button>
            </div>
        `;
    } else {
        authActions.innerHTML = `
            <button class="btn btn-outline" id="loginBtn" onclick="openModal('authModal', 'login')">Log In</button>
            <button class="btn btn-primary" id="registerBtn" onclick="openModal('authModal', 'register')">Sign Up</button>
        `;
    }
}

// --- CHECKOUT LOGIC ---
function handleCheckout(e) {
    e.preventDefault();
    if (!currentUser) return;
    
    const paymentMethod = document.getElementById('paymentMethod').value;
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    
    const newOrder = {
        id: 'ORD' + Math.floor(Math.random() * 1000000),
        userId: currentUser.id,
        userEmail: currentUser.email,
        items: [...cart],
        total: total,
        paymentMethod,
        date: new Date().toISOString(),
        status: 'completed'
    };
    
    let orders = JSON.parse(localStorage.getItem('sb_orders')) || [];
    orders.push(newOrder);
    localStorage.setItem('sb_orders', JSON.stringify(orders));
    
    cart = [];
    saveCart();
    updateCartUI();
    closeModal('checkoutModal');
    
    showToast(`Payment Successful! Order ${newOrder.id}`);
}

// --- TOAST NOTIFICATIONS ---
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

// Ensure the form shows/hides card details based on method
document.getElementById('paymentMethod')?.addEventListener('change', (e) => {
    const cardDetails = document.getElementById('cardDetails');
    if (e.target.value === 'card') {
        cardDetails.style.display = 'block';
    } else {
        cardDetails.style.display = 'none';
        // Remove required attribute from inputs if hidden to allow form submission
        cardDetails.querySelectorAll('input').forEach(input => input.removeAttribute('required'));
    }
});
