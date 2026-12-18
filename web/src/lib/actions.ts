// What each doodle does. `tool` is the Composio tool the server runs; `ask` means the
// action changes something the user may not want changed, so we confirm first.

export type DoodleAction = {
  emoji: string;
  says: string; // what the bot says it will do
  toolkit?: string;
  tool?: string;
  ask?: boolean;
};

export const ACTIONS: Record<string, DoodleAction> = {
  'birthday cake': { emoji: '🎂', says: 'add a birthday to your calendar', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  envelope: { emoji: '✉️', says: 'draft an email', toolkit: 'gmail', tool: 'GMAIL_CREATE_EMAIL_DRAFT' },
  skull: { emoji: '💀', says: 'cancel your next meeting', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_DELETE_EVENT', ask: true },
  bed: { emoji: '🛏️', says: 'block the next hour for a nap', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  'coffee cup': { emoji: '☕', says: 'block 15 minutes for coffee', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  star: { emoji: '⭐', says: 'star a GitHub repo', toolkit: 'github', tool: 'GITHUB_STAR_A_REPOSITORY_FOR_THE_AUTHENTICATED_USER' },
  headphones: { emoji: '🎧', says: 'block focus time', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  umbrella: { emoji: '☂️', says: 'check if it will rain' },
  airplane: { emoji: '✈️', says: 'block a trip on your calendar', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  'alarm clock': { emoji: '⏰', says: 'set a reminder', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  pizza: { emoji: '🍕', says: 'find pizza near you' },
  dumbbell: { emoji: '🏋️', says: 'block an hour at the gym', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  book: { emoji: '📖', says: 'block reading time', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  'light bulb': { emoji: '💡', says: 'email yourself the idea', toolkit: 'gmail', tool: 'GMAIL_SEND_EMAIL' },
  telephone: { emoji: '☎️', says: 'schedule a call', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  calendar: { emoji: '📅', says: "show today's schedule", toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_EVENTS_LIST' },
  pencil: { emoji: '✏️', says: 'write a to-do', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  house: { emoji: '🏠', says: 'mark tomorrow as working from home', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  car: { emoji: '🚗', says: 'block travel time before your next meeting', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  lightning: { emoji: '⚡', says: 'find your most urgent unread email', toolkit: 'gmail', tool: 'GMAIL_FETCH_EMAILS' },
  moon: { emoji: '🌙', says: 'clear your evening', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_EVENTS_LIST' },
  sun: { emoji: '☀️', says: 'give you a morning briefing', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_EVENTS_LIST' },
  hourglass: { emoji: '⏳', says: 'push your next meeting back 30 minutes', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_PATCH_EVENT', ask: true },
  map: { emoji: '🗺️', says: 'tell you where your next meeting is', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_EVENTS_LIST' },
  mailbox: { emoji: '📬', says: 'summarize your inbox', toolkit: 'gmail', tool: 'GMAIL_FETCH_EMAILS' },
  'wine glass': { emoji: '🍷', says: 'invite someone for drinks', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT', ask: true },
  'smiley face': { emoji: '🙂', says: 'send someone a nice email', toolkit: 'gmail', tool: 'GMAIL_SEND_EMAIL', ask: true },
  dog: { emoji: '🐕', says: 'block time for a walk', toolkit: 'googlecalendar', tool: 'GOOGLECALENDAR_CREATE_EVENT' },
  potato: { emoji: '🥔', says: 'do nothing. it is a potato' },
  cloud: { emoji: '☁️', says: 'look at the clouds with you' },
};
