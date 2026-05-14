import * as Notifications from 'expo-notifications';
import { AppState, AppStateStatus, Platform } from 'react-native';
import {
  getCategories,
  getAccounts,
  getSmsRules,
  getSetting,
  setSetting,
  insertTransaction,
  smsIdExists,
  getPendingSmsCount,
} from '../database/queries';
import { parseSingleSms, readSmsInbox } from './SmsParser';
import { getCategoryIdByName } from './AutoCategorizer';

let monitorInterval: ReturnType<typeof setInterval> | null = null;
let appStateSubscription: { remove: () => void } | null = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: true,
  }),
});

export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('sms_transactions', {
      name: 'SMS Transactions',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250],
      lightColor: '#1B5E20',
    });
    await Notifications.setNotificationChannelAsync('budget_alerts', {
      name: 'Budget Alerts',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 500, 200, 500],
      lightColor: '#FB8C00',
    });
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Daily Reminders',
      importance: Notifications.AndroidImportance.LOW,
      vibrationPattern: [0, 100],
      lightColor: '#1E88E5',
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function scanAndImportNewSms(): Promise<void> {
  const smsEnabled = await getSetting('sms_sync_enabled');
  if (smsEnabled !== 'true') return;

  const lastScanned = parseInt((await getSetting('sms_last_scanned')) ?? '0', 10);
  const now = Date.now();

  const messages = await readSmsInbox(7); // Check last 7 days for new
  const newMessages = messages.filter((m) => m.date > lastScanned);

  if (newMessages.length === 0) {
    await setSetting('sms_last_scanned', now.toString());
    return;
  }

  const [rules, categories, accounts] = await Promise.all([
    getSmsRules(),
    getCategories(),
    getAccounts(),
  ]);

  const defaultAccount = accounts[0];
  if (!defaultAccount) return;

  let pendingCount = 0;

  for (const sms of newMessages) {
    const alreadyExists = await smsIdExists(sms.id);
    if (alreadyExists) continue;

    const parsed = parseSingleSms(sms, rules);
    if (!parsed) continue;

    const categoryId = getCategoryIdByName(parsed.categoryName, categories);
    if (!categoryId) continue;

    // Find account matching last 4 digits if available
    let accountId = defaultAccount.id;
    if (parsed.accountLast4) {
      const matchedAcc = accounts.find(
        (a) => a.account_last4 === parsed.accountLast4
      );
      if (matchedAcc) accountId = matchedAcc.id;
    }

    const isAutoConfirmed = parsed.confidence >= 0.8;

    await insertTransaction({
      amount: parsed.amount,
      type: parsed.type,
      category_id: categoryId,
      account_id: accountId,
      merchant: parsed.merchant,
      note: parsed.description.substring(0, 100),
      date: parsed.date,
      source: 'sms',
      sms_id: parsed.smsId,
      is_confirmed: isAutoConfirmed ? 1 : 0,
      confidence: parsed.confidence,
      raw_sms: parsed.rawSms,
      is_recurring: 0,
    });

    if (!isAutoConfirmed) {
      pendingCount++;
      const amount = `₹${parsed.amount.toLocaleString('en-IN')}`;
      const merchant = parsed.merchant || 'Unknown merchant';

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `New transaction detected`,
          body: `${amount} at ${merchant} — tap to confirm`,
          data: { type: 'sms_transaction', smsId: parsed.smsId },
          categoryIdentifier: 'sms_transactions',
        },
        trigger: null,
      });
    }
  }

  await setSetting('sms_last_scanned', now.toString());

  if (pendingCount > 0) {
    const total = await getPendingSmsCount();
    await Notifications.setBadgeCountAsync(total);
  }
}

export async function startSmsMonitor(): Promise<void> {
  await scanAndImportNewSms();

  // Scan every 15 minutes when app is active
  if (monitorInterval) clearInterval(monitorInterval);
  monitorInterval = setInterval(scanAndImportNewSms, 15 * 60 * 1000);

  // Also scan on app foreground
  if (appStateSubscription) appStateSubscription.remove();
  let lastState: AppStateStatus = AppState.currentState;
  appStateSubscription = AppState.addEventListener('change', (nextState) => {
    if (lastState !== 'active' && nextState === 'active') {
      scanAndImportNewSms();
    }
    lastState = nextState;
  });
}

export function stopSmsMonitor(): void {
  if (monitorInterval) {
    clearInterval(monitorInterval);
    monitorInterval = null;
  }
  if (appStateSubscription) {
    appStateSubscription.remove();
    appStateSubscription = null;
  }
}

export async function scheduleDailyReminder(time: string): Promise<void> {
  // Cancel existing
  await Notifications.cancelAllScheduledNotificationsAsync();

  const [hours, minutes] = time.split(':').map(Number);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '💰 Log your expenses',
      body: "Don't forget to track today's spending!",
      categoryIdentifier: 'reminders',
    },
    trigger: {
      hour: hours,
      minute: minutes,
      repeats: true,
    },
  });
}

export async function sendBudgetAlert(
  categoryName: string,
  spent: number,
  limit: number
): Promise<void> {
  const percentage = (spent / limit) * 100;
  const remaining = limit - spent;
  const emoji = percentage >= 100 ? '🔴' : '🟡';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${emoji} Budget Alert: ${categoryName}`,
      body:
        percentage >= 100
          ? `You've exceeded your ₹${limit.toLocaleString('en-IN')} budget by ₹${Math.abs(remaining).toLocaleString('en-IN')}!`
          : `₹${remaining.toLocaleString('en-IN')} remaining in ${categoryName} budget (${Math.round(percentage)}% used)`,
      categoryIdentifier: 'budget_alerts',
      data: { type: 'budget_alert', category: categoryName },
    },
    trigger: null,
  });
}
