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
const styles = StyleSheet.create({ wrap: { marginTop: 22, marginBottom: 4 }, index: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: '#16804f', marginBottom: 6 }, label: { fontSize: 17, fontWeight: '700', color: '#17332a', marginBottom: 9, lineHeight: 23 }, option: { minHeight: 46, borderWidth: 1, borderColor: '#dfe8e2', borderRadius: 11, marginVertical: 4, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff' }, selected: { borderColor: '#16734b', backgroundColor: '#eff8f2' }, radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#9aaba0', marginRight: 10 }, radioSelected: { borderWidth: 5, borderColor: '#16734b' }, optionText: { flex: 1, color: '#243a30', fontSize: 14 } });
