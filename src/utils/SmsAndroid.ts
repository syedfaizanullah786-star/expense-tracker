import { NativeModules, Platform } from 'react-native';
import { SmsMessage } from '../services/SmsParser';

// Android SMS reading via ContentResolver bridge
// This requires the READ_SMS permission to be granted

const { SmsModule } = NativeModules;

const SmsAndroid = {
  async getAllSms(fromDate: number = 0): Promise<SmsMessage[]> {
    if (Platform.OS !== 'android') return [];

    if (SmsModule && typeof SmsModule.getAllSms === 'function') {
      try {
        const messages = await SmsModule.getAllSms(fromDate.toString());
        return messages as SmsMessage[];
      } catch {
        return [];
      }
    }

    // Fallback: use expo-sms if native module not available
    return [];
  },

  async requestPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    try {
      const { PermissionsAndroid } = await import('react-native');
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        {
          title: 'SMS Permission Required',
          message:
            'RupeeSense reads your bank SMS messages on-device to automatically track your expenses. Your SMS data never leaves your phone.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'Allow',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  },

  async checkPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    try {
      const { PermissionsAndroid } = await import('react-native');
      const result = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_SMS
      );
      return result;
    } catch {
      return false;
    }
  },
};

export default SmsAndroid;
