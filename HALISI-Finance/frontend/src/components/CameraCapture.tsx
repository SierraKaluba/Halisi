import React, { useRef, useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';

export function CameraCapture({ onCapture, disabled, buttonTitle = 'Prendre un selfie' }: { onCapture: (uri: string) => void; disabled?: boolean; buttonTitle?: string }) {
  const [visible, setVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = async () => {
    setError('');
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) { setError('Autorisez l’accès à la caméra dans les réglages.'); return; }
    }
    setVisible(true);
  };

  const capture = async () => {
    if (!camera.current) return;
    setBusy(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.85 });
      if (!photo?.uri) throw new Error('Photo indisponible.');
      setVisible(false); onCapture(photo.uri);
    } catch { setError('La photo n’a pas pu être prise. Réessayez.'); }
    finally { setBusy(false); }
  };

  return <>
    <Button title={buttonTitle} onPress={open} disabled={disabled} secondary />
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <Modal visible={visible} animationType="slide" onRequestClose={() => setVisible(false)}>
      <View style={styles.modal}>
        <Text style={styles.modalTitle}>Selfie de face</Text>
        <CameraView ref={camera} style={styles.camera} facing="front" />
        <Text style={styles.hint}>Placez votre visage au centre, avec un bon éclairage.</Text>
        <Button title={busy ? 'Capture en cours…' : 'Capturer'} busy={busy} onPress={capture} />
        <Pressable onPress={() => setVisible(false)} style={styles.cancel}><Text style={styles.cancelText}>Annuler</Text></Pressable>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  modal: { flex: 1, backgroundColor: '#f4f6f2', padding: 18, paddingTop: 44, justifyContent: 'center' },
  modalTitle: { color: '#17372a', fontSize: 20, fontWeight: '800', marginBottom: 14 },
  camera: { height: '62%', borderRadius: 18, overflow: 'hidden' },
  hint: { color: '#40574b', lineHeight: 21, marginVertical: 13 },
  cancel: { alignItems: 'center', padding: 12 },
  cancelText: { color: '#52655b', fontWeight: '600' },
  error: { color: '#ad3737', fontSize: 12, lineHeight: 17, marginTop: 5 },
});
