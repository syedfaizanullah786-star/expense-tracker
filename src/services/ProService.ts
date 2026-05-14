import { getSetting, setSetting } from '../database/queries';

const PRO_PRODUCT_ID = 'com.rupeesense.app.pro_annual';

export interface ProStatus {
  isPro: boolean;
  purchaseId?: string;
}

export async function getProStatus(): Promise<ProStatus> {
  const isPro = await getSetting('is_pro');
  const purchaseId = await getSetting('pro_purchase_id');
  return {
    isPro: isPro === 'true',
    purchaseId: purchaseId ?? undefined,
  };
}

export async function purchasePro(): Promise<boolean> {
  try {
    const InAppPurchases = await import('expo-in-app-purchases');
    await InAppPurchases.connectAsync();

    const { responseCode, results } = await InAppPurchases.getProductsAsync([PRO_PRODUCT_ID]);

    if (responseCode !== InAppPurchases.IAPResponseCode.OK || !results?.length) {
      return false;
    }

    await InAppPurchases.purchaseItemAsync(PRO_PRODUCT_ID);

    // Listen for purchase result
    return new Promise((resolve) => {
      InAppPurchases.setPurchaseListener(async ({ responseCode: rc, results: pr, errorCode }) => {
        if (rc === InAppPurchases.IAPResponseCode.OK && pr?.length) {
          const purchase = pr[0];
          if (!purchase.acknowledged) {
            await InAppPurchases.finishTransactionAsync(purchase, true);
          }
          await setSetting('is_pro', 'true');
          await setSetting('pro_purchase_id', purchase.orderId ?? 'purchased');
          await InAppPurchases.disconnectAsync();
          resolve(true);
        } else {
          await InAppPurchases.disconnectAsync();
          resolve(false);
        }
      });
    });
  } catch {
    return false;
  }
}

export async function restorePurchases(): Promise<boolean> {
  try {
    const InAppPurchases = await import('expo-in-app-purchases');
    await InAppPurchases.connectAsync();
    const { responseCode, results } = await InAppPurchases.getPurchaseHistoryAsync();

    if (responseCode === InAppPurchases.IAPResponseCode.OK && results?.length) {
      const proPurchase = results.find((p) => p.productId === PRO_PRODUCT_ID);
      if (proPurchase) {
        await setSetting('is_pro', 'true');
        await setSetting('pro_purchase_id', proPurchase.orderId ?? 'restored');
        await InAppPurchases.disconnectAsync();
        return true;
      }
    }

    await InAppPurchases.disconnectAsync();
    return false;
  } catch {
    return false;
  }
}

// Feature gates
export const PRO_FEATURES = {
  UNLIMITED_ACCOUNTS: 'unlimited_accounts',
  FULL_REPORTS: 'full_reports',
  ADVANCED_CHARTS: 'advanced_charts',
  CUSTOM_SMS_RULES: 'custom_sms_rules',
  CSV_EXPORT: 'csv_export',
} as const;

export async function canUseFeature(feature: string, accountCount?: number): Promise<boolean> {
  const { isPro } = await getProStatus();
  if (isPro) return true;

  switch (feature) {
    case PRO_FEATURES.UNLIMITED_ACCOUNTS:
      return (accountCount ?? 0) < 1;
    case PRO_FEATURES.FULL_REPORTS:
    case PRO_FEATURES.ADVANCED_CHARTS:
    case PRO_FEATURES.CSV_EXPORT:
    case PRO_FEATURES.CUSTOM_SMS_RULES:
      return false;
    default:
      return true;
  }
}
