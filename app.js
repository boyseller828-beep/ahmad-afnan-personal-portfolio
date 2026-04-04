/* =========================================
   SELLER BOY - APP LOGIC & MOCK BACKEND
   ========================================= */

// --- STATE MANAGEMENT ---
let currentUser = JSON.parse(localStorage.getItem('sb_user')) || null;
let cart = JSON.parse(localStorage.getItem('sb_cart')) || [];

// Firebase Status Check
const isFirebaseReady = () => window.sb_firebase && window.sb_firebase.auth && window.sb_firebase.db;

// Mock Products - Initializes if empty
const defaultProducts = [
    { id: '1', title: 'Cyberpunk Poster Pack', desc: 'High-res poster designs inspired by neon futurism.', price: 29.99, category: 'design', img: "url('public/assets/gigs/cyberpunk_poster.png')" },
    { id: '2', title: 'E-commerce React Template', desc: 'Clean, fast, and responsive React e-commerce template.', price: 149.00, category: 'web', img: "url('public/assets/gigs/ecommerce_template.png')" },
    { id: '3', title: 'AI Promo Video - 30s', desc: 'Custom AI generated promotional video for your brand.', price: 99.00, category: 'video', img: "url('public/assets/gigs/ai_promo_video.png')" },
    { id: '4', title: 'Minimalist Branding Kit', desc: 'Logos, fonts, and brand identity templates.', price: 49.00, category: 'design', img: "url('public/assets/gigs/branding_kit.png')" },
    { id: '5', title: 'SaaS Landing Page', desc: 'High-converting HTML/CSS landing page for SaaS setups.', price: 79.50, category: 'web', img: "url('public/assets/gigs/saas_landing.png')" },
    { id: '6', title: 'AI Avatar Bundle', desc: 'Set of 50 custom AI crafted avatars for social media.', price: 19.99, category: 'video', img: "url('public/assets/gigs/ai_avatars.png')" },
];

// Initialize products - always uses default for images if matching by ID
let storedProducts = JSON.parse(localStorage.getItem('sb_products')) || defaultProducts;
let products = storedProducts.map(p => {
    const fresh = defaultProducts.find(d => d.id === p.id);
    return fresh ? { ...p, img: fresh.img } : p;
});
localStorage.setItem('sb_products', JSON.stringify(products));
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
    // 1. Initial UI Setup from LocalStorage (Fast Load)
    updateAuthUI();
    updateCartUI();
    renderProducts('all');
    
    // 2. Firebase Auth Listener (Real Source of Truth)
    if (isFirebaseReady()) {
        window.sb_firebase.auth.onAuthStateChanged(user => {
            if (user) {
                // Fetch additional user data from Firestore
                window.sb_firebase.db.collection('users').doc(user.uid).get()
                    .then(doc => {
                        if (doc.exists) {
                            loginUser({ id: user.uid, ...doc.data() }, false); // false = don't redirect
                        } else {
                            // User exists in Auth but not in Firestore yet (shouldn't happen with proper reg)
                            const basicUser = { id: user.uid, name: user.displayName || 'User', email: user.email, role: 'user' };
                            loginUser(basicUser, false);
                        }
                    });
            } else {
                if (currentUser) logout(false); // Only logout if we thought we were logged in
            }
        });
    }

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

    // Search Box Listener
    document.getElementById('gigSearch')?.addEventListener('input', (e) => {
        const query = e.target.value;
        const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
        renderProducts(activeFilter, query);
    });
});

