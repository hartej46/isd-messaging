import { Platform } from 'react-native';
import {
  Contact,
  ContactField,
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-contacts';

import { mapDeviceContact } from '@/utils/contactHelpers';

export async function getDeviceContactsPermission() {
  if (Platform.OS === 'web') {
    return { supported: false, status: 'unavailable', canAskAgain: false };
  }
  const res = await getPermissionsAsync();
  return {
    supported: true,
    status: res.status,
    canAskAgain: res.canAskAgain ?? true,
  };
}

export async function fetchDeviceContacts() {
  if (Platform.OS === 'web') {
    return {
      supported: false,
      status: 'unavailable',
      canAskAgain: false,
      contacts: [],
    };
  }

  const permission = await requestPermissionsAsync();
  if (permission.status !== 'granted') {
    return {
      supported: true,
      status: permission.status,
      canAskAgain: permission.canAskAgain ?? false,
      contacts: [],
    };
  }

  const details = await Contact.getAllDetails(
    [ContactField.FULL_NAME, ContactField.PHONES, ContactField.IMAGE],
    { limit: 250 }
  );

  const seen = new Set();
  const mapped = [];

  for (const item of details) {
    const contact = mapDeviceContact(item);
    if (!contact) continue;

    const dedupeKey = `${contact.contactName.toLowerCase()}::${contact.phoneNumber}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    mapped.push(contact);
  }

  mapped.sort((a, b) => a.contactName.localeCompare(b.contactName));

  return {
    supported: true,
    status: 'granted',
    canAskAgain: true,
    contacts: mapped,
  };
}
