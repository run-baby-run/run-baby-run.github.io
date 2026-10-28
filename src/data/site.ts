export const site = {
  name: 'Run Baby Run',
  tagline: "Just show up, we'll take it from there.",
  city: 'Yerevan, Armenia',
  instagram: 'https://www.instagram.com/run.baby.run.club/',
  instagramHandle: '@run.baby.run.club',
  whatsapp: 'https://chat.whatsapp.com/I8efTvyrNSZKm5PxoadkVt',
  strava: 'https://www.strava.com/clubs/1997257',
  stravaLeaderboard: 'https://www.strava.com/clubs/1997257/leaderboard',
};

export const runs = [
  {
    day: 'Tuesday',
    time: '22:00',
    /** Minutes. Read by StructuredData.astro to give each run an end time. */
    minutes: 60,
    icon: '🌓',
    label: 'Night run',
    blurb: 'City lights, cool air, easy pace. The one that ends with everyone talking too long on the corner.',
    accent: 'pink',
  },
  {
    day: 'Thursday',
    time: '07:45',
    minutes: 60,
    icon: '☀️',
    label: 'Morning run',
    blurb: 'Before work, before excuses. Short, honest, and you get the whole day back afterwards.',
    accent: 'sage',
  },
  {
    day: 'Saturday',
    time: '06:30',
    minutes: 60,
    icon: '☀️',
    label: 'Long run',
    blurb: 'The big one. Distance for whoever wants it, coffee for everyone at the end.',
    accent: 'pink',
  },
] as const;

export interface Person {
  name: string;
  surname?: string;
  role: string;
  /** Filename in src/assets/founders/ */
  file: string;
  alt: string;
  /** object-position for the 3:4 crop, when centre is not the right choice. */
  focus?: string;
  /** Strava athlete id. */
  strava?: string;
  /**
   * Their address on the club domain. The local part must match a real Zoho
   * mailbox exactly — a published address that does not exist just bounces,
   * silently, at the sender's end.
   */
  email?: string;
}

export const founders: Person[] = [
  {
    name: 'Shaghig',
    surname: 'Jouharian',
    role: 'Co-founder',
    file: 'shaghig.jpg',
    strava: '174103082',
    email: 'shaghig@runbabyrun.fun',
    alt: 'Shaghig holding up a marathon finisher medal at the end of a race',
  },
  {
    name: 'Asdghig',
    surname: 'Jouharian',
    role: 'Co-founder',
    file: 'asdghig.jpg',
    strava: '161744242',
    email: 'asdghig@runbabyrun.fun',
    alt: 'Asdghig holding up a Yerevan Night Run medal after the race',
  },
  {
    name: 'Jebid',
    surname: 'Jouharian',
    role: 'Co-founder',
    file: 'jebid.jpg',
    strava: '137055671',
    email: 'jebid@runbabyrun.fun',
    alt: 'Jebid smiling among other runners after a night race in Yerevan, medal around her neck',
    // Landscape source: the 3:4 crop needs nudging right to keep her centred.
    focus: '54% center',
  },
];

export const leaders: Person[] = [
  {
    name: 'Har Hov',
    role: 'Run leader',
    file: 'harhov.jpg',
    strava: '171132769',
    alt: 'Har Hov sitting on the road after a race, biting his finisher medal',
  },
  {
    name: 'Arman',
    surname: 'Hovsepyan',
    role: 'Run leader',
    file: 'arman.jpg',
    strava: '1921973238',
    alt: 'Arman taking a mirror selfie in the gym, phone held up in front of his face',
    // Square source: nudge the 3:4 crop right to keep his face in frame.
    focus: '58% center',
  },
];
