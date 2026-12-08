import React, { useRef, useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
export function CameraCapture({ onCapture, disabled }: { onCapture: (uri: string) => void; disabled?: boolean }) {
  const [visible, setVisible] = useState(false); const [permission, requestPermission] = useCameraPermissions(); const camera = useRef<CameraView>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const open = async () => { setError(''); if (!permission?.granted) { const result = await requestPermission(); if (!result.granted) { setError('Autorisez l’accès à la caméra dans les réglages.'); return; } } setVisible(true); };
  const capture = async () => { if (!camera.current) return; setBusy(true); try { const photo = await camera.current.takePictureAsync({ quality: 0.85 }); if (!photo?.uri) throw new Error('Photo indisponible.'); setVisible(false); onCapture(photo.uri); } catch { setError('Photo impossible. Réessayez.'); } finally { setBusy(false); } };
  return <><Button title="Prendre un selfie" onPress={open} disabled={disabled} secondary /><Text style={styles.error}>{error}</Text>
    <Modal visible={visible} animationType="slide" onRequestClose={() => setVisible(false)}><View style={styles.modal}><CameraView ref={camera} style={styles.camera} facing="front" /><Text style={styles.hint}>Placez votre visage de face dans le cadre, avec un bon éclairage.</Text><Button title={busy ? 'Capture…' : 'Capturer'} busy={busy} onPress={capture} /><Pressable onPress={() => setVisible(false)} style={styles.cancel}><Text style={styles.cancelText}>Annuler</Text></Pressable></View></Modal>
  </>;
}
const styles = StyleSheet.create({ modal: { flex: 1, backgroundColor: '#f6f8f6', padding: 18, justifyContent: 'center' }, camera: { height: '68%', borderRadius: 18, overflow: 'hidden' }, hint: { color: '#40574b', lineHeight: 21, marginVertical: 13 }, cancel: { alignItems: 'center', padding: 12 }, cancelText: { color: '#52655b', fontWeight: '600' }, error: { color: '#ad3737', fontSize: 13 } });
