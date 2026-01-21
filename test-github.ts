import * as fs from 'fs';
import * as path from 'path';
import { GitHubClient } from './src/github-client.js';
import { Config } from './src/types.js';

async function testGitHub() {
  console.log('🧪 Testing GitHub MCP Server...\n');

  // Load configuration
  const configPath = path.join(process.cwd(), 'config.json');

  if (!fs.existsSync(configPath)) {
    console.error('❌ Error: config.json not found');
    console.error('\nPlease create config.json with your GitHub token:');
    console.error(JSON.stringify({
      githubToken: 'ghp_your_token_here',
      organization: 'your-org-name',
      defaultBranch: 'main'
    }, null, 2));
    console.error('\nTo create a GitHub token:');
    console.error('1. Go to GitHub Settings > Developer settings > Personal access tokens');
    console.error('2. Generate new token with "repo" and "read:org" scopes');
    console.error('3. Copy token to config.json');
    process.exit(1);
  }

  try {
    const config: Config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

    if (!config.githubToken) {
      console.error('❌ Error: config.json must contain "githubToken" field');
      process.exit(1);
    }

    console.log('✅ Configuration loaded:');
    console.log(`   Token: ${config.githubToken.substring(0, 10)}...`);
    console.log(`   Organization: ${config.organization || 'All accessible repos'}`);
    console.log(`   Default Branch: ${config.defaultBranch || 'main'}\n`);

    // Initialize GitHub client
    const github = new GitHubClient(config);

    console.log('🔍 Test 1: Authenticating and listing repositories...');
    const startTime = Date.now();

    const repos = await github.listRepositories(config.organization);
    const elapsed = Date.now() - startTime;

    console.log(`✅ Success! Found ${repos.length} accessible repositories (${elapsed}ms)`);

    if (repos.length > 0) {
      console.log('\n📂 Sample repositories (first 5):');
      repos.slice(0, 5).forEach((repo, index) => {
        console.log(`   ${index + 1}. ${repo.full_name}`);
        console.log(`      Private: ${repo.private}`);
        console.log(`      Language: ${repo.language || 'N/A'}`);
        console.log(`      URL: ${repo.html_url}`);
      });

      // Test with first repository
      const testRepo = repos[0];
      const [owner, repoName] = testRepo.full_name.split('/');

      console.log(`\n🔍 Test 2: Reading directory structure of ${testRepo.full_name}...`);
      try {
        const items = await github.listDirectory(owner, repoName, '');
        console.log(`✅ Success! Found ${items.length} items in root:`);
        items.slice(0, 10).forEach(item => console.log(`   ${item}`));
      } catch (error) {
        console.log(`⚠️  Could not read directory: ${error instanceof Error ? error.message : String(error)}`);
      }

      console.log(`\n🔍 Test 3: Listing open issues in ${testRepo.full_name}...`);
      try {
        const issues = await github.listIssues(owner, repoName, 'open');
        console.log(`✅ Success! Found ${issues.length} open issues`);
        if (issues.length > 0) {
          console.log('\n   Recent issues:');
          issues.slice(0, 3).forEach(issue => {
            console.log(`   #${issue.number}: ${issue.title}`);
            console.log(`      State: ${issue.state} | Labels: ${issue.labels.join(', ') || 'none'}`);
          });
        }
      } catch (error) {
        console.log(`⚠️  Could not list issues: ${error instanceof Error ? error.message : String(error)}`);
      }

      console.log(`\n🔍 Test 4: Listing pull requests in ${testRepo.full_name}...`);
      try {
        const prs = await github.listPullRequests(owner, repoName, 'open');
        console.log(`✅ Success! Found ${prs.length} open pull requests`);
        if (prs.length > 0) {
          console.log('\n   Recent PRs:');
          prs.slice(0, 3).forEach(pr => {
            console.log(`   #${pr.number}: ${pr.title}`);
            console.log(`      ${pr.head_branch} → ${pr.base_branch} | Draft: ${pr.draft}`);
          });
        }
      } catch (error) {
        console.log(`⚠️  Could not list PRs: ${error instanceof Error ? error.message : String(error)}`);
      }

      console.log(`\n🔍 Test 5: Searching for code...`);
      try {
        const searchQuery = config.organization ? `language:typescript org:${config.organization}` : 'language:typescript';
        const results = await github.searchCode(searchQuery);
        console.log(`✅ Success! Found ${results.length} code matches`);
        if (results.length > 0) {
          console.log('\n   Sample results (first 3):');
          results.slice(0, 3).forEach(result => {
            console.log(`   📄 ${result.repository}/${result.path}`);
          });
        }
      } catch (error) {
        console.log(`⚠️  Could not search code: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    console.log('\n🎉 All tests completed!');
    console.log('\n📚 Next steps:');
    console.log('1. Run "npm run build" to compile the TypeScript code');
    console.log('2. Run "npm start" to start the MCP server');
    console.log('3. Use Claude to interact with your GitHub repositories!');
    console.log('\n💡 Example prompts to try with Claude:');
    console.log('   - "List all repositories in my organization"');
    console.log('   - "Show me open issues in [repo-name]"');
    console.log('   - "Review PR #123 in [owner/repo]"');
    console.log('   - "Create a design doc for the authentication feature"');

  } catch (error) {
    console.error('\n❌ Test failed:');
    if (error instanceof Error) {
      console.error(`   ${error.message}`);
      if (error.message.includes('Bad credentials')) {
        console.error('\n💡 Troubleshooting:');
        console.error('   - Check that your GitHub token is correct in config.json');
        console.error('   - Ensure token has "repo" and "read:org" scopes');
        console.error('   - Token might be expired - generate a new one');
      }
    } else {
      console.error(`   ${String(error)}`);
    }
    process.exit(1);
  }
}

testGitHub();
