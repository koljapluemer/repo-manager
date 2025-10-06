import type { RepositoryRecord } from '../../entities/repository';

interface GitHubRepoResponse {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  private: boolean;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface GitHubApiOptions {
  username: string;
  token?: string;
  excludeArchived?: boolean;
  excludePrivate?: boolean;
  excludeWithoutWebsite?: boolean;
}

export class GitHubApiError extends Error {
  statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'GitHubApiError';
    this.statusCode = statusCode;
  }
}

function extractFirstImageFromMarkdown(markdown: string, repoFullName: string): string | null {
  // Match markdown image syntax: ![alt](url)
  const mdImageRegex = /!\[([^\]]*)\]\(([^)]+)\)/;
  const match = markdown.match(mdImageRegex);
  if (match && match[2]) {
    let imageUrl = match[2];

    // If it's a relative path, convert to absolute GitHub URL
    if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
      // Remove leading ./ or /
      imageUrl = imageUrl.replace(/^\.?\//, '');
      // Convert to GitHub raw content URL
      imageUrl = `https://raw.githubusercontent.com/${repoFullName}/main/${imageUrl}`;
    }

    return imageUrl;
  }
  return null;
}

async function fetchReadmeImage(fullName: string, token?: string): Promise<string | null> {
  try {
    const headers: HeadersInit = {
      Accept: 'application/vnd.github.v3.raw',
    };

    if (token) {
      headers.Authorization = `token ${token}`;
    }

    const response = await fetch(`https://api.github.com/repos/${fullName}/readme`, { headers });

    if (!response.ok) {
      return null;
    }

    const readme = await response.text();
    return extractFirstImageFromMarkdown(readme, fullName);
  } catch {
    return null;
  }
}

interface GitHubIssueResponse {
  title: string;
}

async function fetchNextUpIssues(fullName: string, token?: string): Promise<string[]> {
  try {
    const headers: HeadersInit = {
      Accept: 'application/vnd.github.v3+json',
    };

    if (token) {
      headers.Authorization = `token ${token}`;
    }

    const response = await fetch(
      `https://api.github.com/repos/${fullName}/issues?labels=next-up&state=open&per_page=100`,
      { headers }
    );

    if (!response.ok) {
      return [];
    }

    const issues: GitHubIssueResponse[] = await response.json();
    return issues.map((issue) => issue.title);
  } catch {
    return [];
  }
}

export async function fetchUserRepositories(
  options: GitHubApiOptions,
): Promise<RepositoryRecord[]> {
  const { username, token, excludeArchived = false, excludePrivate = false, excludeWithoutWebsite = false } = options;

  if (!username) {
    throw new GitHubApiError('Username is required');
  }

  const headers: HeadersInit = {
    Accept: 'application/vnd.github.v3+json',
  };

  if (token) {
    headers.Authorization = `token ${token}`;
  }

  const allRepos: RepositoryRecord[] = [];
  let page = 1;
  const perPage = 100;

  try {
    while (true) {
      const url = `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=${perPage}&page=${page}&sort=updated`;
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

      if (repos.length === 0) {
        break;
      }

      let filteredRepos = repos;

      if (excludeArchived) {
        filteredRepos = filteredRepos.filter((repo) => !repo.archived);
      }

      if (excludePrivate) {
        filteredRepos = filteredRepos.filter((repo) => !repo.private);
      }

      if (excludeWithoutWebsite) {
        filteredRepos = filteredRepos.filter((repo) => repo.homepage && repo.homepage.trim() !== '');
      }

      // Fetch README images and issues for each repo in parallel
      const mappedReposPromises = filteredRepos.map(async (repo) => {
        const [readmeImage, nextUpIssues] = await Promise.all([
          fetchReadmeImage(repo.full_name, token),
          fetchNextUpIssues(repo.full_name, token),
        ]);
        return {
          id: String(repo.id),
          name: repo.name,
          fullName: repo.full_name,
          description: repo.description,
          url: repo.html_url,
          readmeImage,
          nextUpIssues,
          createdAt: repo.created_at,
          updatedAt: repo.updated_at,
        };
      });

      const mappedRepos = await Promise.all(mappedReposPromises);
      allRepos.push(...mappedRepos);

      // If we got fewer repos than perPage, we've reached the end
      if (repos.length < perPage) {
        break;
      }

      page++;
    }

    return allRepos;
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
