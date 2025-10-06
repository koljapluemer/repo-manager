<template>
  <div class="space-y-6">
    <section class="card bg-base-100 shadow">
      <div class="card-body space-y-4">
        <div class="flex items-center justify-between">
          <h1 class="text-2xl font-semibold">
            GitHub Repositories
          </h1>
          <RouterLink
            to="/settings"
            class="btn btn-sm btn-ghost"
          >
            <Settings class="h-4 w-4" />
            Settings
          </RouterLink>
        </div>

        <div
          v-if="!hasSettings"
          class="alert alert-info"
        >
          <span>Please configure your GitHub username in <RouterLink
            to="/settings"
            class="link"
          >Settings</RouterLink> to fetch repositories.</span>
        </div>

        <div class="flex flex-col gap-3">
          <div class="form-control">
            <label class="label cursor-pointer justify-start gap-2">
              <input
                v-model="excludeArchived"
                type="checkbox"
                class="checkbox checkbox-sm"
              >
              <span class="label-text">Exclude archived repositories</span>
            </label>
          </div>

          <div class="flex gap-2">
            <button
              class="btn btn-primary"
              :disabled="isFetching || !hasSettings"
              @click="handleFetch"
            >
              <RefreshCw
                :class="{ 'animate-spin': isFetching }"
                class="h-4 w-4"
              />
              {{ isFetching ? 'Fetching...' : 'Fetch Repositories' }}
            </button>
          </div>
        </div>

        <div
          v-if="error"
          class="alert alert-error"
        >
          <span>{{ error }}</span>
        </div>
      </div>
    </section>

    <section
      v-if="repositories.length > 0"
      class="card bg-base-100 shadow"
    >
      <div class="card-body">
        <h2 class="card-title">
          Repositories ({{ repositories.length }})
        </h2>

        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Language</th>
                <th>Stars</th>
                <th>Forks</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="repo in repositories"
                :key="repo.id"
              >
                <td>
                  <a
                    :href="repo.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary font-medium"
                  >
                    {{ repo.name }}
                  </a>
                </td>
                <td>
                  <span class="text-sm text-base-content/70">
                    {{ repo.description || '—' }}
                  </span>
                </td>
                <td>
                  <span
                    v-if="repo.language"
                    class="badge badge-sm"
                  >
                    {{ repo.language }}
                  </span>
                  <span
                    v-else
                    class="text-sm text-base-content/50"
                  >
                    —
                  </span>
                </td>
                <td>
                  <div class="flex items-center gap-1">
                    <Star class="h-3 w-3" />
                    {{ repo.stars }}
                  </div>
                </td>
                <td>
                  <div class="flex items-center gap-1">
                    <GitFork class="h-3 w-3" />
                    {{ repo.forks }}
                  </div>
                </td>
                <td class="text-sm text-base-content/70">
                  {{ formatDate(repo.updatedAt) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section
      v-else-if="!isFetching && !error && hasSettings"
      class="card bg-base-100 shadow"
    >
      <div class="card-body text-center">
        <p class="text-base-content/70">
          No repositories loaded yet. Click "Fetch Repositories" to get started.
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { RouterLink } from 'vue-router';
import { Settings, RefreshCw, Star, GitFork } from 'lucide-vue-next';

import { useSettingsRepository, useRepositoryRepository } from '../../app/providers';
import { fetchUserRepositories, GitHubApiError } from '../../features/github-api';
import type { RepositoryRecord } from '../../entities/repository';

const settingsRepo = useSettingsRepository();
const repositoryRepo = useRepositoryRepository();

const repositories = ref<RepositoryRecord[]>([]);
const isFetching = ref(false);
const error = ref<string | null>(null);
const username = ref('');
const token = ref('');
const excludeArchived = ref(true);

const hasSettings = computed(() => username.value.trim().length > 0);

let settingsSubscription: { unsubscribe: () => void } | null = null;
let repositoriesSubscription: { unsubscribe: () => void } | null = null;

onMounted(() => {
  settingsSubscription = settingsRepo.watchGitHubSettings().subscribe({
    next: (settings) => {
      username.value = settings.username;
      token.value = settings.token;
    },
    error: (err) => {
      console.error('Settings subscription error:', err);
    },
  });

  repositoriesSubscription = repositoryRepo.watchAll().subscribe({
    next: (repos) => {
      repositories.value = repos;
    },
    error: (err) => {
      console.error('Repositories subscription error:', err);
    },
  });
});

onUnmounted(() => {
  settingsSubscription?.unsubscribe();
  repositoriesSubscription?.unsubscribe();
});

async function handleFetch() {
  isFetching.value = true;
  error.value = null;

  try {
    const repos = await fetchUserRepositories({
      username: username.value,
      token: token.value || undefined,
      excludeArchived: excludeArchived.value,
    });

    await repositoryRepo.replaceAll(repos);
  } catch (err) {
    if (err instanceof GitHubApiError) {
      error.value = err.message;
    } else if (err instanceof Error) {
      error.value = err.message;
    } else {
      error.value = 'An unexpected error occurred';
    }
  } finally {
    isFetching.value = false;
  }
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else if (diffDays < 30) {
    return `${Math.floor(diffDays / 7)} weeks ago`;
  } else if (diffDays < 365) {
    return `${Math.floor(diffDays / 30)} months ago`;
  } else {
    return date.toLocaleDateString();
  }
}
</script>
