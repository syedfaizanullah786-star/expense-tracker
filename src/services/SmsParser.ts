import { Platform } from 'react-native';
import { SmsRule } from '../database/queries';
import { categorizeMerchant, detectTransactionType } from './AutoCategorizer';

export interface ParsedTransaction {
  amount: number;
  type: 'income' | 'expense';
  merchant: string;
  description: string;
  accountLast4?: string;
  bankName?: string;
  date: number;
  confidence: number;
  rawSms: string;
  smsId: string;
  categoryName: string;
}

export interface SmsMessage {
  id: string;
  address: string;
  body: string;
  date: number;
}

// ─── Generic fallback patterns ───────────────────────────────────────────────

const GENERIC_PATTERNS = [
  // UPI payments: "paid Rs.450 to Swiggy via UPI"
  {
    regex: /(?:paid|sent)\s+(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)\s+(?:to|at)\s+([\w\s@]+?)(?:\s+via|\s+using|\s+on|\.|$)/i,
    type: 'expense' as const,
    amountGroup: 1,
    merchantGroup: 2,
  },
  // Received: "received Rs.5000 from ABC"
  {
    regex: /received\s+(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)\s+from\s+([\w\s@]+?)(?:\s+via|\s+on|\.|$)/i,
    type: 'income' as const,
    amountGroup: 1,
    merchantGroup: 2,
  },
  // Generic debit: "Rs.450 debited from your account"
  {
    regex: /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)\s+(?:has been\s+)?debited/i,
    type: 'expense' as const,
    amountGroup: 1,
    merchantGroup: -1,
  },
  // Generic credit: "Rs.5000 credited to your account"
  {
    regex: /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)\s+(?:has been\s+)?credited/i,
    type: 'income' as const,
    amountGroup: 1,
    merchantGroup: -1,
  },
  // Credit card usage: "XXXX card used for Rs.350 at Zomato"
  {
    regex: /card\s+used\s+for\s+(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)\s+at\s+([\w\s]+?)(?:\s+on|\.|$)/i,
    type: 'expense' as const,
    amountGroup: 1,
    merchantGroup: 2,
  },
];

// Senders that are bank/financial SMS (not spam)
const FINANCIAL_SENDER_PATTERNS = [
  /^[A-Z]{2}-[A-Z]+$/i,     // Regex DLT format: XX-BANKNAME
  /^[A-Z]{6}$/i,             // 6-char sender codes like HDFCBK
  /bank/i,
  /sbi/i,
  /hdfc/i,
  /icici/i,
  /axis/i,
  /kotak/i,
  /paytm/i,
  /phonepe/i,
  /gpay/i,
  /amazon pay/i,
  /mobikwik/i,
  /freecharge/i,
  /ola money/i,
];

function isFinancialSms(address: string, body: string): boolean {
  const isFinancialSender = FINANCIAL_SENDER_PATTERNS.some((p) => p.test(address));
  if (!isFinancialSender) return false;

  const bodyLower = body.toLowerCase();
  const financialKeywords = [
    'debited', 'credited', 'balance', 'transaction', 'rs.', 'rs ', 'inr ',
    '₹', 'payment', 'paid', 'received', 'withdrawn', 'deposited', 'upi',
    'neft', 'imps', 'rtgs', 'atm', 'purchase', 'card', 'emi',
  ];

  return financialKeywords.some((kw) => bodyLower.includes(kw));
}

function parseAmount(raw: string): number {
  return parseFloat(raw.replace(/,/g, ''));
}

function extractDateFromSms(body: string, fallbackDate: number): number {
  // DD/MM/YY or DD-MM-YY or DD-MM-YYYY
  const dateRegex = /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/;
  const match = body.match(dateRegex);

  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    let year = parseInt(match[3], 10);
    if (year < 100) year += 2000;

    const date = new Date(year, month, day);
    if (!isNaN(date.getTime()) && date.getTime() > 0) {
      return date.getTime();
    }
  }

  return fallbackDate;
}

function cleanMerchant(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s@&\-\.]/g, '')
    .substring(0, 60);
}

