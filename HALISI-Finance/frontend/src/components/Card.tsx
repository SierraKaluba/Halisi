import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
export function Card(props: ViewProps) { return <View {...props} style={[styles.card, props.style]} />; }
const styles = StyleSheet.create({ card: { backgroundColor: '#fff', padding: 17, borderRadius: 16, borderWidth: 1, borderColor: '#e4ebe6', marginVertical: 7 } });
