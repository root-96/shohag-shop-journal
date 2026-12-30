/**
 * Shohag Shop Journal — Google Apps Script Backend
 * Connected to Google Sheet: 1ZG4Hk6Oyrr8nj58gkDdAgkel84ibJRjhIkXyM-mE0MI
 */

const SPREADSHEET_ID = '1ZG4Hk6Oyrr8nj58gkDdAgkel84ibJRjhIkXyM-mE0MI';
const TZ = 'Asia/Dhaka';

const SHEETS = {
  DASHBOARD: 'Dashboard',
  JOURNAL: 'Daily_Journal',
  DETAILS: 'Daily_Details',
  CAPITAL: 'Capital_In_Out',
  SETTINGS: 'Settings'
};

/**
 * Serves the HTML Web App. API actions require POST (never PIN in GET query strings).
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.action) {
    return jsonOut_({ ok: false, error: 'GET API requests are disabled. Use POST.' });
  }

  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('বিসমিল্লাহ টেলিকম')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Handles JSON POST requests (expects Content-Type: text/plain to avoid CORS preflight).
 */
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    const action = body.action || '';
    const payload = body.payload || {};
    const auth = checkPin_(body.pin || payload.pin || '');

    if (action === 'bootstrap') {
      return jsonOut_({ ok: true, auth: auth, data: getBootstrapData_() });
    }
    if (action === 'verifyPin') {
      return jsonOut_({ ok: true, verified: true, auth: auth });
    }

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) {
      return jsonOut_({ ok: false, error: 'Server busy. Please try again in a moment.' });
    }

    try {
      let data;
      if (action === 'saveClosing') data = saveClosing_(payload);
      else if (action === 'addCapital') data = addCapital_(payload);
      else if (action === 'deleteCapital') data = deleteCapital_(payload);
      else if (action === 'saveSettings') data = saveSettings_(payload);
      else throw new Error('Unknown action: ' + action);

      return jsonOut_({ ok: true, data: data });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message || String(err) });
  }
}

/* ---------- Direct google.script.run wrappers ---------- */

function apiBootstrap(pin) {
  const auth = checkPin_(pin || '');
  return { ok: true, auth: auth, data: getBootstrapData_() };
}

function apiVerifyPin(pin) {
  const auth = checkPin_(pin || '');
  return { ok: true, verified: true, auth: auth };
}

function apiSaveClosing(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: saveClosing_(payload) };
  });
}

function apiAddCapital(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: addCapital_(payload) };
  });
}

function apiDeleteCapital(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: deleteCapital_(payload) };
  });
}

