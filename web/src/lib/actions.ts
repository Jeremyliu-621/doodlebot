// What each doodle does to your Google Calendar. `tool` is the Composio tool the server runs.
// `uses` lists read-only tools the model may call first (to find "your next meeting", say).
// `ask` means the action changes or removes something you already have, so you confirm first.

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
const PATCH = 'GOOGLECALENDAR_PATCH_EVENT';
const DELETE = 'GOOGLECALENDAR_DELETE_EVENT';
const cal = (emoji: string, says: string, extra: Partial<DoodleAction> = {}): DoodleAction => ({
  emoji,
  says,
  toolkit: 'googlecalendar',
  tool: CREATE,
  ...extra,
});

export const ACTIONS: Record<string, DoodleAction> = {
  'birthday cake': cal('🎂', 'add a birthday'),
  envelope: cal('✉️', 'block 30 minutes for email'),
  skull: cal('💀', 'cancel your next meeting', { tool: DELETE, uses: [LIST], ask: true }),
  bed: cal('🛏️', 'block the next hour for a nap'),
  'coffee cup': cal('☕', 'block 15 minutes for coffee'),
  star: cal('⭐', 'mark tomorrow as a big day'),
  headphones: cal('🎧', 'block an hour of focus time'),
  umbrella: cal('☂️', 'block a rainy-day hour to stay in'),
  airplane: cal('✈️', 'block a trip'),
  'alarm clock': cal('⏰', 'set a reminder'),
  pizza: cal('🍕', 'block lunch'),
  dumbbell: cal('🏋️', 'block an hour at the gym'),
  book: cal('📖', 'block 30 minutes of reading'),
  'light bulb': cal('💡', 'block an hour to think'),
  telephone: cal('☎️', 'schedule a call'),
  calendar: cal('📅', "tell you what's on today", { tool: LIST }),
  pencil: cal('✏️', 'write down a to-do'),
  house: cal('🏠', 'mark tomorrow as working from home'),
  car: cal('🚗', 'block travel time before your next meeting', { uses: [LIST] }),
  lightning: cal('⚡', 'find your busiest hour today', { tool: LIST }),
  moon: cal('🌙', "tell you what's left tonight", { tool: LIST }),
  sun: cal('☀️', 'tell you how your morning looks', { tool: LIST }),
  hourglass: cal('⏳', 'push your next meeting back 30 minutes', { tool: PATCH, uses: [LIST], ask: true }),
  map: cal('🗺️', 'tell you where your next meeting is', { tool: LIST }),
  mailbox: cal('📬', 'block time to answer messages'),
  'wine glass': cal('🍷', 'block Friday evening for drinks'),
  'smiley face': cal('🙂', 'block an hour for yourself'),
  dog: cal('🐕', 'block 30 minutes for a walk'),
  potato: { emoji: '🥔', says: 'do nothing. it is a potato' },
  cloud: cal('☁️', 'find your free time today', { tool: LIST }),
};
