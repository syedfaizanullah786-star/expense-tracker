import { getDatabase } from './migrations';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  type: 'income' | 'expense' | 'both';
  is_custom: number;
  budget_limit?: number;
  sort_order: number;
}

export interface Account {
  id: number;
  name: string;
  type: 'bank' | 'wallet' | 'cash' | 'credit_card';
  balance: number;
  bank_name?: string;
  account_last4?: string;
  color: string;
  icon: string;
  is_active: number;
}

export interface Transaction {
  id: number;
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  category_id: number;
  account_id: number;
  to_account_id?: number;
  note?: string;
  merchant?: string;
  date: number;
  created_at: number;
  source: 'manual' | 'sms' | 'recurring';
  sms_id?: string;
  is_confirmed: number;
  confidence: number;
  raw_sms?: string;
  is_recurring: number;
  recurring_interval?: 'daily' | 'weekly' | 'monthly';
  // Joined fields
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  account_name?: string;
}

export interface Budget {
  id: number;
  category_id: number;
  month: number;
  year: number;
  limit_amount: number;
  spent_amount: number;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
}

export interface SmsRule {
  id: number;
  sender_pattern: string;
  regex_amount: string;
  regex_merchant?: string;
  regex_type?: string;
  regex_account?: string;
  regex_date?: string;
  bank_name?: string;
  is_active: number;
  priority: number;
}

export interface MonthlySummary {
  total_income: number;
  total_expense: number;
  balance: number;
}

export interface CategorySpending {
  category_id: number;
  category_name: string;
  category_icon: string;
  category_color: string;
  total: number;
  percentage: number;
}

export interface DailySpending {
  date: number;
  total: number;
}

// ─── Settings ────────────────────────────────────────────────────────────────

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, value, Date.now()]
  );
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings'
  );
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

// ─── Categories ──────────────────────────────────────────────────────────────

export async function getCategories(type?: 'income' | 'expense'): Promise<Category[]> {
  const db = await getDatabase();
  if (type) {
    return db.getAllAsync<Category>(
      `SELECT * FROM categories WHERE type = ? OR type = 'both' ORDER BY sort_order, name`,
      [type]
    );
  }
  return db.getAllAsync<Category>(
    'SELECT * FROM categories ORDER BY type, sort_order, name'
  );
}

export async function insertCategory(
  cat: Omit<Category, 'id'>
): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO categories (name, icon, color, type, is_custom, budget_limit, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [cat.name, cat.icon, cat.color, cat.type, cat.is_custom, cat.budget_limit ?? null, cat.sort_order]
  );
  return result.lastInsertRowId;
}

export async function updateCategory(cat: Category): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE categories SET name=?, icon=?, color=?, budget_limit=? WHERE id=?`,
    [cat.name, cat.icon, cat.color, cat.budget_limit ?? null, cat.id]
  );
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ? AND is_custom = 1', [id]);
}

// ─── Accounts ────────────────────────────────────────────────────────────────

export async function getAccounts(): Promise<Account[]> {
  const db = await getDatabase();
  return db.getAllAsync<Account>(
    'SELECT * FROM accounts WHERE is_active = 1 ORDER BY id'
  );
}

export async function insertAccount(acc: Omit<Account, 'id'>): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO accounts (name, type, balance, bank_name, account_last4, color, icon)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [acc.name, acc.type, acc.balance, acc.bank_name ?? null, acc.account_last4 ?? null, acc.color, acc.icon]
  );
  return result.lastInsertRowId;
}

export async function updateAccountBalance(id: number, delta: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE accounts SET balance = balance + ? WHERE id = ?',
    [delta, id]
  );
}

export async function updateAccount(acc: Account): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE accounts SET name=?, type=?, bank_name=?, account_last4=?, color=?, icon=? WHERE id=?`,
    [acc.name, acc.type, acc.bank_name ?? null, acc.account_last4 ?? null, acc.color, acc.icon, acc.id]
  );
}

