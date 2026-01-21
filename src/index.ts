import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import * as fs from 'fs';
import * as path from 'path';
import { GitHubClient } from './github-client.js';
import { Config } from './types.js';

// Load configuration
const configPath = process.env.GITHUB_MCP_CONFIG || path.join(process.cwd(), 'config.json');
if (!fs.existsSync(configPath)) {
  console.error('config.json not found. Please create it with your GitHub token.');
  console.error(`Looking in: ${configPath}`);
  console.error('Example config.json:');
  console.error(JSON.stringify({ githubToken: 'ghp_your_token_here', organization: 'your-org' }, null, 2));
  process.exit(1);
}

const config: Config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

if (!config.githubToken) {
  console.error('config.json must contain "githubToken" field.');
  process.exit(1);
}

// Initialize GitHub client
const github = new GitHubClient(config);

// Create MCP server
const server = new Server(
  {
    name: config.server?.name || 'github-mcp-server',
    version: config.server?.version || '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      // Repository tools
      {
        name: 'list_repositories',
        description: 'List all accessible repositories in your organization or account',
        inputSchema: {
          type: 'object',
          properties: {
            organization: {
              type: 'string',
              description: 'Organization name (optional, defaults to all accessible repos)',
            },
          },
        },
      },
      {
        name: 'search_code',
        description: 'Search for code across repositories',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query (e.g., "function authenticate")',
            },
            organization: {
              type: 'string',
              description: 'Limit search to organization (optional)',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'read_file',
        description: 'Read contents of a file from a repository',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            path: {
              type: 'string',
              description: 'File path',
            },
            branch: {
              type: 'string',
              description: 'Branch name (optional, defaults to default branch)',
            },
          },
          required: ['owner', 'repo', 'path'],
        },
      },
      {
        name: 'list_directory',
        description: 'List files and directories in a repository path',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            path: {
              type: 'string',
              description: 'Directory path (optional, defaults to root)',
            },
            branch: {
              type: 'string',
              description: 'Branch name (optional)',
            },
          },
          required: ['owner', 'repo'],
        },
      },

      // Issue tools
      {
        name: 'list_issues',
        description: 'List issues in a repository',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            state: {
              type: 'string',
              enum: ['open', 'closed', 'all'],
              description: 'Issue state filter (default: open)',
            },
          },
          required: ['owner', 'repo'],
        },
      },
      {
        name: 'get_issue',
        description: 'Get detailed information about a specific issue',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            issue_number: {
              type: 'number',
              description: 'Issue number',
            },
          },
          required: ['owner', 'repo', 'issue_number'],
        },
      },
      {
        name: 'create_issue',
        description: 'Create a new issue',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            title: {
              type: 'string',
              description: 'Issue title',
            },
            body: {
              type: 'string',
              description: 'Issue description',
            },
            labels: {
              type: 'array',
              items: { type: 'string' },
              description: 'Labels to add to the issue',
            },
          },
          required: ['owner', 'repo', 'title'],
        },
      },
      {
        name: 'update_issue',
        description: 'Update an existing issue',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            issue_number: {
              type: 'number',
              description: 'Issue number',
            },
            title: {
              type: 'string',
              description: 'New title',
            },
            body: {
              type: 'string',
              description: 'New description',
            },
            state: {
              type: 'string',
              enum: ['open', 'closed'],
              description: 'Issue state',
            },
          },
          required: ['owner', 'repo', 'issue_number'],
        },
      },
      {
        name: 'comment_on_issue',
        description: 'Add a comment to an issue',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            issue_number: {
              type: 'number',
              description: 'Issue number',
            },
            body: {
              type: 'string',
              description: 'Comment text',
            },
          },
          required: ['owner', 'repo', 'issue_number', 'body'],
        },
      },

      // Pull Request tools
      {
        name: 'list_pull_requests',
        description: 'List pull requests in a repository',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            state: {
              type: 'string',
              enum: ['open', 'closed', 'all'],
              description: 'PR state filter (default: open)',
            },
          },
          required: ['owner', 'repo'],
        },
      },
      {
        name: 'get_pull_request',
        description: 'Get detailed information about a pull request including the diff',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            pull_number: {
              type: 'number',
              description: 'Pull request number',
            },
            include_diff: {
              type: 'boolean',
              description: 'Include file diffs (default: true)',
            },
          },
          required: ['owner', 'repo', 'pull_number'],
        },
      },
      {
        name: 'create_pull_request',
        description: 'Create a new pull request',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            title: {
              type: 'string',
              description: 'PR title',
            },
            head: {
              type: 'string',
              description: 'Branch containing changes',
            },
            base: {
              type: 'string',
              description: 'Branch to merge into',
            },
            body: {
              type: 'string',
              description: 'PR description',
            },
          },
          required: ['owner', 'repo', 'title', 'head', 'base'],
        },
      },
      {
        name: 'review_pull_request',
        description: 'Add a review to a pull request (approve, request changes, or comment)',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            pull_number: {
              type: 'number',
              description: 'Pull request number',
            },
            event: {
              type: 'string',
              enum: ['APPROVE', 'REQUEST_CHANGES', 'COMMENT'],
              description: 'Review action',
            },
            body: {
              type: 'string',
              description: 'Review comment',
            },
          },
          required: ['owner', 'repo', 'pull_number', 'event', 'body'],
        },
      },
      {
        name: 'comment_on_pull_request',
        description: 'Add a comment to a pull request',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            pull_number: {
              type: 'number',
              description: 'Pull request number',
            },
            body: {
              type: 'string',
              description: 'Comment text',
            },
          },
          required: ['owner', 'repo', 'pull_number', 'body'],
        },
      },

      // Branch and File Operations
      {
        name: 'create_branch',
        description: 'Create a new branch',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            branch: {
              type: 'string',
              description: 'New branch name',
            },
            from_branch: {
              type: 'string',
              description: 'Source branch (optional, defaults to main)',
            },
          },
          required: ['owner', 'repo', 'branch'],
        },
      },
      {
        name: 'update_file',
        description: 'Create or update a file in a repository (useful for bug fixes or design docs)',
        inputSchema: {
          type: 'object',
          properties: {
            owner: {
              type: 'string',
              description: 'Repository owner',
            },
            repo: {
              type: 'string',
              description: 'Repository name',
            },
            path: {
              type: 'string',
              description: 'File path',
            },
            content: {
              type: 'string',
              description: 'File content',
            },
            message: {
              type: 'string',
              description: 'Commit message',
            },
            branch: {
              type: 'string',
              description: 'Branch to commit to',
            },
          },
          required: ['owner', 'repo', 'path', 'content', 'message', 'branch'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      // Repository operations
      case 'list_repositories': {
        const { organization } = args as { organization?: string };
        const repos = await github.listRepositories(organization);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(repos, null, 2),
            },
          ],
        };
      }

      case 'search_code': {
        const { query, organization } = args as { query: string; organization?: string };
        const results = await github.searchCode(query, organization);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(results, null, 2),
            },
          ],
        };
      }

      case 'read_file': {
        const { owner, repo, path: filePath, branch } = args as {
          owner: string;
          repo: string;
          path: string;
          branch?: string;
        };
        const file = await github.readFile(owner, repo, filePath, branch);
        return {
          content: [
            {
              type: 'text',
              text: `File: ${file.path}\nSize: ${file.size} bytes\n\nContent:\n${file.content}`,
            },
          ],
        };
      }

      case 'list_directory': {
        const { owner, repo, path: dirPath = '', branch } = args as {
          owner: string;
          repo: string;
          path?: string;
          branch?: string;
        };
        const items = await github.listDirectory(owner, repo, dirPath, branch);
        return {
          content: [
            {
              type: 'text',
              text: items.join('\n'),
            },
          ],
        };
      }

      // Issue operations
      case 'list_issues': {
        const { owner, repo, state = 'open' } = args as {
          owner: string;
          repo: string;
          state?: 'open' | 'closed' | 'all';
        };
        const issues = await github.listIssues(owner, repo, state);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(issues, null, 2),
            },
          ],
        };
      }

      case 'get_issue': {
        const { owner, repo, issue_number } = args as { owner: string; repo: string; issue_number: number };
        const issue = await github.getIssue(owner, repo, issue_number);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(issue, null, 2),
            },
          ],
        };
      }

      case 'create_issue': {
        const { owner, repo, title, body, labels } = args as {
          owner: string;
          repo: string;
          title: string;
          body?: string;
          labels?: string[];
        };
        const issue = await github.createIssue(owner, repo, title, body, labels);
        return {
          content: [
            {
              type: 'text',
              text: `Issue created: ${issue.html_url}\n\n${JSON.stringify(issue, null, 2)}`,
            },
          ],
        };
      }

      case 'update_issue': {
        const { owner, repo, issue_number, title, body, state } = args as {
          owner: string;
          repo: string;
          issue_number: number;
          title?: string;
          body?: string;
          state?: 'open' | 'closed';
        };
        const issue = await github.updateIssue(owner, repo, issue_number, { title, body, state });
        return {
          content: [
            {
              type: 'text',
              text: `Issue updated: ${issue.html_url}\n\n${JSON.stringify(issue, null, 2)}`,
            },
          ],
        };
      }

      case 'comment_on_issue': {
        const { owner, repo, issue_number, body } = args as {
          owner: string;
          repo: string;
          issue_number: number;
          body: string;
        };
        await github.commentOnIssue(owner, repo, issue_number, body);
        return {
          content: [
            {
              type: 'text',
              text: `Comment added to issue #${issue_number}`,
            },
          ],
        };
      }

      // Pull Request operations
      case 'list_pull_requests': {
        const { owner, repo, state = 'open' } = args as {
          owner: string;
          repo: string;
          state?: 'open' | 'closed' | 'all';
        };
        const prs = await github.listPullRequests(owner, repo, state);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(prs, null, 2),
            },
          ],
        };
      }

      case 'get_pull_request': {
        const { owner, repo, pull_number, include_diff = true } = args as {
          owner: string;
          repo: string;
          pull_number: number;
          include_diff?: boolean;
        };
        const pr = await github.getPullRequest(owner, repo, pull_number);
        let result = JSON.stringify(pr, null, 2);

        if (include_diff) {
          const diff = await github.getPullRequestDiff(owner, repo, pull_number);
          result += '\n\nFiles Changed:\n' + JSON.stringify(diff, null, 2);
        }

        return {
          content: [
            {
              type: 'text',
              text: result,
            },
          ],
        };
      }

      case 'create_pull_request': {
        const { owner, repo, title, head, base, body } = args as {
          owner: string;
          repo: string;
          title: string;
          head: string;
          base: string;
          body?: string;
        };
        const pr = await github.createPullRequest(owner, repo, title, head, base, body);
        return {
          content: [
            {
              type: 'text',
              text: `Pull request created: ${pr.html_url}\n\n${JSON.stringify(pr, null, 2)}`,
            },
          ],
        };
      }

      case 'review_pull_request': {
        const { owner, repo, pull_number, event, body } = args as {
          owner: string;
          repo: string;
          pull_number: number;
          event: 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT';
          body: string;
        };
        await github.reviewPullRequest(owner, repo, pull_number, event, body);
        return {
          content: [
            {
              type: 'text',
              text: `Review submitted for PR #${pull_number} with event: ${event}`,
            },
          ],
        };
      }

      case 'comment_on_pull_request': {
        const { owner, repo, pull_number, body } = args as {
          owner: string;
          repo: string;
          pull_number: number;
          body: string;
        };
        await github.commentOnPullRequest(owner, repo, pull_number, body);
        return {
          content: [
            {
              type: 'text',
              text: `Comment added to PR #${pull_number}`,
            },
          ],
        };
      }

      // Branch and file operations
      case 'create_branch': {
        const { owner, repo, branch, from_branch } = args as {
          owner: string;
          repo: string;
          branch: string;
          from_branch?: string;
        };
        await github.createBranch(owner, repo, branch, from_branch);
        return {
          content: [
            {
              type: 'text',
              text: `Branch '${branch}' created successfully`,
            },
          ],
        };
      }

      case 'update_file': {
        const { owner, repo, path: filePath, content, message, branch } = args as {
          owner: string;
          repo: string;
          path: string;
          content: string;
          message: string;
          branch: string;
        };
        await github.updateFile(owner, repo, filePath, content, message, branch);
        return {
          content: [
            {
              type: 'text',
              text: `File '${filePath}' updated successfully on branch '${branch}'`,
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('GitHub MCP server running on stdio');
  console.error(`Organization: ${config.organization || 'All accessible repos'}`);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
