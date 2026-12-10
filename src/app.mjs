import { calculateDisplayedBalance, calculateSummary, calendarCells, filterTransactions, normalizeAmount, toDateString } from './lib.mjs';

const expenseCategories = ['식비', '교통', '주거', '생활', '의료', '교육', '쇼핑', '여가', '경조사', '기타'];
const incomeCategories = ['급여', '부수입', '용돈', '금융수입', '환급', '기타'];
const allCategories = [...new Set([...expenseCategories, ...incomeCategories])];
const won = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 });
const today = new Date();
let state = { monthlyBudget: 0, transactions: [] };
let editingId = null;

const $ = (selector) => document.querySelector(selector);
const monthFilter = $('#month-filter');
monthFilter.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
$('#entry-date').value = toDateString(today.getFullYear(), today.getMonth(), today.getDate());
document.body.dataset.platform = window.budgetAPI?.platform || 'linux';

function formatWon(value) { return won.format(value).replace('₩', '').trim() + '원'; }
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char])); }
function currentFilters() { return { month: monthFilter.value, search: $('#search-input').value, category: $('#category-filter').value }; }
function visibleTransactions() { return filterTransactions(state.transactions, currentFilters()).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)); }

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function updateCategories() {
  const type = document.querySelector('input[name="type"]:checked').value;
  const select = $('#entry-category');
  const previous = select.value;
  const list = type === 'income' ? incomeCategories : expenseCategories;
  select.innerHTML = list.map((category) => `<option>${category}</option>`).join('');
  if (list.includes(previous)) select.value = previous;
}

async function persist(message) {
  await window.budgetAPI.save(state);
  if (message) showToast(message);
}

function renderSummary() {
  const monthly = filterTransactions(state.transactions, { month: monthFilter.value });
  const summary = calculateSummary(monthly);
  const displayedBalance = calculateDisplayedBalance(summary, state.monthlyBudget);
  $('#income-total').textContent = formatWon(summary.income);
  $('#expense-total').textContent = formatWon(summary.expense);
  $('#balance-label').textContent = displayedBalance.mode === 'budget' ? '남은 예산' : '이번 달 잔액';
  $('#balance-note').textContent = displayedBalance.mode === 'budget' ? '월 예산 − 지출' : '수입 − 지출';
  $('#balance-total').textContent = formatWon(displayedBalance.value);
  $('#balance-total').classList.toggle('negative', displayedBalance.value < 0);
  $('#budget-total').textContent = state.monthlyBudget ? formatWon(state.monthlyBudget) : '미설정';
  const percent = state.monthlyBudget ? Math.min((summary.expense / state.monthlyBudget) * 100, 100) : 0;
  $('#budget-progress').style.width = `${percent}%`;
  $('#budget-progress').classList.toggle('over', state.monthlyBudget > 0 && summary.expense > state.monthlyBudget);
}

function renderTable() {
  const rows = visibleTransactions();
  $('#transaction-body').innerHTML = rows.map((item) => `
    <tr>
      <td>${escapeHtml(item.date.slice(5).replace('-', '.'))}</td>
      <td><span class="type-badge ${item.type}">${item.type === 'income' ? '수입' : '지출'}</span></td>
      <td>${escapeHtml(item.category)}</td>
      <td class="description-cell">${escapeHtml(item.description)}</td>
      <td>${escapeHtml(item.payment)}</td>
      <td class="number amount ${item.type}">${item.type === 'income' ? '+' : '−'}${formatWon(item.amount)}</td>
      <td><div class="row-actions"><button data-action="edit" data-id="${item.id}" aria-label="수정">수정</button><button data-action="delete" data-id="${item.id}" aria-label="삭제">삭제</button></div></td>
    </tr>`).join('');
  const expenseSubtotal = rows.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
  $('#subtotal-count').textContent = `${rows.length}건 · 지출 합계`;
  $('#subtotal-amount').textContent = formatWon(expenseSubtotal);
  $('#empty-state').classList.toggle('hidden', rows.length > 0);
  $('table').classList.toggle('hidden-table-body', rows.length === 0);
}

function renderCalendar() {
  const [year, month] = monthFilter.value.split('-').map(Number);
  const monthIndex = month - 1;
  $('#calendar-title').textContent = `${year}년 ${month}월`;
  const dayMap = new Map();
  filterTransactions(state.transactions, { month: monthFilter.value }).forEach((item) => {
    const day = Number(item.date.slice(-2));
    const summary = dayMap.get(day) || { income: 0, expense: 0 };
    summary[item.type] += item.amount;
    dayMap.set(day, summary);
  });
  const todayString = toDateString(today.getFullYear(), today.getMonth(), today.getDate());
  $('#calendar-grid').innerHTML = calendarCells(year, monthIndex).map((day) => {
    if (!day) return '<div class="calendar-day blank"></div>';
    const date = toDateString(year, monthIndex, day);
    const totals = dayMap.get(day) || { income: 0, expense: 0 };
    return `<button class="calendar-day${date === todayString ? ' today' : ''}" data-date="${date}"><span class="day-number">${day}</span><span class="day-totals">${totals.expense ? `<small class="day-expense">−${formatWon(totals.expense)}</small>` : ''}${totals.income ? `<small class="day-income">+${formatWon(totals.income)}</small>` : ''}</span></button>`;
  }).join('');
}