export async function deleteAccount(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE accounts SET is_active = 0 WHERE id = ?', [id]);
}

// ─── Transactions ─────────────────────────────────────────────────────────────

const TRANSACTION_JOIN = `
  SELECT t.*,
    c.name as category_name, c.icon as category_icon, c.color as category_color,
    a.name as account_name
  FROM transactions t
  LEFT JOIN categories c ON t.category_id = c.id
  LEFT JOIN accounts a ON t.account_id = a.id
`;

export async function getTransactions(opts: {
  limit?: number;
  offset?: number;
  startDate?: number;
  endDate?: number;
  categoryId?: number;
  accountId?: number;
  type?: string;
  source?: string;
  isConfirmed?: number;
  search?: string;
  minAmount?: number;
  maxAmount?: number;
}): Promise<Transaction[]> {
  const db = await getDatabase();
  const conditions: string[] = ['1=1'];
  const params: (string | number)[] = [];

  if (opts.startDate !== undefined) {
    conditions.push('t.date >= ?');
    params.push(opts.startDate);
  }
  if (opts.endDate !== undefined) {
    conditions.push('t.date <= ?');
    params.push(opts.endDate);
  }
  if (opts.categoryId !== undefined) {
    conditions.push('t.category_id = ?');
    params.push(opts.categoryId);
  }
  if (opts.accountId !== undefined) {
    conditions.push('t.account_id = ?');
    params.push(opts.accountId);
  }
  if (opts.type !== undefined) {
    conditions.push('t.type = ?');
    params.push(opts.type);
  }
  if (opts.source !== undefined) {
    conditions.push('t.source = ?');
    params.push(opts.source);
  }
  if (opts.isConfirmed !== undefined) {
    conditions.push('t.is_confirmed = ?');
    params.push(opts.isConfirmed);
  }
  if (opts.search) {
    conditions.push('(t.note LIKE ? OR t.merchant LIKE ? OR c.name LIKE ?)');
    const q = `%${opts.search}%`;
    params.push(q, q, q);
  }
  if (opts.minAmount !== undefined) {
    conditions.push('t.amount >= ?');
    params.push(opts.minAmount);
  }
  if (opts.maxAmount !== undefined) {
    conditions.push('t.amount <= ?');
    params.push(opts.maxAmount);
  }

  const where = conditions.join(' AND ');
  const limit = opts.limit !== undefined ? `LIMIT ${opts.limit}` : '';
  const offset = opts.offset !== undefined ? `OFFSET ${opts.offset}` : '';

  return db.getAllAsync<Transaction>(
    `${TRANSACTION_JOIN} WHERE ${where} ORDER BY t.date DESC, t.id DESC ${limit} ${offset}`,
    params
  );
}

export async function getTransactionById(id: number): Promise<Transaction | null> {
  const db = await getDatabase();
  return db.getFirstAsync<Transaction>(
    `${TRANSACTION_JOIN} WHERE t.id = ?`,
    [id]
  );
}

export async function insertTransaction(tx: Omit<Transaction, 'id' | 'created_at' | 'category_name' | 'category_icon' | 'category_color' | 'account_name'>): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO transactions
     (amount, type, category_id, account_id, to_account_id, note, merchant, date, source, sms_id, is_confirmed, confidence, raw_sms, is_recurring, recurring_interval)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tx.amount, tx.type, tx.category_id, tx.account_id,
      tx.to_account_id ?? null, tx.note ?? null, tx.merchant ?? null,
      tx.date, tx.source, tx.sms_id ?? null,
      tx.is_confirmed, tx.confidence, tx.raw_sms ?? null,
      tx.is_recurring, tx.recurring_interval ?? null,
    ]
  );

  // Update account balance
  if (tx.type === 'expense') {
    await updateAccountBalance(tx.account_id, -tx.amount);
  } else if (tx.type === 'income') {
    await updateAccountBalance(tx.account_id, tx.amount);
  } else if (tx.type === 'transfer' && tx.to_account_id) {
    await updateAccountBalance(tx.account_id, -tx.amount);
    await updateAccountBalance(tx.to_account_id, tx.amount);
  }

  // Update budget spent_amount
  if (tx.type === 'expense' && tx.is_confirmed) {
    const txDate = new Date(tx.date);
    await db.runAsync(
      `UPDATE budgets SET spent_amount = spent_amount + ?
       WHERE category_id = ? AND month = ? AND year = ?`,
      [tx.amount, tx.category_id, txDate.getMonth() + 1, txDate.getFullYear()]
    );
  }

  return result.lastInsertRowId;
}

