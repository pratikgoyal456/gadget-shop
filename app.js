const API_URL = 'http://localhost:5000/api';
let cart = [];
let allProducts = [];
let activeCategory = 'All';
let user = JSON.parse(localStorage.getItem('user')) || null;

// ---------- Auth header state ----------
function renderAuthArea() {
    const area = document.getElementById('auth-area');
    if (user) {
        area.innerHTML = `
            <span class="welcome-text">Hi, ${escapeHtml(user.username)}</span>
            <button class="btn-ghost" onclick="logout()">Log out</button>
        `;
    } else {
        area.innerHTML = `<button class="btn-ghost" onclick="showAuth()">Log in</button>`;
    }
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ---------- Fetch and render products ----------
async function fetchProducts() {
    try {
        const res = await fetch(`${API_URL}/products`);
        allProducts = await res.json();
        renderCategoryNav();
        renderProducts();
    } catch (err) {
        console.error("Failing to connect to API:", err);
        document.getElementById('product-list').innerHTML =
            `<p class="empty-state">Couldn't reach the store right now. Is the server running on port 5000?</p>`;
    }
}

function renderCategoryNav() {
    const categories = ['All', ...new Set(allProducts.map(p => p.category))];
    const nav = document.getElementById('category-nav');
    nav.innerHTML = categories.map(cat => `
        <button class="cat-pill ${cat === activeCategory ? 'active' : ''}" onclick="filterCategory('${cat}')">${cat}</button>
    `).join('');
}

function filterCategory(cat) {
    activeCategory = cat;
    renderCategoryNav();
    renderProducts();
}

function renderProducts() {
    const container = document.getElementById('product-list');
    container.innerHTML = '';

    const categories = activeCategory === 'All'
        ? [...new Set(allProducts.map(p => p.category))]
        : [activeCategory];

    let rendered = 0;
    categories.forEach(cat => {
        const filteredProducts = allProducts.filter(p => p.category === cat);
        if (filteredProducts.length > 0) {
            rendered += filteredProducts.length;
            const section = document.createElement('div');
            section.className = 'category-section';
            section.innerHTML = `
                <h2 class="category-title">${cat}</h2>
                <div class="grid">
                    ${filteredProducts.map(productCard).join('')}
                </div>
            `;
            container.appendChild(section);
        }
    });

    if (rendered === 0) {
        container.innerHTML = `<p class="empty-state">No products found in this category yet.</p>`;
    }
}

function productCard(p) {
    const stockLabel = p.stock > 0 ? `${p.stock} in stock` : 'Out of stock';
    const stockClass = p.stock > 0 ? '' : 'out-of-stock';
    return `
        <div class="product-card">
            <div class="price-tag">$${p.price}</div>
            <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy">
            <h3>${escapeHtml(p.name)}</h3>
            <p class="stock-line ${stockClass}">${stockLabel}${p.rating ? ` · ★ ${p.rating}` : ''}</p>
            <div class="card-actions">
                <button class="btn-ghost" onclick="viewProduct('${p._id}')">Details</button>
                <button class="btn-primary" ${p.stock === 0 ? 'disabled' : ''} onclick="addToCart('${p._id}')">Add to cart</button>
            </div>
        </div>
    `;
}

// ---------- Product Details Modal ----------
async function viewProduct(id) {
    const res = await fetch(`${API_URL}/products/${id}`);
    const p = await res.json();
    const modal = document.getElementById('detail-modal');
    document.getElementById('product-detail').innerHTML = `
        <h2>${escapeHtml(p.name)}</h2>
        <p>${escapeHtml(p.description || '')}</p>
        <p class="detail-price"><strong>$${p.price}</strong></p>
        <div class="card-actions">
            <button class="btn-primary" ${p.stock === 0 ? 'disabled' : ''} onclick="addToCart('${p._id}')">Add to cart</button>
            <button class="btn-ghost" onclick="closeModal('detail-modal')">Close</button>
        </div>
    `;
    modal.classList.remove('hidden');
}

// ---------- Cart mechanics ----------
function addToCart(id) {
    const product = allProducts.find(p => p._id === id);
    if (!product) return;
    const existing = cart.find(item => item.productId === id);
    if (existing) { existing.quantity += 1; }
    else { cart.push({ productId: id, name: product.name, price: product.price, quantity: 1 }); }
    updateCartUI();
}

function changeQuantity(id, delta) {
    const item = cart.find(i => i.productId === id);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) {
        cart = cart.filter(i => i.productId !== id);
    }
    updateCartUI();
}

