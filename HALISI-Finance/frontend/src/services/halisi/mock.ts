import { CreditResult, EnrollmentResult, HalisiError, VerificationResult } from './types';

let verifyMode = 'match';
let riskMode = 'medium';
export function setMockScenario(next: { verification?: string; risk?: string }) {
  if (next.verification) verifyMode = next.verification;
  if (next.risk) riskMode = next.risk;
}
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 650));

export async function enroll(_image: string): Promise<EnrollmentResult> {
  await pause();
  if (verifyMode === 'face_not_detected') throw new HalisiError(422, 'face_not_detected', 'Visage non détecté. Reprenez la photo de face.');
  return { status: 'enrolled', identifier: 'demo-identifier', signature: 'a'.repeat(128) };
}
export async function verify(_image: string, _identifier: string, _signature: string): Promise<VerificationResult> {
  await pause();
  if (verifyMode === 'face_not_detected') throw new HalisiError(422, 'face_not_detected', 'Visage non détecté. Reprenez la photo de face.');
  const match = verifyMode !== 'no_match';
  return { status: match ? 'verified' : 'failed', match, score: match ? 0.93 : 0.18, message: match ? 'Visage vérifié.' : 'Le visage ne correspond pas.' };
}
export async function assessCredit(_amount: number, _income: number, _answers: Record<string, string>): Promise<CreditResult> {
  await pause();
  const table: Record<string, CreditResult> = {
    low: { final_risk_level: 'low', final_interest_rate: '8%', decision_reason: 'Profil indicatif à risque faible.', advisory: 'Vérifiez votre capacité de remboursement et les conditions finales avec un conseiller.' },
    medium: { final_risk_level: 'medium', final_interest_rate: '14%', decision_reason: 'Profil indicatif à risque modéré.', advisory: 'Comparez les modalités de remboursement et conservez une réserve de trésorerie.' },
    high: { final_risk_level: 'high', final_interest_rate: '22%', decision_reason: 'Profil indicatif à risque élevé.', advisory: 'Réduisez le montant envisagé et renforcez votre plan de remboursement avant toute démarche.' },
  };
  return table[riskMode] || table.medium;
}
