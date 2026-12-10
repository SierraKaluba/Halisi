import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoanRequest, Project } from '../storage/local';

const BASE = (process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8000').replace(/\/$/, '');
const PREFIX = '/api/v1';
// Identifiant local du profil de démonstration; ce n'est pas un jeton d'authentification.
const USER_KEY = 'halisi_backend_user_id_v1';

type User = { id: number; email: string; full_name: string };
type ApiProject = { id: number; owner_id: number; name: string; description: string; sector: string; amount: number | string; created_at: string };
type ApiRequest = { id: number; project_id: number; amount: number | string; purpose: string; risk_level: string; interest_rate: string; status: string; created_at: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${PREFIX}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new Error('Impossible de joindre le serveur Halisi. Vérifiez son adresse et votre réseau.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const detail = typeof body.detail === 'string' ? body.detail : `Erreur serveur (${response.status}).`;
    throw new Error(detail);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export async function createProfile(email: string, fullName: string) {
  const user = await request<User>('/users', { method: 'POST', body: JSON.stringify({ email, full_name: fullName }) });
  await AsyncStorage.setItem(USER_KEY, String(user.id));
}

async function userId() {
  const id = await AsyncStorage.getItem(USER_KEY);
  if (!id) throw new Error('Profil serveur introuvable. Créez votre compte à nouveau.');
  return Number(id);
}

export async function getRemoteProjects(): Promise<Project[]> {
  const owner_id = await userId();
  const rows = await request<ApiProject[]>(`/projects?owner_id=${owner_id}`);
  // Convertit les noms et types de l'API en modèle utilisé par les écrans mobiles.
  return rows.map((p) => ({ id: String(p.id), title: p.name, description: p.description, sector: p.sector, amount: Number(p.amount), createdAt: p.created_at }));
}

export async function addRemoteProject(project: Project) {
  const owner_id = await userId();
  const saved = await request<ApiProject>('/projects', {
    method: 'POST',
    body: JSON.stringify({ owner_id, name: project.title, description: project.description, sector: project.sector, amount: project.amount }),
  });
  return { ...project, id: String(saved.id), createdAt: saved.created_at };
}

export async function getRemoteRequests(projects: Project[]): Promise<LoanRequest[]> {
  const applicant_id = await userId();
  const rows = await request<ApiRequest[]>(`/funding-requests?applicant_id=${applicant_id}`);
  return rows.map((r) => {
    const project = projects.find((p) => p.id === String(r.project_id));
    return { id: String(r.id), projectId: String(r.project_id), projectTitle: project?.title || r.purpose, amount: Number(r.amount), risk: r.risk_level, rate: r.interest_rate, status: 'Soumise', createdAt: r.created_at };
  });
}

export async function addRemoteRequest(item: LoanRequest) {
  const applicant_id = await userId();
  await request<ApiRequest>('/funding-requests', {
    method: 'POST',
    body: JSON.stringify({ applicant_id, project_id: Number(item.projectId), amount: item.amount, currency: 'USD', purpose: `Évaluation indicative : risque ${item.risk}, taux ${item.rate}`, risk_level: item.risk, interest_rate: item.rate }),
  });
}
