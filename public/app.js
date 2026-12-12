const state = {
  products: [],
  cart: JSON.parse(localStorage.getItem('cart') || '[]'),
  category: 'All',
  query: '',
  registerMode: false,
};

const elements = {
  productGrid: document.querySelector('#productGrid'),
  loadingState: document.querySelector('#loadingState'),
  emptyState: document.querySelector('#emptyState'),
  categoryFilters: document.querySelector('#categoryFilters'),
  searchInput: document.querySelector('#searchInput'),
  cartDrawer: document.querySelector('#cartDrawer'),
  cartItems: document.querySelector('#cartItems'),
  cartCount: document.querySelector('#cartCount'),
  cartSubtotal: document.querySelector('#cartSubtotal'),
  checkoutButton: document.querySelector('#checkoutButton'),
  authModal: document.querySelector('#authModal'),
  authForm: document.querySelector('#authForm'),
  authTitle: document.querySelector('#authTitle'),
  authSubtitle: document.querySelector('#authSubtitle'),
  authError: document.querySelector('#authError'),
  nameField: document.querySelector('#nameField'),
  productModal: document.querySelector('#productModal'),
  productDetail: document.querySelector('#productDetail'),
  ordersModal: document.querySelector('#ordersModal'),
  ordersList: document.querySelector('#ordersList'),
};

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function imageFallback(name, category) {
  const label = escapeHtml(name).slice(0, 42);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="800" viewBox="0 0 700 800"><rect width="700" height="800" fill="#dce8df"/><circle cx="350" cy="300" r="110" fill="#b8ccb9"/><path d="M265 475h170l40 120H225z" fill="#2f5947"/><text x="350" y="665" text-anchor="middle" fill="#16201b" font-family="Arial" font-size="28">${label}</text><text x="350" y="710" text-anchor="middle" fill="#748078" font-family="Arial" font-size="18">${escapeHtml(category)}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function handleImageError(event) {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || image.dataset.fallbackApplied) return;
  image.dataset.fallbackApplied = 'true';
  image.src = imageFallback(image.alt || 'Nova product', image.dataset.category || 'Collection');
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function setModal(modal, open) {
  modal.classList.toggle('open', open);
  modal.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('no-scroll', open);
}

function closeAllOverlays() {
  [elements.cartDrawer, elements.authModal, elements.productModal, elements.ordersModal]
    .forEach((modal) => setModal(modal, false));
}

function updateAuthUI() {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  document.querySelector('#authButton').classList.toggle('hidden', !!token);
  document.querySelector('#logoutButton').classList.toggle('hidden', !token);
  document.querySelector('#ordersButton').classList.toggle('hidden', !token);
  document.querySelector('#authButton').textContent = user ? `Hi, ${user.name.split(' ')[0]}` : 'Sign in';
}

function renderCategoryFilters() {
  const categories = ['All', ...new Set(state.products.map((product) => product.category))];
  elements.categoryFilters.innerHTML = categories
    .map(
      (category) => `
        <button class="category-chip ${state.category === category ? 'active' : ''}"
          type="button" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>
      `
    )
    .join('');
}

function getVisibleProducts() {
  const query = state.query.toLowerCase();
  return state.products.filter((product) => {
    const categoryMatches = state.category === 'All' || product.category === state.category;
    const searchMatches =
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.description.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query);
    return categoryMatches && searchMatches;
  });
}

function renderProducts() {
  const visibleProducts = getVisibleProducts();
  elements.productGrid.innerHTML = visibleProducts
    .map(
      (product) => `
        <article class="product-card">
          <button class="product-image-button" type="button" data-view="${product._id}" aria-label="View ${escapeHtml(product.name)}">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" data-category="${escapeHtml(product.category)}" loading="lazy" />
            <span class="quick-view">Quick view</span>
          </button>
          <span class="product-category">${escapeHtml(product.category)}</span>
          <div class="product-title-row">
            <h3>${escapeHtml(product.name)}</h3>
            <span class="product-price">${formatCurrency(product.price)}</span>
          </div>
          <p>${escapeHtml(product.description)}</p>
          <button class="add-button" type="button" data-add="${product._id}">
            ${product.stock > 0 ? 'Add to cart' : 'Currently unavailable'}
          </button>
        </article>
      `
    )
    .join('');

  elements.emptyState.classList.toggle('hidden', visibleProducts.length > 0);
}

async function fetchProducts() {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('The collection could not be loaded.');
    state.products = await response.json();
    elements.loadingState.classList.add('hidden');
    renderCategoryFilters();
    renderProducts();
  } catch (error) {
    elements.loadingState.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
  }
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(state.cart));
  renderCart();
}

function addToCart(productId) {
  const product = state.products.find((item) => item._id === productId);
  if (!product || product.stock < 1) {
    showToast('This item is currently unavailable.');
    return;
  }

  const existing = state.cart.find((item) => item.productId === productId);
  if (existing) {
    if (existing.quantity >= product.stock) {
      showToast('Maximum available quantity reached.');
      return;
    }
    existing.quantity += 1;
  } else {
    state.cart.push({
      productId,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1,
    });
  }
  saveCart();
  showToast(`${product.name} added to cart`);
}

