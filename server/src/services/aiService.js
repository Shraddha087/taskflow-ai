/**
 * AI service. Uses the Anthropic Messages API when ANTHROPIC_API_KEY is set,
 * otherwise falls back to a deterministic mock so the app works with no key.
 * Every result includes `source: 'claude' | 'mock'` so the UI can say which one answered.
 */
const AppError = require('../utils/AppError');

const API_URL = 'https://api.anthropic.com/v1/messages';
const hasKey = () => Boolean(process.env.ANTHROPIC_API_KEY);

async function ask(system, user, maxTokens = 600) {
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'claude-haiku-5-5',
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: user }],
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError(504, 'The AI service did not respond in time. Try again.');
  }
  if (!res.ok) {
    console.error('AI API error', res.status, await res.text().catch(() => ''));
    throw new AppError(502, res.status === 429 ? 'AI rate limit reached. Try again shortly.' : 'The AI service is unavailable right now.');
  }
  const data = await res.json();
  return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

const parseJson = (text) => {
  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch {
    throw new AppError(502, 'The AI returned an unreadable answer. Try again.');
  }
};

// ---------- mock implementations ----------
const mockDescribe = ({ title, category }) =>
  `Complete "${title}"${category ? ` (${category})` : ''}. Define what a finished result looks like, gather what you need, ` +
  `do the main work in focused sessions, then review the result and note anything left open.`;

const mockBreakdown = ({ title }) => [
  `Clarify the goal and success criteria for "${title}"`,
  'List what is needed: information, tools and people',
  'Split the work into focused sessions and schedule them',
  'Complete the first draft or first working version',
  'Review, fix issues and get feedback',
  'Finalize and mark the task done',
];

// ---------- public API ----------
exports.describeTask = async (input) => {
  if (!hasKey()) return { description: mockDescribe(input), source: 'mock' };
  const text = await ask(
    'You write concise task descriptions for a productivity app. Reply with 2-3 plain sentences, no markdown, no preamble.',
    `Task title: ${input.title}\nCategory: ${input.category || 'General'}`
  );
  return { description: text, source: 'claude' };
};

exports.breakDownTask = async (input) => {
  if (!hasKey()) return { steps: mockBreakdown(input), source: 'mock' };
  const text = await ask(
    'You split tasks into small actionable steps. Reply with ONLY a JSON array of 3 to 8 short strings (each under 100 characters, imperative voice). No other text.',
    `Task: ${input.title}\nDetails: ${input.description || 'none'}`
  );
  const steps = parseJson(text);
  if (!Array.isArray(steps) || !steps.length) throw new AppError(502, 'The AI returned an unreadable answer. Try again.');
  return { steps: steps.filter((s) => typeof s === 'string').map((s) => s.trim().slice(0, 200)).slice(0, 8), source: 'claude' };
};