export async function updateTransaction(tx: Transaction): Promise<void> {
  const db = await getDatabase();
  const old = await getTransactionById(tx.id);
  if (!old) return;

  // Reverse old balance effect
  if (old.type === 'expense' && old.is_confirmed) {
    await updateAccountBalance(old.account_id, old.amount);
  } else if (old.type === 'income' && old.is_confirmed) {
    await updateAccountBalance(old.account_id, -old.amount);
  }

  // Reverse old budget
  if (old.type === 'expense' && old.is_confirmed) {
    const oldDate = new Date(old.date);
    await db.runAsync(
      `UPDATE budgets SET spent_amount = MAX(0, spent_amount - ?)
       WHERE category_id = ? AND month = ? AND year = ?`,
      [old.amount, old.category_id, oldDate.getMonth() + 1, oldDate.getFullYear()]
    );
  }

  await db.runAsync(
    `UPDATE transactions
     SET amount=?, type=?, category_id=?, account_id=?, note=?, merchant=?, date=?,
         is_confirmed=?, is_recurring=?, recurring_interval=?
     WHERE id=?`,
    [tx.amount, tx.type, tx.category_id, tx.account_id, tx.note ?? null, tx.merchant ?? null,
     tx.date, tx.is_confirmed, tx.is_recurring, tx.recurring_interval ?? null, tx.id]
  );

  // Apply new balance effect
  if (tx.type === 'expense' && tx.is_confirmed) {
    await updateAccountBalance(tx.account_id, -tx.amount);
  } else if (tx.type === 'income' && tx.is_confirmed) {
    await updateAccountBalance(tx.account_id, tx.amount);
  }

  // Apply new budget
  if (tx.type === 'expense' && tx.is_confirmed) {
    const newDate = new Date(tx.date);
    await db.runAsync(
      `UPDATE budgets SET spent_amount = spent_amount + ?
       WHERE category_id = ? AND month = ? AND year = ?`,
      [tx.amount, tx.category_id, newDate.getMonth() + 1, newDate.getFullYear()]
    );
  }
}