function changeQuantity(productId, delta) {
  const item = state.cart.find((entry) => entry.productId === productId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    state.cart = state.cart.filter((entry) => entry.productId !== productId);
  }
  saveCart();
}

function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  elements.cartCount.textContent = count;
  elements.cartSubtotal.textContent = formatCurrency(subtotal);
  elements.checkoutButton.disabled = count === 0;

  if (state.cart.length === 0) {
    elements.cartItems.innerHTML = '<p class="empty-cart">Your cart is waiting for something special.</p>';
    return;
  }

  elements.cartItems.innerHTML = state.cart
    .map(
      (item) => `
        <article class="cart-item">
          <img src="${escapeHtml(item.image)}" alt="" data-category="${escapeHtml(item.name)}" />
          <div>
            <h3>${escapeHtml(item.name)}</h3>
            <div class="quantity-control">
              <button type="button" data-decrease="${item.productId}" aria-label="Decrease quantity">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-increase="${item.productId}" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <strong>${formatCurrency(item.price * item.quantity)}</strong>
        </article>
      `
    )
    .join('');
}

function openProduct(productId) {
  const product = state.products.find((item) => item._id === productId);
  if (!product) return;
  elements.productDetail.innerHTML = `
    <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" data-category="${escapeHtml(product.category)}" />
    <div class="product-modal-copy">
      <button id="closeProduct" class="icon-button modal-close" type="button" aria-label="Close">×</button>
      <p class="eyebrow">${escapeHtml(product.category)}</p>
      <h2>${escapeHtml(product.name)}</h2>
      <p>${escapeHtml(product.description)}</p>
      <strong>${formatCurrency(product.price)}</strong>
      <button class="checkout-button" type="button" data-modal-add="${product._id}">
        Add to cart <span>→</span>
      </button>
    </div>
  `;
  setModal(elements.productModal, true);
}

async function authenticate(event) {
  event.preventDefault();
  elements.authError.textContent = '';
  const payload = {
    email: document.querySelector('#emailInput').value.trim(),
    password: document.querySelector('#passwordInput').value,
  };
  if (state.registerMode) payload.name = document.querySelector('#nameInput').value.trim();

  try {
    const endpoint = state.registerMode ? '/api/auth/register' : '/api/auth/login';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Authentication failed.');

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setModal(elements.authModal, false);
    updateAuthUI();
    showToast(`Welcome to Nova, ${data.user.name.split(' ')[0]}`);
  } catch (error) {
    elements.authError.textContent = error.message;
  }
}

function toggleAuthMode() {
  state.registerMode = !state.registerMode;
  elements.authTitle.textContent = state.registerMode ? 'Create account' : 'Sign in';
  elements.authSubtitle.textContent = state.registerMode
    ? 'Create your account to keep your orders in one place.'
    : 'Sign in to save your orders and check out faster.';
  elements.nameField.classList.toggle('hidden', !state.registerMode);
  document.querySelector('#nameInput').required = state.registerMode;
  document.querySelector('#toggleAuth').textContent = state.registerMode
    ? 'Already have an account? Sign in'
    : 'New to Nova? Create an account';
  elements.authError.textContent = '';
}

async function placeOrder() {
  const token = localStorage.getItem('token');
  if (!token) {
    setModal(elements.cartDrawer, false);
    setModal(elements.authModal, true);
    showToast('Sign in to place your order');
    return;
  }
  if (state.cart.length === 0) return;

  const shippingAddress = document.querySelector('#shippingAddress').value.trim();
  if (!shippingAddress) {
    showToast('Please enter a delivery address');
    return;
  }

  elements.checkoutButton.disabled = true;
  elements.checkoutButton.textContent = 'Processing...';

  try {
    const totalAmount = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        items: state.cart,
        totalAmount,
        shippingAddress,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Order could not be placed.');

    state.cart = [];
    saveCart();
    setModal(elements.cartDrawer, false);
    document.querySelector('#shippingAddress').value = '';
    showToast('Order placed successfully');
  } catch (error) {
    showToast(error.message);
  } finally {
    elements.checkoutButton.disabled = false;
    elements.checkoutButton.innerHTML = 'Place order <span>→</span>';
  }
}

