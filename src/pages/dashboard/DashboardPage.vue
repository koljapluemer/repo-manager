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
          <div class="flex flex-wrap gap-4">
            <div class="form-control">
              <label class="label cursor-pointer justify-start gap-2">
                <input
                  v-model="excludePrivate"
                  type="checkbox"
                  class="checkbox checkbox-sm"
                  @change="saveFilterPreferences"
                >
                <span class="label-text">Exclude private repositories</span>
              </label>
            </div>
            <div class="form-control">
              <label class="label cursor-pointer justify-start gap-2">
                <input
                  v-model="excludeArchived"
                  type="checkbox"
                  class="checkbox checkbox-sm"
                  @change="saveFilterPreferences"
                >
                <span class="label-text">Exclude archived repositories</span>
              </label>
            </div>
            <div class="form-control">
              <label class="label cursor-pointer justify-start gap-2">
                <input
                  v-model="excludeWithoutWebsite"
                  type="checkbox"
                  class="checkbox checkbox-sm"
                  @change="saveFilterPreferences"
                >
                <span class="label-text">Exclude repos without website</span>
              </label>
            </div>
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
      class="space-y-4"
    >
      <h2 class="text-xl font-semibold">
        Repositories ({{ repositories.length }})
      </h2>

      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <a
          v-for="repo in repositories"
          :key="repo.id"
          :href="repo.url"
          target="_blank"
          rel="noopener noreferrer"
          class="card bg-base-100 shadow transition hover:shadow-lg"
        >
          <div class="card-body">
            <div class="flex gap-4">
              <div class="flex-1">
                <h3 class="card-title text-lg">
                  {{ repo.name }}
                </h3>
                <p
                  v-if="repo.description"
                  class="text-sm text-base-content/70 line-clamp-2"
                >
                  {{ repo.description }}
                </p>
                <p
                  v-else
                  class="text-sm italic text-base-content/50"
                >
                  No description
                </p>
              </div>
              <div
                v-if="repo.readmeImage"
                class="h-20 w-20 flex-shrink-0 overflow-hidden rounded bg-base-200"
              >
                <img
                  :src="repo.readmeImage"
                  :alt="repo.name"
                  class="h-full w-full object-cover"
                >
              </div>
            </div>
            <div
              v-if="!repo.description || !repo.readmeImage || repo.nextUpIssues.length === 0"
              class="mt-2 flex gap-2"
            >
              <div
                v-if="!repo.description"
                class="tooltip tooltip-top"
                data-tip="No description"
              >
                <AlertCircle class="h-4 w-4 text-warning" />
              </div>
              <div
                v-if="!repo.readmeImage"
                class="tooltip tooltip-top"
                data-tip="No image"
              >
                <ImageOff class="h-4 w-4 text-warning" />
              </div>
              <div
                v-if="repo.nextUpIssues.length === 0"
                class="tooltip tooltip-top"
                data-tip="No next-up issues"
              >
                <ListTodo class="h-4 w-4 text-warning" />
              </div>
            </div>
            <div
              v-if="repo.nextUpIssues.length > 0"
              class="mt-3 space-y-1"
            >
              <p class="text-xs font-semibold text-base-content/70">
                Next Up:
              </p>
              <ul class="space-y-1">
                <li
                  v-for="(issue, index) in repo.nextUpIssues"
                  :key="index"
                  class="text-xs text-base-content/60"
                >
                  • {{ issue }}
                </li>
              </ul>
            </div>
          </div>
        </a>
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
import { ref, onMounted, computed } from 'vue';
import { RouterLink } from 'vue-router';
import { Settings, RefreshCw, AlertCircle, ImageOff, ListTodo } from 'lucide-vue-next';

import { getGitHubSettings } from '../../entities/settings';
import { getAllRepositories, replaceAllRepositories, type RepositoryRecord } from '../../entities/repository';
import { fetchUserRepositories, GitHubApiError } from '../../features/github-api';

const repositories = ref<RepositoryRecord[]>([]);
const isFetching = ref(false);
const error = ref<string | null>(null);
const username = ref('');
const token = ref('');

const FILTER_PREFS_KEY = 'filter_preferences';

interface FilterPreferences {
  excludePrivate: boolean;
  excludeArchived: boolean;
  excludeWithoutWebsite: boolean;
}

function loadFilterPreferences(): FilterPreferences {
  const stored = localStorage.getItem(FILTER_PREFS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return { excludePrivate: true, excludeArchived: true, excludeWithoutWebsite: true };
    }
  }
  return { excludePrivate: true, excludeArchived: true, excludeWithoutWebsite: true };
}

function saveFilterPreferences() {
  const prefs: FilterPreferences = {
    excludePrivate: excludePrivate.value,
    excludeArchived: excludeArchived.value,
    excludeWithoutWebsite: excludeWithoutWebsite.value,
  };
  localStorage.setItem(FILTER_PREFS_KEY, JSON.stringify(prefs));
}

const filterPrefs = loadFilterPreferences();
const excludePrivate = ref(filterPrefs.excludePrivate);
const excludeArchived = ref(filterPrefs.excludeArchived);
const excludeWithoutWebsite = ref(filterPrefs.excludeWithoutWebsite);

const hasSettings = computed(() => username.value.trim().length > 0);

onMounted(() => {
  const settings = getGitHubSettings();
  username.value = settings.username;
  token.value = settings.token;
  repositories.value = getAllRepositories();
});

async function handleFetch() {
  isFetching.value = true;
  error.value = null;

  try {
    const repos = await fetchUserRepositories({
      username: username.value,
      token: token.value || undefined,
      excludeArchived: excludeArchived.value,
      excludePrivate: excludePrivate.value,
      excludeWithoutWebsite: excludeWithoutWebsite.value,
    });

    replaceAllRepositories(repos);
    repositories.value = repos;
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
</script>
