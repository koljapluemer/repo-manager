import Dexie, { type Table } from 'dexie';
import dexieCloud from 'dexie-cloud-addon';

import type { SettingsRecord } from '../entities/settings';
import type { RepositoryRecord } from '../entities/repository';

export class RepoManagerDB extends Dexie {
  settings!: Table<SettingsRecord, string>;
  repositories!: Table<RepositoryRecord, string>;

  constructor() {
    super('repoManager', { addons: [dexieCloud] });
    this.version(1).stores({
      settings: 'key',
      repositories: 'id, name, updatedAt, createdAt',
    });

    // Configure Dexie Cloud - this is app-level config, not user-level
    const databaseUrl = import.meta.env.VITE_DEXIE_CLOUD_URL;
    if (databaseUrl && this.cloud.configure) {
      this.cloud.configure({
        databaseUrl,
        requireAuth: false, // Users can use app offline, login is optional
      });
    }
  }
}
