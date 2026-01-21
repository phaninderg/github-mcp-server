export interface Config {
  // Authentication
  githubToken: string;

  // GitHub API Configuration
  baseUrl?: string; // Custom GitHub Enterprise URL (e.g., 'https://github.company.com')
  apiUrl?: string; // Custom API URL (defaults to 'https://api.github.com' or baseUrl/api/v3)

  // Repository Configuration
  organization?: string; // Default organization to filter repositories
  defaultBranch?: string; // Default branch name (defaults to 'main')

  // Pagination Settings
  pagination?: {
    repositoriesPerPage?: number; // Default: 100
    issuesPerPage?: number; // Default: 50
    pullRequestsPerPage?: number; // Default: 50
    searchResultsPerPage?: number; // Default: 30
  };

  // Server Configuration
  server?: {
    name?: string; // Default: 'github-mcp-server'
    version?: string; // Default: '1.0.0'
  };

  // UI/Display Options
  ui?: {
    showEmojis?: boolean; // Show emoji icons in directory listings (default: true)
  };
}

export interface Repository {
  id: number;
  name: string;
  full_name: string;
  owner: string;
  description: string | null;
  private: boolean;
  html_url: string;
  default_branch: string;
  language: string | null;
  updated_at: string;
}

export interface Issue {
  number: number;
  title: string;
  body: string | null;
  state: string;
  html_url: string;
  user: string;
  labels: string[];
  created_at: string;
  updated_at: string;
  assignees: string[];
}

export interface PullRequest {
  number: number;
  title: string;
  body: string | null;
  state: string;
  html_url: string;
  user: string;
  head_branch: string;
  base_branch: string;
  created_at: string;
  updated_at: string;
  mergeable: boolean | null;
  draft: boolean;
}

export interface FileContent {
  path: string;
  content: string;
  sha: string;
  size: number;
  encoding: string;
}

export interface SearchResult {
  repository: string;
  path: string;
  matches: Array<{
    line_number: number;
    line_content: string;
  }>;
}

export interface PRDiff {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
}

export interface ReviewComment {
  path: string;
  position?: number;
  body: string;
  line?: number;
  side?: 'LEFT' | 'RIGHT';
}
