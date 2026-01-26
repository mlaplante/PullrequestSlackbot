# Slack PR Review Bot

A Slack bot that monitors GitHub pull requests ready for review. Provides on-demand PR counts via slash command and sends daily summaries at 5 PM.

## Features

- 📊 **Slash Command**: Use `/pr-count` to get instant PR status
- 📅 **Daily Summaries**: Automatic 5 PM daily summary in your chosen Slack channel
- 🔍 **Multi-Repo Support**: Monitor multiple repositories in your organization
- 🚀 **Serverless**: Runs on Vercel with zero infrastructure management

## Architecture

- **Vercel Serverless Functions**: Handles slash commands and cron jobs
- **GitHub API**: Fetches pull request data via Octokit
- **Slack API**: Posts messages and responds to commands

## Prerequisites

- Node.js 18+ installed locally
- Vercel account (free tier works)
- Slack workspace admin access
- GitHub personal access token
- Git repository for your code

## Setup Instructions

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd slackbot-pr-reviewer
npm install
```

### 2. Create a Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Click **"Create New App"** → **"From scratch"**
3. Name it "PR Review Bot" and select your workspace
4. Under **"OAuth & Permissions"**:
   - Add Bot Token Scopes:
     - `chat:write` (to post messages)
     - `commands` (to respond to slash commands)
   - Click **"Install to Workspace"**
   - Copy the **Bot User OAuth Token** (starts with `xoxb-`)
5. Under **"Basic Information"**:
   - Copy the **Signing Secret**

### 3. Create a GitHub Personal Access Token

1. Go to [github.com/settings/tokens](https://github.com/settings/tokens)
2. Click **"Generate new token (classic)"**
3. Give it a name like "PR Review Bot"
4. Select scopes:
   - `repo` (Full control of private repositories)
   - Or just `public_repo` if monitoring only public repos
5. Click **"Generate token"** and copy it

### 4. Get Your Slack Channel ID

1. Open Slack in your browser
2. Navigate to the channel for daily summaries
3. The URL will look like: `https://app.slack.com/client/T01234/C01234567`
4. The last part (`C01234567`) is your channel ID

### 5. Configure Environment Variables

Copy the example file:
```bash
cp .env.example .env
```

Edit `.env` with your actual values:
```env
SLACK_BOT_TOKEN=xoxb-your-actual-token
SLACK_SIGNING_SECRET=your-actual-secret
SLACK_CHANNEL_ID=C01234567

GITHUB_TOKEN=ghp_your-actual-token
GITHUB_ORG=your-org-name
GITHUB_REPOS=repo1,repo2,repo3

TZ=America/New_York
CRON_SECRET=generate-a-random-secret-here
```

### 6. Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

During deployment, Vercel will ask you to set up the project. Choose:
- **Set up and deploy**: Yes
- **Which scope**: Your account
- **Link to existing project**: No
- **Project name**: slackbot-pr-reviewer
- **Directory**: ./
- **Override settings**: No

### 7. Add Environment Variables to Vercel

After deployment, add your environment variables:

```bash
vercel env add SLACK_BOT_TOKEN
vercel env add SLACK_SIGNING_SECRET
vercel env add SLACK_CHANNEL_ID
vercel env add GITHUB_TOKEN
vercel env add GITHUB_ORG
vercel env add GITHUB_REPOS
vercel env add TZ
vercel env add CRON_SECRET
```

Or add them through the Vercel dashboard:
1. Go to your project dashboard
2. Settings → Environment Variables
3. Add each variable for Production, Preview, and Development

### 8. Configure Slack Slash Command

1. Go back to your Slack App settings at [api.slack.com/apps](https://api.slack.com/apps)
2. Click on your app
3. Go to **"Slash Commands"** → **"Create New Command"**
4. Configure:
   - **Command**: `/pr-count`
   - **Request URL**: `https://your-vercel-url.vercel.app/api/slash-command`
   - **Short Description**: "Check how many PRs are ready for review"
   - **Usage Hint**: (leave empty)
5. Click **"Save"**

### 9. Verify Cron Schedule

The cron is configured in `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/daily-summary",
      "schedule": "0 17 * * *"
    }
  ]
}
```

This runs at **5:00 PM UTC** daily. To change the timezone:
- Cron schedule is always in UTC
- To get 5 PM EST (UTC-5), use `0 22 * * *` (5 PM + 5 hours)
- To get 5 PM PST (UTC-8), use `0 1 * * *` (5 PM + 8 hours, next day)

Alternatively, adjust the `TZ` environment variable and handle it in your code.

### 10. Test It Out

**Test Slash Command:**
1. In Slack, type `/pr-count` in any channel
2. You should see a list of open PRs

**Test Daily Summary:**
1. You can manually trigger it by visiting:
   ```
   https://your-vercel-url.vercel.app/api/daily-summary
   ```
   With header: `Authorization: Bearer your-cron-secret`

2. Or wait until 5 PM for the automatic run

## Usage

### Slash Command
In any Slack channel, type:
```
/pr-count
```

The bot will respond with:
```
📋 3 Pull Requests Ready for Review

repo1 (2)
• #42: Add new feature by @alice
• #43: Fix bug in authentication by @bob

repo2 (1)
• #15: Update documentation by @charlie
```

### Daily Summary
At 5 PM daily, the bot automatically posts to your configured channel with the same format.

## Project Structure

```
slackbot-pr-reviewer/
├── api/
│   ├── slash-command.js    # Handles /pr-count command
│   └── daily-summary.js     # Handles daily 5 PM cron
├── lib/
│   ├── config.js            # Environment configuration
│   ├── github.js            # GitHub API integration
│   └── slack.js             # Slack API integration
├── vercel.json              # Vercel cron configuration
├── package.json             # Dependencies
├── .env.example             # Example environment variables
└── README.md                # This file
```

## Troubleshooting

### Slash Command Not Working
- Check that the Request URL in Slack matches your Vercel URL
- Verify `SLACK_SIGNING_SECRET` is correct
- Check Vercel logs: `vercel logs`

### Daily Summary Not Sending
- Verify the cron is enabled in Vercel dashboard (Settings → Cron Jobs)
- Check that `SLACK_CHANNEL_ID` is correct
- Ensure the bot is invited to the channel: `/invite @PR Review Bot`
- Check timezone settings in `vercel.json`

### No PRs Showing Up
- Verify `GITHUB_TOKEN` has correct permissions
- Check that `GITHUB_ORG` and `GITHUB_REPOS` are correct
- Ensure repos exist and you have access
- Check Vercel logs for errors

### Bot Not Responding
- Ensure bot is installed in your workspace
- Check that bot token (`SLACK_BOT_TOKEN`) is valid
- Verify bot has `chat:write` permission

## Customization

### Change Daily Summary Time
Edit `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/daily-summary",
      "schedule": "0 13 * * *"  // 1 PM UTC
    }
  ]
}
```

Cron format: `minute hour day month dayOfWeek`
- All times are in UTC
- Use [crontab.guru](https://crontab.guru/) to help generate schedules

### Add More Repositories
Update your `GITHUB_REPOS` environment variable:
```bash
vercel env add GITHUB_REPOS
# Enter: repo1,repo2,repo3,repo4
```

### Customize Message Format
Edit `lib/github.js` → `formatPRMessage()` function to change how PRs are displayed.

## Security Notes

- Never commit `.env` file to git
- Rotate tokens periodically
- Use `CRON_SECRET` to secure the cron endpoint
- Review bot permissions regularly

## License

MIT

## Support

For issues or questions, please open an issue on GitHub.
