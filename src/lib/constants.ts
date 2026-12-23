import type { PrizeRuleKey } from '../types/tambola';

/** Traditional playful Tambola callouts for voice & host screen flair */
export const NUMBER_NICKNAMES: Record<number, string> = {
  1: "Kelly's Eye — Lone Star",
  2: 'One Little Duck',
  3: 'Cup of Tea',
  4: 'Knock at the Door',
  5: 'Man Alive',
  7: 'Lucky Seven',
  9: "Doctor's Orders",
  10: "Prime Minister's Den",
  11: 'Two Pretty Legs',
  12: 'One Dozen',
  13: 'Unlucky for Some',
  15: 'Young and Keen',
  16: 'Sweet Sixteen',
  18: 'Coming of Age',
  21: 'Key of the Door',
  22: 'Two Little Ducks',
  24: 'Christmas Eve!',
  25: 'Christmas Day!',
  26: 'Pick and Mix',
  30: 'Dirty Gertie',
  32: 'Buckle My Shoe',
  33: 'Two Little Fleas',
  36: 'Three Dozen',
  40: 'Life Begins',
  44: 'Droopy Drawers',
  45: 'Halfway There',
  50: 'Golden Jubilee',
  55: 'All the Fives',
  60: 'Five Dozen',
  66: 'Clickety Click',
  69: 'Anyway Up',
  70: 'Three Score and Ten',
  75: 'Diamond Jubilee',
  77: 'Sunset Strip',
  80: "Gandhi's Breakfast",
  88: 'Two Fat Ladies',
  89: 'Nearly There',
  90: 'Top of the Shop!',
};

export const RULE_META: Record<
  PrizeRuleKey,
  { label: string; badge: string; tip: string }
> = {
  early_five: {
    label: 'Early Five (Jaldi 5)',
    badge: 'Any 5 Numbers',
    tip: 'First player whose ticket has any 5 called numbers.',
  },
  top_line: {
    label: 'Top Line',
    badge: 'Row 1 Complete',
    tip: 'All 5 numbers present in the top row.',
  },
  middle_line: {
    label: 'Middle Line',
    badge: 'Row 2 Complete',
    tip: 'All 5 numbers present in the middle row.',
  },
  bottom_line: {
    label: 'Bottom Line',
    badge: 'Row 3 Complete',
    tip: 'All 5 numbers present in the bottom row.',
  },
  full_house: {
    label: 'Full House (Bumper)',
    badge: 'All 15 Numbers',
    tip: 'Every single one of the 15 numbers on your ticket.',
  },
};

export const DEMO_STAFF_ACCOUNTS = [
  {
    id: 'local-admin-01',
    email: 'admin@company.com',
    password: 'Admin@2026',
    full_name: 'Event Admin',
    role: 'admin' as const,
  },
  {
    id: 'local-host-01',
    email: 'host@company.com',
    password: 'Host@2026',
    full_name: 'Live Game Host',
    role: 'host' as const,
  },
];
