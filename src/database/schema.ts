export const DB_NAME = 'rupeesense.db';
export const DB_VERSION = 1;

export const CREATE_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'tag',
    color TEXT NOT NULL DEFAULT '#607D8B',
    type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'both')),
    is_custom INTEGER NOT NULL DEFAULT 0,
    budget_limit REAL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
  );

  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('bank', 'wallet', 'cash', 'credit_card')),
    balance REAL NOT NULL DEFAULT 0,
    bank_name TEXT,
    account_last4 TEXT,
    color TEXT NOT NULL DEFAULT '#1B5E20',
    icon TEXT NOT NULL DEFAULT 'bank',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'transfer')),
    category_id INTEGER NOT NULL,
    account_id INTEGER NOT NULL,
    to_account_id INTEGER,
    note TEXT,
    merchant TEXT,
    date INTEGER NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    source TEXT NOT NULL DEFAULT 'manual' CHECK(source IN ('manual', 'sms', 'recurring')),
    sms_id TEXT,
    is_confirmed INTEGER NOT NULL DEFAULT 1,
    confidence REAL NOT NULL DEFAULT 1.0,
    raw_sms TEXT,
    is_recurring INTEGER NOT NULL DEFAULT 0,
    recurring_interval TEXT CHECK(recurring_interval IN ('daily', 'weekly', 'monthly', NULL)),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (account_id) REFERENCES accounts(id),
    FOREIGN KEY (to_account_id) REFERENCES accounts(id)
  );

  CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    limit_amount REAL NOT NULL,
    spent_amount REAL NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
    UNIQUE(category_id, month, year),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS sms_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_pattern TEXT NOT NULL,
    regex_amount TEXT NOT NULL,
    regex_merchant TEXT,
    regex_type TEXT,
    regex_account TEXT,
    regex_date TEXT,
    bank_name TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    priority INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
  );

  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);
  CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(source);
  CREATE INDEX IF NOT EXISTS idx_transactions_confirmed ON transactions(is_confirmed);
  CREATE INDEX IF NOT EXISTS idx_budgets_month_year ON budgets(month, year);
