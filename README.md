# GitHub MCP Server

A Model Context Protocol (MCP) server that enables Claude to interact with GitHub repositories. Main use cases:

1. 🐛 **Fix Defects** - Analyze issues, create branches, implement fixes, and submit PRs
2. 📝 **Generate Design Docs** - Create and update technical design documents
3. 👀 **Review Pull Requests** - Analyze PRs, provide detailed feedback, and approve changes

## Features

- 📂 **Repository Management**: List and search across all accessible repos
- 🔍 **Code Search**: Search for code patterns across your organization
- 📄 **File Operations**: Read, create, and update files
- 🐛 **Issue Management**: Create, update, comment, and close issues
- 🔀 **Pull Request Workflow**: Create PRs, review code, and provide feedback
- 🌿 **Branch Operations**: Create branches for new features or fixes
- 🏢 **Organization Support**: Access all repos you have permissions for

## Installation

```bash
git clone <your-repo-url>
cd github-mcp-server
npm install
```

## Configuration

### 1. Create GitHub Personal Access Token

1. Go to GitHub Settings > Developer settings > Personal access tokens > Tokens (classic)
2. Click "Generate new token (classic)"
3. Select the following scopes:
   - ✅ `repo` (Full control of private repositories)
   - ✅ `read:org` (Read org and team membership)
4. Copy the generated token

### 2. Create config.json

```bash
cp config.example.json config.json
```

Edit `config.json` with your settings:

```json
{
  "githubToken": "ghp_your_actual_token_here",
  "organization": "your-org-name",
  "defaultBranch": "main",
  "pagination": {
    "repositoriesPerPage": 100,
    "issuesPerPage": 50,
    "pullRequestsPerPage": 50,
    "searchResultsPerPage": 30
  },
  "server": {
    "name": "github-mcp-server",
    "version": "1.0.0"
  },
  "ui": {
    "showEmojis": true
  }
}
```

**Configuration Fields:**

**Authentication (Required):**
- `githubToken` (required): Your GitHub Personal Access Token

**GitHub API Configuration (Optional):**
- `baseUrl` (optional): Custom GitHub Enterprise URL (e.g., `https://github.company.com`)
- `apiUrl` (optional): Custom API URL (defaults to `https://api.github.com` or `baseUrl/api/v3`)

**Repository Configuration (Optional):**
- `organization` (optional): Default organization to filter repositories
- `defaultBranch` (optional): Default branch name (defaults to `main`)

**Pagination Settings (Optional):**
- `pagination.repositoriesPerPage` (optional): Number of repos per page (default: 100)
- `pagination.issuesPerPage` (optional): Number of issues per page (default: 50)
- `pagination.pullRequestsPerPage` (optional): Number of PRs per page (default: 50)
- `pagination.searchResultsPerPage` (optional): Number of search results per page (default: 30)

**Server Configuration (Optional):**
- `server.name` (optional): Server name (default: `github-mcp-server`)
- `server.version` (optional): Server version (default: `1.0.0`)

**UI/Display Options (Optional):**
- `ui.showEmojis` (optional): Show emoji icons in directory listings (default: `true`)

## Usage

**Important:** This is an MCP server that requires an MCP client to interact with it. The workflows and examples below assume you're using an MCP-compatible client (such as Claude Desktop, Claude Code CLI, or other MCP clients) to communicate with this server.

### Build and Start

```bash
npm run build
npm start
```

### Development Mode

```bash
npm run dev
```

### Run Tests

```bash
npm test
```

## Available Tools

### 🔍 Repository & Code Discovery

#### `list_repositories`
List all accessible repositories.

**Parameters:**
- `organization` (optional): Filter by organization

**Example Use Case:**
> "Show me all repositories in my organization"

---

#### `search_code`
Search for code across repositories.

**Parameters:**
- `query`: Search query (e.g., "function authenticate")
- `organization` (optional): Limit to organization

**Example Use Case:**
> "Find all files that contain authentication logic"

---

#### `read_file`
Read contents of a specific file.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `path`: File path
- `branch` (optional): Branch name

**Example Use Case:**
> "Show me the contents of src/auth.ts in the main branch"

---

#### `list_directory`
List files and directories in a path.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `path` (optional): Directory path
- `branch` (optional): Branch name

**Example Use Case:**
> "What files are in the /docs directory?"

---

### 🐛 Issue Management

#### `list_issues`
List issues in a repository.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `state` (optional): "open", "closed", or "all"

**Example Use Case:**
> "Show me all open bugs in the project"

---

#### `get_issue`
Get detailed information about an issue.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `issue_number`: Issue number

**Example Use Case:**
> "Get details about issue #42"

---

#### `create_issue`
Create a new issue.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `title`: Issue title
- `body` (optional): Issue description
- `labels` (optional): Array of labels

**Example Use Case:**
> "Create an issue to track the login bug we found"

---

#### `update_issue`
Update an existing issue.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `issue_number`: Issue number
- `title`, `body`, `state`: Fields to update

**Example Use Case:**
> "Close issue #42 as fixed"

---

#### `comment_on_issue`
Add a comment to an issue.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `issue_number`: Issue number
- `body`: Comment text

**Example Use Case:**
> "Add a comment explaining the fix approach"

