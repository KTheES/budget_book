const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_DATA = { version: 1, monthlyBudget: 0, transactions: [] };

function dataPath() {
  return path.join(app.getPath('userData'), 'budget-data.json');
}

async function loadData() {
  try {
    const parsed = JSON.parse(await fs.readFile(dataPath(), 'utf8'));
    return {
      ...DEFAULT_DATA,
      ...parsed,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : []
    };
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('가계부 데이터를 읽지 못했습니다.', error);
    return { ...DEFAULT_DATA, transactions: [] };
  }
}

async function saveData(_event, data) {
  const target = dataPath();
  const temp = `${target}.tmp`;
  const normalized = {
    version: 1,
    monthlyBudget: Number(data.monthlyBudget) || 0,
    transactions: Array.isArray(data.transactions) ? data.transactions : []
  };
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(temp, JSON.stringify(normalized, null, 2), 'utf8');
  await fs.rename(temp, target);
  return { ok: true };
}

function csvCell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

async function exportCsv(_event, transactions) {
  const result = await dialog.showSaveDialog({
    title: '가계부 CSV 내보내기',
    defaultPath: `budget-book-${new Date().toISOString().slice(0, 10)}.csv`,
    filters: [{ name: 'CSV 파일', extensions: ['csv'] }]
  });
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  const header = ['날짜', '구분', '분류', '내용', '결제수단', '금액'];
  const rows = transactions.map((item) => [
    item.date,
    item.type === 'income' ? '수입' : '지출',
    item.category,
    item.description,
    item.payment,
    item.amount
  ]);
  const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
  await fs.writeFile(result.filePath, csv, 'utf8');
  return { ok: true, filePath: result.filePath };
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 900,
    minHeight: 620,
    title: 'Budget Book',
    backgroundColor: '#f4f6f8',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  window.loadFile(path.join(__dirname, '..', 'src', 'index.html'));
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  ipcMain.handle('budget:load', loadData);
  ipcMain.handle('budget:save', saveData);
  ipcMain.handle('budget:export', exportCsv);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