function apiSaveSettings(payload) {
  return withLock_(function () {
    checkPin_((payload && payload.pin) || '');
    return { ok: true, data: saveSettings_(payload) };
  });
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return { ok: false, error: 'Server busy. Please try again.' };
  }
  try {
    return fn();
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Core Data Reads & Mutations ---------- */

function getBootstrapData_() {
  const ss = getSS_();
  const settingsSheet = ss.getSheetByName(SHEETS.SETTINGS);
  const capitalSheet = ss.getSheetByName(SHEETS.CAPITAL);
  const detailsSheet = ss.getSheetByName(SHEETS.DETAILS);
  const journalSheet = ss.getSheetByName(SHEETS.JOURNAL);

  // Settings!A2:G
  const settingsLast = findLastDataRow_(settingsSheet, 1);
  const settings = [];
  if (settingsLast >= 2) {
    const rows = settingsSheet.getRange(2, 1, settingsLast - 1, 7).getValues();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      settings.push({
        itemId: String(r[0]).trim(),
        category: String(r[1]).trim(),
        displayName: String(r[2]).trim(),
        unitPrice: num_(r[3], 1),
        active: r[4] === true || String(r[4]).toUpperCase() === 'TRUE',
        sortOrder: num_(r[5], i + 1),
        note: String(r[6] || '')
      });
    }
  }
  settings.sort(function (a, b) { return a.sortOrder - b.sortOrder; });

  // Config in Settings!I2:J (never leak raw App_PIN or Master_PIN in bootstrap payload)
  const config = { Shop_Name: 'বিসমিল্লাহ টেলিকম', Currency: '৳', Timezone: TZ };
  const cfgRows = settingsSheet.getRange(2, 9, 19, 2).getValues();
  for (let i = 0; i < cfgRows.length; i++) {
    const k = String(cfgRows[i][0] || '').trim();
    if (!k) continue;
    const lower = k.toLowerCase();
    if (lower === 'app_pin' || lower === 'master_pin') continue;
    config[k] = String(cfgRows[i][1] || '').trim();
  }
  const pins = getSheetPins_();
  config.pinRequired = Boolean(pins.appPin || pins.masterPin);

  // Capital_In_Out!A2:H
  const capLast = findLastDataRow_(capitalSheet, 1);
  const capital = [];
  if (capLast >= 2) {
    const rows = capitalSheet.getRange(2, 1, capLast - 1, 8).getValues();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      capital.push({
        txnId: String(r[0]).trim(),
        date: formatDate_(r[1]),
        direction: String(r[2]).trim(),
        amount: num_(r[3], 0),
        type: String(r[4]).trim(),
        channel: String(r[5]).trim(),
        note: String(r[6] || ''),
        createdAt: formatDateTime_(r[7])
      });
    }
  }
  capital.sort(function (a, b) {
    return a.date === b.date ? b.txnId.localeCompare(a.txnId) : b.date.localeCompare(a.date);
  });

  // Daily_Details!A2:H
  const detLast = findLastDataRow_(detailsSheet, 1);
  const details = [];
  if (detLast >= 2) {
    const rows = detailsSheet.getRange(2, 1, detLast - 1, 8).getValues();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      details.push({
        entryId: String(r[0]).trim(),
        date: formatDate_(r[1]),
        category: String(r[2]).trim(),
        itemId: String(r[3]).trim(),
        itemName: String(r[4]).trim(),
        qty: num_(r[5], 0),
        unitRate: num_(r[6], 0),
        lineTotal: num_(r[7], 0)
      });
    }
  }

  // Daily_Journal!A2:M
  const jourLast = findLastDataRow_(journalSheet, 1);
  const journal = [];
  if (jourLast >= 2) {
    const rows = journalSheet.getRange(2, 1, jourLast - 1, 13).getValues();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      journal.push({
        date: formatDate_(r[0]),
        mfsTotal: num_(r[1], 0),
        simTotal: num_(r[2], 0),
        cardsTotal: num_(r[3], 0),
        cashInHand: num_(r[4], 0),
        totalAssets: num_(r[5], 0),
        totalIn: num_(r[6], 0),
        totalOut: num_(r[7], 0),
        netInvest: num_(r[8], 0),
        overallProfitLoss: num_(r[9], 0),
        dailyProfitLoss: num_(r[10], 0),
        notes: String(r[11] || ''),
        updatedAt: formatDateTime_(r[12])
      });
    }
  }
  journal.sort(function (a, b) { return b.date.localeCompare(a.date); });

  return {
    config: config,
    settings: settings,
    capital: capital,
    details: details,
    journal: journal,
    serverTime: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss')
  };
}

/**
 * Formula-safe save of daily balances + cash.
 * Never overwrites Daily_Details!H or Daily_Journal!B:D,F:K.
 */
function saveClosing_(payload) {
  const date = String(payload.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Valid date (YYYY-MM-DD) is required.');
  }

  const ss = getSS_();
  const detailsSheet = ss.getSheetByName(SHEETS.DETAILS);
  const journalSheet = ss.getSheetByName(SHEETS.JOURNAL);

  // 1. Upsert Daily_Details!A:G (leaving H Line_Total formula untouched)
  const detLast = findLastDataRow_(detailsSheet, 1);
  const idRowMap = {};
  if (detLast >= 2) {
    const existingIds = detailsSheet.getRange(2, 1, detLast - 1, 1).getValues();
    for (let i = 0; i < existingIds.length; i++) {
      const id = String(existingIds[i][0] || '').trim();
      if (id) idRowMap[id] = i + 2;
    }
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  let nextDetRow = Math.max(detLast + 1, 2);
  const newDetailRows = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const itemId = String(it.itemId || '').trim();
    if (!itemId) continue;

    const entryId = date + '_' + itemId;
    const rowValues = [
      entryId,
      date,
      String(it.category || '').trim(),
      itemId,
      String(it.itemName || '').trim(),
      num_(it.qty, 0),
      num_(it.unitRate, 0)
    ];

    if (idRowMap[entryId]) {
      detailsSheet.getRange(idRowMap[entryId], 1, 1, 7).setValues([rowValues]);
    } else {
      newDetailRows.push(rowValues);
    }
  }

  if (newDetailRows.length > 0) {
    detailsSheet.getRange(nextDetRow, 1, newDetailRows.length, 7).setValues(newDetailRows);
  }

  // 2. Upsert Daily_Journal!A,E,L,M (keeping chronological order and formulas intact)
  const jourLast = findLastDataRow_(journalSheet, 1);
  let targetRow = 0;
  let insertBeforeRow = 0;
  if (jourLast >= 2) {
    const existingDates = journalSheet.getRange(2, 1, jourLast - 1, 1).getValues();
    for (let i = 0; i < existingDates.length; i++) {
      const existingDate = formatDate_(existingDates[i][0]);
      if (existingDate === date) {
        targetRow = i + 2;
        break;
      }
      if (!insertBeforeRow && existingDate && existingDate > date) {
        insertBeforeRow = i + 2;
      }
    }
  }
  if (!targetRow) {
    if (insertBeforeRow === 2) {
      journalSheet.insertRowAfter(2);
      journalSheet.getRange(3, 1).setValue(journalSheet.getRange(2, 1).getValue());
      journalSheet.getRange(3, 5).setValue(journalSheet.getRange(2, 5).getValue());
      journalSheet.getRange(3, 12, 1, 2).setValues(journalSheet.getRange(2, 12, 1, 2).getValues());
      ensureJournalFormulas_(journalSheet, 3, true);
      targetRow = 2;
      journalSheet.getRange(targetRow, 1).setValue(date);
    } else if (insertBeforeRow > 2) {
      journalSheet.insertRowBefore(insertBeforeRow);
      targetRow = insertBeforeRow;
      journalSheet.getRange(targetRow, 1).setValue(date);
      ensureJournalFormulas_(journalSheet, targetRow, true);
    } else {
      targetRow = Math.max(jourLast + 1, 2);
      journalSheet.getRange(targetRow, 1).setValue(date);
      ensureJournalFormulas_(journalSheet, targetRow, false);
    }
  }

  const nowStr = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  journalSheet.getRange(targetRow, 5).setValue(num_(payload.cashInHand, 0));
  journalSheet.getRange(targetRow, 12, 1, 2).setValues([[String(payload.notes || ''), nowStr]]);

  SpreadsheetApp.flush();
  return getBootstrapData_();
}

