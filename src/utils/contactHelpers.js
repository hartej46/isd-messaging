import { pickAvatarColor } from '@/utils/formatters';

export function normalizePhone(phones) {
  if (!Array.isArray(phones) || phones.length === 0) return '';
  const firstValid = phones.find(
    (p) => p && typeof p.number === 'string' && p.number.trim()
  );
  return firstValid ? firstValid.number.trim() : '';
}

export function mapDeviceContact(item) {
  if (!item) return null;
  const contactName = (item.fullName || '').trim();
  const phoneNumber = normalizePhone(item.phones);
  if (!contactName && !phoneNumber) return null;

  const displayName = contactName || phoneNumber;
  return {
    id: `device_${item.id}`,
    contactName: displayName,
    phoneNumber: phoneNumber || 'No phone number',
    avatarColor: pickAvatarColor(displayName),
    avatarUrl: item.image?.uri || null,
    category: 'personal',
    isDeviceContact: true,
  };
}

export function mergeUniqueContacts(threads, devicePool, directoryPool) {
  const existingNames = new Set(
    (threads || []).map((t) => (t.contactName || '').toLowerCase())
  );

  const seenDirectoryNames = new Set(existingNames);
  const newContacts = [];

  for (const c of [...(devicePool || []), ...(directoryPool || [])]) {
    const key = (c?.contactName || '').toLowerCase();
    if (!key || seenDirectoryNames.has(key)) continue;
    seenDirectoryNames.add(key);
    newContacts.push({ ...c, hasExistingThread: false });
  }

  const recentContacts = (threads || []).map((t) => ({
    id: t.id,
    threadId: t.id,
    contactName: t.contactName,
    phoneNumber: t.phoneNumber,
    avatarColor: t.avatarColor,
    category: t.category,
    hasExistingThread: true,
  }));

  return {
    recent: recentContacts,
    directory: newContacts,
  };
}
