// halisi.ts : client HALISI Finance API (v1.0)
// Fonctionne avec fetch : React Native, navigateur, Node 18+.
// IMPORTANT : idéalement, appelez ceci depuis votre serveur (proxy) pour ne pas
// exposer la clé API dans l'application. Ne journalisez jamais images, signatures, clé.

const BASE_URL = "https://api.halisi.ai/v1"; // ou l'URL de votre proxy

// ---------- Types ----------
export interface EnrollmentResult {
  status: "enrolled";
  identifier: string;
  signature: string; // 128 caractères hex, à conserver intacte
  bbox: [number, number, number, number];
  detection_score: number;
}

export interface VerificationResult {
  status: "verified" | "failed";
  match: boolean;
  score: number; // similarité 0..1, pas une probabilité d'identité
  bbox: [number, number, number, number];
  detection_score: number;
  message: string;
}

export interface CreditResult {
  loan_type: string;
  riskLevel: "low" | "medium" | "high";
  final_risk_level: string;
  final_interest_rate: string;
  decision_reason: string;
  advisory: string;
  [key: string]: unknown;
}

export type Answers = Record<string, string>; // q001..q010 -> valeur anglaise exacte

export class HalisiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public requestId?: string,
    public field?: string,
    public details?: unknown
  ) {
    super(message);
  }
  /** 422 face_not_detected : demander une nouvelle photo */
  get isRetakePhoto() {
    return this.status === 422 && this.code === "face_not_detected";
  }
}

// ---------- Questionnaire (affichage FR, envoi EN) ----------
export interface Question {
  id: string;
  labelFr: string;
  options: { fr: string; en: string }[];
}

export const QUESTIONS: Question[] = [
  { id: "q001", labelFr: "Durée du prêt", options: [
    { fr: "Moins de 12 mois", en: "less than 12 months" },
    { fr: "12 à 24 mois", en: "12-24 months" },
    { fr: "Plus de 24 mois", en: "Over 24 months" } ] },
  { id: "q002", labelFr: "Statut résidentiel", options: [
    { fr: "Propriétaire", en: "Owner" },
    { fr: "Locataire", en: "Tenant" } ] },
  { id: "q003", labelFr: "Historique de remboursement des prêts", options: [
    { fr: "Toujours remboursés à temps", en: "Always repaid on time" },
    { fr: "Retards occasionnels", en: "Occasional late repayments" },
    { fr: "Défaut de paiement antérieur", en: "Previous default" } ] },
  { id: "q004", labelFr: "Dettes existantes", options: [
    { fr: "Aucune dette", en: "No existing debt" },
    { fr: "Endettement modéré", en: "Moderate existing debt" },
    { fr: "Endettement élevé", en: "High existing debt" } ] },
  { id: "q005", labelFr: "Stabilité des revenus", options: [
    { fr: "Stables toute l’année", en: "Stable throughout the year" },
    { fr: "Saisonniers mais prévisibles", en: "Seasonal but predictable" },
    { fr: "Irréguliers ou imprévisibles", en: "Irregular or unpredictable" } ] },
  { id: "q006", labelFr: "Épargne ou réserve d’urgence", options: [
    { fr: "Plus de 6 mois de dépenses", en: "More than 6 months of expenses" },
    { fr: "1 à 6 mois de dépenses", en: "1-6 months of expenses" },
    { fr: "Pas de réserve significative", en: "No meaningful reserve" } ] },
  { id: "q007", labelFr: "Diversification des revenus", options: [
    { fr: "Plusieurs sources indépendantes", en: "Multiple independent income sources" },
    { fr: "Deux sources de revenus", en: "Two income sources" },
    { fr: "Une seule source de revenus", en: "Single income source" } ] },
  { id: "q008", labelFr: "Évolution du chiffre d’affaires", options: [
    { fr: "En hausse", en: "Increasing" },
    { fr: "Stable", en: "Stable" },
    { fr: "En baisse", en: "Declining" } ] },
  { id: "q009", labelFr: "Flux de trésorerie d’exploitation", options: [
    { fr: "Toujours positifs", en: "Consistently positive" },
    { fr: "Variables mais généralement positifs", en: "Variable but generally positive" },
    { fr: "Souvent négatifs", en: "Frequently negative" } ] },
  { id: "q010", labelFr: "Concentration de la clientèle", options: [
    { fr: "Clientèle diversifiée", en: "Diversified customer base" },
    { fr: "Clientèle modérément concentrée", en: "Moderately concentrated" },
    { fr: "Forte dépendance à un ou quelques clients", en: "Highly dependent on one or few customers" } ] },
];

