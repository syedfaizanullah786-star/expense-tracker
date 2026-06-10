import * as SQLite from 'expo-sqlite';
import {
  CREATE_TABLES_SQL,
  DEFAULT_CATEGORIES,
  DEFAULT_SMS_RULES,
  DEFAULT_SETTINGS,
} from './schema';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('rupeesense.db');
  await initializeDatabase(db);
  return db;
}

async function initializeDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync('PRAGMA journal_mode = WAL;');
  await database.execAsync('PRAGMA foreign_keys = ON;');

  // Create tables
  const statements = CREATE_TABLES_SQL.split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const statement of statements) {
    await database.execAsync(statement + ';');
  }

  // Check if already seeded
  const categoryCount = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM categories'
  );

  if (categoryCount && categoryCount.count === 0) {
    await seedDefaultData(database);
  }

  // Check settings seed
  const settingsCount = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM settings'
  );

  if (settingsCount && settingsCount.count === 0) {
    await seedSettings(database);
  }
}

async function seedDefaultData(database: SQLite.SQLiteDatabase): Promise<void> {
  // Seed categories
  for (const cat of DEFAULT_CATEGORIES) {
    await database.runAsync(
      `INSERT INTO categories (name, icon, color, type, is_custom, sort_order)
       VALUES (?, ?, ?, ?, 0, ?)`,
      [cat.name, cat.icon, cat.color, cat.type, cat.sort_order]
    );
  }

  // Seed default account
  await database.runAsync(
    `INSERT INTO accounts (name, type, balance, color, icon)
     VALUES (?, ?, ?, ?, ?)`,
    ['Cash', 'cash', 0, '#43A047', 'cash']
  );

  // Seed SMS rules
  for (const rule of DEFAULT_SMS_RULES) {
    await database.runAsync(
      `INSERT INTO sms_rules
       (sender_pattern, regex_amount, regex_merchant, regex_type, regex_account, bank_name, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        rule.sender_pattern,
        rule.regex_amount,
        rule.regex_merchant ?? null,
        rule.regex_type ?? null,
        rule.regex_account ?? null,
        rule.bank_name ?? null,
        rule.priority,
      ]
    );
  }
}

async function seedSettings(database: SQLite.SQLiteDatabase): Promise<void> {
  for (const setting of DEFAULT_SETTINGS) {
    await database.runAsync(
      `INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`,
      [setting.key, setting.value]
    );
  }
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}
