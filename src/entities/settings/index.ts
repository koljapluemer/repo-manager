export interface GitHubSettings {
  username: string;
  token: string;
}

const GITHUB_SETTINGS_KEY = 'github_settings';

export function getGitHubSettings(): GitHubSettings {
  const stored = localStorage.getItem(GITHUB_SETTINGS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return { username: '', token: '' };
    }
  }
  return { username: '', token: '' };
}

export function updateGitHubSettings(settings: GitHubSettings): void {
  localStorage.setItem(GITHUB_SETTINGS_KEY, JSON.stringify(settings));
}
