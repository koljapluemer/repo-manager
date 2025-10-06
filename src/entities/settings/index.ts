import { liveQuery, type Observable, type Table } from 'dexie';

export interface SettingsRecord {
  key: string;
  value: string;
}

export interface GitHubSettings {
  username: string;
  token: string;
}

export type SettingsRepository = {
  watchGitHubSettings: () => Observable<GitHubSettings>;
  getGitHubSettings: () => Promise<GitHubSettings>;
  updateGitHubSettings: (settings: GitHubSettings) => Promise<void>;
};

const GITHUB_USERNAME_KEY = 'github.username';
const GITHUB_TOKEN_KEY = 'github.token';

export function createSettingsRepository(db: {
  settings: Table<SettingsRecord, string>;
}): SettingsRepository {
  const { settings } = db;

  async function getGitHubSettings(): Promise<GitHubSettings> {
    const [username, token] = await Promise.all([
      settings.get(GITHUB_USERNAME_KEY),
      settings.get(GITHUB_TOKEN_KEY),
    ]);

    return {
      username: username?.value || '',
      token: token?.value || '',
    };
  }

  return {
    watchGitHubSettings(): Observable<GitHubSettings> {
      return liveQuery(() => getGitHubSettings());
    },
    getGitHubSettings,
    async updateGitHubSettings(gitHubSettings: GitHubSettings) {
      await settings.bulkPut([
        { key: GITHUB_USERNAME_KEY, value: gitHubSettings.username.trim() },
        { key: GITHUB_TOKEN_KEY, value: gitHubSettings.token.trim() },
      ]);
    },
  };
}
