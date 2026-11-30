/* =========================================================
   CERVEJARIA DOLOMITAS — LÓGICA DO CARDÁPIO
   Produtos, filtros, carrinho e identificação da mesa.
   Para editar os produtos, altere a lista abaixo ou use
   futuramente o painel administrativo conectado ao banco.
========================================================= */

// Produtos confirmados no site oficial da cervejaria.
// Valores não informados: o cliente deve consultar o garçom.
const defaultProducts = [
  { id: 1, name: "Pilsen", category: "Chopes", description: "Leve, refrescante e equilibrada. O carro-chefe da casa.", details: ["4% vol", "10 IBU"], price: null, emoji: "🍺", tag: "CLÁSSICO" },
  { id: 2, name: "Session IPA", category: "Chopes", description: "Lupulada e leve, para beber com calma.", details: ["4,4% vol", "31,3 IBU"], price: null, emoji: "🍻", tag: "AROMÁTICA" },
  { id: 3, name: "American IPA", category: "Chopes", description: "Amargor marcante e aroma de lúpulo.", details: ["6,2% vol", "46,8 IBU"], price: null, emoji: "🍺", tag: "INTENSA" },
  { id: 4, name: "Witbier", category: "Chopes", description: "Cerveja de trigo, suave e refrescante.", details: ["4,4% vol", "8,4 IBU"], price: null, emoji: "🍺", tag: "REFRESCANTE" },
  { id: 5, name: "German Pils", category: "Chopes", description: "Seca, limpa e de amargor equilibrado.", details: ["4% vol", "22,3 IBU"], price: null, emoji: "🍻", tag: "EQUILIBRADA" },
  { id: 6, name: "Stout", category: "Chopes", description: "Escura, encorpada e de final torrado.", details: ["6% vol", "34 IBU"], price: null, emoji: "🍺", tag: "ENCORPADA" }
];

// A lista salva no navegador substitui a lista padrão.
// O painel de demonstração pode ser conectado aqui depois.
function loadProducts() {
  try {
    const saved = localStorage.getItem("dolomitas-products");
    return saved ? JSON.parse(saved) : defaultProducts;
  } catch (error) {
    console.warn("Não foi possível carregar os produtos salvos.", error);
    return defaultProducts;
  }
}

let products = loadProducts();
let activeCategory = "Todos";
let cart = [];


// Formatação monetária brasileira.
const money = value => new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL"
}).format(value);

