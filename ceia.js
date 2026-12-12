import {products} from "./produtos-ceia.js";
const whatsapp = "5561984408157";
import {money, amountText, lineKey, validLine, readAmount, unitPrice, lineTotal, total, withSelection, restrictions, details, measure, message} from "./ceia-modelo.js";

const $ = id => document.getElementById(id);
const picker = $("ceia-picker");
const basket = $("ceia-basket");
const form = $("picker-form");
const amount = $("picker-amount");
const variant = $("picker-variant");
const decor = $("picker-decor");
const storageKey = "patricia-di-fiori.natal-2026.ceia.v1" + (document.body.dataset.menuPrefix ? ".comparacao" : "");
const countNodes = document.querySelectorAll("[data-count]");
const dock = document.querySelector(".basket-dock");
let store;
for (const name of ["localStorage","sessionStorage"]) {
  try {
    const candidate = window[name];
    candidate.setItem(storageKey+".check","1");
    candidate.removeItem(storageKey+".check");
    store=candidate;
    break;
  } catch {}
}
let lines = [];
let selectedId = null;
let editing = null;
let returnToBasket = false;
let origin = null;
let basketOrigin = null;

function readBasket() {
  if (!store) return lines;
  try {
    const value=JSON.parse(store.getItem(storageKey) || "[]");
    return Array.isArray(value) ? value.filter(validLine) : [];
  } catch { return lines; }
}

async function changeBasket(operation) {
  const update = () => {
    const updated=operation(readBasket());
    if (!updated.every(validLine)) throw new Error("Confira a quantidade informada.");
    lines=updated;
    try { store?.setItem(storageKey, JSON.stringify(lines)); } catch { store=null; }
    refresh();
  };
  if (navigator.locks?.request) return navigator.locks.request(storageKey,update);
  update();
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function announce(text) { $("ceia-status").textContent=text; }
function priceBasis(p) { return {kg:"kg",un:"unidade",porção:"porção",torta:"torta"}[p.unit]; }
function estimated() { return lines.some(l=>products[l.id].unit==="kg"); }
function productLine() {
  return {id:selectedId, variant:products[selectedId].variants ? Number(variant.value || -1) : 0, decor:decor.checked, amount:readAmount(amount.value,products[selectedId])};
}

function refresh() {
  const count=lines.reduce((sum,l)=>sum+(products[l.id].unit==="kg"?1:l.amount),0);
  countNodes.forEach(node=>{node.textContent=count;node.hidden=!count;});
  dock.hidden=!count;
  document.body.classList.toggle("has-ceia",Boolean(count));
  document.querySelector("[data-dock-total]").textContent=money(total(lines));
  if (basket.open) renderBasket();
}
function openBasket(from) {
  if (from) basketOrigin=from;
  lines=readBasket();
  refresh();
  renderBasket();
  if (!basket.open) basket.showModal();
  basket.scrollTop=0;
}
export async function addSelectionToBasket(selection, originElement) {
  await changeBasket(latest => selection.reduce((items, line) => withSelection(items, line, null), latest));
  announce("Seleção adicionada à sua ceia.");
  openBasket(originElement);
}
function openPicker(id, previous=null) {
  if (!Object.hasOwn(products,id)) return;
  const p=products[id];
  selectedId=id;
  editing=previous ? {...previous} : null;
  returnToBasket=basket.open;
  if (basket.open) basket.close();
  form.reset();
  $("picker-menu").textContent=p.menu==="doces"?"Menu doce":"Menu salgado";
  $("picker-title").textContent=p.name;
  $("picker-photo").src="assets/"+id+".webp";
  $("picker-note").textContent=p.note;
  $("picker-error").textContent="";
  $("variant-field").hidden=!p.variants;
  variant.replaceChildren();
  variant.required=Boolean(p.variants);
  if (p.variants) {
    $("variant-label").textContent=p.choice;
    variant.add(new Option("Escolha uma opção",""));
    const varying=new Set(p.variants.map(v=>v[1])).size>1;
    p.variants.forEach(([name,price],index)=>variant.add(new Option(name+(varying?" · "+money(price):""),String(index))));
    if (previous) variant.value=String(previous.variant);
  }
  $("decor-field").hidden=!p.decoration;
  decor.checked=Boolean(previous?.decor);
  const weight=p.unit==="kg";
  amount.inputMode=weight?"decimal":"numeric";
  $("amount-label").textContent=weight?"Peso desejado (kg)":p.unit==="porção"?"Quantidade de porções":"Quantidade";
  const currentProductAmount = lines.filter(l=>l.id===id).reduce((n,l)=>n+l.amount,0);
  const initial=weight ? (p.minWeight || 1000) : Math.max(1,(p.minUnits || 1)-currentProductAmount);
  amount.value=amountText(p,previous?.amount ?? initial).replace(/\.(?=\d{3}(?:\D|$))/g,"");
  const hint=p.minUnits?"Os recheios podem ser combinados para atingir o mínimo de 20 unidades.":p.bulk?"A partir de 20 unidades, cada chocotone sai por "+money(p.bulk.price)+".":weight?"O valor final depende do peso.":"";
  $("picker-rule").textContent=hint;
  $("picker-save").textContent=previous?"Salvar alteração":"Adicionar à minha ceia";
  preview();
  picker.showModal();
  picker.scrollTop=0;
  picker.querySelector("[data-close-picker]").focus({preventScroll:true});
}
function preview() {
  const p=products[selectedId];
  const draft=productLine();
  const valid=validLine(draft);
  const previousKey=editing ? lineKey(editing) : null;
  const next=valid ? withSelection(lines,draft,previousKey) : lines;
  let price=p.price;
  if (p.variants) price=p.variants[draft.variant]?.[1] ?? Math.min(...p.variants.map(v=>v[1]));
  if (valid) price=unitPrice(draft,next);
  const varies=p.variants && new Set(p.variants.map(v=>v[1])).size>1;
  $("picker-price").textContent=(varies && draft.variant<0?"A partir de ":"")+money(price)+" / "+priceBasis(p);
  $("picker-sub-label").textContent=p.unit==="kg"?"Subtotal estimado":"Subtotal";
  $("picker-subtotal").textContent=valid ? money(lineTotal(draft,next)) : "—";
}
form.addEventListener("input",()=>{amount.setCustomValidity("");$("picker-error").textContent="";preview();});
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const draft=productLine();
  if (!validLine(draft)) {
    amount.setCustomValidity(products[selectedId].unit==="kg"?"Informe um peso positivo, como 1,5.":"Informe uma quantidade inteira maior que zero.");
    amount.reportValidity();
    return;
  }
  const save=$("picker-save");
  save.disabled=true;
  try {
    await changeBasket(latest=>{
      if (editing && !latest.some(l=>lineKey(l)===lineKey(editing) && l.amount===editing.amount)) throw new Error("Este item mudou em outra aba. Feche as opções e revise sua ceia.");
      return withSelection(latest,draft,editing ? lineKey(editing) : null);
    });
    picker.close();
    announce(editing?"Item atualizado.":"Item adicionado à sua ceia.");
    openBasket(returnToBasket ? null : origin);
  } catch(error) { $("picker-error").textContent=error.message; }
  finally {save.disabled=false;}
});

