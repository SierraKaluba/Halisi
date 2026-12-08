import React from 'react';
import { StyleSheet, Text } from 'react-native';
export function RiskBadge({ level }: { level: string }) {
  const color = level === 'low' ? '#187849' : level === 'high' ? '#b63838' : '#b56b08';
  const title = level === 'low' ? 'FAIBLE' : level === 'high' ? 'ÉLEVÉ' : 'MODÉRÉ';
  return <Text style={[styles.badge, { color, backgroundColor: `${color}16` }]}>RISQUE {title}</Text>;
}
const styles = StyleSheet.create({ badge: { alignSelf: 'flex-start', paddingHorizontal: 13, paddingVertical: 8, overflow: 'hidden', borderRadius: 20, fontSize: 12, fontWeight: '800', letterSpacing: 0.6, marginVertical: 10 } });
