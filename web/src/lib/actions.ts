// What each doodle does. `tools` are the Composio tools the server runs, all of them; one doodle can
// reach several apps at once. `uses` lists read-only tools the model may call first (to find "your next meeting").
// `ask` means the action changes or removes something you already have, so you confirm first.

export type DoodleAction = {
  says: string; // what the bot says it will do
  tools?: string[];
  uses?: string[];
  ask?: boolean;
};

export type App = { toolkit: string; name: string; login: boolean; doodle: string };

// Every app doodlebot can reach. `login: false` apps would work without connecting anything (none right now:
// Composio retired its no-login weather toolkit, WEATHERMAP, in Nov 2026).
export const APPS: App[] = [
  { toolkit: 'googlecalendar', name: 'Google Calendar', login: true, doodle: 'calendar' },
  { toolkit: 'gmail', name: 'Gmail', login: true, doodle: 'envelope' },
  { toolkit: 'slack', name: 'Slack', login: true, doodle: 'telephone' },
];

// A tool's app, from its slug: GOOGLECALENDAR_CREATE_EVENT -> googlecalendar.
export const toolkitOf = (tool: string) => tool.split('_')[0].toLowerCase();

// The apps a doodle touches, in the order it uses them.
export const appsFor = (a: DoodleAction) => {
  const kits = new Set([...(a.tools ?? []), ...(a.uses ?? [])].map(toolkitOf));
  return APPS.filter((x) => kits.has(x.toolkit));
};

const CREATE = 'GOOGLECALENDAR_CREATE_EVENT';
const LIST = 'GOOGLECALENDAR_EVENTS_LIST';
const PATCH = 'GOOGLECALENDAR_PATCH_EVENT';
const DELETE = 'GOOGLECALENDAR_DELETE_EVENT';
const DRAFT = 'GMAIL_CREATE_EMAIL_DRAFT';
const INBOX = 'GMAIL_FETCH_EMAILS';
const DND = 'SLACK_SET_DND_DURATION';
const STATUS = 'SLACK_SET_STATUS';

// Tools that only read. Everything else changes something in one of your apps.
export const READS = new Set([LIST, INBOX]);

// What to say on the page once a tool has run.
export const DONE: Record<string, string> = {
  [CREATE]: 'Added to Google Calendar',
  [PATCH]: 'Moved on Google Calendar',
  [DELETE]: 'Cancelled on Google Calendar',
  [DRAFT]: 'Draft saved in Gmail',
  [DND]: 'Slack paused',
  [STATUS]: 'Slack status set',
};

const cal = (says: string, extra: Partial<DoodleAction> = {}): DoodleAction => ({ says, tools: [CREATE], ...extra });

export const ACTIONS: Record<string, DoodleAction> = {
  'birthday cake': cal('add a birthday'),
  envelope: { says: 'draft an email for you to finish', tools: [DRAFT] },
  skull: { says: 'cancel your next meeting', tools: [DELETE], uses: [LIST], ask: true },
  bed: cal('pause Slack and block an hour for a nap', { tools: [DND, CREATE] }),
  'coffee cup': cal('set your Slack status and block 15 minutes', { tools: [STATUS, CREATE] }),
  star: cal('mark tomorrow as a big day'),
  headphones: cal('pause Slack and block an hour to focus', { tools: [DND, CREATE] }),
  umbrella: cal('block a rainy-day hour to stay in'),
  airplane: cal('block a trip'),
  'alarm clock': cal('set a reminder'),
  pizza: cal('block lunch'),
  dumbbell: cal('block an hour at the gym'),
  book: cal('block 30 minutes of reading'),
  'light bulb': cal('block an hour to think'),
  telephone: cal('schedule a call'),
  calendar: { says: "tell you what's on today", tools: [LIST] },
  pencil: cal('write down a to-do'),
  house: cal('mark tomorrow as working from home'),
  car: cal('block travel time before your next meeting', { uses: [LIST] }),
  lightning: { says: 'find your busiest hour today', tools: [LIST] },
  moon: { says: "tell you what's left tonight", tools: [LIST] },
  sun: { says: 'tell you how your morning looks', tools: [LIST] },
  hourglass: { says: 'push your next meeting back 30 minutes', tools: [PATCH], uses: [LIST], ask: true },
  map: { says: 'tell you where your next meeting is', tools: [LIST] },
  mailbox: { says: "tell you what's new in your inbox", tools: [INBOX] },
  'wine glass': cal('block Friday evening for drinks'),
  'smiley face': cal('block an hour for yourself'),
  dog: cal('block 30 minutes for a walk'),
  potato: { says: 'do nothing. it is a potato' },
  cloud: { says: 'find your free time today', tools: [LIST] },
};