function cancelPicker() {
  picker.close();
  if (returnToBasket) openBasket();
  else origin?.focus({preventScroll:true});
}
picker.addEventListener("cancel",e=>{e.preventDefault();cancelPicker();});
basket.addEventListener("close",()=>{if (!picker.open) basketOrigin?.focus({preventScroll:true});});
function suggestion() {
  if (!lines.some(l=>products[l.id].group==="principais")) return "";
  const addSide=!lines.some(l=>products[l.id].group==="acompanhamentos");
  const id=addSide?"arroz-natalino":"pudim";
  if (!addSide && lines.some(l=>products[l.id].menu==="doces")) return "";
  const p=products[id], price=p.variants?Math.min(...p.variants.map(v=>v[1])):p.price;
  const offer = addSide ? "500 g · " + money(price) : "A partir de " + money(price);
  return `<aside class="ceia-pair" aria-labelledby="pair-title">
    <h3 id="pair-title">Recomendado para sua ceia</h3>
    <p class="pair-note">Sugestão opcional · fora do total</p>
    <div class="pair-offer">
      <img alt="" src="assets/${id}.webp">
      <div><strong>${escapeHTML(p.name)}</strong><span>${offer}</span></div>
      <button type="button" data-pick="${id}" aria-label="Adicionar ${escapeHTML(p.name)}">Adicionar</button>
    </div>
  </aside>`;
}
function renderBasket() {
  const body=$("basket-body");
  if (!lines.length) {
    body.innerHTML='<div class="empty-basket"><p>Sua ceia está vazia.</p><span>Escolha um menu para começar.</span><div><a href="salgados.html">Ver salgados</a><a href="doces.html">Ver doces</a></div></div>';
    const prefix = document.body.dataset.menuPrefix;
    if (prefix) {
      for (const link of body.querySelectorAll(".empty-basket a")) {
        link.setAttribute("href", prefix + link.getAttribute("href"));
      }
    }
    return;
  }
  const issues=restrictions(lines);
  const entries=lines.map((l,index)=>{
    const p=products[l.id], extra=details(l);
    return '<li class="basket-row"><img alt="" src="assets/'+l.id+'.webp"><div><h3>'+escapeHTML(p.name)+'</h3>'+(extra?'<p>'+escapeHTML(extra)+'</p>':'')+'<p>'+measure(l)+' · '+money(unitPrice(l,lines))+' / '+priceBasis(p)+'</p><div class="item-actions"><button type="button" data-edit="'+index+'">Editar</button><button type="button" data-remove="'+index+'">Remover</button></div></div><strong>'+money(lineTotal(l,lines))+'</strong></li>';
  }).join("");
  const deadlines=[["salgados","Salgados até 18/12"],["doces","Doces até 22/12"]].filter(([k])=>lines.some(l=>products[l.id].menu===k)).map(([,d])=>d).join(" · ");
  const order=message(lines);
  const wa="https://wa.me/"+whatsapp+"?text="+encodeURIComponent(order);
  const links=issues.length ? '<p class="basket-warning" role="status">'+issues.map(escapeHTML).join('<br>')+'</p>' : '<a class="solid-button order-wa" target="_blank" rel="noopener noreferrer" id="send-order" href="'+escapeHTML(wa)+'">'+'Enviar encomenda pelo WhatsApp</a>'+
      '<button type="button" class="text-action" data-copy>Copiar pedido</button><p id="copy-status" role="status"></p>';
  body.innerHTML='<h3 id="basket-items-title" class="basket-section-title">Itens no carrinho</h3><ul class="basket-items" aria-labelledby="basket-items-title">'+entries+'</ul><div class="basket-totals"><span>'+(estimated()?"Total estimado":"Total da ceia")+'</span><strong>'+money(total(lines))+'</strong></div><p class="small-note">'+deadlines+'. A confeitaria confirma a disponibilidade e combina a retirada. O pedido é confirmado com sinal de 50%.</p>'+suggestion()+'<div class="basket-checkout">'+links+'<button type="button" class="text-action" data-close-basket>Continuar escolhendo</button></div>'+(!store?'<p class="basket-warning">O navegador não permite salvar a ceia. Copie o pedido antes de sair desta página.</p>':'');
  const review = $("revisao-natal");
  if (review) body.querySelector(".basket-checkout").before(review.content.cloneNode(true));

}
document.addEventListener("click",async e=>{
  const b=e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-open-basket")) return openBasket(b);
  if (b.hasAttribute("data-close-basket")) return basket.close();
  if (b.hasAttribute("data-close-picker")) return cancelPicker();
  if (b.hasAttribute("data-pick")) {if (!basket.open) origin=b;return openPicker(b.dataset.pick);}
  if (b.hasAttribute("data-edit")) {
    const line=lines[Number(b.dataset.edit)];
    if (line) openPicker(line.id,line);
    return;
  }
  if (b.hasAttribute("data-remove")) {
    const line=lines[Number(b.dataset.remove)];
    if (line) {
      await changeBasket(latest=>latest.filter(l=>lineKey(l)!==lineKey(line)));
      announce("Item removido.");
      (basket.querySelector("[data-edit]")||basket.querySelector("[data-close-basket]")).focus({preventScroll:true});
    }
    return;
  }
  if (b.dataset.step) {
    const p=products[selectedId], weight=p.unit==="kg";
    const next=Math.max(1,readAmount(amount.value,p)+Number(b.dataset.step)*(weight?250:1));
    amount.value=String(weight?next/1000:next).replace(".",",");
    amount.dispatchEvent(new Event("input",{bubbles:true}));
    return;
  }
  if (b.hasAttribute("data-copy")) {
    try { await navigator.clipboard.writeText(message(lines)); $("copy-status").textContent="Pedido copiado."; }
    catch {
      const target=document.createElement("textarea");
      target.readOnly=true;target.value=message(lines);target.setAttribute("aria-label","Texto do pedido para copiar");
      $("copy-status").replaceChildren(target);target.focus();target.select();
    }
  }
});
window.addEventListener("pageshow",()=>{lines=readBasket();refresh();});
window.addEventListener("storage",e=>{if (e.key===storageKey || !e.key) {lines=readBasket();refresh();if(picker.open) preview();}});
lines=readBasket();
refresh();

for (const button of document.querySelectorAll("[data-ceia-ready]")) button.disabled=false;