// --- RENDER PRODUCTS ---
async function renderProducts(category = 'all', searchQuery = '') {
    if (!productGrid) return;
    productGrid.innerHTML = '<div class="loader"></div>';
    
    let displayProducts = [];
    
    if (isFirebaseReady()) {
        try {
            let query = window.sb_firebase.db.collection('gigs');
            if (category !== 'all') {
                query = query.where('category', '==', category);
            }
            const snap = await query.get();
            displayProducts = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (e) {
            console.error("Firestore fetch failed:", e);
            displayProducts = products;
        }
    } else {
        // Mock Filter
        displayProducts = category === 'all' ? products : products.filter(p => p.category === category);
    }
    
    // Apply Search Filter locally if query exists
    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        displayProducts = displayProducts.filter(p => 
            p.title.toLowerCase().includes(q) || 
            p.desc.toLowerCase().includes(q) || 
            (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
        );
    }
    
    productGrid.innerHTML = '';
    
    if (displayProducts.length === 0) {
        productGrid.innerHTML = '<p class="text-secondary text-center py-4 col-span-full">No products found matching your search.</p>';
        return;
    }
    
    displayProducts.forEach(product => {
        const div = document.createElement('div');
        div.className = 'product-card glass fade-up';
        div.innerHTML = `
            <div class="product-img" style="background: ${product.img || 'var(--accent-primary)'}; cursor: pointer;" onclick="window.location.href='gig.html?id=${product.id}'">
                <div class="product-badge">${product.category.toUpperCase()}</div>
            </div>
            <div class="product-content">
                <h3 class="product-title" style="cursor: pointer;" onclick="window.location.href='gig.html?id=${product.id}'">${product.title}</h3>
                <p class="product-desc">${product.desc}</p>
                <div class="product-footer">
                    <span class="product-price">Starts at $${(product.pricing?.basic?.price || product.price).toFixed(2)}</span>
                    <button class="btn btn-outline btn-sm" onclick="window.location.href='gig.html?id=${product.id}'">View</button>
                </div>
            </div>
        `;
        productGrid.appendChild(div);
    });
}

// --- PRODUCT DETAILS ---
function openProductDetails(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    const container = document.getElementById('productDetailsContent');
    if (!container) return;
    
    container.innerHTML = `
        <div style="width: 100%; height: 250px; border-radius: 12px; margin-bottom: 2rem; background: ${product.img}; background-size: cover; background-position: center; position: relative;">
            <div class="product-badge" style="position: absolute; top: 1rem; left: 1rem; background: rgba(0,0,0,0.7); padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; color: white;">${product.category.toUpperCase()}</div>
        </div>
        <h2 style="margin-bottom: 1rem; font-size: 2rem;" class="gradient-text">${product.title}</h2>
        <p class="text-secondary" style="margin-bottom: 2rem; line-height: 1.6; font-size: 1.1rem; text-align: center;">${product.desc}</p>
        <div class="flex-between" style="background: rgba(255,255,255,0.03); padding: 1.5rem; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08);">
            <span style="font-size: 2rem; font-weight: 800; color: var(--text-main);">$${product.price.toFixed(2)}</span>
            <button class="btn btn-primary btn-lg" onclick="addToCart('${product.id}'); closeModal('productDetailsModal');">Add to Cart</button>
        </div>
    `;
    
    openModal('productDetailsModal');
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

// --- AUTH LOGIC ---
async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const errorEl = document.getElementById('registerError');
    
    if (isFirebaseReady()) {
        try {
            const userCredential = await window.sb_firebase.auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Set display name in Auth
            await user.updateProfile({ displayName: name });
            
            // Create user doc in Firestore
            const userData = {
                name,
                email,
                role: email === 'boyseller828@gmail.com' ? 'admin' : 'user',
                createdAt: new Date().toISOString(),
                bio: '',
                skills: [],
                portfolio: []
            };
            
            await window.sb_firebase.db.collection('users').doc(user.uid).set(userData);
            
            loginUser({ id: user.uid, ...userData });
            closeModal('authModal');
            showToast('Account created!');
            e.target.reset();
        } catch (error) {
            errorEl.innerText = error.message;
        }
    } else {
        // Fallback to Mock
        let users = JSON.parse(localStorage.getItem('sb_users')) || [];
        if (users.find(u => u.email === email)) {
            errorEl.innerText = 'Email already exists.';
            return;
        }
        const newUser = { id: Date.now().toString(), name, email, password, role: email === 'boyseller828@gmail.com' ? 'admin' : 'user' };
        users.push(newUser);
        localStorage.setItem('sb_users', JSON.stringify(users));
        loginUser(newUser);
        closeModal('authModal');
        showToast('Demo registration complete!');
        e.target.reset();
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    
    // Add Demo Admin (Always works)
    if(email === 'admin' && password === 'admin') {
         loginUser({ id: 'admin123', name: 'Admin', email: 'boyseller828@gmail.com', role: 'admin' });
         closeModal('authModal');
         window.location.href = 'admin.html';
         return;
    }

    if (isFirebaseReady()) {
        try {
            await window.sb_firebase.auth.signInWithEmailAndPassword(email, password);
            // Auth listener will handle the UI update
            closeModal('authModal');
            showToast('Welcome back!');
            e.target.reset();
        } catch (error) {
            errorEl.innerText = 'Invalid login credentials.';
        }
    } else {
        let users = JSON.parse(localStorage.getItem('sb_users')) || [];
        const user = users.find(u => u.email === email && u.password === password);
        if (user) {
            loginUser(user);
            closeModal('authModal');
            showToast('Demo login successful!');
            e.target.reset();
        } else {
            errorEl.innerText = 'Invalid credentials.';
        }
    }
}

function loginUser(user, redirect = true) {
    currentUser = { 
        id: user.id || user.uid, 
        name: user.name, 
        email: user.email, 
        role: user.role || 'user',
        bio: user.bio || '',
        skills: user.skills || [],
        avatar: user.avatar || ''
    };
    localStorage.setItem('sb_user', JSON.stringify(currentUser));
    updateAuthUI();
    updateMarketplaceUI();
}

async function logout(shouldSignOut = true) {
    if (shouldSignOut && isFirebaseReady()) {
        await window.sb_firebase.auth.signOut();
    }
    currentUser = null;
    localStorage.removeItem('sb_user');
    updateAuthUI();
    updateMarketplaceUI();
    showToast('Logged out.');
}

function updateAuthUI() {
    if (!authActions) return;
    
    if (currentUser) {
        let adminLink = currentUser.role === 'admin' ? `<a href="admin.html" class="btn btn-icon" title="Admin Panel"><svg viewBox="0 0 24 24" width="20" height="20" stroke="var(--accent-primary)" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg></a>` : '';
        
        authActions.innerHTML = `
            ${adminLink}
            <div class="flex-between" style="gap: 1rem;">
                <a href="messages.html" class="btn btn-icon" title="Messages">
                    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                </a>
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
    updateMarketplaceUI();
}

// Marketplace Logic - Handle Roles
function updateMarketplaceUI() {
    const becomeSellerBtn = document.getElementById('becomeSellerBtn');
    const sellerNav = document.getElementById('sellerNav');
    
    if (!currentUser) {
        if (becomeSellerBtn) becomeSellerBtn.style.display = 'none';
        if (sellerNav) sellerNav.style.display = 'none';
        return;
    }

    if (currentUser.role === 'user') {
        if (becomeSellerBtn) {
            becomeSellerBtn.style.display = 'block';
            becomeSellerBtn.onclick = becomeSeller;
        }
        if (sellerNav) sellerNav.style.display = 'none';
    } else if (currentUser.role === 'seller' || currentUser.role === 'admin') {
        if (becomeSellerBtn) becomeSellerBtn.style.display = 'none';
        if (sellerNav) sellerNav.style.display = 'block';
    }
}

async function becomeSeller() {
    if (!currentUser) return;
    
    currentUser.role = 'seller';
    localStorage.setItem('sb_user', JSON.stringify(currentUser));
    
    if (isFirebaseReady()) {
        try {
            await window.sb_firebase.db.collection('users').doc(currentUser.id).update({
                role: 'seller'
            });
        } catch (error) {
            console.error("Firestore update failed:", error);
        }
    } else {
        let users = JSON.parse(localStorage.getItem('sb_users')) || [];
        const index = users.findIndex(u => u.email === currentUser.email);
        if (index !== -1) {
            users[index].role = 'seller';
            localStorage.setItem('sb_users', JSON.stringify(users));
        }
    }
    
    updateAuthUI();
    showToast('Success! You are now a Seller.');
}

// --- PAYMENT UI LOGIC ---
window.switchPaymentTab = function(btn) {
    const targetId = btn.dataset.target;
    
    // Update tabs
    document.querySelectorAll('.payment-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    // Update sections
    document.querySelectorAll('.payment-section').forEach(s => s.style.display = 'none');
    document.getElementById(targetId).style.display = 'block';
    
    // Update hidden input
    document.getElementById('activePaymentMethod').value = btn.innerText;
}

// --- CHECKOUT LOGIC ---
async function handleCheckout(e) {
    e.preventDefault();
    if (!currentUser) return;
    if (cart.length === 0) return;

    const paymentOverlay = document.getElementById('paymentProcessing');
    const progressBar = document.getElementById('paymentProgress');
    const method = document.getElementById('activePaymentMethod').value;
    
    // 1. Show Processing Overlay
    paymentOverlay.style.display = 'flex';
    setTimeout(() => { progressBar.style.width = '100%'; }, 50);

    // 2. Simulate Payment Verification Delay (2s)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 3. Create detailed orders for each seller in the cart
    const orderPromises = cart.map(item => {
        const orderData = {
            userId: currentUser.id,
            userEmail: currentUser.email,
            sellerId: item.sellerId || 'admin',
            gigId: item.id,
            gigTitle: item.title,
            tier: item.tier || 'basic',
            total: item.price,
            status: 'in-progress',
            paymentMethod: method,
            createdAt: new Date().toISOString(),
            expectedDelivery: new Date(Date.now() + 3*24*60*60*1000).toISOString()
        };

        if (isFirebaseReady()) {
            return window.sb_firebase.db.collection('orders').add(orderData);
        } else {
            let orders = JSON.parse(localStorage.getItem('sb_orders')) || [];
            orderData.id = 'ORD' + Math.floor(Math.random() * 1000000);
            orders.push(orderData);
            localStorage.setItem('sb_orders', JSON.stringify(orders));
            return Promise.resolve(orderData);
        }
    });

    try {
        const results = await Promise.all(orderPromises);
        const firstOrder = results[0];
        const lastOrderId = isFirebaseReady() ? firstOrder.id : firstOrder.id;
        
        cart = [];
        saveCart();
        updateCartUI();
        
        // Success State
        paymentOverlay.innerHTML = `
            <div class="badge badge-success" style="padding: 1rem 2rem; font-size: 1.5rem;">Payment Verified</div>
            <h3 class="mt-4">Order Placed!</h3>
            <p class="text-secondary">Redirecting to project tracking...</p>
        `;

        setTimeout(() => {
            closeModal('checkoutModal');
            window.location.href = `order.html?id=${lastOrderId}`;
        }, 1500);

    } catch (error) {
        console.error("Order creation failed:", error);
        paymentOverlay.style.display = 'none';
        showToast("Payment failed. Please try again.");
    }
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
