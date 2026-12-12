import {products} from "./produtos-ceia.js";
import {details, measure, money, total} from "./ceia-modelo.js";
import {addSelectionToBasket} from "./ceia.js";

const form = document.getElementById("planejador");
const submit = form.querySelector('[type="submit"]');
const dessertIds = ["guirlanda", "banoffee", "rabanada", "rabanada-assada",
  "cheesecake-morango", "cheesecake-frutas-vermelhas", "torta-alema"];
const fields = Array.from(form.querySelectorAll(".escolha"), card => {
  const select = card.querySelector("select");
  const photo = card.querySelector("img");
  const note = card.querySelector(".medida");
  const group = card.dataset.grupo;
  const ids = group === "sobremesas" ? dessertIds :
    Object.keys(products).filter(id => products[id].group === group);
  for (const id of ids) {
    const p = products[id];
    select.add(new Option(p.name + " · " + money(p.price) + (p.unit === "kg" ? "/kg" : ""), id));
  }
  return {select, photo, note, cover: photo.getAttribute("src"), hint: note.textContent};
});

function renderSelection() {
  const lines = [];
  for (const {select, photo, note, cover, hint} of fields) {
    const id = select.value;
    if (!id) {
      photo.setAttribute("src", cover);
      note.textContent = hint;
      continue;
    }
    const p = products[id];
    const line = {id, variant: 0, decor: false, amount: p.unit === "kg" ? p.minWeight || 1000 : 1};
    lines.push(line);
    photo.src = "assets/" + id + ".webp";
    const portion = details(line);
    note.textContent = [measure(line), portion, money(total([line]))].filter(Boolean).join(" · ");
  }
  const hasWeight = lines.some(line => products[line.id].unit === "kg");
  document.getElementById("tipo-selecao").textContent = hasWeight ? "Subtotal estimado da seleção" : "Subtotal da seleção";
  document.getElementById("preco-selecao").textContent = money(total(lines));
  submit.disabled = !lines.length;
  return lines;
}
form.addEventListener("change", renderSelection);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const lines = renderSelection();
  if (!lines.length) return;
  submit.disabled = true;
  const error = document.getElementById("erro-selecao");
  error.textContent = "";
  try {
    await addSelectionToBasket(lines, form.querySelector("select"));
    form.reset();
  } catch {
    error.textContent = "A seleção não pôde ser adicionada. Confira as quantidades e tente novamente.";
  } finally {
    renderSelection();
  }
});
form.hidden = false;
renderSelection();
