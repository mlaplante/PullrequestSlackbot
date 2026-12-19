// lib/slack.js
const { WebClient } = require('@slack/web-api');
const crypto = require('crypto');
const config = require('./config');

const slackClient = new WebClient(config.slack.botToken);

/**
 * Verifies that the request came from Slack
 * @param {string} signature - X-Slack-Signature header
 * @param {string} timestamp - X-Slack-Request-Timestamp header
 * @param {string} body - Raw request body
 * @returns {boolean}
 */
function verifySlackRequest(signature, timestamp, body) {
  const signingSecret = config.slack.signingSecret;
  
  if (!signingSecret) {
    console.error('SLACK_SIGNING_SECRET not configured');
    return false;
  }

  if (typeof signature !== 'string' || typeof timestamp !== 'string' || !/^\d+$/.test(timestamp)) {
    return false;
  }

  // Prevent replay attacks
  const time = Math.floor(Date.now() / 1000);
  if (Math.abs(time - Number(timestamp)) > 60 * 5) {
    return false;
  }

  const sigBasestring = `v0:${timestamp}:${body}`;
  const mySignature = 'v0=' + 
    crypto.createHmac('sha256', signingSecret)
      .update(sigBasestring, 'utf8')
      .digest('hex');

  const expected = Buffer.from(mySignature, 'utf8');
  const received = Buffer.from(signature, 'utf8');
  // timingSafeEqual throws on length mismatch; treat that as a bad signature.
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

/**
 * Posts a message to a Slack channel
 * @param {string} channelId - Channel ID to post to
 * @param {string} text - Message text
 * @returns {Promise}
 */
async function postMessage(channelId, text) {
  try {
    const result = await slackClient.chat.postMessage({
      channel: channelId,
      text: text,
      mrkdwn: true,
    });
    return result;
  } catch (error) {
    console.error('Error posting to Slack:', error);
    throw error;
  }
}

/**
 * Responds to a slash command
 * @param {string} responseUrl - Response URL from Slack
 * @param {string} text - Message text
 * @returns {Promise}
 */
async function respondToSlashCommand(responseUrl, text) {
  // Only ever post back to Slack's own response endpoint.
  let target;
  try {
    target = new URL(responseUrl);
  } catch {
    throw new Error('Invalid response_url');
  }
  if (target.protocol !== 'https:' || target.hostname !== 'hooks.slack.com') {
    throw new Error('Unexpected response_url host');
  }

  try {
    const response = await fetch(target, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        response_type: 'in_channel',
        text: text,
        mrkdwn: true,
      }),
    });
    return response;
  } catch (error) {
    console.error('Error responding to slash command:', error);
    throw error;
  }
}

module.exports = {
  verifySlackRequest,
  postMessage,
  respondToSlashCommand,
};
