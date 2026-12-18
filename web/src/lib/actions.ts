// What each doodle does. `tool` is the Composio tool the server runs. `uses` lists read-only
// tools the model may call first (to find "your next meeting", say). `ask` means the action
// changes or sends something, so the user confirms before it runs.

export type DoodleAction = {
  emoji: string;
  says: string; // what the bot says it will do
  toolkit?: string;
  tool?: string;
  uses?: string[];
  ask?: boolean;
};

const CREATE = 'GOOGLECALENDAR_CREATE_EVENT';
const LIST = 'GOOGLECALENDAR_EVENTS_LIST';
const cal = (says: string, extra: Partial<DoodleAction> = {}) => ({ says, toolkit: 'googlecalendar', tool: CREATE, ...extra });

export const ACTIONS: Record<string, DoodleAction> = {
  'birthday cake': { emoji: '🎂', ...cal('add a birthday to your calendar') },
  envelope: { emoji: '✉️', says: 'draft an email', toolkit: 'gmail', tool: 'GMAIL_CREATE_EMAIL_DRAFT' },
  skull: { emoji: '💀', ...cal('cancel your next meeting', { tool: 'GOOGLECALENDAR_DELETE_EVENT', uses: [LIST], ask: true }) },
  bed: { emoji: '🛏️', ...cal('block the next hour for a nap') },
  'coffee cup': { emoji: '☕', ...cal('block 15 minutes for coffee') },
  star: { emoji: '⭐', says: 'star a GitHub repo', toolkit: 'github', tool: 'GITHUB_STAR_A_REPOSITORY_FOR_THE_AUTHENTICATED_USER' },
  headphones: { emoji: '🎧', ...cal('block an hour of focus time') },
  umbrella: { emoji: '☂️', says: 'tell you to bring an umbrella, just in case' },
  airplane: { emoji: '✈️', ...cal('block a trip on your calendar') },
  'alarm clock': { emoji: '⏰', ...cal('set a reminder') },
  pizza: { emoji: '🍕', says: 'think about pizza with you' },
  dumbbell: { emoji: '🏋️', ...cal('block an hour at the gym') },
  book: { emoji: '📖', ...cal('block 30 minutes of reading') },
  'light bulb': { emoji: '💡', says: 'save the idea as a draft email to yourself', toolkit: 'gmail', tool: 'GMAIL_CREATE_EMAIL_DRAFT' },
  telephone: { emoji: '☎️', ...cal('schedule a call') },
  calendar: { emoji: '📅', ...cal("show today's schedule", { tool: LIST }) },
  pencil: { emoji: '✏️', ...cal('write down a to-do') },
  house: { emoji: '🏠', ...cal('mark tomorrow as working from home') },
  car: { emoji: '🚗', ...cal('block travel time before your next meeting', { uses: [LIST] }) },
  lightning: { emoji: '⚡', says: 'find your most urgent unread email', toolkit: 'gmail', tool: 'GMAIL_FETCH_EMAILS' },
  moon: { emoji: '🌙', ...cal("tell you what's left tonight", { tool: LIST }) },
  sun: { emoji: '☀️', ...cal('give you a morning briefing', { tool: LIST }) },
  hourglass: { emoji: '⏳', ...cal('push your next meeting back 30 minutes', { tool: 'GOOGLECALENDAR_PATCH_EVENT', uses: [LIST], ask: true }) },
  map: { emoji: '🗺️', ...cal('tell you where your next meeting is', { tool: LIST }) },
  mailbox: { emoji: '📬', says: 'summarize your inbox', toolkit: 'gmail', tool: 'GMAIL_FETCH_EMAILS' },
  'wine glass': { emoji: '🍷', ...cal('invite someone for drinks', { ask: true }) },
  'smiley face': { emoji: '🙂', says: 'send someone a nice email', toolkit: 'gmail', tool: 'GMAIL_SEND_EMAIL', ask: true },
  dog: { emoji: '🐕', ...cal('block 30 minutes for a walk') },
  potato: { emoji: '🥔', says: 'do nothing. it is a potato' },
  cloud: { emoji: '☁️', says: 'look at the clouds with you' },
};
