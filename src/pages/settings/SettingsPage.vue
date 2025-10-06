<template>
  <div class="space-y-8">
    <section class="card bg-base-100 shadow">
      <div class="card-body space-y-4">
        <h1 class="card-title text-lg font-semibold">
          GitHub Settings
        </h1>
        <p class="text-sm text-base-content/70">
          Configure your GitHub credentials to fetch repository data.
        </p>

        <div class="form-control">
          <label class="label">
            <span class="label-text">GitHub Username</span>
          </label>
          <input
            v-model="username"
            type="text"
            placeholder="Enter your GitHub username"
            class="input input-bordered"
          >
        </div>

        <div class="form-control">
          <label class="label">
            <span class="label-text">GitHub Token</span>
          </label>
          <input
            v-model="token"
            type="password"
            placeholder="Enter your GitHub personal access token (optional)"
            class="input input-bordered"
          >
          <label class="label">
            <span class="label-text-alt">Optional: Increases API rate limits and allows private repos</span>
          </label>
        </div>

        <div class="flex gap-2">
          <button
            class="btn btn-primary"
            :disabled="isSaving || !username"
            @click="handleSave"
          >
            {{ isSaving ? 'Saving...' : 'Save' }}
          </button>
        </div>

        <div
          v-if="error"
          class="alert alert-error"
        >
          <span>{{ error }}</span>
        </div>

        <div
          v-if="successMessage"
          class="alert alert-success"
        >
          <span>{{ successMessage }}</span>
        </div>
      </div>
    </section>

    <section class="card bg-base-100 shadow">
      <div class="card-body space-y-4">
        <h2 class="card-title text-lg font-semibold">
          Cloud Sync
        </h2>
        <p class="text-sm text-base-content/70">
          Log in to sync your settings and repositories across devices.
        </p>

        <div
          v-if="isLoggedIn"
          class="alert alert-success"
        >
          <span class="font-medium">Logged in as:</span>
          <span>{{ userName }}</span>
        </div>

        <div
          v-else
          class="alert alert-info"
        >
          <span>Not logged in. Your data is stored locally only.</span>
        </div>

        <div class="flex gap-2">
          <button
            v-if="!isLoggedIn"
            class="btn btn-primary"
            :disabled="isLoading"
            @click="handleLogin"
          >
            {{ isLoading ? 'Loading...' : 'Log in' }}
          </button>
          <button
            v-else
            class="btn btn-ghost"
            :disabled="isLoading"
            @click="handleLogout"
          >
            {{ isLoading ? 'Loading...' : 'Log out' }}
          </button>
        </div>

        <div
          v-if="cloudError"
          class="alert alert-error"
        >
          <span>{{ cloudError }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

import { useDatabase, useSettingsRepository } from '../../app/providers';

const db = useDatabase();
const settingsRepo = useSettingsRepository();

const username = ref('');
const token = ref('');
const isSaving = ref(false);
const error = ref<string | null>(null);
const successMessage = ref<string | null>(null);

const isLoggedIn = ref(false);
const userName = ref('');
const isLoading = ref(false);
const cloudError = ref<string | null>(null);

let userSubscription: { unsubscribe: () => void } | null = null;
let settingsSubscription: { unsubscribe: () => void } | null = null;

onMounted(() => {
  // Subscribe to settings
  settingsSubscription = settingsRepo.watchGitHubSettings().subscribe({
    next: (settings) => {
      username.value = settings.username;
      token.value = settings.token;
    },
    error: (err) => {
      console.error('Settings subscription error:', err);
    },
  });

  // Subscribe to currentUser observable
  userSubscription = db.cloud.currentUser.subscribe({
    next: (user) => {
      isLoggedIn.value = user?.isLoggedIn ?? false;
      userName.value = user?.name ?? '';
    },
    error: (err) => {
      console.error('User subscription error:', err);
    },
  });
});

onUnmounted(() => {
  settingsSubscription?.unsubscribe();
  userSubscription?.unsubscribe();
});

async function handleSave() {
  isSaving.value = true;
  error.value = null;
  successMessage.value = null;

  try {
    await settingsRepo.updateGitHubSettings({
      username: username.value,
      token: token.value,
    });
    successMessage.value = 'Settings saved successfully';
    setTimeout(() => {
      successMessage.value = null;
    }, 3000);
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to save settings';
  } finally {
    isSaving.value = false;
  }
}

async function handleLogin() {
  isLoading.value = true;
  cloudError.value = null;

  try {
    await db.cloud.login();
  } catch (err) {
    cloudError.value = err instanceof Error ? err.message : 'Failed to log in';
  } finally {
    isLoading.value = false;
  }
}

async function handleLogout() {
  isLoading.value = true;
  cloudError.value = null;

  try {
    await db.cloud.logout();
  } catch (err) {
    cloudError.value = err instanceof Error ? err.message : 'Failed to log out';
  } finally {
    isLoading.value = false;
  }
}
</script>
