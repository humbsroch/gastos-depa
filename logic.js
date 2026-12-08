(function (root) {
  'use strict';
  const round = n => Math.round((Number(n) + Number.EPSILON) * 100);
  function splitCents(cents, people) {
    if (!Array.isArray(people) || people.length === 0) throw new Error('El reparto debe incluir al menos una persona.');
    if (!Number.isInteger(cents) || cents <= 0) throw new Error('El importe debe ser mayor que 0.');
    const base = Math.floor(cents / people.length), extra = cents % people.length;
    return Object.fromEntries(people.map((p, i) => [p, base + (i < extra ? 1 : 0)]));
  }
  function validatePersonName(name, people) {
    const clean = String(name || '').trim();
    if (!clean) throw new Error('Escribe un nombre.');
    if (people.some(p => p.toLocaleLowerCase('es-MX') === clean.toLocaleLowerCase('es-MX'))) throw new Error('Ese nombre ya está en la lista.');
    return clean;
  }
  function validateExpense({ description, amount, payer, participants }, people) {
    const cents = typeof amount === 'number' ? round(amount) : round(String(amount).replace(',', '.'));
    if (!Number.isFinite(cents) || cents <= 0) throw new Error('El importe debe ser mayor que 0.');
    if (!String(description || '').trim()) throw new Error('Escribe una descripción.');
    if (!people.includes(payer)) throw new Error('Selecciona quién pagó.');
    const selected = [...new Set(participants || [])];
    if (!selected.length) throw new Error('Elige al menos una persona para el reparto.');
    if (selected.some(p => !people.includes(p))) throw new Error('El reparto incluye una persona que ya no está en la lista.');
    return { description: String(description).trim(), amountCents: cents, payer, participants: selected };
  }
  function balances(people, expenses) {
    const result = Object.fromEntries(people.map(p => [p, { paid: 0, owes: 0, net: 0 }]));
    for (const e of expenses) {
      if (!result[e.payer]) continue;
      result[e.payer].paid += e.amountCents;
      const shares = splitCents(e.amountCents, e.participants.filter(p => result[p]));
      for (const [p, cents] of Object.entries(shares)) result[p].owes += cents;
    }
    for (const b of Object.values(result)) b.net = b.paid - b.owes;
    return result;
  }
  function settlements(people, expenses) {
    const b = balances(people, expenses);
    const names = people.filter(name => b[name].net !== 0);
    const initial = names.map(name => b[name].net);
    const memo = new Map();
    function solve(state) {
      const key = state.join(',');
      if (memo.has(key)) return memo.get(key);
      let i = state.findIndex(x => x !== 0);
      if (i < 0) return [];
      let best = null;
      for (let j = i + 1; j < state.length; j++) {
        if (state[i] * state[j] >= 0) continue;
        const transfer = Math.min(Math.abs(state[i]), Math.abs(state[j]));
        const next = state.slice();
        const from = state[i] < 0 ? i : j, to = state[i] > 0 ? i : j;
        next[from] += transfer; next[to] -= transfer;
        const candidate = [{ from: names[from], to: names[to], cents: transfer }, ...solve(next)];
        if (!best || candidate.length < best.length) best = candidate;
        if (Math.abs(state[i]) === Math.abs(state[j])) break;
      }
      const answer = best || [];
      memo.set(key, answer);
      return answer;
    }
    return solve(initial);
  }
  function formatMoney(cents) {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(cents / 100);
  }
  function formatDate(date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
    if (!match) return date;
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (month < 1 || month > 12 || day < 1 || day > days[month - 1]) return date;
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const api = { round, splitCents, validatePersonName, validateExpense, balances, settlements, formatMoney, formatDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DepaLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
