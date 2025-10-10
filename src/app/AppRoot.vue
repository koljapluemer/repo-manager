<template>
  <div class="flex min-h-full flex-col">
    <header class="border-b bg-base-100">
      <nav class="navbar mx-auto justify-center max-w-6xl px-4 flex gap-4">
        <RouterLink
          to="/dashboard"
          class="flex items-center gap-2 btn"
        >
          <LayoutDashboard class="h-4 w-4" />
          <span class="text-sm font-medium">Dashboard</span>
        </RouterLink>
        <RouterLink
          to="/settings"
          class="flex items-center gap-2 btn"
        >
          <Settings class="h-4 w-4" />
          <span class="text-sm font-medium">Settings</span>
        </RouterLink>
      </nav>
    </header>
    <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router';
import { LayoutDashboard, Settings } from 'lucide-vue-next';
</script>
