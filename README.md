# GitHub Repository Manager

A simple web app to fetch and view your GitHub repositories.

## Features

- Configure GitHub credentials (username + optional token)
- Fetch all repositories for a user
- View repository details in a table (name, description, language, stars, forks, last updated)
- Offline-first storage with Dexie (IndexedDB)
- Optional cloud sync with Dexie Cloud

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## Usage

1. Navigate to Settings and enter your GitHub username
2. Optionally add a GitHub personal access token for higher rate limits and private repos
3. Go to Dashboard and click "Fetch Repositories"
4. View your repositories in the table

## Tech Stack

- Vue 3 + TypeScript + Vite
- Tailwind CSS + DaisyUI
- Dexie (IndexedDB wrapper)
- Dexie Cloud (optional sync)
- GitHub REST API