export async function confirmTransaction(id: number): Promise<void> {
  const db = await getDatabase();
  const tx = await getTransactionById(id);
  if (!tx || tx.is_confirmed) return;

  await db.runAsync('UPDATE transactions SET is_confirmed = 1 WHERE id = ?', [id]);

  if (tx.type === 'expense') {
    await updateAccountBalance(tx.account_id, -tx.amount);
    const txDate = new Date(tx.date);
    await db.runAsync(
      `UPDATE budgets SET spent_amount = spent_amount + ?
       WHERE category_id = ? AND month = ? AND year = ?`,
      [tx.amount, tx.category_id, txDate.getMonth() + 1, txDate.getFullYear()]
    );
  } else if (tx.type === 'income') {
    await updateAccountBalance(tx.account_id, tx.amount);
  }
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = await getDatabase();
  const tx = await getTransactionById(id);
  if (!tx) return;

  if (tx.is_confirmed) {
    if (tx.type === 'expense') {
      await updateAccountBalance(tx.account_id, tx.amount);
      const txDate = new Date(tx.date);
      await db.runAsync(
        `UPDATE budgets SET spent_amount = MAX(0, spent_amount - ?)
         WHERE category_id = ? AND month = ? AND year = ?`,
        [tx.amount, tx.category_id, txDate.getMonth() + 1, txDate.getFullYear()]
      );
    } else if (tx.type === 'income') {
      await updateAccountBalance(tx.account_id, -tx.amount);
    }
  }

  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

export async function deleteTransactionsBulk(ids: number[]): Promise<void> {
  for (const id of ids) {
    await deleteTransaction(id);
  }
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export async function getMonthlySummary(month: number, year: number): Promise<MonthlySummary> {
  const db = await getDatabase();
  const start = new Date(year, month - 1, 1).getTime();
  const end = new Date(year, month, 0, 23, 59, 59, 999).getTime();

  const row = await db.getFirstAsync<MonthlySummary>(
    `SELECT
       COALESCE(SUM(CASE WHEN type='income' AND is_confirmed=1 THEN amount ELSE 0 END), 0) as total_income,
       COALESCE(SUM(CASE WHEN type='expense' AND is_confirmed=1 THEN amount ELSE 0 END), 0) as total_expense,
       COALESCE(SUM(CASE WHEN type='income' AND is_confirmed=1 THEN amount
                         WHEN type='expense' AND is_confirmed=1 THEN -amount ELSE 0 END), 0) as balance
     FROM transactions WHERE date >= ? AND date <= ?`,
    [start, end]
  );

  return row ?? { total_income: 0, total_expense: 0, balance: 0 };
}

export async function getCategorySpending(
  month: number,
  year: number,
  type: 'income' | 'expense' = 'expense'
): Promise<CategorySpending[]> {
  const db = await getDatabase();
  const start = new Date(year, month - 1, 1).getTime();
  const end = new Date(year, month, 0, 23, 59, 59, 999).getTime();

  const rows = await db.getAllAsync<Omit<CategorySpending, 'percentage'>>(
    `SELECT t.category_id, c.name as category_name, c.icon as category_icon,
            c.color as category_color, SUM(t.amount) as total
     FROM transactions t
     LEFT JOIN categories c ON t.category_id = c.id
     WHERE t.type = ? AND t.is_confirmed = 1 AND t.date >= ? AND t.date <= ?
     GROUP BY t.category_id
     ORDER BY total DESC`,
    [type, start, end]
  );

  const grandTotal = rows.reduce((acc, r) => acc + r.total, 0);
  return rows.map((r) => ({
    ...r,
    percentage: grandTotal > 0 ? (r.total / grandTotal) * 100 : 0,
  }));
}

export async function getDailySpending(days: number = 7): Promise<DailySpending[]> {
  const db = await getDatabase();
  const results: DailySpending[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const end = start + 86400000 - 1;

    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM transactions
       WHERE type='expense' AND is_confirmed=1 AND date >= ? AND date <= ?`,
      [start, end]
    );
    results.push({ date: start, total: row?.total ?? 0 });
  }

  return results;
}

export async function getMonthlyTrend(months: number = 6): Promise<Array<{ month: number; year: number; income: number; expense: number }>> {
  const db = await getDatabase();
  const results = [];
  const now = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = d.getMonth() + 1;
    const year = d.getFullYear();
    const summary = await getMonthlySummary(month, year);
    results.push({ month, year, income: summary.total_income, expense: summary.total_expense });
  }

  return results;
}

export async function getTopMerchants(month: number, year: number, limit: number = 5): Promise<Array<{ merchant: string; total: number; count: number }>> {
  const db = await getDatabase();
  const start = new Date(year, month - 1, 1).getTime();
  const end = new Date(year, month, 0, 23, 59, 59, 999).getTime();

  return db.getAllAsync(
    `SELECT merchant, SUM(amount) as total, COUNT(*) as count
     FROM transactions
     WHERE type='expense' AND is_confirmed=1 AND merchant IS NOT NULL
       AND merchant != '' AND date >= ? AND date <= ?
     GROUP BY merchant
     ORDER BY total DESC
     LIMIT ?`,
    [start, end, limit]
  );
}

export async function getPendingSmsCount(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM transactions WHERE source='sms' AND is_confirmed=0`
  );
  return row?.count ?? 0;
}

// ─── Budgets ──────────────────────────────────────────────────────────────────

export async function getBudgets(month: number, year: number): Promise<Budget[]> {
  const db = await getDatabase();
  return db.getAllAsync<Budget>(
    `SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM budgets b
     LEFT JOIN categories c ON b.category_id = c.id
     WHERE b.month = ? AND b.year = ?
     ORDER BY b.spent_amount DESC`,
    [month, year]
  );
}

export async function upsertBudget(
  categoryId: number, month: number, year: number, limitAmount: number
): Promise<void> {
  const db = await getDatabase();

  // Calculate current spending for this period
  const start = new Date(year, month - 1, 1).getTime();
  const end = new Date(year, month, 0, 23, 59, 59, 999).getTime();
  const spentRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total
     FROM transactions
     WHERE category_id = ? AND type = 'expense' AND is_confirmed = 1
       AND date >= ? AND date <= ?`,
    [categoryId, start, end]
  );

  await db.runAsync(
    `INSERT INTO budgets (category_id, month, year, limit_amount, spent_amount)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(category_id, month, year)
     DO UPDATE SET limit_amount = excluded.limit_amount`,
    [categoryId, month, year, limitAmount, spentRow?.total ?? 0]
  );
}

export async function deleteBudget(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
}

export async function getSuggestedBudget(categoryId: number): Promise<number> {
  const db = await getDatabase();
  const now = new Date();
  const results = [];

  for (let i = 1; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999).getTime();

    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM transactions
       WHERE category_id = ? AND type='expense' AND is_confirmed=1 AND date >= ? AND date <= ?`,
      [categoryId, start, end]
    );
    results.push(row?.total ?? 0);
  }

  const avg = results.reduce((a, b) => a + b, 0) / results.length;
  return Math.ceil(avg * 1.1 / 100) * 100; // Round up to nearest 100, +10% buffer
}

