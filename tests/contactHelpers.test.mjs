import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapDeviceContact,
  mergeUniqueContacts,
  normalizePhone,
} from '../src/utils/contactHelpers.js';

test('normalizePhone returns first trimmed phone number or empty string', () => {
  assert.equal(normalizePhone([{ number: '  +1 555 0199 ' }]), '+1 555 0199');
  assert.equal(normalizePhone([{ number: '' }, { number: '12345' }]), '12345');
  assert.equal(normalizePhone([]), '');
  assert.equal(normalizePhone(null), '');
});

test('mapDeviceContact maps valid contacts and skips empty entries', () => {
  assert.equal(mapDeviceContact(null), null);
  assert.equal(mapDeviceContact({ id: '1', fullName: '', phones: [] }), null);

  const mapped = mapDeviceContact({
    id: '42',
    fullName: 'Priya Sharma',
    phones: [{ number: '+91 98765 43210' }],
    image: { uri: 'file:///avatar.jpg' },
  });

  assert.equal(mapped.id, 'device_42');
  assert.equal(mapped.contactName, 'Priya Sharma');
  assert.equal(mapped.phoneNumber, '+91 98765 43210');
  assert.equal(mapped.avatarUrl, 'file:///avatar.jpg');
  assert.equal(mapped.isDeviceContact, true);
  assert.match(mapped.avatarColor, /^#[0-9A-Fa-f]{6}$/);
});

test('mergeUniqueContacts deduplicates device and directory contacts against active threads', () => {
  const threads = [
    {
      id: 't1',
      contactName: 'Alex Morgan',
      phoneNumber: '+1 555 0100',
      avatarColor: '#2563EB',
      category: 'personal',
    },
  ];
  const devicePool = [
    { id: 'd1', contactName: 'alex morgan', phoneNumber: '+1 555 0100' },
    { id: 'd2', contactName: 'Jordan Lee', phoneNumber: '+1 555 0101' },
  ];
  const directoryPool = [
    { id: 'a1', contactName: 'Jordan Lee', phoneNumber: '+1 555 0101' },
    { id: 'a2', contactName: 'Taylor Swift', phoneNumber: '+1 555 0102' },
  ];

  const merged = mergeUniqueContacts(threads, devicePool, directoryPool);
  assert.equal(merged.recent.length, 1);
  assert.equal(merged.recent[0].hasExistingThread, true);
  assert.deepEqual(
    merged.directory.map((c) => c.contactName),
    ['Jordan Lee', 'Taylor Swift']
  );
  assert.equal(merged.directory[0].hasExistingThread, false);
});
