/* =========================================================
   CERVEJARIA DOLOMITAS — CARDÁPIO
   Os produtos vêm da tabela "produtos" do Supabase.
========================================================= */
let products = [];
let activeCategory = "Todos";

const defaultEmoji = { Chopes: "🍺", Drinks: "🍹", Bebidas: "🥤", "Porções": "🍟" };

const money = value => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

async function loadProducts() {
  const empty = document.getElementById("empty-state");
  empty.textContent = "Carregando cardápio...";
  empty.classList.remove("hidden");

  const { data, error } = await sb.from("produtos").select("*").eq("available", true).order("id");
  if (error) {
    console.error(error);
    empty.textContent = "Não foi possível carregar o cardápio. Tente novamente em instantes.";
    return;
  }
  products = data;
  empty.textContent = "Não encontramos produtos com essa busca.";
  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  const empty = document.getElementById("empty-state");
  const search = document.getElementById("search-input").value.trim().toLowerCase();

  const filtered = products.filter(product => {
    const categoryMatch = activeCategory === "Todos" || product.category === activeCategory;
    const searchMatch = `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(search);
    return categoryMatch && searchMatch;
  });

  grid.innerHTML = filtered.map(product => `
    <article class="product-card">
      <div class="product-art">
        <span class="product-tag">${escapeHTML(product.tag || product.category)}</span>
        ${product.image_url
          ? `<img class="product-photo" src="${escapeHTML(product.image_url)}" alt="${escapeHTML(product.name)}" loading="lazy">`
          : `<span class="product-emoji">${escapeHTML(product.emoji || defaultEmoji[product.category] || "🍽️")}</span>`}
      </div>
      <div class="product-info">
        <h3>${escapeHTML(product.name)}</h3>
        <p>${escapeHTML(product.description || "")}</p>
        ${product.details?.length ? `<div class="product-meta">${product.details.map(item => `<span>${escapeHTML(item)}</span>`).join("")}</div>` : ""}
        ${product.price != null ? `<div class="product-bottom"><span class="product-price">${money(Number(product.price))}</span></div>` : ""}
      </div>
    </article>
  `).join("");

  empty.classList.toggle("hidden", filtered.length > 0);
}

document.getElementById("category-list").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  document.querySelectorAll(".category-chip").forEach(chip => chip.classList.toggle("active", chip === button));
  renderProducts();
});

document.getElementById("search-input").addEventListener("input", renderProducts);

let toastTimer;
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

loadProducts();
