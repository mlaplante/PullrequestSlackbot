// api/daily-summary.js
const { getPullRequestsReadyForReview, formatPRMessage } = require('../lib/github');
const { postMessage } = require('../lib/slack');
const config = require('../lib/config');

module.exports = async (req, res) => {
  // Verify this is a cron request from Vercel
  const authHeader = req.headers['authorization'];
  const cronSecret = process.env.CRON_SECRET;
  
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    console.error('Unauthorized cron request');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Fetch PRs
    const prs = await getPullRequestsReadyForReview();
    const message = formatPRMessage(prs);
    
    // Post to configured Slack channel
    const channelId = config.slack.channelId;
    
    if (!channelId) {
      console.error('SLACK_CHANNEL_ID not configured');
      return res.status(500).json({ error: 'Channel ID not configured' });
    }

    await postMessage(channelId, `📅 *Daily PR Review Summary*\n\n${message}`);
    
    return res.status(200).json({ 
      success: true, 
      prCount: prs.length,
      message: 'Daily summary posted successfully' 
    });

  } catch (error) {
    console.error('Error in daily summary:', error);
    
    // Try to notify in Slack about the error
    try {
      if (config.slack.channelId) {
        await postMessage(
          config.slack.channelId, 
          '❌ Daily PR summary failed. Please check the logs.'
        );
      }
    } catch (slackError) {
      console.error('Failed to send error notification to Slack:', slackError);
    }
    
    return res.status(500).json({ 
      success: false,
      error: 'Daily summary failed',
    });
  }
};