function ensureJournalFormulas_(journalSheet, targetRow, inserted) {
  const srcRow = targetRow > 2 ? targetRow - 1 : (inserted ? targetRow + 1 : 0);
  if (srcRow >= 2) {
    const bdBlank = journalSheet.getRange(targetRow, 2, 1, 3).getFormulas()[0].some(function (f) { return !f; });
    if (bdBlank) {
      journalSheet.getRange(srcRow, 2, 1, 3)
        .copyTo(journalSheet.getRange(targetRow, 2, 1, 3), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
    }
    const fkBlank = journalSheet.getRange(targetRow, 6, 1, 6).getFormulas()[0].some(function (f) { return !f; });
    if (fkBlank) {
      journalSheet.getRange(srcRow, 6, 1, 6)
        .copyTo(journalSheet.getRange(targetRow, 6, 1, 6), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
      const kFormula = targetRow === 2
        ? '=IF(A2="", "", J2)'
        : '=IF(A' + targetRow + '="", "", J' + targetRow + '-J' + (targetRow - 1) + ')';
      journalSheet.getRange(targetRow, 11).setFormula(kFormula);
    }
  }
  if (inserted) {
    const nextRow = targetRow + 1;
    journalSheet.getRange(nextRow, 11).setFormula('=IF(A' + nextRow + '="", "", J' + nextRow + '-J' + targetRow + ')');
  }
}

function addCapital_(payload) {
  const date = String(payload.date || '').trim();
  const direction = String(payload.direction || '').trim();
  const amount = num_(payload.amount, 0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Valid date is required.');
  if (direction !== 'IN' && direction !== 'OUT') throw new Error('Direction must be IN or OUT.');
  if (amount <= 0) throw new Error('Amount must be greater than 0.');

  const ss = getSS_();
  const capSheet = ss.getSheetByName(SHEETS.CAPITAL);
  const lastRow = findLastDataRow_(capSheet, 1);

  let maxNum = 0;
  if (lastRow >= 2) {
    const ids = capSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      const m = String(ids[i][0] || '').match(/CAP-(\d+)/i);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
  }

  const txnId = 'CAP-' + String(maxNum + 1).padStart(3, '0');
  const nowStr = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  const targetRow = Math.max(lastRow + 1, 2);

  capSheet.getRange(targetRow, 1, 1, 8).setValues([[
    txnId,
    date,
    direction,
    amount,
    String(payload.type || 'Added Invest'),
    String(payload.channel || 'Cash'),
    String(payload.note || ''),
    nowStr
  ]]);

  SpreadsheetApp.flush();
  return getBootstrapData_();
}

function deleteCapital_(payload) {
  const txnId = String(payload.txnId || '').trim();
  if (!txnId) throw new Error('Txn_ID is required.');

  const ss = getSS_();
  const capSheet = ss.getSheetByName(SHEETS.CAPITAL);
  const lastRow = findLastDataRow_(capSheet, 1);
  if (lastRow >= 2) {
    const ids = capSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === txnId) {
        capSheet.deleteRow(i + 2);
        SpreadsheetApp.flush();
        break;
      }
    }
  }
  return getBootstrapData_();
}

function saveSettings_(payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  const hasNewPin = payload.appPin !== undefined && String(payload.appPin).trim() !== '';
  if (items.length === 0 && !hasNewPin) throw new Error('No settings items provided.');

  const ss = getSS_();
  const sheet = ss.getSheetByName(SHEETS.SETTINGS);

  if (hasNewPin) {
    const pinStr = String(payload.appPin).trim();
    const cfgRows = sheet.getRange(2, 9, 19, 2).getValues();
    let pinRow = 0;
    let nextCfgRow = 2;
    for (let i = 0; i < cfgRows.length; i++) {
      const k = String(cfgRows[i][0] || '').trim();
      if (k) nextCfgRow = i + 3;
      if (k.toLowerCase() === 'app_pin') {
        pinRow = i + 2;
        break;
      }
    }
    const targetCfgRow = pinRow || nextCfgRow;
    sheet.getRange(targetCfgRow, 9, 1, 2).setNumberFormats([['@', '@']]);
    sheet.getRange(targetCfgRow, 9, 1, 2).setValues([['App_PIN', pinStr]]);
  }

  if (items.length === 0) {
    SpreadsheetApp.flush();
    return getBootstrapData_();
  }

  const lastRow = findLastDataRow_(sheet, 1);

  const idRowMap = {};
  let maxSort = 0;
  if (lastRow >= 2) {
    const existing = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
    for (let i = 0; i < existing.length; i++) {
      const id = String(existing[i][0] || '').trim();
      if (id) idRowMap[id] = i + 2;
      maxSort = Math.max(maxSort, num_(existing[i][5], 0));
    }
  }

  const newRows = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const itemId = String(it.itemId || '').trim();
    if (!itemId) continue;

    if (idRowMap[itemId]) {
      const row = idRowMap[itemId];
      sheet.getRange(row, 3, 1, 5).setValues([[
        String(it.displayName || '').trim(),
        num_(it.unitPrice, 1),
        Boolean(it.active),
        num_(it.sortOrder, row - 1),
        String(it.note || '')
      ]]);
    } else {
      maxSort += 1;
      newRows.push([
        itemId,
        String(it.category || 'CARD').trim(),
        String(it.displayName || itemId).trim(),
        num_(it.unitPrice, 1),
        Boolean(it.active),
        num_(it.sortOrder, maxSort),
        String(it.note || '')
      ]);
    }
  }

  if (newRows.length > 0) {
    const insertRow = Math.max(lastRow + 1, 2);
    sheet.getRange(insertRow, 1, newRows.length, 7).setValues(newRows);
  }

  SpreadsheetApp.flush();
  return getBootstrapData_();
}

