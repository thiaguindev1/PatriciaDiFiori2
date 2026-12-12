import { products } from "./produtos-ceia.js";

const currency = new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL"});
const decimal = new Intl.NumberFormat("pt-BR", {maximumFractionDigits:3});
export const money = cents => currency.format(cents / 100);
export const amountText = (product, amount) => decimal.format(product.unit === "kg" ? amount / 1000 : amount);
export const lineKey = line => JSON.stringify([line.id, line.variant, line.decor]);

export function validLine(line) {
  if (!line || !Object.hasOwn(products, line.id)) return false;
  const product = products[line.id];
  const variants = product.variants || [["", product.price]];
  return Number.isSafeInteger(line.variant) && line.variant >= 0 && line.variant < variants.length &&
    typeof line.decor === "boolean" && (!line.decor || Boolean(product.decoration)) &&
    Number.isSafeInteger(line.amount) && line.amount > 0 && line.amount <= 100000000;
}

export function readAmount(text, product) {
  const value = text.trim();
  const kg = product.unit === "kg";
  if (!(kg ? /^\d+(?:[.,]\d{1,3})?$/ : /^\d+$/).test(value)) return 0;
  const scaled = Math.round(Number(value.replace(",", ".")) * (kg ? 1000 : 1));
  return Number.isSafeInteger(scaled) && scaled <= 100000000 ? scaled : 0;
}

export function unitPrice(line, lines) {
  const p = products[line.id];
  let cents = p.variants ? p.variants[line.variant][1] : p.price;
  if (p.bulk && lines.filter(l => l.id === line.id).reduce((n,l) => n+l.amount,0) >= p.bulk.from) cents=p.bulk.price;
  return cents + (line.decor ? p.decoration : 0);
}

export function lineTotal(line, lines) {
  return Math.round(unitPrice(line, lines) * line.amount / (products[line.id].unit === "kg" ? 1000 : 1));
}
export const total = lines => lines.reduce((sum, line) => sum + lineTotal(line, lines), 0);

export function withSelection(lines, next, previousKey) {
  const result = lines.filter(l => lineKey(l) !== previousKey).map(l => ({...l}));
  const match = result.find(l => lineKey(l) === lineKey(next));
  if (match) match.amount += next.amount;
  else result.push({...next});
  return result;
}

export function restrictions(lines) {
  const sums = new Map();
  for (const line of lines) sums.set(line.id, (sums.get(line.id) || 0) + line.amount);
  const warnings = [];
  for (const [id, amount] of sums) {
    const p = products[id];
    if (p.minUnits && amount < p.minUnits) warnings.push(p.name + " exige pelo menos " + p.minUnits + " unidades no pedido. Você pode combinar recheios.");
    if (p.minWeight && amount < p.minWeight) warnings.push("O pedido mínimo de " + p.name.toLocaleLowerCase("pt-BR") + " é " + amountText(p,p.minWeight) + " kg.");
  }
  return warnings;
}

export function details(line) {
  const p = products[line.id];
  const info = [];
  if (p.variants) info.push(p.variants[line.variant][0]);
  if (line.decor) info.push("com tema e topo");
  if (p.unit === "porção") info.push("500 g por porção");
  if (p.group === "principais") info.push(p.note.replace("Peso da peça · ",""));
  return info.join(" · ");
}

export function measure(line) {
  const p=products[line.id];
  const units={kg:"kg", porção:line.amount===1?"porção":"porções", torta:line.amount===1?"torta":"tortas", un:"un."};
  return amountText(p,line.amount) + " " + units[p.unit];
}

export function message(lines) {
  const result=["Olá, Patrícia Di Fiori! Gostaria de consultar esta encomenda de Natal."];
  for (const [kind,title] of [["salgados","Salgados"],["doces","Doces"]]) {
    const group=lines.filter(l=>products[l.id].menu===kind);
    if (!group.length) continue;
    result.push("",title);
    for (const line of group) {
      const part=details(line);
      result.push("• "+products[line.id].name+(part?" ("+part+")":"")+" — "+measure(line)+" — "+money(lineTotal(line,lines)));
    }
  }
  const estimated=lines.some(l=>products[l.id].unit==="kg");
  result.push("",(estimated?"Total estimado: ":"Total do pedido: ")+money(total(lines)), "Podem confirmar a disponibilidade e combinar a retirada e o sinal de 50%?");
  return result.join("\n");
}
