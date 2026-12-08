import AsyncStorage from '@react-native-async-storage/async-storage';
export interface Project { id: string; title: string; description: string; sector: string; amount: number; createdAt: string }
export interface LoanRequest { id: string; projectId: string; projectTitle: string; amount: number; risk: string; rate: string; status: 'Soumise'; createdAt: string }
const PROJECTS = 'halisi_projects_v1';
const REQUESTS = 'halisi_requests_v1';
async function read<T>(key: string): Promise<T[]> { try { return JSON.parse((await AsyncStorage.getItem(key)) || '[]') as T[]; } catch { return []; } }
export const getProjects = () => read<Project>(PROJECTS);
export const getRequests = () => read<LoanRequest>(REQUESTS);
export async function addProject(project: Project) { const all = await getProjects(); all.unshift(project); await AsyncStorage.setItem(PROJECTS, JSON.stringify(all)); }
export async function addRequest(request: LoanRequest) { const all = await getRequests(); all.unshift(request); await AsyncStorage.setItem(REQUESTS, JSON.stringify(all)); }
