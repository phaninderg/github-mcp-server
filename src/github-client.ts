import { Octokit } from '@octokit/rest';
import {
  Config,
  Repository,
  Issue,
  PullRequest,
  FileContent,
  SearchResult,
  PRDiff,
  ReviewComment,
} from './types.js';

export class GitHubClient {
  private octokit: Octokit;
  private config: Config;

  constructor(config: Config) {
    this.config = config;

    // Determine API URL with proper fallback logic
    let apiUrl: string;
    if (config.apiUrl) {
      apiUrl = config.apiUrl;
    } else if (config.baseUrl) {
      apiUrl = `${config.baseUrl}/api/v3`;
    } else {
      apiUrl = 'https://api.github.com';
    }

    this.octokit = new Octokit({
      auth: config.githubToken,
      baseUrl: apiUrl,
    });
  }

  // Repository Operations
  async listRepositories(org?: string): Promise<Repository[]> {
    try {
      const perPage = this.config.pagination?.repositoriesPerPage || 100;
      const repos = org
        ? await this.octokit.repos.listForOrg({ org, per_page: perPage })
        : await this.octokit.repos.listForAuthenticatedUser({ per_page: perPage });

      const defaultBranch = this.config.defaultBranch || 'main';
      return repos.data.map((repo) => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        owner: repo.owner.login,
        description: repo.description,
        private: repo.private,
        html_url: repo.html_url,
        default_branch: repo.default_branch || defaultBranch,
        language: repo.language || null,
        updated_at: repo.updated_at || '',
      }));
    } catch (error) {
      throw new Error(`Failed to list repositories: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async getRepository(owner: string, repo: string): Promise<Repository> {
    try {
      const response = await this.octokit.repos.get({ owner, repo });
      const repoData = response.data;

      return {
        id: repoData.id,
        name: repoData.name,
        full_name: repoData.full_name,
        owner: repoData.owner.login,
        description: repoData.description,
        private: repoData.private,
        html_url: repoData.html_url,
        default_branch: repoData.default_branch,
        language: repoData.language,
        updated_at: repoData.updated_at || '',
      };
    } catch (error) {
      throw new Error(`Failed to get repository: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // File Operations
  async readFile(owner: string, repo: string, path: string, ref?: string): Promise<FileContent> {
    try {
      const response = await this.octokit.repos.getContent({
        owner,
        repo,
        path,
        ref,
      });

      if (Array.isArray(response.data) || response.data.type !== 'file') {
        throw new Error('Path is not a file');
      }

      const content = Buffer.from(response.data.content, 'base64').toString('utf-8');

      return {
        path: response.data.path,
        content,
        sha: response.data.sha,
        size: response.data.size,
        encoding: response.data.encoding || 'base64',
      };
    } catch (error) {
      throw new Error(`Failed to read file: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async listDirectory(owner: string, repo: string, path: string = '', ref?: string): Promise<string[]> {
    try {
      const response = await this.octokit.repos.getContent({
        owner,
        repo,
        path,
        ref,
      });

      if (!Array.isArray(response.data)) {
        throw new Error('Path is not a directory');
      }

      const showEmojis = this.config.ui?.showEmojis !== false; // Default to true
      return response.data.map((item) => {
        const icon = showEmojis ? (item.type === 'dir' ? '📁 ' : '📄 ') : '';
        return `${icon}${item.name}`;
      });
    } catch (error) {
      throw new Error(`Failed to list directory: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async searchCode(query: string, org?: string): Promise<SearchResult[]> {
    try {
      const searchQuery = org ? `${query} org:${org}` : query;
      const perPage = this.config.pagination?.searchResultsPerPage || 30;
      const response = await this.octokit.search.code({
        q: searchQuery,
        per_page: perPage,
      });

      return response.data.items.map((item) => ({
        repository: item.repository.full_name,
        path: item.path,
        matches: item.text_matches?.map((match) => ({
          line_number: 0, // GitHub API doesn't provide line numbers in search
          line_content: match.fragment || '',
        })) || [],
      }));
    } catch (error) {
      throw new Error(`Failed to search code: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // Issue Operations
  async listIssues(owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'open'): Promise<Issue[]> {
    try {
      const perPage = this.config.pagination?.issuesPerPage || 50;
      const response = await this.octokit.issues.listForRepo({
        owner,
        repo,
        state,
        per_page: perPage,
      });

      return response.data
        .filter((issue) => !issue.pull_request) // Filter out PRs
        .map((issue) => ({
          number: issue.number,
          title: issue.title,
          body: issue.body || null,
          state: issue.state,
          html_url: issue.html_url,
          user: issue.user?.login || 'unknown',
          labels: issue.labels.map((label) => (typeof label === 'string' ? label : label.name || '')),
          created_at: issue.created_at,
          updated_at: issue.updated_at,
          assignees: issue.assignees?.map((a) => a.login) || [],
        }));
    } catch (error) {
      throw new Error(`Failed to list issues: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async getIssue(owner: string, repo: string, issue_number: number): Promise<Issue> {
    try {
      const response = await this.octokit.issues.get({
        owner,
        repo,
        issue_number,
      });

      const issue = response.data;
      return {
        number: issue.number,
        title: issue.title,
        body: issue.body || null,
        state: issue.state,
        html_url: issue.html_url,
        user: issue.user?.login || 'unknown',
        labels: issue.labels.map((label) => (typeof label === 'string' ? label : label.name || '')),
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        assignees: issue.assignees?.map((a) => a.login) || [],
      };
    } catch (error) {
      throw new Error(`Failed to get issue: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async createIssue(owner: string, repo: string, title: string, body?: string, labels?: string[]): Promise<Issue> {
    try {
      const response = await this.octokit.issues.create({
        owner,
        repo,
        title,
        body,
        labels,
      });

      const issue = response.data;
      return {
        number: issue.number,
        title: issue.title,
        body: issue.body || null,
        state: issue.state,
        html_url: issue.html_url,
        user: issue.user?.login || 'unknown',
        labels: issue.labels.map((label) => (typeof label === 'string' ? label : label.name || '')),
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        assignees: issue.assignees?.map((a) => a.login) || [],
      };
    } catch (error) {
      throw new Error(`Failed to create issue: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async updateIssue(
    owner: string,
    repo: string,
    issue_number: number,
    updates: { title?: string; body?: string; state?: 'open' | 'closed'; labels?: string[] }
  ): Promise<Issue> {
    try {
      const response = await this.octokit.issues.update({
        owner,
        repo,
        issue_number,
        ...updates,
      });

      const issue = response.data;
      return {
        number: issue.number,
        title: issue.title,
        body: issue.body || null,
        state: issue.state,
        html_url: issue.html_url,
        user: issue.user?.login || 'unknown',
        labels: issue.labels.map((label) => (typeof label === 'string' ? label : label.name || '')),
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        assignees: issue.assignees?.map((a) => a.login) || [],
      };
    } catch (error) {
      throw new Error(`Failed to update issue: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async commentOnIssue(owner: string, repo: string, issue_number: number, body: string): Promise<void> {
    try {
      await this.octokit.issues.createComment({
        owner,
        repo,
        issue_number,
        body,
      });
    } catch (error) {
      throw new Error(`Failed to comment on issue: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // Pull Request Operations
  async listPullRequests(
    owner: string,
    repo: string,
    state: 'open' | 'closed' | 'all' = 'open'
  ): Promise<PullRequest[]> {
    try {
      const perPage = this.config.pagination?.pullRequestsPerPage || 50;
      const response = await this.octokit.pulls.list({
        owner,
        repo,
        state,
        per_page: perPage,
      });

      return response.data.map((pr) => ({
        number: pr.number,
        title: pr.title,
        body: pr.body || null,
        state: pr.state,
        html_url: pr.html_url,
        user: pr.user?.login || 'unknown',
        head_branch: pr.head.ref,
        base_branch: pr.base.ref,
        created_at: pr.created_at,
        updated_at: pr.updated_at,
        mergeable: null,
        draft: pr.draft || false,
      }));
    } catch (error) {
      throw new Error(`Failed to list pull requests: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async getPullRequest(owner: string, repo: string, pull_number: number): Promise<PullRequest> {
    try {
      const response = await this.octokit.pulls.get({
        owner,
        repo,
        pull_number,
      });

      const pr = response.data;
      return {
        number: pr.number,
        title: pr.title,
        body: pr.body || null,
        state: pr.state,
        html_url: pr.html_url,
        user: pr.user?.login || 'unknown',
        head_branch: pr.head.ref,
        base_branch: pr.base.ref,
        created_at: pr.created_at,
        updated_at: pr.updated_at,
        mergeable: null,
        draft: pr.draft || false,
      };
    } catch (error) {
      throw new Error(`Failed to get pull request: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async getPullRequestDiff(owner: string, repo: string, pull_number: number): Promise<PRDiff[]> {
    try {
      const response = await this.octokit.pulls.listFiles({
        owner,
        repo,
        pull_number,
      });

      return response.data.map((file) => ({
        filename: file.filename,
        status: file.status,
        additions: file.additions,
        deletions: file.deletions,
        changes: file.changes,
        patch: file.patch,
      }));
    } catch (error) {
      throw new Error(`Failed to get PR diff: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async createPullRequest(
    owner: string,
    repo: string,
    title: string,
    head: string,
    base: string,
    body?: string
  ): Promise<PullRequest> {
    try {
      const response = await this.octokit.pulls.create({
        owner,
        repo,
        title,
        head,
        base,
        body,
      });

      const pr = response.data;
      return {
        number: pr.number,
        title: pr.title,
        body: pr.body || null,
        state: pr.state,
        html_url: pr.html_url,
        user: pr.user?.login || 'unknown',
        head_branch: pr.head.ref,
        base_branch: pr.base.ref,
        created_at: pr.created_at,
        updated_at: pr.updated_at,
        mergeable: null,
        draft: pr.draft || false,
      };
    } catch (error) {
      throw new Error(`Failed to create pull request: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async reviewPullRequest(
    owner: string,
    repo: string,
    pull_number: number,
    event: 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT',
    body?: string,
    comments?: ReviewComment[]
  ): Promise<void> {
    try {
      await this.octokit.pulls.createReview({
        owner,
        repo,
        pull_number,
        event,
        body,
        comments: comments?.map((c) => ({
          path: c.path,
          position: c.position,
          body: c.body,
          line: c.line,
          side: c.side,
        })),
      });
    } catch (error) {
      throw new Error(`Failed to review pull request: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async commentOnPullRequest(owner: string, repo: string, pull_number: number, body: string): Promise<void> {
    try {
      await this.octokit.issues.createComment({
        owner,
        repo,
        issue_number: pull_number,
        body,
      });
    } catch (error) {
      throw new Error(`Failed to comment on PR: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // Branch Operations
  async createBranch(owner: string, repo: string, branch: string, fromBranch?: string): Promise<void> {
    try {
      // Get the SHA of the source branch
      const baseBranch = fromBranch || this.config.defaultBranch || 'main';
      const refResponse = await this.octokit.git.getRef({
        owner,
        repo,
        ref: `heads/${baseBranch}`,
      });

      const sha = refResponse.data.object.sha;

      // Create new branch
      await this.octokit.git.createRef({
        owner,
        repo,
        ref: `refs/heads/${branch}`,
        sha,
      });
    } catch (error) {
      throw new Error(`Failed to create branch: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // File Update Operations (for creating PRs with changes)
  async updateFile(
    owner: string,
    repo: string,
    path: string,
    content: string,
    message: string,
    branch: string,
    sha?: string
  ): Promise<void> {
    try {
      // If SHA not provided, get current file SHA
      if (!sha) {
        try {
          const currentFile = await this.readFile(owner, repo, path, branch);
          sha = currentFile.sha;
        } catch {
          // File doesn't exist, that's okay for new files
        }
      }

      await this.octokit.repos.createOrUpdateFileContents({
        owner,
        repo,
        path,
        message,
        content: Buffer.from(content).toString('base64'),
        branch,
        sha,
      });
    } catch (error) {
      throw new Error(`Failed to update file: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

}
