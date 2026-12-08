import { HalisiError, Answers, EnrollmentResult, VerificationResult, CreditResult } from './types';
import { QUESTIONS } from '../../data/questionnaire';

const BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.halisi.ai/v1';
async function post<T>(path: string, body: unknown): Promise<T> {
  const delays = [0, 700];
  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt]) await new Promise((r) => setTimeout(r, delays[attempt]));
    let response: Response;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const apiKey = process.env.EXPO_PUBLIC_HALISI_API_KEY;
      if (apiKey) headers['Ocp-Apim-Subscription-Key'] = apiKey;
      response = await fetch(`${BASE}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
    } catch { throw new Error('Connexion impossible. Vérifiez votre réseau.'); }
    const data = await response.json().catch(() => ({} as any));
    if (response.ok) return data as T;
    const code = data.error || `http_${response.status}`;
    if (response.status === 429) {
      const seconds = Math.min(Number(response.headers.get('Retry-After') || 2), 60);
      await new Promise((r) => setTimeout(r, seconds * 1000));
      throw new HalisiError(429, code, 'Trop de demandes. Patientez puis réessayez.');
    }
    if ([500, 502, 503, 504].includes(response.status) && attempt < delays.length - 1) continue;
    const message = response.status === 401 ? 'Clé API invalide.' : response.status === 422 ? 'Visage non détecté. Reprenez la photo.' : response.status === 400 ? 'Certaines informations sont invalides.' : 'Le service est momentanément indisponible.';
    throw new HalisiError(response.status, code, message);
  }
  throw new Error('Le service est momentanément indisponible.');
}
export function enroll(image: string) { return post<EnrollmentResult>('/biometric-enrollment', { image: image.replace(/\s/g, '') }); }
export function verify(image: string, identifier: string, signature: string) { return post<VerificationResult>('/biometric-verification', { image: image.replace(/\s/g, ''), identifier, signature }); }
export function assessCredit(loan_amount: number, annual_income: number, answers: Answers) {
  for (const q of QUESTIONS) if (!q.options.some((o) => o.en === answers[q.id])) throw new Error(`Réponse manquante ou invalide pour ${q.id}.`);
  return post<CreditResult>('/credit-risk-assessment', { currency: 'USD', loan_amount, annual_income, answers });
}
