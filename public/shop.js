const CART_KEY = "pocket_shop_cart";

const grid = document.getElementById("product-grid");
const cartCountEl = document.getElementById("cart-count");
const cartTotalEl = document.getElementById("cart-total");
const checkoutBtn = document.getElementById("checkout-btn");
const checkoutMessage = document.getElementById("checkout-message");

let products = [];
let cart = loadCart();

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || {};
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function renderProducts() {
  grid.innerHTML = "";
  for (const product of products) {
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <div class="product-emoji">${product.emoji}</div>
      <div class="product-name">${product.name}</div>
      <div class="product-price">$${product.price.toFixed(2)}</div>
      <button class="add-btn" data-id="${product.id}">Add to cart</button>
    `;
    grid.appendChild(card);
  }
}

function renderCart() {
  const items = Object.values(cart);
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const total = items.reduce((sum, item) => sum + item.qty * item.price, 0);
  cartCountEl.textContent = `${count} item${count === 1 ? "" : "s"}`;
  cartTotalEl.textContent = `$${total.toFixed(2)}`;
}

function addToCart(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;
  if (cart[id]) {
    cart[id].qty += 1;
  } else {
    cart[id] = { id: product.id, name: product.name, price: product.price, qty: 1 };
  }
  saveCart();
  renderCart();
}

grid.addEventListener("click", (event) => {
  const btn = event.target.closest(".add-btn");
  if (!btn) return;
  addToCart(Number(btn.dataset.id));
});

checkoutBtn.addEventListener("click", () => {
  const items = Object.values(cart);
  if (items.length === 0) {
    checkoutMessage.textContent = "Your cart is empty.";
    return;
  }
  checkoutMessage.textContent = "✅ Order placed! (this is a demo, nothing was charged)";
  cart = {};
  saveCart();
  renderCart();
  setTimeout(() => {
    checkoutMessage.textContent = "";
  }, 4000);
});

fetch("products.json")
  .then((res) => res.json())
  .then((data) => {
    products = data;
    renderProducts();
    renderCart();
  })
  .catch(() => {
    grid.innerHTML = '<p class="loading">Could not load products.</p>';
  });