// Renderiza os cartões de produtos.
function renderProducts() {
  const grid = document.getElementById("product-grid");
  const empty = document.getElementById("empty-state");
  const search = document.getElementById("search-input").value.trim().toLowerCase();

  const filtered = products.filter(product => {
    const categoryMatch = activeCategory === "Todos" || product.category === activeCategory;
    const searchMatch = `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(search);
    return categoryMatch && searchMatch && product.available !== false;
  });

  grid.innerHTML = filtered.map(product => `
    <article class="product-card">
      <div class="product-art">
        <span class="product-tag">${escapeHTML(product.tag || product.category)}</span>
        <span class="product-emoji">${escapeHTML(product.emoji || "🍽️")}</span>
      </div>
      <div class="product-info">
        <h3>${escapeHTML(product.name)}</h3>
        <p>${escapeHTML(product.description || "Consulte nosso garçom para mais informações.")}</p>
        ${product.details?.length ? `<div class="product-meta">${product.details.map(item => `<span>${escapeHTML(item)}</span>`).join("")}</div>` : ""}
        <div class="product-bottom">
          <span class="product-price">${product.price == null ? "Consulte o garçom" : money(Number(product.price))}</span>
          <button class="add-button" data-add="${product.id}" aria-label="Adicionar ${escapeHTML(product.name)}">+</button>
        </div>
      </div>
    </article>
  `).join("");

  empty.classList.toggle("hidden", filtered.length > 0);
}

// Evita inserir texto cadastrado no painel como HTML executável.
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

// Filtros de categoria.
document.getElementById("category-list").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  document.querySelectorAll(".category-chip").forEach(chip => chip.classList.toggle("active", chip === button));
  renderProducts();
});

document.getElementById("search-input").addEventListener("input", renderProducts);

// Carrinho: produtos sem preço podem ser selecionados, mas não entram no total.
document.getElementById("product-grid").addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const product = products.find(item => String(item.id) === button.dataset.add);
  if (!product) return;

  const existing = cart.find(item => item.id === product.id);
  if (existing) existing.quantity += 1;
  else cart.push({ ...product, quantity: 1 });

  renderCart();
  showToast(`${product.name} adicionado ao seu pedido.`);
});

function renderCart() {
  const list = document.getElementById("cart-items");
  const empty = document.getElementById("cart-empty");
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + (Number(item.price) || 0) * item.quantity, 0);

  document.getElementById("cart-count").textContent = count;
  document.getElementById("cart-total").textContent = money(total);
  empty.classList.toggle("hidden", cart.length > 0);

  list.innerHTML = cart.map(item => `
    <div class="cart-row">
      <div><strong>${escapeHTML(item.name)}</strong><small>${item.price == null ? "Preço a confirmar com o garçom" : money(item.price)}</small></div>
      <div class="quantity-control">
        <button data-change="${item.id}" data-delta="-1" aria-label="Diminuir">−</button>
        <span>${item.quantity}</span>
        <button data-change="${item.id}" data-delta="1" aria-label="Aumentar">+</button>
      </div>
    </div>
  `).join("");
}

document.getElementById("cart-items").addEventListener("click", event => {
  const button = event.target.closest("[data-change]");
  if (!button) return;
  const item = cart.find(product => String(product.id) === button.dataset.change);
  if (!item) return;
  item.quantity += Number(button.dataset.delta);
  if (item.quantity <= 0) cart = cart.filter(product => product.id !== item.id);
  renderCart();
});

// Abrir e fechar o carrinho.
const modal = document.getElementById("cart-modal");
document.getElementById("cart-open").addEventListener("click", () => modal.classList.remove("hidden"));
document.getElementById("cart-close").addEventListener("click", () => modal.classList.add("hidden"));
modal.addEventListener("click", event => {
  if (event.target === modal) modal.classList.add("hidden");
});

// Nesta primeira versão o botão apresenta um resumo para o garçom.
// Ainda não há envio para servidor, WhatsApp ou impressora.
document.getElementById("present-order").addEventListener("click", () => {
  if (!cart.length) {
    showToast("Adicione algum item antes de continuar.");
    return;
  }

  const lines = cart.map(item => `${item.quantity}x ${item.name}`).join("\n");
  const observation = document.getElementById("cart-observation").value.trim();
  const table = tableNumber ? `Mesa: ${tableNumber}` : "Mesa: não identificada";
  const total = cart.reduce((sum, item) => sum + (Number(item.price) || 0) * item.quantity, 0);
  const summary = `PEDIDO — CERVEJARIA DOLOMITAS\n${table}\n\n${lines}\n\nTotal parcial: ${money(total)}\n${observation ? `Observações: ${observation}` : ""}`;

  // Abre uma janela imprimível com o resumo para o cliente mostrar ao garçom.
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    showToast("Permita abrir uma nova janela para mostrar o pedido.");
    return;
  }
  printWindow.document.write(`
    <!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Pedido Dolomitas</title>
    <style>body{font:16px Arial;padding:28px;color:#222}h1{font-size:22px}pre{white-space:pre-wrap;font:16px Arial;line-height:1.7}.muted{color:#666;font-size:12px}</style>
    </head><body><h1>CERVEJARIA DOLOMITAS</h1><p>Resumo para apresentar ao garçom</p><pre>${escapeHTML(summary)}</pre><p class="muted">Este resumo não foi enviado à cozinha. Apresente-o à equipe.</p></body></html>
  `);
  printWindow.document.close();
  printWindow.focus();
});

document.getElementById("waiter-button").addEventListener("click", () => {
  showToast("Chame um membro da nossa equipe. Em breve, o chamado será enviado pelo sistema.");
});

let toastTimer;
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

window.addEventListener("storage", event => {
  if (event.key === "dolomitas-products") {
    products = loadProducts();
    renderProducts();
  }
});

renderProducts();
renderCart();
