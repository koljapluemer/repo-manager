export interface RepositoryRecord {
  id: string;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  readmeImage: string | null;
  nextUpIssues: string[];
  createdAt: string;
  updatedAt: string;
}

const REPOSITORIES_KEY = 'repositories';

export function getAllRepositories(): RepositoryRecord[] {
  const stored = localStorage.getItem(REPOSITORIES_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
}

export function replaceAllRepositories(repositories: RepositoryRecord[]): void {
  localStorage.setItem(REPOSITORIES_KEY, JSON.stringify(repositories));
}

export function clearRepositories(): void {
  localStorage.removeItem(REPOSITORIES_KEY);
}
