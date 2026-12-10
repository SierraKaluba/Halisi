import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Question } from '../data/questionnaire';
export function QuestionCard({ question, value, onChange, index }: { question: Question; value?: string; onChange: (v: string) => void; index: number }) {
  return <View style={styles.wrap}><Text style={styles.index}>QUESTION {String(index).padStart(2, '0')} / 10</Text><Text style={styles.label}>{question.labelFr}</Text>
    {question.options.map((option) => <Pressable key={option.en} accessibilityRole="radio" accessibilityState={{ checked: value === option.en }} onPress={() => onChange(option.en)} style={[styles.option, value === option.en && styles.selected]}>
      <View style={[styles.radio, value === option.en && styles.radioSelected]} /> <Text style={styles.optionText}>{option.fr}</Text>
    </Pressable>)}
  </View>;
}
const styles = StyleSheet.create({ wrap: { marginTop: 13, marginBottom: 3, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5ebe6', borderRadius: 12, padding: 12 }, index: { fontSize: 9, fontWeight: '900', letterSpacing: 0.8, color: '#16804f', marginBottom: 5 }, label: { fontSize: 14, fontWeight: '800', color: '#17332a', marginBottom: 7, lineHeight: 19 }, option: { minHeight: 37, borderWidth: 1, borderColor: '#dfe8e2', borderRadius: 8, marginVertical: 3, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff' }, selected: { borderColor: '#16734b', backgroundColor: '#eff8f2' }, radio: { width: 15, height: 15, borderRadius: 8, borderWidth: 1.5, borderColor: '#9aaba0', marginRight: 8 }, radioSelected: { borderWidth: 4, borderColor: '#16734b' }, optionText: { flex: 1, color: '#243a30', fontSize: 12 } });
