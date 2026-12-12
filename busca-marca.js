const form = document.querySelector('.busca-menu');
const input = form.querySelector('input');
const clear = form.querySelector('button');
const status = form.querySelector('[role="status"]');
const jumpMenu = document.querySelector('.jump-menu');
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
const groups = Array.from(document.querySelectorAll('.collection'), section => {
  const group = section.querySelector('h2').textContent;
  const dishes = Array.from(section.querySelectorAll('.dish'), dish => {
    const info = dish.querySelector('.dish-info');
    const details = Array.from(info.children).filter(node => node.tagName !== 'BUTTON');
    return {dish, text: normalize([group, ...details.map(node => node.textContent)].join(' '))};
  });
  return {section, dishes};
});

function filterMenu() {
  const words = normalize(input.value.trim()).split(/\s+/).filter(Boolean);
  let total = 0;
  for (const {section, dishes} of groups) {
    let visible = 0;
    for (const {dish, text} of dishes) {
      dish.hidden = !words.every(word => text.includes(word));
      if (!dish.hidden) visible++;
    }
    section.hidden = visible === 0;
    total += visible;
  }
  clear.hidden = !input.value;
  jumpMenu.hidden = words.length > 0;
  if (!words.length) status.textContent = '';
  else if (!total) status.textContent = 'Nenhum item encontrado. Tente outro nome ou recheio.';
  else status.textContent = total === 1 ? '1 item encontrado' : total + ' itens encontrados';
}
form.hidden = false;
form.addEventListener('submit', event => event.preventDefault());
input.addEventListener('input', filterMenu);
form.addEventListener('reset', event => {
  event.preventDefault();
  input.value = '';
  filterMenu();
  input.focus();
});
window.addEventListener('pageshow', filterMenu);
