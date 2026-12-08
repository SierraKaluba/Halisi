import * as SecureStore from 'expo-secure-store';
const ID = 'halisi_identifier';
const SIG = 'halisi_signature';
export async function saveCredentials(identifier: string, signature: string) {
  await SecureStore.setItemAsync(ID, identifier);
  await SecureStore.setItemAsync(SIG, signature);
}
export async function getCredentials() {
  const [identifier, signature] = await Promise.all([SecureStore.getItemAsync(ID), SecureStore.getItemAsync(SIG)]);
  return identifier && signature ? { identifier, signature } : null;
}