export function parseSmsByRule(
  sms: SmsMessage,
  rule: SmsRule
): ParsedTransaction | null {
  const { body, address, date, id } = sms;

  // Check sender pattern
  if (!address.toLowerCase().includes(rule.sender_pattern.toLowerCase())) {
    return null;
  }

  try {
    // Extract amount
    const amountRegex = new RegExp(rule.regex_amount, 'i');
    const amountMatch = body.match(amountRegex);
    if (!amountMatch) return null;

    const amount = parseAmount(amountMatch[1]);
    if (isNaN(amount) || amount <= 0) return null;

    // Extract type
    let txType: 'income' | 'expense' = 'expense';
    if (rule.regex_type) {
      const typeRegex = new RegExp(rule.regex_type, 'i');
      const typeMatch = body.match(typeRegex);
      if (typeMatch) {
        const typeStr = typeMatch[1].toLowerCase();
        if (['credited', 'credit', 'received', 'deposited'].includes(typeStr)) {
          txType = 'income';
        }
      }
    } else {
      txType = detectTransactionType(body) ?? 'expense';
    }

    // Extract merchant
    let merchant = '';
    if (rule.regex_merchant) {
      const merchantRegex = new RegExp(rule.regex_merchant, 'i');
      const merchantMatch = body.match(merchantRegex);
      if (merchantMatch) {
        merchant = cleanMerchant(merchantMatch[1]);
      }
    }

    // Extract account last 4
    let accountLast4: string | undefined;
    if (rule.regex_account) {
      const accRegex = new RegExp(rule.regex_account, 'i');
      const accMatch = body.match(accRegex);
      if (accMatch) {
        accountLast4 = accMatch[1];
      }
    }

    // Get category
    const categorization = categorizeMerchant(merchant, body, txType);

    // Calculate confidence
    let confidence = 0.7;
    if (merchant) confidence += 0.1;
    if (accountLast4) confidence += 0.05;
    if (rule.bank_name) confidence += 0.05;
    confidence = Math.min(confidence + (categorization.confidence - 0.3) * 0.1, 0.99);

    return {
      amount,
      type: txType,
      merchant,
      description: body.substring(0, 100),
      accountLast4,
      bankName: rule.bank_name,
      date: extractDateFromSms(body, date),
      confidence,
      rawSms: body,
      smsId: id,
      categoryName: categorization.categoryName,
    };
  } catch {
    return null;
  }
}

export function parseSmsByGenericPattern(sms: SmsMessage): ParsedTransaction | null {
  const { body, date, id } = sms;

  if (!isFinancialSms(sms.address, body)) return null;

  for (const pattern of GENERIC_PATTERNS) {
    try {
      const match = body.match(pattern.regex);
      if (!match) continue;

      const amount = parseAmount(match[pattern.amountGroup]);
      if (isNaN(amount) || amount <= 0) continue;

      const merchant =
        pattern.merchantGroup > 0 ? cleanMerchant(match[pattern.merchantGroup]) : '';

      const categorization = categorizeMerchant(merchant, body, pattern.type);

      return {
        amount,
        type: pattern.type,
        merchant,
        description: body.substring(0, 100),
        date: extractDateFromSms(body, date),
        confidence: merchant ? 0.65 : 0.5,
        rawSms: body,
        smsId: id,
        categoryName: categorization.categoryName,
      };
    } catch {
      continue;
    }
  }

  return null;
}

export function parseSingleSms(
  sms: SmsMessage,
  rules: SmsRule[]
): ParsedTransaction | null {
  // Try bank-specific rules first (ordered by priority)
  const activeRules = rules.filter((r) => r.is_active);
  for (const rule of activeRules) {
    const result = parseSmsByRule(sms, rule);
    if (result) return result;
  }

  // Fallback to generic patterns
  return parseSmsByGenericPattern(sms);
}

// SMS reading is done via native module (expo-sms on Android)
// This module bridges the Android ContentResolver for SMS
export async function readSmsInbox(
  daysBack: number = 90
): Promise<SmsMessage[]> {
  if (Platform.OS !== 'android') return [];

  try {
    // Dynamic import to avoid errors on iOS
    const SmsAndroid = (await import('../utils/SmsAndroid')).default;
    const cutoffDate = Date.now() - daysBack * 24 * 60 * 60 * 1000;
    return await SmsAndroid.getAllSms(cutoffDate);
  } catch {
    return [];
  }
}

export async function parseSmsInBatches(
  messages: SmsMessage[],
  rules: SmsRule[],
  onProgress: (parsed: number, total: number) => void,
  batchSize: number = 50
): Promise<ParsedTransaction[]> {
  const results: ParsedTransaction[] = [];
  const total = messages.length;

  for (let i = 0; i < total; i += batchSize) {
    const batch = messages.slice(i, i + batchSize);

    await new Promise<void>((resolve) => {
      setTimeout(() => {
        for (const sms of batch) {
          const parsed = parseSingleSms(sms, rules);
          if (parsed) results.push(parsed);
        }
        onProgress(Math.min(i + batchSize, total), total);
        resolve();
      }, 0);
    });
  }

  return results;
}