// ---------- Client ----------
export class HalisiClient {
  constructor(private apiKey: string, private baseUrl = BASE_URL) {}

  /** Nettoie le Base64 : retire sauts de ligne et espaces (le préfixe data: est accepté par l'API). */
  static cleanBase64(b64: string): string {
    return b64.replace(/\s+/g, "");
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const delays = [0, 800, 2000]; // retries pour 500/502/503/504 uniquement
    let lastErr: HalisiError | undefined;

    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt]) await new Promise((r) => setTimeout(r, delays[attempt]));

      const res = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Ocp-Apim-Subscription-Key": this.apiKey,
        },
        body: JSON.stringify(body),
      });

      const data: any = await res.json().catch(() => ({}));
      if (res.ok) return data as T;

      // La passerelle (401) peut renvoyer un autre format : { statusCode, message }
      lastErr = new HalisiError(
        res.status,
        data.error ?? `http_${res.status}`,
        data.message ?? "Erreur inconnue",
        data.request_id ?? res.headers.get("X-Request-ID") ?? undefined,
        data.field,
        data.details
      );

      if (res.status === 429) {
        const wait = Number(res.headers.get("Retry-After") ?? 2) * 1000;
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      const retryable = [500, 502, 503, 504].includes(res.status);
      if (!retryable) throw lastErr; // 400/401/404/422 : ne pas répéter aveuglément
    }
    throw lastErr!;
  }

  enroll(imageBase64: string) {
    return this.post<EnrollmentResult>("/biometric-enrollment", {
      image: HalisiClient.cleanBase64(imageBase64),
    });
  }

  verify(imageBase64: string, identifier: string, signature: string) {
    return this.post<VerificationResult>("/biometric-verification", {
      image: HalisiClient.cleanBase64(imageBase64),
      identifier,
      signature,
    });
  }

  /** À appeler seulement si verify().match === true (l'API de crédit ne le contrôle pas). */
  assessCredit(loanAmountUsd: number, annualIncomeUsd: number, answers: Answers) {
    if (!(loanAmountUsd > 0) || !(annualIncomeUsd > 0)) {
      throw new Error("loan_amount et annual_income doivent être positifs (USD, revenu ANNUEL).");
    }
    for (const q of QUESTIONS) {
      if (!q.options.some((o) => o.en === answers[q.id])) {
        throw new Error(`Réponse manquante ou invalide pour ${q.id}`);
      }
    }
    // Pas de loan_type, q011 ni q012.
    return this.post<CreditResult>("/credit-risk-assessment", {
      currency: "USD",
      loan_amount: loanAmountUsd,
      annual_income: annualIncomeUsd,
      answers,
    });
  }
}

// ---------- Exemple d'utilisation ----------
/*
const halisi = new HalisiClient(process.env.HALISI_KEY!);

// 1. Inscription (après consentement)
const enrolled = await halisi.enroll(photo1Base64);
// -> stocker enrolled.identifier et enrolled.signature de façon sécurisée

// 2. Demande de prêt
try {
  const v = await halisi.verify(photo2Base64, enrolled.identifier, enrolled.signature);
  if (!v.match) { /* afficher "Échec de la vérification", proposer une nouvelle capture *\/ return; }
} catch (e) {
  if (e instanceof HalisiError && e.isRetakePhoto) { /* redemander une photo *\/ }
}

// 3. Évaluation (valeurs EN issues de QUESTIONS[i].options[j].en)
const r = await halisi.assessCredit(100, 1000, {
  q001: "less than 12 months", q002: "Owner", q003: "Always repaid on time",
  q004: "No existing debt", q005: "Stable throughout the year",
  q006: "More than 6 months of expenses", q007: "Multiple independent income sources",
  q008: "Increasing", q009: "Consistently positive", q010: "Diversified customer base",
});
// Afficher r.final_risk_level, r.final_interest_rate, r.advisory (pas une décision de prêt)
*/
