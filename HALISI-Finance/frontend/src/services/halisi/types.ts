export type RiskLevel = 'low' | 'medium' | 'high';

export interface EnrollmentResult { status: 'enrolled'; identifier: string; signature: string; bbox?: [number, number, number, number]; detection_score?: number }
export interface VerificationResult { status: 'verified' | 'failed'; match: boolean; score: number; message?: string }
export interface CreditResult {
  final_risk_level: RiskLevel;
  final_interest_rate: string;
  decision_reason: string;
  advisory: string;
}
export type Answers = Record<string, string>;

export class HalisiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
  get isRetakePhoto() { return this.status === 422 && this.code === 'face_not_detected'; }
}
