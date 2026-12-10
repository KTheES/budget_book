export function normalizeAmount(value) {
  const amount = Number(String(value).replaceAll(',', '').trim());
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : NaN;
}

export function monthKey(dateString) {
  return String(dateString).slice(0, 7);
}

export function filterTransactions(transactions, { month, search = '', category = 'all' }) {
  const keyword = search.trim().toLocaleLowerCase('ko-KR');
  return transactions.filter((item) => {
    const matchesMonth = !month || monthKey(item.date) === month;
    const matchesCategory = category === 'all' || item.category === category;
    const haystack = `${item.description} ${item.category} ${item.payment}`.toLocaleLowerCase('ko-KR');
    return matchesMonth && matchesCategory && (!keyword || haystack.includes(keyword));
  });
}

export function calculateSummary(transactions) {
  return transactions.reduce((summary, item) => {
    const amount = Number(item.amount) || 0;
    if (item.type === 'income') summary.income += amount;
    else summary.expense += amount;
    summary.balance = summary.income - summary.expense;
    return summary;
  }, { income: 0, expense: 0, balance: 0 });
}

export function calculateDisplayedBalance(summary, monthlyBudget) {
  const budget = Number(monthlyBudget) || 0;
  if (summary.income === 0 && budget > 0) {
    return { value: budget - summary.expense, mode: 'budget' };
  }
  return { value: summary.balance, mode: 'income' };
}

export function calendarCells(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const lastDate = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array(firstDay).fill(null);
  for (let day = 1; day <= lastDate; day += 1) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function toDateString(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