function render() { renderSummary(); renderTable(); renderCalendar(); }

function resetForm() {
  editingId = null;
  $('#transaction-form').reset();
  $('#type-expense').checked = true;
  $('#entry-date').value = toDateString(today.getFullYear(), today.getMonth(), today.getDate());
  $('#form-title').textContent = '내역 추가';
  $('#submit-label').textContent = '내역 추가';
  $('#cancel-edit').classList.add('hidden');
  updateCategories();
}

function editTransaction(id) {
  const item = state.transactions.find((entry) => entry.id === id);
  if (!item) return;
  editingId = id;
  $(`#type-${item.type}`).checked = true;
  updateCategories();
  $('#entry-date').value = item.date;
  $('#entry-amount').value = item.amount.toLocaleString('ko-KR');
  $('#entry-category').value = item.category;
  $('#entry-description').value = item.description;
  $('#entry-payment').value = item.payment;
  $('#form-title').textContent = '내역 수정';
  $('#submit-label').textContent = '수정 저장';
  $('#cancel-edit').classList.remove('hidden');
  $('#entry-amount').focus();
}

$('#transaction-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const amount = normalizeAmount(form.get('amount'));
  if (!Number.isFinite(amount) || amount <= 0) return showToast('0원보다 큰 금액을 입력해 주세요.');
  const existing = state.transactions.find((item) => item.id === editingId);
  const transaction = {
    id: editingId || crypto.randomUUID(),
    type: form.get('type'), date: form.get('date'), amount,
    category: form.get('category'), description: form.get('description').trim(),
    payment: form.get('payment'), createdAt: existing?.createdAt || new Date().toISOString()
  };
  if (editingId) state.transactions = state.transactions.map((item) => item.id === editingId ? transaction : item);
  else state.transactions.push(transaction);
  await persist(editingId ? '내역을 수정했습니다.' : '내역을 추가했습니다.');
  resetForm();
  render();
});

$('#transaction-body').addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  if (button.dataset.action === 'edit') return editTransaction(button.dataset.id);
  const item = state.transactions.find((entry) => entry.id === button.dataset.id);
  if (item && confirm(`“${item.description}” 내역을 삭제할까요?`)) {
    state.transactions = state.transactions.filter((entry) => entry.id !== button.dataset.id);
    await persist('내역을 삭제했습니다.');
    if (editingId === button.dataset.id) resetForm();
    render();
  }
});

document.querySelectorAll('input[name="type"]').forEach((radio) => radio.addEventListener('change', updateCategories));
$('#cancel-edit').addEventListener('click', resetForm);
monthFilter.addEventListener('change', render);
$('#search-input').addEventListener('input', renderTable);
$('#category-filter').addEventListener('change', renderTable);

document.querySelectorAll('.nav-item').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('.nav-item, .view').forEach((element) => element.classList.remove('active'));
  button.classList.add('active');
  $(`#${button.dataset.view}-view`).classList.add('active');
  $('#view-title').textContent = button.dataset.view === 'calendar' ? '달력' : '가계부';
}));

function shiftMonth(delta) {
  const [year, month] = monthFilter.value.split('-').map(Number);
  const next = new Date(year, month - 1 + delta, 1);
  monthFilter.value = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
  render();
}
$('#prev-month').addEventListener('click', () => shiftMonth(-1));
$('#next-month').addEventListener('click', () => shiftMonth(1));
$('#calendar-grid').addEventListener('click', (event) => {
  const day = event.target.closest('[data-date]');
  if (!day) return;
  $('#entry-date').value = day.dataset.date;
  document.querySelector('[data-view="ledger"]').click();
  $('#entry-amount').focus();
});

const budgetDialog = $('#budget-dialog');
$('#budget-button').addEventListener('click', () => {
  $('#budget-input').value = state.monthlyBudget ? state.monthlyBudget.toLocaleString('ko-KR') : '';
  budgetDialog.showModal();
});
$('#save-budget').addEventListener('click', async (event) => {
  event.preventDefault();
  const amount = normalizeAmount($('#budget-input').value);
  if (!Number.isFinite(amount)) return showToast('올바른 예산 금액을 입력해 주세요.');
  state.monthlyBudget = amount;
  await persist('월 예산을 저장했습니다.');
  budgetDialog.close();
  renderSummary();
});

$('#export-button').addEventListener('click', async () => {
  const rows = visibleTransactions();
  if (!rows.length) return showToast('내보낼 내역이 없습니다.');
  const result = await window.budgetAPI.exportCsv(rows);
  if (result.ok) showToast('CSV 파일을 저장했습니다.');
});

async function init() {
  $('#category-filter').innerHTML += allCategories.map((category) => `<option>${category}</option>`).join('');
  updateCategories();
  state = await window.budgetAPI.load();
  render();
}

init().catch((error) => { console.error(error); showToast('데이터를 불러오지 못했습니다.'); });
