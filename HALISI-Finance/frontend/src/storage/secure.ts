import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ID = 'halisi_identifier';
const SIG = 'halisi_signature';
let browserCredentials: { identifier: string; signature: string } | null = null;

export async function saveCredentials(identifier: string, signature: string) {
  if (Platform.OS === 'web') {
    // SecureStore is native-only. Browser demo credentials live in memory for this tab.
    browserCredentials = { identifier, signature };
    return;
  }
  await SecureStore.setItemAsync(ID, identifier);
  await SecureStore.setItemAsync(SIG, signature);
}

export async function getCredentials() {
  if (Platform.OS === 'web') return browserCredentials;
  const [identifier, signature] = await Promise.all([SecureStore.getItemAsync(ID), SecureStore.getItemAsync(SIG)]);
  return identifier && signature ? { identifier, signature } : null;
}
