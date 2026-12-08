export interface Question { id: string; labelFr: string; options: { fr: string; en: string }[] }

export const QUESTIONS: Question[] = [
  { id: 'q001', labelFr: 'Quelle durée de prêt envisagez-vous ?', options: [{ fr: 'Moins de 12 mois', en: 'less than 12 months' }, { fr: '12 à 24 mois', en: '12-24 months' }, { fr: 'Plus de 24 mois', en: 'Over 24 months' }] },
  { id: 'q002', labelFr: 'Quel est votre statut résidentiel ?', options: [{ fr: 'Propriétaire', en: 'Owner' }, { fr: 'Locataire', en: 'Tenant' }] },
  { id: 'q003', labelFr: 'Comment remboursez-vous vos prêts ?', options: [{ fr: 'Toujours à temps', en: 'Always repaid on time' }, { fr: 'Retards occasionnels', en: 'Occasional late repayments' }, { fr: 'Défaut antérieur', en: 'Previous default' }] },
  { id: 'q004', labelFr: 'Avez-vous des dettes existantes ?', options: [{ fr: 'Aucune dette', en: 'No existing debt' }, { fr: 'Endettement modéré', en: 'Moderate existing debt' }, { fr: 'Endettement élevé', en: 'High existing debt' }] },
  { id: 'q005', labelFr: 'Vos revenus sont-ils stables ?', options: [{ fr: 'Stables toute l’année', en: 'Stable throughout the year' }, { fr: 'Saisonniers mais prévisibles', en: 'Seasonal but predictable' }, { fr: 'Irréguliers', en: 'Irregular or unpredictable' }] },
  { id: 'q006', labelFr: 'Quelle réserve d’épargne avez-vous ?', options: [{ fr: 'Plus de 6 mois de dépenses', en: 'More than 6 months of expenses' }, { fr: '1 à 6 mois de dépenses', en: '1-6 months of expenses' }, { fr: 'Pas de réserve significative', en: 'No meaningful reserve' }] },
  { id: 'q007', labelFr: 'Combien de sources de revenus avez-vous ?', options: [{ fr: 'Plusieurs sources indépendantes', en: 'Multiple independent income sources' }, { fr: 'Deux sources', en: 'Two income sources' }, { fr: 'Une seule source', en: 'Single income source' }] },
  { id: 'q008', labelFr: 'Comment évolue votre chiffre d’affaires ?', options: [{ fr: 'En hausse', en: 'Increasing' }, { fr: 'Stable', en: 'Stable' }, { fr: 'En baisse', en: 'Declining' }] },
  { id: 'q009', labelFr: 'Comment sont vos flux de trésorerie ?', options: [{ fr: 'Toujours positifs', en: 'Consistently positive' }, { fr: 'Variables mais généralement positifs', en: 'Variable but generally positive' }, { fr: 'Souvent négatifs', en: 'Frequently negative' }] },
  { id: 'q010', labelFr: 'Votre clientèle est-elle diversifiée ?', options: [{ fr: 'Clientèle diversifiée', en: 'Diversified customer base' }, { fr: 'Modérément concentrée', en: 'Moderately concentrated' }, { fr: 'Dépendante de quelques clients', en: 'Highly dependent on one or few customers' }] },
];
