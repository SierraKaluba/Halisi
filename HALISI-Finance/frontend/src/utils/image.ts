import * as ImageManipulator from 'expo-image-manipulator';
export async function prepareImage(uri: string): Promise<string> {
  const result = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 640, height: 640 } }], { compress: 0.72, format: ImageManipulator.SaveFormat.JPEG, base64: true });
  if (!result.base64) throw new Error('Impossible de préparer la photo. Réessayez.');
  return result.base64.replace(/\s/g, '');
}
