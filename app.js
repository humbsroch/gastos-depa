(function () {
  'use strict';
  const L = window.DepaLogic, key = ['pi', 'so'].join('') + '-gastos-v1';
  const $ = s => document.querySelector(s);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  let data = { people: [], expenses: [] };
  try { const saved = JSON.parse(localStorage.getItem(key)); if (saved && Array.isArray(saved.people) && Array.isArray(saved.expenses)) data = saved; } catch (_) {}
  const save = () => { try { localStorage.setItem(key, JSON.stringify(data)); } catch (_) {} };
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const setError = (id, msg='') => { $(id).textContent = msg; };
  function render() {
    $('#people-count').textContent = `${data.people.length} ${data.people.length === 1 ? 'persona' : 'personas'}`;
    $('#people-list').innerHTML = data.people.map(p => `<li class="person-chip"><span>${escapeHtml(p)}</span><button class="icon-button remove-person" type="button" data-person="${escapeHtml(p)}" aria-label="Quitar a ${escapeHtml(p)}">×</button></li>`).join('') || '<li class="empty">Agreguen a quienes comparten el depa.</li>';
    const payer = $('[name="payer"]'), old = payer.value;
    payer.innerHTML = '<option value="">Elige un roomie</option>' + data.people.map(p=>`<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
    if (data.people.includes(old)) payer.value = old;
    $('#participant-list').innerHTML = data.people.map(p=>`<label class="check"><input type="checkbox" name="participant" value="${escapeHtml(p)}" checked><span>${escapeHtml(p)}</span></label>`).join('') || '<span class="muted">Agreguen roomies primero.</span>';
    const b = L.balances(data.people, data.expenses);
    $('#balances').innerHTML = data.people.map(p=>`<article class="balance"><div class="balance-top"><span>${escapeHtml(p)}</span><span class="net ${b[p].net > 0 ? 'positive' : b[p].net < 0 ? 'negative' : ''}">${L.formatMoney(b[p].net)}</span></div><small>Pagó ${L.formatMoney(b[p].paid)} · Le toca ${L.formatMoney(b[p].owes)}</small></article>`).join('') || '<p class="empty">Los saldos aparecerán al agregar roomies.</p>';
    const payments = L.settlements(data.people, data.expenses);
    $('#settlements').innerHTML = payments.map(x=>`<li>${escapeHtml(x.from)} paga <strong>${L.formatMoney(x.cents)}</strong> a ${escapeHtml(x.to)}</li>`).join('') || '<li class="empty">¡Todo está saldado!</li>';
    $('#expense-count').textContent = `${data.expenses.length} ${data.expenses.length === 1 ? 'gasto' : 'gastos'}`;
    $('#expense-list').innerHTML = [...data.expenses].reverse().map(e=>`<li class="expense-row"><div class="expense-info"><strong>${escapeHtml(e.description)}</strong><small>${escapeHtml(L.formatDate(e.date || ''))} · Pagó ${escapeHtml(e.payer)} · ${e.participants.length} ${e.participants.length===1?'persona':'personas'}</small></div><div class="expense-end"><strong>${L.formatMoney(e.amountCents)}</strong><button class="icon-button delete-expense" type="button" data-id="${escapeHtml(e.id)}" aria-label="Borrar gasto ${escapeHtml(e.description)}">×</button></div></li>`).join('') || '<li class="empty">Todavía no hay gastos.</li>';
  }
  $('#person-form').addEventListener('submit', e => { e.preventDefault(); setError('#people-message'); try { const name=L.validatePersonName($('#person-name').value,data.people); data.people.push(name); $('#person-name').value=''; save(); render(); $('#person-name').focus(); } catch(err) { setError('#people-message',err.message); } });
  $('#people-list').addEventListener('click', e => { const button=e.target.closest('.remove-person'); if (!button) return; const name=button.dataset.person; if (data.expenses.some(x=>x.payer===name || x.participants.includes(name))) { setError('#people-message',`${name} participa en un gasto; no se puede quitar mientras ese gasto siga registrado.`); return; } data.people=data.people.filter(p=>p!==name); save(); render(); });
  $('#expense-form').addEventListener('submit', e => { e.preventDefault(); setError('#expense-message'); const f=new FormData(e.currentTarget); try { const expense=L.validateExpense({description:f.get('description'),amount:f.get('amount'),payer:f.get('payer'),participants:f.getAll('participant')},data.people); expense.date=f.get('date'); expense.id=String(Date.now())+Math.random().toString(16).slice(2); data.expenses.push(expense); save(); render(); e.currentTarget.reset(); $('[name="date"]').value=today(); $('#participant-list').querySelectorAll('input').forEach(x=>x.checked=true); } catch(err) { setError('#expense-message',err.message); } });
  $('#expense-list').addEventListener('click', e=>{ const button=e.target.closest('.delete-expense'); if (!button) return; data.expenses=data.expenses.filter(x=>x.id!==button.dataset.id); save(); render(); });
  $('#clear-data').addEventListener('click',()=>{ if (window.confirm('¿Borrar todas las personas y gastos guardados? Esta acción no se puede deshacer.')) { data={people:[],expenses:[]}; save(); render(); setError('#people-message'); setError('#expense-message'); } });
  $('[name="date"]').value=today(); render();
})();

if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
