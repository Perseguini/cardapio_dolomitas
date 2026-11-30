/* =========================================================
   PAINEL DOLOMITAS — CADASTRO LOCAL DE PRODUTOS
   Nesta demonstração, os dados usam localStorage.
========================================================= */
const initialProducts = [
  { id: 1, name: "Pilsen", category: "Chopes", description: "Leve, refrescante e equilibrada. O carro-chefe da casa.", details: ["4% vol", "10 IBU"], price: null, emoji: "🍺", tag: "CLÁSSICO" },
  { id: 2, name: "Session IPA", category: "Chopes", description: "Lupulada e leve, para beber com calma.", details: ["4,4% vol", "31,3 IBU"], price: null, emoji: "🍻", tag: "AROMÁTICA" },
  { id: 3, name: "American IPA", category: "Chopes", description: "Amargor marcante e aroma de lúpulo.", details: ["6,2% vol", "46,8 IBU"], price: null, emoji: "🍺", tag: "INTENSA" },
  { id: 4, name: "Witbier", category: "Chopes", description: "Cerveja de trigo, suave e refrescante.", details: ["4,4% vol", "8,4 IBU"], price: null, emoji: "🍺", tag: "REFRESCANTE" },
  { id: 5, name: "German Pils", category: "Chopes", description: "Seca, limpa e de amargor equilibrado.", details: ["4% vol", "22,3 IBU"], price: null, emoji: "🍻", tag: "EQUILIBRADA" },
  { id: 6, name: "Stout", category: "Chopes", description: "Escura, encorpada e de final torrado.", details: ["6% vol", "34 IBU"], price: null, emoji: "🍺", tag: "ENCORPADA" }
];

function readProducts() {
  try {
    const saved = localStorage.getItem("dolomitas-products");
    return saved ? JSON.parse(saved) : initialProducts;
  } catch {
    return initialProducts;
  }
}
let products = readProducts();

const form = document.getElementById("product-form");
const $ = id => document.getElementById(id);

function saveProducts() {
  localStorage.setItem("dolomitas-products", JSON.stringify(products));
  renderList();
}

function renderList() {
  $("product-total").textContent = `${products.length} ${products.length === 1 ? "item" : "itens"}`;
  $("admin-product-list").innerHTML = products.map(product => `
    <tr>
      <td><strong>${safe(product.name)}</strong></td>
      <td>${safe(product.category)}</td>
      <td>${product.price == null ? "A consultar" : currency(product.price)}</td>
      <td class="${product.available === false ? "status-off" : "status-on"}">${product.available === false ? "Inativo" : "Ativo"}</td>
      <td>
        <button class="table-action" data-edit="${product.id}">Editar</button>
        <button class="table-action" data-toggle="${product.id}">${product.available === false ? "Ativar" : "Desativar"}</button>
        <button class="table-action delete" data-delete="${product.id}">Excluir</button>
      </td>
    </tr>
  `).join("");
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}
function currency(value) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const id = $("product-id").value;
  const product = {
    id: id ? Number(id) : Date.now(),
    name: $("product-name").value.trim(),
    category: $("product-category").value,
    price: $("product-price").value === "" ? null : Number($("product-price").value),
    emoji: $("product-emoji").value.trim() || "🍽️",
    description: $("product-description").value.trim(),
    details: $("product-details").value.split(",").map(value => value.trim()).filter(Boolean),
    tag: $("product-tag").value.trim() || $("product-category").value,
    available: true
  };

  if (id) {
    const old = products.find(item => item.id === Number(id));
    product.available = old?.available !== false;
    products = products.map(item => item.id === Number(id) ? product : item);
  } else {
    products.push(product);
  }
  saveProducts();
  resetForm();
});

$("admin-product-list").addEventListener("click", event => {
  const editId = event.target.dataset.edit;
  const toggleId = event.target.dataset.toggle;
  const deleteId = event.target.dataset.delete;

  if (editId) {
    const item = products.find(product => product.id === Number(editId));
    if (!item) return;
    $("product-id").value = item.id;
    $("product-name").value = item.name;
    $("product-category").value = item.category;
    $("product-price").value = item.price ?? "";
    $("product-emoji").value = item.emoji ?? "";
    $("product-description").value = item.description ?? "";
    $("product-details").value = (item.details ?? []).join(", ");
    $("product-tag").value = item.tag ?? "";
    $("form-title").textContent = "Editar produto";
    $("save-button").textContent = "SALVAR ALTERAÇÕES";
    $("cancel-edit").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (toggleId) {
    products = products.map(item => item.id === Number(toggleId) ? { ...item, available: item.available === false } : item);
    saveProducts();
  }

  if (deleteId && confirm("Tem certeza que deseja excluir este produto?")) {
    products = products.filter(item => item.id !== Number(deleteId));
    saveProducts();
  }
});

$("cancel-edit").addEventListener("click", resetForm);

function resetForm() {
  form.reset();
  $("product-id").value = "";
  $("form-title").textContent = "Adicionar produto";
  $("save-button").textContent = "SALVAR PRODUTO";
  $("cancel-edit").classList.add("hidden");
}

renderList();
