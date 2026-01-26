// api/slash-command.js
const { getPullRequestsReadyForReview, formatPRMessage } = require('../lib/github');
const { verifySlackRequest, respondToSlashCommand } = require('../lib/slack');

module.exports = async (req, res) => {
  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Parse the request body
    let body;
    if (typeof req.body === 'string') {
      body = req.body;
    } else {
      body = new URLSearchParams(req.body).toString();
    }

    // Verify the request came from Slack
    const signature = req.headers['x-slack-signature'];
    const timestamp = req.headers['x-slack-request-timestamp'];
    
    if (!verifySlackRequest(signature, timestamp, body)) {
      console.error('Invalid Slack signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    // Parse form data
    const params = new URLSearchParams(body);
    const responseUrl = params.get('response_url');

    // Immediately acknowledge the slash command (Slack requires response within 3 seconds)
    res.status(200).json({
      response_type: 'in_channel',
      text: '⏳ Fetching pull requests...',
    });

    // Process the request asynchronously
    try {
      const prs = await getPullRequestsReadyForReview();
      const message = formatPRMessage(prs);
      
      // Send the actual response
      await respondToSlashCommand(responseUrl, message);
    } catch (error) {
      console.error('Error fetching PRs:', error);
      await respondToSlashCommand(
        responseUrl, 
        '❌ Error fetching pull requests. Please check the logs.'
      );
    }

  } catch (error) {
    console.error('Error handling slash command:', error);
    return res.status(500).json({ 
      response_type: 'ephemeral',
      text: '❌ An error occurred. Please try again.' 
    });
  }
};
