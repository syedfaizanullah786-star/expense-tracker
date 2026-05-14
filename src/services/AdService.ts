import { Platform } from 'react-native';

// AdMob test IDs for development — replace with real IDs via eas.json env vars
const TEST_BANNER_ID = Platform.OS === 'android'
  ? 'ca-app-pub-3940256099942544/6300978111'
  : 'ca-app-pub-3940256099942544/2934735716';

const TEST_INTERSTITIAL_ID = Platform.OS === 'android'
  ? 'ca-app-pub-3940256099942544/1033173712'
  : 'ca-app-pub-3940256099942544/4411468910';

export const ADMOB_CONFIG = {
  bannerId: process.env.ADMOB_BANNER_ID ?? TEST_BANNER_ID,
  interstitialId: process.env.ADMOB_INTERSTITIAL_ID ?? TEST_INTERSTITIAL_ID,
};

let interstitialAd: unknown = null;
let interstitialLoaded = false;
let interstitialShownThisSession = false;

export async function initializeAds(): Promise<void> {
  try {
    const { MobileAds } = await import('react-native-google-mobile-ads');
    await MobileAds().initialize();
    await preloadInterstitial();
  } catch {
    // AdMob not available in dev builds without google-services.json
  }
}

async function preloadInterstitial(): Promise<void> {
  try {
    const { InterstitialAd, AdEventType } = await import('react-native-google-mobile-ads');
    const ad = InterstitialAd.createForAdRequest(ADMOB_CONFIG.interstitialId, {
      requestNonPersonalizedAdsOnly: true,
    });

    ad.addAdEventListener(AdEventType.LOADED, () => {
      interstitialLoaded = true;
      interstitialAd = ad;
    });

    ad.addAdEventListener(AdEventType.CLOSED, () => {
      interstitialLoaded = false;
      interstitialAd = null;
      preloadInterstitial(); // Preload next one
    });

    ad.load();
  } catch {
    // Silent fail
  }
}

export async function showInterstitialOnExport(isPro: boolean): Promise<void> {
  if (isPro) return; // Pro users don't see ads
  if (interstitialShownThisSession) return;
  if (!interstitialLoaded || !interstitialAd) return;

  try {
    (interstitialAd as { show: () => void }).show();
    interstitialShownThisSession = true;
  } catch {
    // Silent fail
  }
}

export function resetSessionAdState(): void {
  interstitialShownThisSession = false;
}
