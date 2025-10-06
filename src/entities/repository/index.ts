import { liveQuery, type Observable, type Table } from 'dexie';

export interface RepositoryRecord {
  id: string;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  stars: number;
  forks: number;
  language: string | null;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RepositoryRepository = {
  watchAll: () => Observable<RepositoryRecord[]>;
  getAll: () => Promise<RepositoryRecord[]>;
  replaceAll: (repositories: RepositoryRecord[]) => Promise<void>;
  clear: () => Promise<void>;
};

export function createRepositoryRepository(db: {
  repositories: Table<RepositoryRecord, string>;
}): RepositoryRepository {
  const { repositories } = db;

  return {
    watchAll(): Observable<RepositoryRecord[]> {
      return liveQuery(() => repositories.orderBy('updatedAt').reverse().toArray());
    },
    getAll() {
      return repositories.orderBy('updatedAt').reverse().toArray();
    },
    async replaceAll(repos: RepositoryRecord[]) {
      await repositories.clear();
      await repositories.bulkAdd(repos);
    },
    clear() {
      return repositories.clear();
    },
  };
}