/* ---------- Helpers ---------- */

function getSS_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function findLastDataRow_(sheet, colIndex) {
  const maxRows = sheet.getMaxRows();
  const vals = sheet.getRange(1, colIndex, maxRows, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    if (vals[i][0] !== '' && vals[i][0] !== null) {
      return i + 1;
    }
  }
  return 1;
}

function formatDate_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val)) {
    return Utilities.formatDate(val, TZ, 'yyyy-MM-dd');
  }
  const s = String(val).trim();
  const m = s.match(/^\d{4}-\d{2}-\d{2}/);
  return m ? m[0] : s;
}

function formatDateTime_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val)) {
    return Utilities.formatDate(val, TZ, 'yyyy-MM-dd HH:mm:ss');
  }
  return String(val).trim();
}

function num_(val, fallback) {
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

function getSheetPins_() {
  let appPin = '';
  let masterPin = '';
  try {
    const sheet = getSS_().getSheetByName(SHEETS.SETTINGS);
    if (sheet) {
      const cfgRows = sheet.getRange(2, 9, 19, 2).getValues();
      for (let i = 0; i < cfgRows.length; i++) {
        const key = String(cfgRows[i][0] || '').trim().toLowerCase();
        const val = String(cfgRows[i][1] || '').trim();
        if (!val) continue;
        if (key === 'app_pin' && !appPin) appPin = val;
        if (key === 'master_pin' && !masterPin) masterPin = val;
      }
    }
  } catch (e) {
    // Fall back to ScriptProperties below if Settings tab lookup fails
  }
  const props = PropertiesService.getScriptProperties();
  if (!appPin) appPin = String(props.getProperty('APP_PIN') || '').trim();
  if (!masterPin) masterPin = String(props.getProperty('MASTER_PIN') || '').trim();
  return { appPin: appPin, masterPin: masterPin };
}

function checkPin_(providedPin) {
  const pins = getSheetPins_();
  const pinStr = String(providedPin || '').trim();
  if (!pins.appPin && !pins.masterPin) {
    return { pinType: 'none', unlockDays: 1 };
  }
  if (pins.masterPin && pinStr === pins.masterPin) {
    return { pinType: 'master', unlockDays: 30 };
  }
  if (pins.appPin && pinStr === pins.appPin) {
    return { pinType: 'daily', unlockDays: 1 };
  }
  throw new Error('Invalid PIN. Please enter the correct PIN.');
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