// ─── SMS Rules ────────────────────────────────────────────────────────────────

export async function getSmsRules(): Promise<SmsRule[]> {
  const db = await getDatabase();
  return db.getAllAsync<SmsRule>(
    'SELECT * FROM sms_rules ORDER BY priority DESC, id'
  );
}

export async function toggleSmsRule(id: number, isActive: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE sms_rules SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
}

export async function insertSmsRule(rule: Omit<SmsRule, 'id'>): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO sms_rules (sender_pattern, regex_amount, regex_merchant, regex_type, regex_account, bank_name, is_active, priority)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [rule.sender_pattern, rule.regex_amount, rule.regex_merchant ?? null,
     rule.regex_type ?? null, rule.regex_account ?? null,
     rule.bank_name ?? null, rule.is_active, rule.priority]
  );
  return result.lastInsertRowId;
}

export async function deleteSmsRule(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM sms_rules WHERE id = ?', [id]);
}

// ─── Export ───────────────────────────────────────────────────────────────────

export async function exportAllData(): Promise<{
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  budgets: Budget[];
  settings: Record<string, string>;
}> {
  const db = await getDatabase();
  const transactions = await db.getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY date DESC');
  const categories = await db.getAllAsync<Category>('SELECT * FROM categories');
  const accounts = await db.getAllAsync<Account>('SELECT * FROM accounts');
  const budgetsRaw = await db.getAllAsync<Budget>('SELECT * FROM budgets');
  const settings = await getAllSettings();

  return { transactions, categories, accounts, budgets: budgetsRaw, settings };
}

export async function smsIdExists(smsId: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM transactions WHERE sms_id = ?',
    [smsId]
  );
  return (row?.count ?? 0) > 0;
}