---

### 🔀 Pull Request Operations

#### `list_pull_requests`
List pull requests in a repository.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `state` (optional): "open", "closed", or "all"

**Example Use Case:**
> "Show me all open pull requests"

---

#### `get_pull_request`
Get PR details including file changes.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `pull_number`: PR number
- `include_diff` (optional): Include file diffs (default: true)

**Example Use Case:**
> "Show me PR #15 with all the code changes"

---

#### `create_pull_request`
Create a new pull request.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `title`: PR title
- `head`: Branch with changes
- `base`: Target branch
- `body` (optional): PR description

**Example Use Case:**
> "Create a PR from fix/login-bug to main"

---

#### `review_pull_request`
Add a review to a pull request.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `pull_number`: PR number
- `event`: "APPROVE", "REQUEST_CHANGES", or "COMMENT"
- `body`: Review comment

**Example Use Case:**
> "Approve PR #15 with a comment about the good test coverage"

---

#### `comment_on_pull_request`
Add a comment to a PR.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `pull_number`: PR number
- `body`: Comment text

**Example Use Case:**
> "Add a comment suggesting an optimization"

---

### 🌿 Branch & File Operations

#### `create_branch`
Create a new branch.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `branch`: New branch name
- `from_branch` (optional): Source branch

**Example Use Case:**
> "Create a new branch called feature/dark-mode"

---

#### `update_file`
Create or update a file in a repository.

**Parameters:**
- `owner`: Repository owner
- `repo`: Repository name
- `path`: File path
- `content`: File content
- `message`: Commit message
- `branch`: Branch to commit to

**Example Use Case:**
> "Update the README with installation instructions"

---

## 🎯 Common Workflows

### Workflow 1: Fix a Defect

```
User: "Fix issue #42 in myorg/myrepo - the login button is broken"

Claude's actions:
1. get_issue(myorg, myrepo, 42) - Understand the issue
2. read_file(myorg, myrepo, "src/LoginButton.tsx") - Read the code
3. create_branch(myorg, myrepo, "fix/login-button-42") - Create fix branch
4. update_file(...) - Fix the code on the branch
5. create_pull_request(...) - Create PR with the fix
```

**Result:** Issue analyzed, fix implemented, PR created for review!

---

### Workflow 2: Generate Design Document

```
User: "Create a technical design doc for the authentication feature in docs/auth-design.md"

Claude's actions:
1. read_file(myorg, myrepo, "src/auth/*.ts") - Analyze auth code
2. list_directory(myorg, myrepo, "src/auth") - Understand structure
3. create_branch(myorg, myrepo, "docs/auth-design") - Create doc branch
4. update_file(myorg, myrepo, "docs/auth-design.md", <content>, ...) - Create doc
5. create_pull_request(...) - Submit doc for review
```

**Result:** Comprehensive design document generated from actual codebase!

---

### Workflow 3: Review Pull Request

```
User: "Review PR #58 in myorg/myrepo and provide detailed feedback"

Claude's actions:
1. get_pull_request(myorg, myrepo, 58, true) - Get PR with diffs
2. read_file(...) - Read related files for context
3. review_pull_request(myorg, myrepo, 58, "REQUEST_CHANGES", <feedback>) - Submit review
```

**Result:** Detailed code review with specific feedback!

---

## 🚀 Advanced Use Cases

### Multi-Repository Analysis

> "Search for authentication vulnerabilities across all repos in my organization"

Claude will:
- List all org repositories
- Search for auth-related code
- Analyze patterns
- Report findings

### Automated Issue Triage

> "List all open issues labeled 'bug' and prioritize them by severity"

Claude will:
- List all open issues
- Read issue descriptions
- Analyze severity
- Provide prioritized list

### Documentation Generation

> "Generate API documentation for all public functions in src/"

Claude will:
- List files in src/
- Read and analyze code
- Create comprehensive docs in docs/
- Submit PR with documentation

---

## 🔐 Security

### Safe by Design

- Creates branches for changes
- Submits PRs for review (no direct commits to main)
- Does NOT merge PRs automatically

---

## 📝 Project Structure

```
github-mcp-server/
├── src/
│   ├── index.ts           # MCP server implementation
│   ├── github-client.ts   # GitHub API client wrapper (Octokit)
│   └── types.ts           # TypeScript type definitions
├── dist/                  # Compiled JavaScript (generated)
├── config.json            # Your configuration (gitignored)
├── config.example.json    # Configuration template
├── test-github.ts         # Test suite for GitHub integration
├── package.json           # Dependencies and project metadata
├── tsconfig.json          # TypeScript compiler configuration
├── .gitignore             # Git ignore rules (includes config.json)
├── LICENSE                # MIT License
└── README.md              # This file
```

---

## 🐛 Troubleshooting

- **"Bad credentials"** - Check your GitHub token in `config.json`
- **"Not Found"** - Verify repository access and token scopes
- **Rate limit exceeded** - Wait for reset or adjust pagination settings

---

## 📄 License

MIT

## 🙏 Built With

- [@octokit/rest](https://github.com/octokit/rest.js) - GitHub API
- [@modelcontextprotocol/sdk](https://github.com/modelcontextprotocol/sdk) - MCP protocol
