'use strict';

const app = document.querySelector('#app');
const routes = ['inicio', 'agendar', 'pagamento', 'confirmacao', 'pedidos', 'profissional', 'admin'];
const cities = ['Bombinhas', 'Porto Belo', 'Itapema', 'Balneário Camboriú'];
const slots = ['08:00', '10:00', '14:00'];
const services = [
  ['Residencial', 'Cuidado para sua casa', 'house', 200],
  ['Pós-obra', 'Depois da reforma', 'sparkles', 350],
  ['Temporada', 'Para receber hóspedes', 'umbrella', 220],
  ['Escritório', 'Para seu local de trabalho', 'case', 230],
  ['Pesada', 'Atenção aos pontos difíceis', 'sparkles', 280]
];
const team = [
  ['Mariana Silva', 'MS', cities[0]],
  ['Juliana Costa', 'JC', cities[0]],
  ['Carlos Eduardo', 'CE', cities[1]]
];
const labels = { waiting: 'Aguardando profissional', accepted: 'Profissional confirmou', done: 'Concluído', cancelled: 'Cancelado' };
const key = 'prime-clean-demo-v1';
const defaults = { next: 1, orders: [], commission: 20, travel: 40, rates: services.map(service => service[3]), cities: cities.map(() => true), people: team.map(() => true) };
let db = structuredClone(defaults);
try {
  const stored = localStorage.getItem(key);
  if (stored) db = { ...db, ...JSON.parse(stored) };
} catch {}
const today = new Date();
today.setHours(0, 0, 0, 0);
let draft = newDraft();
let month = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedOrder;
let person = 0;
let noticeTimer;

