import { normalizeUserScope } from '@/utils/storageKeys';

export const INITIAL_THREADS = [
  {
    id: 'thread_2',
    contactName: 'Alex Rivera',
    phoneNumber: '+1 (555) 876-5432',
    avatarColor: '#2A9BA5',
    lastMessage: 'Got it, testing the voice recorder and media preview next!',
    timestamp: '10:45 AM',
    unreadCount: 1,
    isPinned: true,
    category: 'personal',
  },
  {
    id: 'thread_1',
    contactName: 'Mom',
    phoneNumber: '+1 (555) 234-5678',
    avatarColor: '#E11D48',
    lastMessage: "Don't forget to call grandma today! Love you ❤️",
    timestamp: '10:42 AM',
    unreadCount: 1,
    isPinned: true,
    category: 'personal',
  },
  {
    id: 'thread_3',
    contactName: 'Chase Bank Alert',
    phoneNumber: '242-73',
    avatarColor: '#059669',
    lastMessage: 'Chase Alert: Card ending in 4092 charged $14.50 at Coffee House.',
    timestamp: 'Yesterday',
    unreadCount: 0,
    isPinned: false,
    category: 'business',
  },
  {
    id: 'thread_4',
    contactName: 'Sarah Jenkins',
    phoneNumber: '+1 (555) 345-6789',
    avatarColor: '#7C3AED',
    lastMessage: 'Are we still on for lunch this Saturday at 1:00 PM?',
    timestamp: 'Nov 21',
    unreadCount: 0,
    isPinned: false,
    category: 'personal',
  },
];

export const INITIAL_MESSAGES = {
  thread_1: [
    {
      id: 'm1_1',
      threadId: 'thread_1',
      text: 'Good morning honey! Hope you slept well.',
      sender: 'them',
      timestamp: '9:15 AM',
      status: 'read',
    },
    {
      id: 'm1_2',
      threadId: 'thread_1',
      text: 'Morning Mom! Just grabbing some coffee now.',
      sender: 'me',
      timestamp: '9:30 AM',
      status: 'read',
    },
    {
      id: 'm1_3',
      threadId: 'thread_1',
      text: "Don't forget to call grandma today! Love you ❤️",
      sender: 'them',
      timestamp: '10:42 AM',
      status: 'delivered',
    },
  ],
  thread_2: [
    {
      id: 'm2_1',
      threadId: 'thread_2',
      text: 'Hey Hartej! Are you working on the mobile messaging app today?',
      sender: 'them',
      timestamp: 'Yesterday 3:15 PM',
      status: 'read',
    },
    {
      id: 'm2_2',
      threadId: 'thread_2',
      text: 'Yes! Wrapping up the per-user chat storage and notification system.',
      sender: 'me',
      timestamp: 'Yesterday 3:20 PM',
      status: 'read',
    },
    {
      id: 'm2_3',
      threadId: 'thread_2',
      text: 'Nice! Let me know when you push the latest build so I can test it.',
      sender: 'them',
      timestamp: 'Yesterday 4:05 PM',
      status: 'read',
    },
    {
      id: 'm2_4',
      threadId: 'thread_2',
      text: 'Just pushed! Try switching accounts and searching contacts.',
      sender: 'me',
      timestamp: '10:12 AM',
      status: 'read',
    },
    {
      id: 'm2_5',
      threadId: 'thread_2',
      text: 'Got it, testing the voice recorder and media preview next!',
      sender: 'them',
      timestamp: '10:45 AM',
      status: 'delivered',
    },
  ],
  thread_3: [
    {
      id: 'm3_1',
      threadId: 'thread_3',
      text: 'Chase Alert: Card ending in 4092 charged $14.50 at Coffee House.',
      sender: 'them',
      timestamp: 'Yesterday 8:12 AM',
      status: 'read',
    },
  ],
  thread_4: [
    {
      id: 'm4_1',
      threadId: 'thread_4',
      text: 'Are we still on for lunch this Saturday at 1:00 PM?',
      sender: 'them',
      timestamp: 'Nov 21 11:00 AM',
      status: 'read',
    },
  ],
};

