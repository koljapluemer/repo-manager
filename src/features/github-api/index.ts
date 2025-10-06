import type { RepositoryRecord } from '../../entities/repository';

interface GitHubRepoResponse {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  private: boolean;
  created_at: string;
  updated_at: string;
}

export interface GitHubApiOptions {
  username: string;
  token?: string;
}

export class GitHubApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = 'GitHubApiError';
  }
}

export async function fetchUserRepositories(
  options: GitHubApiOptions,
): Promise<RepositoryRecord[]> {
  const { username, token } = options;

  if (!username) {
    throw new GitHubApiError('Username is required');
  }

  const headers: HeadersInit = {
    Accept: 'application/vnd.github.v3+json',
  };

  if (token) {
    headers.Authorization = `token ${token}`;
  }

  const url = `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`;

  try {
    const response = await fetch(url, { headers });

    if (!response.ok) {
      if (response.status === 404) {
        throw new GitHubApiError(`User "${username}" not found`, 404);
      }
      if (response.status === 403) {
        throw new GitHubApiError('API rate limit exceeded. Try adding a GitHub token in settings.', 403);
      }
      throw new GitHubApiError(`GitHub API error: ${response.statusText}`, response.status);
    }

    const repos: GitHubRepoResponse[] = await response.json();

    return repos.map((repo) => ({
      id: String(repo.id),
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      url: repo.html_url,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      language: repo.language,
      isPrivate: repo.private,
      createdAt: repo.created_at,
      updatedAt: repo.updated_at,
    }));
  } catch (err) {
    if (err instanceof GitHubApiError) {
      throw err;
    }
    if (err instanceof Error) {
      throw new GitHubApiError(`Network error: ${err.message}`);
    }
    throw new GitHubApiError('Unknown error occurred while fetching repositories');
  }
}
