import type { App, InjectionKey } from 'vue';
import { inject } from 'vue';

import { RepoManagerDB } from './database';
import {
  createSettingsRepository,
  type SettingsRepository,
} from '../entities/settings';
import {
  createRepositoryRepository,
  type RepositoryRepository,
} from '../entities/repository';

const settingsRepositoryKey: InjectionKey<SettingsRepository> = Symbol('settingsRepository');
const repositoryRepositoryKey: InjectionKey<RepositoryRepository> = Symbol('repositoryRepository');
const databaseKey: InjectionKey<RepoManagerDB> = Symbol('database');

const db = new RepoManagerDB();

const settingsRepository = createSettingsRepository(db);
const repositoryRepository = createRepositoryRepository(db);

export function registerAppProviders(app: App) {
  app.provide(settingsRepositoryKey, settingsRepository);
  app.provide(repositoryRepositoryKey, repositoryRepository);
  app.provide(databaseKey, db);
}

export function useSettingsRepository(): SettingsRepository {
  const repository = inject(settingsRepositoryKey);
  if (!repository) {
    throw new Error('SettingsRepository not provided');
  }
  return repository;
}

export function useRepositoryRepository(): RepositoryRepository {
  const repository = inject(repositoryRepositoryKey);
  if (!repository) {
    throw new Error('RepositoryRepository not provided');
  }
  return repository;
}

export function useDatabase(): RepoManagerDB {
  const database = inject(databaseKey);
  if (!database) {
    throw new Error('Database not provided');
  }
  return database;
}