function updateCartUI() {
    document.getElementById('cart-count').innerText = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartItems = document.getElementById('cart-items');

    if (cart.length === 0) {
        cartItems.innerHTML = `<p class="empty-state">Your cart is empty.</p>`;
    } else {
        cartItems.innerHTML = cart.map(item => `
            <div class="cart-row">
                <div class="cart-row-info">
                    <span class="cart-row-name">${escapeHtml(item.name)}</span>
                    <span class="cart-row-price">$${item.price * item.quantity}</span>
                </div>
                <div class="qty-controls">
                    <button class="qty-btn" onclick="changeQuantity('${item.productId}', -1)">−</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="changeQuantity('${item.productId}', 1)">+</button>
                </div>
            </div>
        `).join('');
    }

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('cart-total').innerText = total;
}

function toggleCart() { document.getElementById('cart-sidebar').classList.toggle('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function showAuth() { switchAuthTab('login'); document.getElementById('auth-modal').classList.remove('hidden'); }

function switchAuthTab(tab) {
    const isLogin = tab === 'login';
    document.getElementById('tab-login').classList.toggle('active', isLogin);
    document.getElementById('tab-register').classList.toggle('active', !isLogin);
    document.getElementById('login-form').classList.toggle('hidden', !isLogin);
    document.getElementById('register-form').classList.toggle('hidden', isLogin);
}

// ---------- Auth ----------
async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-pass').value;
    const errorEl = document.getElementById('login-error');
    errorEl.classList.add('hidden');

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok && data.token) {
            localStorage.setItem('user', JSON.stringify(data));
            user = data;
            renderAuthArea();
            closeModal('auth-modal');
        } else {
            errorEl.innerText = data.error || 'Something went wrong logging in.';
            errorEl.classList.remove('hidden');
        }
    } catch (err) {
        errorEl.innerText = 'Could not reach the server.';
        errorEl.classList.remove('hidden');
    }
}

async function register() {
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-pass').value;
    const errorEl = document.getElementById('register-error');
    errorEl.classList.add('hidden');

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();
        if (res.ok) {
            // Auto-fill and switch to login for a smooth flow
            document.getElementById('login-email').value = email;
            document.getElementById('login-pass').value = '';
            switchAuthTab('login');
        } else {
            errorEl.innerText = data.error || 'Something went wrong creating your account.';
            errorEl.classList.remove('hidden');
        }
    } catch (err) {
        errorEl.innerText = 'Could not reach the server.';
        errorEl.classList.remove('hidden');
    }
}

function logout() {
    localStorage.removeItem('user');
    user = null;
    renderAuthArea();
}

// ---------- Checkout ----------
async function checkout() {
    if (!user) return alert("Please log in to checkout.");
    if (cart.length === 0) return alert("Your cart is empty.");

    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const orderData = { items: cart, totalAmount };

    try {
        const res = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${user.token}`
            },
            body: JSON.stringify(orderData)
        });

        if (res.ok) {
            alert("Success! Order placed.");
            cart = [];
            updateCartUI();
            toggleCart();
        } else {
            const data = await res.json();
            if (res.status === 401) {
                alert("Your session expired. Please log in again.");
                logout();
                showAuth();
            } else {
                alert(data.error || "Something went wrong placing your order.");
            }
        }
    } catch (err) {
        alert("Could not reach the server.");
    }
}

// ---------- Startup ----------
renderAuthArea();
updateCartUI();
fetchProducts();