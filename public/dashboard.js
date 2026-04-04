/* =========================================
   SELLER BOY - DASHBOARD LOGIC
   ========================================= */

document.addEventListener('DOMContentLoaded', () => {
    // Check access
    if (!currentUser || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
        window.location.href = 'index.html';
        return;
    }

    // Initialize UI
    renderSellerDashboard();
    loadProfileData();

    // Event Listeners
    document.getElementById('createGigForm')?.addEventListener('submit', handleCreateGig);
    document.getElementById('profileForm')?.addEventListener('submit', handleProfileUpdate);
});

// --- RENDER DASHBOARD ---
async function renderSellerDashboard() {
    const gigsGrid = document.getElementById('sellerGigsGrid');
    const ordersTable = document.getElementById('sellerOrdersTable');
    const activeOrdersCount = document.getElementById('activeOrdersCount');
    const totalEarnings = document.getElementById('totalEarnings');

    if (!gigsGrid || !ordersTable) return;

    let sellerGigs = [];
    let sellerOrders = [];

    if (isFirebaseReady()) {
        try {
            // Fetch Gigs
            const gigSnap = await window.sb_firebase.db.collection('gigs')
                .where('sellerId', '==', currentUser.id)
                .get();
            sellerGigs = gigSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            // Fetch Orders
            const orderSnap = await window.sb_firebase.db.collection('orders')
                .where('sellerId', '==', currentUser.id)
                .get();
            sellerOrders = orderSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error("Error fetching dashboard data:", error);
            showToast("Error loading data from cloud.");
        }
    } else {
        // Mock fallback
        sellerGigs = products.filter(p => p.sellerId === currentUser.id);
        const allOrders = JSON.parse(localStorage.getItem('sb_orders')) || [];
        sellerOrders = allOrders.filter(o => o.sellerId === currentUser.id || (!o.sellerId && currentUser.role === 'admin'));
    }

    // Render Gigs
    if (sellerGigs.length === 0) {
        gigsGrid.innerHTML = '<p class="text-secondary py-4">You haven\'t created any gigs yet.</p>';
    } else {
        gigsGrid.innerHTML = sellerGigs.map(gig => `
            <div class="gig-card-manage fade-up">
                <div style="height: 140px; background: ${gig.img || 'var(--accent-primary)'}; border-radius: 8px; margin-bottom: 1rem; background-size: cover; background-position: center;"></div>
                <h4 style="margin-bottom: 0.5rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${gig.title}</h4>
                <div class="flex-between text-sm">
                    <span class="text-secondary">${gig.category.toUpperCase()}</span>
                    <span class="gradient-text font-bold">Starts at $${gig.pricing?.basic?.price || gig.price}</span>
                </div>
                <div class="flex-between mt-4">
                    <button class="btn btn-outline btn-sm" style="flex:1; margin-right: 0.5rem;" onclick="editGig('${gig.id}')">Edit</button>
                    <button class="btn btn-outline btn-sm" style="color: var(--danger); border-color: rgba(239, 68, 68, 0.2);" onclick="deleteGig('${gig.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    // Render Orders
    if (sellerOrders.length === 0) {
        ordersTable.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-secondary">No orders found.</td></tr>';
    } else {
        ordersTable.innerHTML = sellerOrders.map(o => `
            <tr>
                <td>#${o.id.slice(-6)}</td>
                <td>${o.userEmail ? o.userEmail.split('@')[0] : 'Buyer'}</td>
                <td>${o.items ? o.items[0]?.title : (o.gigTitle || 'Service')}</td>
                <td>$${(o.total || 0).toFixed(2)}</td>
                <td><span class="badge ${o.status === 'completed' ? 'badge-success' : 'badge-warning'}">${o.status}</span></td>
                <td><button class="btn btn-primary btn-sm" onclick="viewOrder('${o.id}')">View</button></td>
            </tr>
        `).join('');
    }

    // Update Stats
    if (activeOrdersCount) activeOrdersCount.innerText = sellerOrders.filter(o => o.status !== 'completed' && o.status !== 'delivered').length;
    if (totalEarnings) {
        const earnings = sellerOrders.reduce((sum, o) => sum + (o.total || 0), 0);
        totalEarnings.innerText = `$${earnings.toFixed(2)}`;
    }
}

// --- PROFILE LOGIC ---
function loadProfileData() {
    if (!currentUser) return;
    const bioInput = document.getElementById('sellerBio');
    const skillsInput = document.getElementById('sellerSkills');
    const portfolioInput = document.getElementById('sellerPortfolio');

    if (bioInput) bioInput.value = currentUser.bio || '';
    if (skillsInput) skillsInput.value = (currentUser.skills || []).join(', ');
    if (portfolioInput) portfolioInput.value = currentUser.portfolio_url || '';
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    const bio = document.getElementById('sellerBio').value;
    const skills = document.getElementById('sellerSkills').value.split(',').map(s => s.trim()).filter(s => s);
    const portfolio_url = document.getElementById('sellerPortfolio').value;

    const updatedData = { bio, skills, portfolio_url };

    if (isFirebaseReady()) {
        try {
            await window.sb_firebase.db.collection('users').doc(currentUser.id).update(updatedData);
            showToast("Profile updated in cloud!");
        } catch (error) {
            console.error("Profile update failed:", error);
            showToast("Update failed.");
        }
    }

    // Update local state
    currentUser = { ...currentUser, ...updatedData };
    localStorage.setItem('sb_user', JSON.stringify(currentUser));
    
    closeModal('profileModal');
    showToast("Profile saved successfully.");
}

// --- GIG LOGIC ---
async function handleCreateGig(e) {
    e.preventDefault();
    
    const title = document.getElementById('gigTitle').value;
    const desc = document.getElementById('gigDesc').value;
    const category = document.getElementById('gigCategory').value;
    const tags = document.getElementById('gigTags').value.split(',').map(t => t.trim()).filter(t => t);
    
    const pricing = {
        basic: { price: parseFloat(document.getElementById('priceBasic').value) },
        standard: { price: parseFloat(document.getElementById('priceStandard').value) },
        premium: { price: parseFloat(document.getElementById('pricePremium').value) }
    };
    
    const delivery = parseInt(document.getElementById('gigDelivery').value);
    const revisions = parseInt(document.getElementById('gigRevisions').value);

    const newGig = {
        title,
        desc,
        category,
        tags,
        pricing,
        delivery,
        revisions,
        sellerId: currentUser.id,
        sellerName: currentUser.name,
        img: 'linear-gradient(45deg, var(--accent-primary), var(--accent-secondary))', // Default
        createdAt: new Date().toISOString(),
        rating: 0,
        reviewsCount: 0
    };

    if (isFirebaseReady()) {
        try {
            await window.sb_firebase.db.collection('gigs').add(newGig);
            showToast("Gig published to cloud!");
        } catch (error) {
            console.error("Gig creation failed:", error);
            showToast("Cloud sync failed.");
        }
    } else {
        // Mock fallback
        let allGigs = JSON.parse(localStorage.getItem('sb_products')) || [];
        const mockGig = { id: 'GIG' + Date.now(), ...newGig, price: pricing.basic.price };
        allGigs.unshift(mockGig);
        localStorage.setItem('sb_products', JSON.stringify(allGigs));
        // Also update the in-memory products array if in app.js scope (but here it's separate file)
    }

    closeModal('createGigModal');
    renderSellerDashboard();
    showToast("Gig Published Successfully!");
    e.target.reset();
}

function editGig(id) {
    showToast("Edit feature coming soon!");
}

async function deleteGig(id) {
    if (!confirm("Are you sure you want to delete this gig?")) return;

    if (isFirebaseReady()) {
        try {
            await window.sb_firebase.db.collection('gigs').doc(id).delete();
            showToast("Gig deleted from cloud.");
        } catch (error) {
            showToast("Delete failed.");
        }
    } else {
        let allGigs = JSON.parse(localStorage.getItem('sb_products')) || [];
        allGigs = allGigs.filter(g => g.id !== id);
        localStorage.setItem('sb_products', JSON.stringify(allGigs));
    }
    renderSellerDashboard();
}

function viewOrder(id) {
    showToast(`Viewing Order #${id.slice(-6)}`);
}
