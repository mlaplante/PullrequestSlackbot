// lib/config.js
module.exports = {
  slack: {
    botToken: process.env.SLACK_BOT_TOKEN,
    signingSecret: process.env.SLACK_SIGNING_SECRET,
    channelId: process.env.SLACK_CHANNEL_ID, // For daily summaries
  },
  github: {
    token: process.env.GITHUB_TOKEN,
    org: process.env.GITHUB_ORG,
    // Comma-separated list of repo names
    repos: process.env.GITHUB_REPOS ? process.env.GITHUB_REPOS.split(',').map(r => r.trim()) : [],
  },
  timezone: process.env.TZ || 'America/New_York', // Adjust for your timezone
};