async function openOrders() {
  const token = localStorage.getItem('token');
  if (!token) return;
  elements.ordersList.innerHTML = '<p class="empty-cart">Loading your orders...</p>';
  setModal(elements.ordersModal, true);

  try {
    const response = await fetch('/api/orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const orders = await response.json();
    if (!response.ok) throw new Error(orders.message || 'Orders could not be loaded.');

    elements.ordersList.innerHTML =
      orders.length === 0
        ? '<p class="empty-cart">No orders yet. Your first one is waiting to happen.</p>'
        : orders
            .map(
              (order) => `
                <article class="order-card">
                  <div class="order-card-head">
                    <strong>Order #${escapeHtml(order._id.slice(-6).toUpperCase())}</strong>
                    <span class="order-status">${escapeHtml(order.status)}</span>
                  </div>
                  <p>${formatCurrency(order.totalAmount)} · ${new Date(order.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}</p>
                  <p>${escapeHtml(order.shippingAddress)}</p>
                </article>
              `
            )
            .join('');
  } catch (error) {
    elements.ordersList.innerHTML = `<p class="empty-cart">${escapeHtml(error.message)}</p>`;
  }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateAuthUI();
  showToast('Signed out');
}

elements.categoryFilters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  state.category = button.dataset.category;
  renderCategoryFilters();
  renderProducts();
});

elements.searchInput.addEventListener('input', (event) => {
  state.query = event.target.value.trim();
  renderProducts();
});

elements.productGrid.addEventListener('click', (event) => {
  const addButton = event.target.closest('[data-add]');
  const viewButton = event.target.closest('[data-view]');
  if (addButton) addToCart(addButton.dataset.add);
  if (viewButton) openProduct(viewButton.dataset.view);
});

elements.productGrid.addEventListener('error', handleImageError, true);
elements.productDetail.addEventListener('error', handleImageError, true);
elements.cartItems.addEventListener('error', handleImageError, true);

elements.productDetail.addEventListener('click', (event) => {
  const closeButton = event.target.closest('#closeProduct');
  const addButton = event.target.closest('[data-modal-add]');
  if (closeButton) setModal(elements.productModal, false);
  if (addButton) {
    addToCart(addButton.dataset.modalAdd);
    setModal(elements.productModal, false);
  }
});

elements.cartItems.addEventListener('click', (event) => {
  const decrease = event.target.closest('[data-decrease]');
  const increase = event.target.closest('[data-increase]');
  if (decrease) changeQuantity(decrease.dataset.decrease, -1);
  if (increase) changeQuantity(increase.dataset.increase, 1);
});

document.querySelector('#cartButton').addEventListener('click', () => setModal(elements.cartDrawer, true));
document.querySelector('#closeCart').addEventListener('click', () => setModal(elements.cartDrawer, false));
document.querySelector('#cartBackdrop').addEventListener('click', () => setModal(elements.cartDrawer, false));
document.querySelector('#authButton').addEventListener('click', () => setModal(elements.authModal, true));
document.querySelector('#closeAuth').addEventListener('click', () => setModal(elements.authModal, false));
document.querySelector('#authBackdrop').addEventListener('click', () => setModal(elements.authModal, false));
document.querySelector('#productBackdrop').addEventListener('click', () => setModal(elements.productModal, false));
document.querySelector('#ordersButton').addEventListener('click', openOrders);
document.querySelector('#closeOrders').addEventListener('click', () => setModal(elements.ordersModal, false));
document.querySelector('#ordersBackdrop').addEventListener('click', () => setModal(elements.ordersModal, false));
document.querySelector('#logoutButton').addEventListener('click', logout);
document.querySelector('#toggleAuth').addEventListener('click', toggleAuthMode);
elements.checkoutButton.addEventListener('click', placeOrder);
elements.authForm.addEventListener('submit', authenticate);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeAllOverlays();
});

const lampVisual = document.querySelector('#lampVisual');
const lampCord = document.querySelector('#lampCord');
let lampOn = localStorage.getItem('nova-lamp') === 'on';
let cordStartY = 0;
let cordPull = 0;

function applyLampState() {
  lampVisual.classList.toggle('lamp-on', lampOn);
  lampVisual.classList.toggle('lamp-off', !lampOn);
  lampCord.setAttribute('aria-pressed', String(lampOn));
  lampCord.setAttribute('aria-label', lampOn ? 'Pull lamp chain to turn off' : 'Pull lamp chain to turn on');
  lampVisual.querySelector('.lamp-hint').textContent = lampOn ? 'Light on · pull to switch off' : 'Pull the chain to switch light';
  localStorage.setItem('nova-lamp', lampOn ? 'on' : 'off');
}

function toggleLamp() {
  lampOn = !lampOn;
  applyLampState();
}

lampCord.addEventListener('pointerdown', (event) => {
  cordStartY = event.clientY;
  cordPull = 0;
  lampCord.setPointerCapture(event.pointerId);
});

lampCord.addEventListener('pointermove', (event) => {
  if (!lampCord.hasPointerCapture(event.pointerId)) return;
  cordPull = Math.min(58, Math.max(0, event.clientY - cordStartY));
  lampCord.style.setProperty('--pull', `${cordPull}px`);
});

lampCord.addEventListener('pointerup', (event) => {
  if (lampCord.hasPointerCapture(event.pointerId)) lampCord.releasePointerCapture(event.pointerId);
  if (cordPull >= 34) toggleLamp();
  lampCord.style.setProperty('--pull', '0px');
});

lampCord.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggleLamp();
  }
});

applyLampState();

updateAuthUI();
renderCart();
fetchProducts();
