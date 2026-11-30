import { formatNameFromEmail } from './formatters.js';

export const DEFAULT_DEMO_ACCOUNTS = [
  {
    email: 'hartej@galaxy.com',
    name: 'Hartej',
    password: 'password123',
    isDemo: true,
  },
  {
    email: 'alex.rivera@galaxy.com',
    name: 'Alex Rivera',
    password: 'password123',
    isDemo: true,
  },
];

export function ensureDefaultAccounts(storedAccounts) {
  const list = Array.isArray(storedAccounts) ? [...storedAccounts] : [];
  const existingEmails = new Set(
    list.map((acc) => (acc?.email || '').trim().toLowerCase())
  );
  for (const demo of DEFAULT_DEMO_ACCOUNTS) {
    if (!existingEmails.has(demo.email)) {
      list.push(demo);
    }
  }
  return list;
}

export function validateAndCreateAccount(storedAccounts, { name, email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();
  const cleanName = (name || '').trim();

  if (!cleanEmail || !cleanPassword) {
    return {
      success: false,
      code: 'MISSING_FIELDS',
      error: 'Please enter both email and password.',
    };
  }

  if (cleanPassword.length < 4) {
    return {
      success: false,
      code: 'WEAK_PASSWORD',
      error: 'Password must be at least 4 characters.',
    };
  }

  const accounts = ensureDefaultAccounts(storedAccounts);
  const exists = accounts.some(
    (acc) => (acc?.email || '').trim().toLowerCase() === cleanEmail
  );

  if (exists) {
    return {
      success: false,
      code: 'ALREADY_EXISTS',
      error: 'An account with this email already exists. Please sign in.',
    };
  }

  const resolvedName = cleanName || formatNameFromEmail(cleanEmail).name;
  const newAccount = {
    email: cleanEmail,
    name: resolvedName,
    password: cleanPassword,
    createdAt: new Date().toISOString(),
  };

  return {
    success: true,
    account: newAccount,
    accounts: [...accounts, newAccount],
  };
}

export function verifyLocalAccount(storedAccounts, { email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();

  if (!cleanEmail || !cleanPassword) {
    return {
      success: false,
      code: 'MISSING_FIELDS',
      error: 'Please enter both email and password.',
    };
  }

  const accounts = ensureDefaultAccounts(storedAccounts);
  const match = accounts.find(
    (acc) => (acc?.email || '').trim().toLowerCase() === cleanEmail
  );

  if (!match) {
    return {
      success: false,
      code: 'NOT_FOUND',
      error: 'No account found for this email. Switch to Create Account to sign up.',
    };
  }

  if (match.password !== cleanPassword) {
    return {
      success: false,
      code: 'WRONG_PASSWORD',
      error: 'Incorrect password. Please try again.',
    };
  }

  return {
    success: true,
    account: match,
  };
}
