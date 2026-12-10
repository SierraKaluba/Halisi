import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
export function Button({ title, onPress, disabled, busy, secondary }: { title: string; onPress: () => void; disabled?: boolean; busy?: boolean; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || busy} style={({ pressed }) => [styles.button, secondary && styles.secondary, (disabled || busy) && styles.disabled, pressed && styles.pressed]}>
    {busy ? <ActivityIndicator color={secondary ? '#16734b' : '#fff'} /> : <Text style={[styles.text, secondary && styles.secondaryText]}>{title}</Text>}
  </Pressable>;
}
const styles = StyleSheet.create({ button: { backgroundColor: '#16734b', minHeight: 48, paddingHorizontal: 18, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginVertical: 5 }, secondary: { backgroundColor: '#edf6f1', borderWidth: 1, borderColor: '#cfe5d8' }, disabled: { opacity: 0.55 }, pressed: { opacity: 0.82 }, text: { color: '#fff', fontWeight: '800', fontSize: 14 }, secondaryText: { color: '#16734b' } });
