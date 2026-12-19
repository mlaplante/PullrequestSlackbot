// lib/github.js
const { Octokit } = require('@octokit/rest');
const config = require('./config');

const octokit = new Octokit({
  auth: config.github.token,
});

/**
 * Fetches all open pull requests for specified repositories
 * @returns {Promise<Array>} Array of PR objects with repo info
 */
async function getPullRequestsReadyForReview() {
  const { org, repos } = config.github;
  
  if (!org || repos.length === 0) {
    throw new Error('GitHub org and repos must be configured');
  }

  const allPRs = [];

  for (const repo of repos) {
    try {
      const { data: pullRequests } = await octokit.pulls.list({
        owner: org,
        repo: repo,
        state: 'open',
        per_page: 100,
      });

      // Filter for PRs that are ready for review (not draft, not WIP)
      const readyPRs = pullRequests.filter(pr => !pr.draft);

      const prsWithRepo = readyPRs.map(pr => ({
        repo: repo,
        number: pr.number,
        title: pr.title,
        author: pr.user.login,
        url: pr.html_url,
        createdAt: pr.created_at,
        updatedAt: pr.updated_at,
      }));

      allPRs.push(...prsWithRepo);
    } catch (error) {
      console.error(`Error fetching PRs for ${org}/${repo}:`, error.message);
      // Continue with other repos even if one fails
    }
  }

  return allPRs;
}

/**
 * Formats PR data into a readable message
 * @param {Array} prs - Array of PR objects
 * @returns {string} Formatted message
 */
// Slack treats <, > and & as control characters (<!channel>, <@U123>,
// links), so escape anything that comes from GitHub. Otherwise a PR titled
// "<!channel>" would ping the whole channel.
function escapeSlack(text) {
  return String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatPRMessage(prs) {
  if (prs.length === 0) {
    return '🎉 No pull requests are currently waiting for review!';
  }

  const count = prs.length;
  const header = `📋 *${count} Pull Request${count !== 1 ? 's' : ''} Ready for Review*\n\n`;
  
  // Group PRs by repository
  const prsByRepo = prs.reduce((acc, pr) => {
    if (!acc[pr.repo]) {
      acc[pr.repo] = [];
    }
    acc[pr.repo].push(pr);
    return acc;
  }, {});

  let message = header;

  for (const [repo, repoPRs] of Object.entries(prsByRepo)) {
    message += `*${escapeSlack(repo)}* (${repoPRs.length})\n`;
    
    repoPRs.forEach(pr => {
      message += `• <${pr.url}|#${pr.number}: ${escapeSlack(pr.title)}> by @${escapeSlack(pr.author)}\n`;
    });
    
    message += '\n';
  }

  return message.trim();
}

module.exports = {
  getPullRequestsReadyForReview,
  formatPRMessage,
};
