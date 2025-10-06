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
            :disabled="!username"
            @click="handleSave"
          >
            Save
          </button>
        </div>

        <div
          v-if="successMessage"
          class="alert alert-success"
        >
          <span>{{ successMessage }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

import { getGitHubSettings, updateGitHubSettings } from '../../entities/settings';

const username = ref('');
const token = ref('');
const successMessage = ref<string | null>(null);

onMounted(() => {
  const settings = getGitHubSettings();
  username.value = settings.username;
  token.value = settings.token;
});

function handleSave() {
  updateGitHubSettings({
    username: username.value.trim(),
    token: token.value.trim(),
  });
  successMessage.value = 'Settings saved successfully';
  setTimeout(() => {
    successMessage.value = null;
  }, 3000);
}
</script>