const icons = {
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  house: '<path d="m3 11 9-8 9 8M6 9v12h5v-6h2v6h5V9"/>',
  sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Zm6.5 0v4m-2-2h4M5 17v4m-2-2h4"/>',
  umbrella: '<path d="M2 12a10 10 0 0 1 20 0H2Zm10-10v2m0 8v7a2 2 0 1 0 4 0"/>',
  case: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 13h18m-11 0v2h4v-2"/>',
  check: '<path d="m4 12 5 5 11-11"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'
};
function icon(name, cls = '') {
  return '<svg class="icon ' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
function dateText(value) {
  if (!value) return 'Selecione a data';
  return new Date(value + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
}
function newDraft() {
  return { city: db.cities.indexOf(true), service: 0, date: '', slot: '', rooms: 3, name: '', address: '', method: 'Pix' };
}
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
function costs({ service, rooms }) {
  const base = db.rates[service] + 40 * (rooms - 1);
  return { base, travel: db.travel, total: base + db.travel, commission: db.commission };
}
function save() {
  try { localStorage.setItem(key, JSON.stringify(db)); } catch {}
}
function go(route) {
  if (location.hash === '#' + route) paint();
  else location.hash = route;
}
function notify(message) {
  const notice = document.querySelector('#notice');
  notice.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3200);
}
function pick(action, value, label, selected, disabled = false) {
  return '<button type="button" class="pick" data-action="' + action + '" data-value="' + value + '" aria-pressed="' + selected + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
}
function heading(title, details, back) {
  return '<header class="page-head">' + (back ? '<a class="text-btn" href="#' + back + '">← Voltar</a>' : '') + '<h1>' + title + '</h1><p class="muted">' + details + '</p></header>';
}
function home() {
  return '<section class="hero"><div class="hero-content"><p class="eyebrow">' + icon('pin') + ' Litoral de Santa Catarina</p><h1>Limpeza premium<br> para sua <em>casa<br> litorânea.</em></h1><p>Escolha o serviço, consulte o valor e reserve o melhor horário para o seu imóvel.</p><a class="btn primary" href="#agendar">Agendar limpeza ' + icon('arrow') + '</a></div></section>' +
    '<section class="section"><div class="section-title"><h2>Serviços de limpeza</h2></div><div class="grid services">' +
    services.slice(0, 4).map(([name, description, symbol], index) => '<button class="tile" data-action="service-home" data-value="' + index + '">' + icon(symbol) + '<span><strong>' + name + '</strong><small>' + description + '</small></span>' + icon('arrow', 'arrow') + '</button>').join('') +
    '</div></section><section class="section"><div class="section-title"><h2>Equipe de demonstração</h2></div><div class="grid people">' +
    team.map(([name, initials, city], index) => db.people[index] ? '<article class="person"><div class="avatar">' + initials + '</div><div><strong>' + name + '</strong><span class="muted">' + city + '</span></div></article>' : '').join('') + '</div></section>';
}
function calendar() {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const first = (month.getDay() + 6) % 7;
  const last = new Date(year, monthIndex + 1, 0).getDate();
  const current = new Date(today.getFullYear(), today.getMonth(), 1);
  return '<div class="cal"><div class="row cal-title"><button type="button" class="pick" data-action="month" data-value="-1" aria-label="Mês anterior"' + (month <= current ? ' disabled' : '') + '>‹</button><strong>' + month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) + '</strong><button type="button" class="pick" data-action="month" data-value="1" aria-label="Próximo mês">›</button></div><div class="days">' +
    ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(day => '<span>' + day + '</span>').join('') + '<span aria-hidden="true"></span>'.repeat(first) +
    Array.from({ length: last }, (_, index) => {
      const day = new Date(year, monthIndex, index + 1);
      const value = dateKey(day);
      return '<button type="button" class="pick" data-action="date" data-value="' + value + '" aria-label="' + dateText(value) + '" aria-pressed="' + (draft.date === value) + '"' + (day < today ? ' disabled' : '') + '>' + (index + 1) + '</button>';
    }).join('') + '</div></div>';
}
function details(order) {
  return '<p>' + (cities[order.city] || 'Selecione a cidade') + ' · ' + services[order.service][0] + ' · ' + order.rooms + (order.rooms === 1 ? ' cômodo' : ' cômodos') + '</p><p class="muted">' + dateText(order.date) + (order.slot ? ' · ' + order.slot : '') + '</p>';
}
function summary(order, title = 'Resumo do agendamento', action = '') {
  const quote = order.quote || costs(order);
  return '<aside class="panel summary"><h2>' + title + '</h2>' + details(order) +
    (order.address ? '<p class="muted">' + escapeHtml(order.address) + '</p>' : '') + '<hr><div class="row"><span>Limpeza</span><strong>' + money.format(quote.base) + '</strong></div><div class="row"><span>Deslocamento</span><strong>' + money.format(quote.travel) + '</strong></div><hr><div class="row total"><span>Total</span><strong>' + money.format(quote.total) + '</strong></div><p class="hint">Valores de demonstração</p>' + action + '</aside>';
}
function booking() {
  return '<div class="page">' + heading('Agendar limpeza', 'Escolha o local, a data e o serviço.', 'inicio') +
    '<form id="booking" class="columns"><section class="panel">' +
    '<fieldset class="part"><legend>Cidade</legend><div class="picks">' + cities.map((city, index) => db.cities[index] ? pick('city', index, city, draft.city === index) : '').join('') + '</div></fieldset>' +
    '<fieldset class="part"><legend>Data</legend>' + calendar() + '</fieldset>' +
    '<fieldset class="part"><legend>Horário</legend><div class="picks">' + slots.map(slot => pick('slot', slot, slot, draft.slot === slot)).join('') + '</div></fieldset>' +
    '<fieldset class="part"><legend>Tipo de limpeza</legend><div class="picks">' + services.map(([name], index) => pick('service', index, name, draft.service === index)).join('') + '</div></fieldset>' +
    '<div class="part"><p class="caption">Quantidade de cômodos</p><div class="counter"><button type="button" class="pick" data-action="rooms" data-value="-1" aria-label="Remover cômodo"' + (draft.rooms <= 1 ? ' disabled' : '') + '>−</button><output aria-label="Quantidade de cômodos">' + draft.rooms + '</output><button type="button" class="pick" data-action="rooms" data-value="1" aria-label="Adicionar cômodo"' + (draft.rooms >= 12 ? ' disabled' : '') + '>+</button></div></div>' +
    '<div class="part"><div class="row"><p class="caption">Dados do atendimento</p><button class="text-btn" type="button" data-action="example">Usar dados de teste</button></div><div class="fields"><label>Seu nome<input name="name" required maxlength="60" value="' + escapeHtml(draft.name) + '"></label><label>Rua e número<input name="address" required maxlength="120" value="' + escapeHtml(draft.address) + '"></label></div></div></section>' +
    summary(draft, 'Seu agendamento', '<button class="btn primary">Continuar para pagamento ' + icon('arrow') + '</button>') + '</form></div>';
}
function ready() {
  return db.cities[draft.city] && draft.date >= dateKey(today) && slots.includes(draft.slot) && draft.name.trim() && draft.address.trim();
}
function payment() {
  if (!ready()) return booking();
  return '<div class="page">' + heading('Pagamento', 'Confira os dados e escolha como simular o pagamento.', 'agendar') +
    '<div class="columns"><form class="panel payment" id="payment"><h2>Método de pagamento</h2>' +
    ['Pix', 'Cartão de crédito'].map(method => '<label><input name="method" type="radio" value="' + method + '"' + (draft.method === method ? ' checked' : '') + '>' + icon(method === 'Pix' ? 'sparkles' : 'card') + method + '</label>').join('') +
    '<p class="hint">Use dados fictícios. A simulação não solicita dados de cartão nem gera uma cobrança.</p><div class="actions"><button class="btn primary">Simular pagamento ' + icon('arrow') + '</button></div></form>' +
    summary(draft) + '</div></div>';
}
function status(order) {
  return '<span class="status ' + order.status + '">' + labels[order.status] + '</span>';
}
function confirmation() {
  const order = db.orders.find(item => item.id === selectedOrder) || db.orders.at(-1);
  if (!order) return orders('client');
  return '<div class="page">' + heading('Pedido recebido', 'Pagamento simulado com sucesso.') +
    '<div class="columns"><section class="panel"><div class="success-icon">' + icon('check') + '</div><h2>Pedido ' + order.id + '</h2>' + status(order) +
    '<p style="margin-top:13px">' + (order.professional !== null ? 'Profissional responsável: ' + team[order.professional][0] + '.' : 'O pedido está disponível para a equipe da cidade.') + '</p><div class="actions"><a class="btn primary" href="#pedidos">Acompanhar pedido</a><a class="btn secondary" href="#profissional">Testar como profissional</a></div></section>' +
    summary(order, 'Resumo do pedido') + '</div></div>';
}
function orderCard(order, role) {
  const assigned = order.professional !== null;
  const buttons = [];
  if (role === 'professional' && order.status === 'waiting') buttons.push(['accept', 'Aceitar serviço']);
  if (role === 'professional' && order.status === 'accepted') buttons.push(['done', 'Marcar como concluído']);
  if (role !== 'professional' && (order.status === 'waiting' || order.status === 'accepted')) buttons.push(['cancelled', 'Cancelar pedido']);
  const share = Math.round(order.quote.total * order.quote.commission) / 100;
  const split = role === 'admin' && assigned && order.status !== 'cancelled' ? '<p class="hint">Divisão simulada · Prime Clean ' + money.format(share) + ' · Profissional ' + money.format(order.quote.total - share) + '</p>' : '';
  return '<article class="panel order"><div class="row"><h3>Pedido ' + order.id + '</h3>' + status(order) + '</div>' + details(order) +
    '<p class="muted">' + escapeHtml(order.address) + '</p><p>' + money.format(order.quote.total) + ' · ' + order.method + ' simulado</p>' +
    (assigned ? '<p>Profissional: ' + team[order.professional][0] + '</p>' : '') + split +
    (buttons.length ? '<div class="actions">' + buttons.map(([action, label]) => '<button class="btn ' + (action === 'cancelled' ? 'secondary' : 'primary') + '" data-action="' + action + '" data-value="' + order.id + '">' + label + '</button>').join('') + '</div>' : '') + '</article>';
}
function orders(role) {
  const isPro = role === 'professional';
  const isAdmin = role === 'admin';
  const visible = isPro ? db.orders.filter(order => order.professional === person || (db.people[person] && order.status === 'waiting' && cities[order.city] === team[person][2])) : db.orders;
  const picker = isPro ? '<label class="panel">Testar como<select id="person">' + team.map(([name, , city], index) => '<option value="' + index + '"' + (person === index ? ' selected' : '') + '>' + name + ' · ' + city + (db.people[index] ? '' : ' · inativo') + '</option>').join('') + '</select></label>' : '';
  return '<div class="page">' + heading(isPro ? 'Área da profissional' : isAdmin ? 'Administração' : 'Meus pedidos', isPro ? 'Veja os serviços disponíveis na sua cidade e acompanhe os que aceitou.' : isAdmin ? 'Acompanhe os pedidos e ajuste as condições da simulação.' : 'Acompanhe o status dos seus agendamentos.') + '<div class="' + (isAdmin ? 'columns' : '') + '"><section class="stack">' + picker +
    (visible.length ? [...visible].reverse().map(order => orderCard(order, role)).join('') : '<div class="panel"><p>' + (isPro ? 'Nenhum serviço para esta profissional.' : 'Nenhum pedido registrado.') + '</p><div class="actions"><a class="btn secondary" href="#agendar">Agendar limpeza</a></div></div>') + '</section>' + (isAdmin ? adminForm() : '') + '</div></div>';
}
function adminForm() {
  return '<form id="settings" class="panel"><h2>Configurações</h2><div class="stack"><label>Comissão (%)<input name="commission" type="number" min="0" max="100" required value="' + db.commission + '"></label><label>Deslocamento (R$)<input name="travel" type="number" min="0" max="10000" required value="' + db.travel + '"></label>' +
    '<fieldset><legend>Preço-base por serviço (R$)</legend><div class="fields">' + services.map(([name], i) => '<label>' + name + '<input name="rate-' + i + '" type="number" min="0" max="10000" required value="' + db.rates[i] + '"></label>').join('') + '</div></fieldset>' +
    '<fieldset><legend>Cidades atendidas</legend>' + settingsChecks(cities, 'city', db.cities) + '</fieldset>' +
    '<fieldset><legend>Profissionais ativos</legend>' + settingsChecks(team.map(profile => profile[0]), 'person', db.people) + '</fieldset>' +
    '<button class="btn primary">Salvar configurações</button><button type="button" class="text-btn" data-action="reset">Reiniciar demonstração</button></div></form>';
}
function settingsChecks(items, prefix, values) {
  return items.map((label, i) => '<label><input style="width:auto;min-height:auto;margin-right:7px;accent-color:#ebca83" type="checkbox" name="' + prefix + '-' + i + '"' + (values[i] ? ' checked' : '') + '>' + label + '</label>').join('');
}
function currentRoute() {
  const hash = location.hash.slice(1);
  return routes.includes(hash) ? hash : 'inicio';
}
function paint(transition = false) {
  const route = currentRoute();
  const render = { inicio: home, agendar: booking, pagamento: payment, confirmacao: confirmation, pedidos: () => orders('client'), profissional: () => orders('professional'), admin: () => orders('admin') };
  const focus = document.activeElement;
  const action = focus?.dataset.action;
  const value = focus?.dataset.value;
  app.innerHTML = render[route]();
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (transition) {
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  } else if (action) {
    const previous = [...app.querySelectorAll('[data-action]')].find(control => control.dataset.action === action && control.dataset.value === value && !control.disabled);
    previous?.focus({ preventScroll: true });
  }
}
app.addEventListener('input', event => {
  if (event.target.form?.id === 'booking' && ['name', 'address'].includes(event.target.name)) {
    draft[event.target.name] = event.target.value;
  }
});
app.addEventListener('change', event => {
  if (event.target.id === 'person') {
    person = Number(event.target.value);
    paint();
    document.querySelector('#person').focus();
  }
  if (event.target.name === 'method') draft.method = event.target.value;
});
app.addEventListener('click', event => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const { action, value } = btn.dataset;
  const n = Number(value);
  if (action === 'service-home') {
    draft.service = n;
    go('agendar');
    return;
  }
  if (action === 'city' || action === 'service') draft[action] = n;
  if (action === 'date' || action === 'slot') draft[action] = value;
  if (action === 'rooms') draft.rooms += n;
  if (action === 'month') month = new Date(month.getFullYear(), month.getMonth() + n, 1);
  if (action === 'example') {
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    draft.name = 'Cliente de teste';
    draft.address = 'Rua de Demonstração, 120';
    if (!draft.date) {
      draft.date = dateKey(tomorrow);
      month = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), 1);
    }
    if (!draft.slot) draft.slot = slots[0];
    notify('Dados fictícios preenchidos.');
  }
  if (['accept', 'done', 'cancelled'].includes(action)) {
    const order = db.orders.find(item => item.id === value);
    if (!order) return;
    if (action === 'accept' && db.people[person] && order.status === 'waiting' && cities[order.city] === team[person][2]) {
      order.professional = person;
      order.status = 'accepted';
    }
    if (action === 'done' && order.status === 'accepted' && order.professional === person) order.status = 'done';
    if (action === 'cancelled' && window.confirm('Cancelar este pedido de teste?')) order.status = 'cancelled';
    save();
  }
  if (action === 'reset') {
    if (!window.confirm('Apagar os pedidos e restaurar as configurações da demonstração neste navegador?')) return;
    db = structuredClone(defaults);
    draft = newDraft();
    month = new Date(today.getFullYear(), today.getMonth(), 1);
    save();
    notify('Demonstração reiniciada.');
  }
  paint();
});
app.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.target);
  if (event.target.id === 'booking') {
    if (!ready()) {
      notify('Escolha a cidade, a data e o horário e preencha os dados do atendimento.');
      return;
    }
    go('pagamento');
  }
  if (event.target.id === 'payment' && ready()) {
    selectedOrder = 'PC-' + String(db.next++).padStart(4, '0');
    db.orders.push({ ...draft, id: selectedOrder, quote: costs(draft), status: 'waiting', professional: null, method: data.get('method') });
    save();
    draft = newDraft();
    month = new Date(today.getFullYear(), today.getMonth(), 1);
    go('confirmacao');
  }
  if (event.target.id === 'settings') {
    const activeCities = cities.map((_, i) => data.has('city-' + i));
    if (!activeCities.some(Boolean)) {
      notify('Mantenha pelo menos uma cidade ativa.');
      return;
    }
    db.commission = Number(data.get('commission'));
    db.travel = Number(data.get('travel'));
    db.rates = services.map((_, i) => Number(data.get('rate-' + i)));
    db.cities = activeCities;
    db.people = team.map((_, i) => data.has('person-' + i));
    if (!db.cities[draft.city]) draft.city = db.cities.indexOf(true);
    save();
    paint();
    notify('Configurações salvas para novos pedidos.');
  }
});
window.addEventListener('hashchange', () => paint(true));
paint();