`;

export const DEFAULT_CATEGORIES = [
  // Expense categories
  { name: 'Food & Dining', icon: 'food', color: '#E53935', type: 'expense', sort_order: 1 },
  { name: 'Transport', icon: 'car', color: '#8E24AA', type: 'expense', sort_order: 2 },
  { name: 'Shopping', icon: 'shopping', color: '#F57F17', type: 'expense', sort_order: 3 },
  { name: 'Entertainment', icon: 'movie', color: '#D81B60', type: 'expense', sort_order: 4 },
  { name: 'Health', icon: 'hospital-box', color: '#00897B', type: 'expense', sort_order: 5 },
  { name: 'Bills & Utilities', icon: 'lightning-bolt', color: '#5E35B1', type: 'expense', sort_order: 6 },
  { name: 'Groceries', icon: 'basket', color: '#43A047', type: 'expense', sort_order: 7 },
  { name: 'Education', icon: 'school', color: '#1E88E5', type: 'expense', sort_order: 8 },
  { name: 'Travel', icon: 'airplane', color: '#00ACC1', type: 'expense', sort_order: 9 },
  { name: 'Personal Care', icon: 'face-man', color: '#FB8C00', type: 'expense', sort_order: 10 },
  { name: 'Home', icon: 'home', color: '#6D4C41', type: 'expense', sort_order: 11 },
  { name: 'Investment', icon: 'chart-line', color: '#558B2F', type: 'expense', sort_order: 12 },
  { name: 'Insurance', icon: 'shield', color: '#0277BD', type: 'expense', sort_order: 13 },
  { name: 'EMI', icon: 'credit-card', color: '#C62828', type: 'expense', sort_order: 14 },
  { name: 'Other', icon: 'dots-horizontal', color: '#78909C', type: 'expense', sort_order: 15 },
  // Income categories
  { name: 'Salary', icon: 'briefcase', color: '#2E7D32', type: 'income', sort_order: 1 },
  { name: 'Freelance', icon: 'laptop', color: '#1565C0', type: 'income', sort_order: 2 },
  { name: 'Business', icon: 'store', color: '#6A1B9A', type: 'income', sort_order: 3 },
  { name: 'Investment Returns', icon: 'trending-up', color: '#00695C', type: 'income', sort_order: 4 },
  { name: 'Rental', icon: 'home-city', color: '#4527A0', type: 'income', sort_order: 5 },
  { name: 'Gift', icon: 'gift', color: '#AD1457', type: 'income', sort_order: 6 },
  { name: 'Refund', icon: 'cash-refund', color: '#558B2F', type: 'income', sort_order: 7 },
  { name: 'Other Income', icon: 'dots-horizontal-circle', color: '#37474F', type: 'income', sort_order: 8 },
];

export const DEFAULT_SMS_RULES = [
  {
    sender_pattern: 'SBI',
    regex_amount: 'Rs\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:at|to|towards)\\s+([A-Z][\\w\\s]+?)(?:\\s+on|\\s+Ref|\\s*$)',
    regex_type: '(debited|credited)',
    regex_account: 'a\\/c\\s*(?:no\\.?\\s*)?[Xx*]+(\\d{4})',
    bank_name: 'State Bank of India',
    priority: 10,
  },
  {
    sender_pattern: 'HDFCBK',
    regex_amount: 'Rs\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:at|to)\\s+([A-Z][\\w\\s&]+?)(?:\\s+on|\\s+Info|\\.|$)',
    regex_type: '(debited|credited)',
    regex_account: 'A\\/C\\s*[Xx*]+(\\d{4})',
    bank_name: 'HDFC Bank',
    priority: 10,
  },
  {
    sender_pattern: 'ICICIB',
    regex_amount: 'INR\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:at|to)\\s+([A-Z][\\w\\s]+?)(?:\\.|\\s+on|\\s+Ref|$)',
    regex_type: '(debited|credited)',
    regex_account: 'Acct\\s*[Xx*]+(\\d{2})',
    bank_name: 'ICICI Bank',
    priority: 10,
  },
  {
    sender_pattern: 'AXISBK',
    regex_amount: 'INR\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:at|to)\\s+([\\w\\s]+?)(?:\\s+on|\\s+Ref|\\.|$)',
    regex_type: '(debited|credited)',
    regex_account: 'A\\/c\\s*(?:no\\.?\\s*)?[Xx*]+(\\d{4})',
    bank_name: 'Axis Bank',
    priority: 10,
  },
  {
    sender_pattern: 'KOTAK',
    regex_amount: 'Rs\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:at|to)\\s+([\\w\\s]+?)(?:\\.|\\s+on|$)',
    regex_type: '(debited|credited)',
    regex_account: 'account\\s*[Xx*]+(\\d{4})',
    bank_name: 'Kotak Bank',
    priority: 10,
  },
  {
    sender_pattern: 'PAYTMB',
    regex_amount: 'Rs\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:paid to|received from)\\s+([\\w\\s@]+?)(?:\\s+via|\\.|$)',
    regex_type: '(paid|received)',
    regex_account: null,
    bank_name: 'Paytm',
    priority: 8,
  },
  {
    sender_pattern: 'PHONEPE',
    regex_amount: 'Rs\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:paid to|received from)\\s+([\\w\\s@]+?)(?:\\s+via|\\.|$)',
    regex_type: '(paid|received|debited|credited)',
    regex_account: null,
    bank_name: 'PhonePe',
    priority: 8,
  },
  {
    sender_pattern: 'GPAY',
    regex_amount: 'Rs\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)',
    regex_merchant: '(?:paid to|received from|sent to)\\s+([\\w\\s@\\.]+?)(?:\\s+via|\\s+using|\\.|$)',
    regex_type: '(paid|received|sent)',
    regex_account: null,
    bank_name: 'Google Pay',
    priority: 8,
  },
];

export const DEFAULT_SETTINGS = [
  { key: 'onboarding_complete', value: 'false' },
  { key: 'is_pro', value: 'false' },
  { key: 'currency', value: 'INR' },
  { key: 'language', value: 'en' },
  { key: 'theme', value: 'system' },
  { key: 'sms_sync_enabled', value: 'false' },
  { key: 'sms_last_scanned', value: '0' },
  { key: 'app_lock_enabled', value: 'false' },
  { key: 'app_lock_type', value: 'none' },
  { key: 'daily_reminder_enabled', value: 'false' },
  { key: 'daily_reminder_time', value: '21:00' },
  { key: 'weekly_summary_enabled', value: 'true' },
  { key: 'budget_alerts_enabled', value: 'true' },
  { key: 'haptics_enabled', value: 'true' },
  { key: 'pro_purchase_id', value: '' },
];
