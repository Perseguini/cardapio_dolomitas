/* =========================================================
   PAINEL DOLOMITAS — produtos no Supabase (login obrigatório)
========================================================= */
const $ = id => document.getElementById(id);
const form = $("product-form");
let products = [];

const safe = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
}[char]));
const currency = value => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

/* ---------- Login ---------- */
function showPanel(logged) {
  $("login-box").classList.toggle("hidden", logged);
  $("admin-panel").classList.toggle("hidden", !logged);
  if (logged) loadProducts();
}

$("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const { error } = await sb.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value
  });
  $("login-error").textContent = "E-mail ou senha incorretos.";
  $("login-error").classList.toggle("hidden", !error);
  if (!error) showPanel(true);
});

$("logout-button").addEventListener("click", async () => {
  await sb.auth.signOut();
  showPanel(false);
});

sb.auth.getSession().then(({ data }) => showPanel(!!data.session));


/* ---------- Fotos (Supabase Storage) ---------- */
const BUCKET = "produtos";

// Reduz a foto (máx. 900px, JPEG) para o cardápio carregar rápido no celular.
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Falha ao processar a imagem")), "image/jpeg", 0.82);
    };
    img.onerror = () => reject(new Error("Arquivo de imagem inválido"));
    img.src = URL.createObjectURL(file);
  });
}

async function uploadPhoto(file) {
  const blob = await resizeImage(file);
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function deletePhoto(url) {
  if (!url) return;
  const path = url.split(`/${BUCKET}/`)[1];
  if (path) await sb.storage.from(BUCKET).remove([path]);
}

function showPreview(url) {
  $("photo-preview").src = url || "";
  $("photo-preview").classList.toggle("hidden", !url);
  $("remove-photo-label").classList.toggle("hidden", !url || !$("product-id").value);
}

$("product-photo").addEventListener("change", () => {
  const file = $("product-photo").files[0];
  if (file) showPreview(URL.createObjectURL(file));
});

/* ---------- Produtos ---------- */
async function loadProducts() {
  const { data, error } = await sb.from("produtos").select("*").order("category").order("name");
  if (error) { alert("Erro ao carregar: " + error.message); return; }
  products = data;
  renderList();
}

function renderList() {
  $("product-total").textContent = `${products.length} ${products.length === 1 ? "item" : "itens"}`;
  $("admin-product-list").innerHTML = products.map(product => `
    <tr>
      <td><strong>${safe(product.name)}</strong></td>
      <td>${safe(product.category)}</td>
      <td>${product.price == null ? "—" : currency(product.price)}</td>
      <td class="${product.available ? "status-on" : "status-off"}">${product.available ? "Ativo" : "Inativo"}</td>
      <td>
        <button class="table-action" data-edit="${product.id}">Editar</button>
        <button class="table-action" data-toggle="${product.id}">${product.available ? "Desativar" : "Ativar"}</button>
        <button class="table-action delete" data-delete="${product.id}">Excluir</button>
      </td>
    </tr>
  `).join("");
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const id = $("product-id").value;
  const current = products.find(item => String(item.id) === id);
  const product = {
    name: $("product-name").value.trim(),
    category: $("product-category").value,
    price: $("product-price").value === "" ? null : Number($("product-price").value),
    emoji: $("product-emoji").value || null,
    description: $("product-description").value.trim(),
    details: $("product-details").value.split(",").map(value => value.trim()).filter(Boolean),
    tag: $("product-tag").value.trim() || $("product-category").value
  };

  $("save-button").disabled = true;
  try {
    const file = $("product-photo").files[0];
    if (file) {
      product.image_url = await uploadPhoto(file);
      await deletePhoto(current?.image_url);
    } else if ($("remove-photo").checked) {
      product.image_url = null;
      await deletePhoto(current?.image_url);
    }

    const { error } = id
      ? await sb.from("produtos").update(product).eq("id", id)
      : await sb.from("produtos").insert(product);
    if (error) throw error;
    resetForm();
    loadProducts();
  } catch (error) {
    alert("Erro ao salvar: " + error.message);
  } finally {
    $("save-button").disabled = false;
  }
});

$("admin-product-list").addEventListener("click", async event => {
  const { edit, toggle, delete: del } = event.target.dataset;
  const find = id => products.find(product => String(product.id) === id);
  let error;

  if (edit) {
    const item = find(edit);
    if (!item) return;
    $("product-id").value = item.id;
    $("product-name").value = item.name;
    $("product-category").value = item.category;
    $("product-price").value = item.price ?? "";
    const emojiSelect = $("product-emoji");
    if (item.emoji && ![...emojiSelect.options].some(o => o.value === item.emoji)) emojiSelect.add(new Option(item.emoji, item.emoji));
    emojiSelect.value = item.emoji ?? "";
    $("product-description").value = item.description ?? "";
    $("product-details").value = (item.details ?? []).join(", ");
    $("product-tag").value = item.tag ?? "";
    showPreview(item.image_url);
    $("form-title").textContent = "Editar produto";
    $("save-button").textContent = "SALVAR ALTERAÇÕES";
    $("cancel-edit").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  if (toggle) {
    ({ error } = await sb.from("produtos").update({ available: !find(toggle).available }).eq("id", toggle));
  } else if (del && confirm("Tem certeza que deseja excluir este produto?")) {
    ({ error } = await sb.from("produtos").delete().eq("id", del));
    if (!error) await deletePhoto(find(del)?.image_url);
  } else return;

  if (error) alert("Erro: " + error.message);
  loadProducts();
});

$("cancel-edit").addEventListener("click", resetForm);

function resetForm() {
  form.reset();
  $("product-id").value = "";
  showPreview(null);
  $("form-title").textContent = "Adicionar produto";
  $("save-button").textContent = "SALVAR PRODUTO";
  $("cancel-edit").classList.add("hidden");
}