export const ALEX_DEMO_THREADS = [
  {
    id: 'alex_thread_1',
    contactName: 'Hartej',
    phoneNumber: '+1 (555) 204-8811',
    avatarColor: '#2A9BA5',
    lastMessage: 'Got it, testing the voice recorder and media preview next!',
    timestamp: '10:45 AM',
    unreadCount: 0,
    isPinned: true,
    category: 'personal',
  },
  {
    id: 'alex_thread_2',
    contactName: 'David Kim',
    phoneNumber: '+1 (555) 901-2345',
    avatarColor: '#0D9488',
    lastMessage: 'Sounds good! See you tomorrow morning at the gym.',
    timestamp: 'Yesterday',
    unreadCount: 1,
    isPinned: false,
    category: 'personal',
  },
  {
    id: 'alex_thread_3',
    contactName: 'FedEx Shipping',
    phoneNumber: '333-39',
    avatarColor: '#EA580C',
    lastMessage: 'FedEx: Package #492810 has been delivered to your front porch.',
    timestamp: 'Nov 20',
    unreadCount: 0,
    isPinned: false,
    category: 'business',
  },
];

export const ALEX_DEMO_MESSAGES = {
  alex_thread_1: [
    {
      id: 'am1_1',
      threadId: 'alex_thread_1',
      text: 'Hey Hartej! Are you working on the mobile messaging app today?',
      sender: 'me',
      timestamp: 'Yesterday 3:15 PM',
      status: 'read',
    },
    {
      id: 'am1_2',
      threadId: 'alex_thread_1',
      text: 'Yes! Wrapping up the per-user chat storage and notification system.',
      sender: 'them',
      timestamp: 'Yesterday 3:20 PM',
      status: 'read',
    },
    {
      id: 'am1_3',
      threadId: 'alex_thread_1',
      text: 'Nice! Let me know when you push the latest build so I can test it.',
      sender: 'me',
      timestamp: 'Yesterday 4:05 PM',
      status: 'read',
    },
    {
      id: 'am1_4',
      threadId: 'alex_thread_1',
      text: 'Just pushed! Try switching accounts and searching contacts.',
      sender: 'them',
      timestamp: '10:12 AM',
      status: 'read',
    },
    {
      id: 'am1_5',
      threadId: 'alex_thread_1',
      text: 'Got it, testing the voice recorder and media preview next!',
      sender: 'me',
      timestamp: '10:45 AM',
      status: 'read',
    },
  ],
  alex_thread_2: [
    {
      id: 'am2_1',
      threadId: 'alex_thread_2',
      text: 'Hey David, what time are we working out tomorrow?',
      sender: 'me',
      timestamp: 'Yesterday 6:00 PM',
      status: 'read',
    },
    {
      id: 'am2_2',
      threadId: 'alex_thread_2',
      text: 'Sounds good! See you tomorrow morning at the gym.',
      sender: 'them',
      timestamp: 'Yesterday 6:15 PM',
      status: 'delivered',
    },
  ],
  alex_thread_3: [
    {
      id: 'am3_1',
      threadId: 'alex_thread_3',
      text: 'FedEx: Package #492810 has been delivered to your front porch.',
      sender: 'them',
      timestamp: 'Nov 20 2:45 PM',
      status: 'read',
    },
  ],
};

export const AVATAR_COLORS = [
  '#2A9BA5',
  '#E11D48',
  '#059669',
  '#7C3AED',
  '#EA580C',
  '#0D9488',
  '#D97706',
  '#DB2777',
];

export const DIRECTORY_CONTACTS = [
  {
    id: 'dir_1',
    contactName: 'Maya Lin',
    phoneNumber: '+1 (555) 412-8890',
    avatarColor: '#DB2777',
    category: 'personal',
  },
  {
    id: 'dir_2',
    contactName: 'Jordan Patel',
    phoneNumber: '+1 (555) 673-1920',
    avatarColor: '#D97706',
    category: 'personal',
  },
  {
    id: 'dir_3',
    contactName: 'Dr. Emily Chen',
    phoneNumber: '+1 (555) 784-3311',
    avatarColor: '#059669',
    category: 'business',
  },
  {
    id: 'dir_4',
    contactName: 'Liam Brooks',
    phoneNumber: '+1 (555) 529-4402',
    avatarColor: '#2A9BA5',
    category: 'personal',
  },
  {
    id: 'dir_5',
    contactName: 'Office IT Desk',
    phoneNumber: '+1 (555) 800-4848',
    avatarColor: '#7C3AED',
    category: 'business',
  },
];

const DEMO_USER_SEEDS = {
  [normalizeUserScope('hartej@galaxy.com')]: {
    threads: INITIAL_THREADS,
    messagesByThread: INITIAL_MESSAGES,
    directoryContacts: DIRECTORY_CONTACTS,
  },
  [normalizeUserScope('alex.rivera@galaxy.com')]: {
    threads: ALEX_DEMO_THREADS,
    messagesByThread: ALEX_DEMO_MESSAGES,
    directoryContacts: DIRECTORY_CONTACTS,
  },
};

export function getDemoSeedForScope(scope) {
  return DEMO_USER_SEEDS[scope] || null;
}
