import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DIRECTORY_CONTACTS,
  INITIAL_MESSAGES,
  INITIAL_THREADS,
  getDemoSeedForScope,
} from './mockData';
import { chatApi } from './chatApi';
import { fetchDeviceContacts } from './deviceContacts';
import {
  filterKeysForUserMessageClear,
  filterKeysForUserReset,
  getScopedKeys,
  readJson,
  removeKey,
  threadMessagesKeyForScope,
  writeJson,
} from './storageHelpers';
import { mergeUniqueContacts } from '@/utils/contactHelpers';

async function applySeedPayload(keys, threads, messagesByThread, directoryContacts) {
  await writeJson(keys.THREADS, threads);
  await writeJson(keys.API_DIRECTORY, directoryContacts);
  await Promise.all(
    Object.entries(messagesByThread).map(([threadId, msgs]) =>
      writeJson(threadMessagesKeyForScope(keys.SCOPE, threadId), msgs)
    )
  );
  await AsyncStorage.setItem(keys.INITIALIZED, 'true');
}

export const messageStorage = {
  async getThreads() {
    const keys = await getScopedKeys();
    const existing = await readJson(keys.THREADS, null);
    if (!existing) {
      await this.seedInitialData(false);
      return readJson(keys.THREADS, []);
    }
    return existing;
  },

  async saveThreads(threads) {
    const keys = await getScopedKeys();
    return writeJson(keys.THREADS, threads);
  },

  async upsertThread(thread) {
    const threads = await this.getThreads();
    const filtered = threads.filter((t) => t.id !== thread.id);
    const nextThread = {
      ...thread,
      updatedAt: thread.updatedAt || Date.now(),
    };
    const updated = [nextThread, ...filtered];
    await this.saveThreads(updated);
    return updated;
  },

  async deleteThread(threadId) {
    const keys = await getScopedKeys();
    const threads = await this.getThreads();
    const filtered = threads.filter((t) => t.id !== threadId);
    await this.saveThreads(filtered);
    await removeKey(threadMessagesKeyForScope(keys.SCOPE, threadId));
    return filtered;
  },

  async togglePin(threadId) {
    const threads = await this.getThreads();
    const updated = threads.map((t) =>
      t.id === threadId ? { ...t, isPinned: !t.isPinned } : t
    );
    await this.saveThreads(updated);
    return updated;
  },

  async toggleRead(threadId) {
    const threads = await this.getThreads();
    const updated = threads.map((t) =>
      t.id === threadId ? { ...t, unreadCount: t.unreadCount > 0 ? 0 : 1 } : t
    );
    await this.saveThreads(updated);
    return updated;
  },

  async markAllAsRead() {
    const threads = await this.getThreads();
    const updated = threads.map((t) => ({ ...t, unreadCount: 0 }));
    await this.saveThreads(updated);
    return updated;
  },

  async getThreadById(threadId) {
    const threads = await this.getThreads();
    return threads.find((t) => t.id === threadId) || null;
  },

  async markThreadAsRead(threadId) {
    const threads = await this.getThreads();
    const updated = threads.map((t) =>
      t.id === threadId ? { ...t, unreadCount: 0 } : t
    );
    await this.saveThreads(updated);
    return updated;
  },

  async getMessages(threadId) {
    const keys = await getScopedKeys();
    const key = threadMessagesKeyForScope(keys.SCOPE, threadId);
    const stored = await readJson(key, []);
    return Array.isArray(stored) ? stored : [];
  },

  async saveMessage(threadId, message, options = {}) {
    const { incrementUnread = false } = options;
    const keys = await getScopedKeys();
    const current = await this.getMessages(threadId);
    const updated = [...current, message];
    await writeJson(threadMessagesKeyForScope(keys.SCOPE, threadId), updated);

    const threads = await this.getThreads();
    const threadIndex = threads.findIndex((t) => t.id === threadId);
    if (threadIndex >= 0) {
      const existing = threads[threadIndex];
      const movedThread = {
        ...existing,
        lastMessage: message.text,
        timestamp: message.timestamp,
        updatedAt: Date.now(),
        unreadCount: incrementUnread ? (existing.unreadCount || 0) + 1 : existing.unreadCount,
      };
      const remaining = threads.filter((t) => t.id !== threadId);
      await this.saveThreads([movedThread, ...remaining]);
    }

    return updated;
  },

  async updateMessageStatus(threadId, messageId, status) {
    const keys = await getScopedKeys();
    const current = await this.getMessages(threadId);
    const updated = current.map((m) =>
      m.id === messageId ? { ...m, status } : m
    );
    await writeJson(threadMessagesKeyForScope(keys.SCOPE, threadId), updated);
    return updated;
  },

  async deleteMessage(threadId, messageId) {
    const keys = await getScopedKeys();
    const current = await this.getMessages(threadId);
    const updated = current.filter((m) => m.id !== messageId);
    await writeJson(threadMessagesKeyForScope(keys.SCOPE, threadId), updated);

    const threads = await this.getThreads();
    const threadIndex = threads.findIndex((t) => t.id === threadId);
    if (threadIndex >= 0) {
      const lastMsg = updated[updated.length - 1];
      threads[threadIndex].lastMessage = lastMsg
        ? lastMsg.text
        : 'No messages yet';
      if (lastMsg) {
        threads[threadIndex].timestamp = lastMsg.timestamp;
      }
      await this.saveThreads(threads);
    }

    return updated;
  },

  async clearThreadMessages(threadId) {
    const keys = await getScopedKeys();
    await writeJson(threadMessagesKeyForScope(keys.SCOPE, threadId), []);
    const threads = await this.getThreads();
    const threadIndex = threads.findIndex((t) => t.id === threadId);
    if (threadIndex >= 0) {
      threads[threadIndex].lastMessage = 'No messages yet';
      await this.saveThreads(threads);
    }
    return [];
  },

  async searchAllMessages(query) {
    const cleanQuery = (query || '').trim().toLowerCase();
    if (!cleanQuery) return [];

    const threads = await this.getThreads();
    const results = [];

    await Promise.all(
      threads.map(async (thread) => {
        const msgs = await this.getMessages(thread.id);
        for (const msg of msgs) {
          if (msg.text && msg.text.toLowerCase().includes(cleanQuery)) {
            results.push({
              id: `${thread.id}_${msg.id}`,
              message: msg,
              thread,
            });
          }
        }
      })
    );

    return results;
  },

  async getAllContacts() {
    const keys = await getScopedKeys();
    const [threads, devicePool, directoryPool] = await Promise.all([
      this.getThreads(),
      readJson(keys.DEVICE_CONTACTS, []),
      readJson(keys.API_DIRECTORY, DIRECTORY_CONTACTS),
    ]);

    return mergeUniqueContacts(threads, devicePool, directoryPool);
  },

  async syncDeviceContacts() {
    const keys = await getScopedKeys();
    const result = await fetchDeviceContacts();
    if (!result.supported || result.status !== 'granted') {
      return {
        supported: result.supported,
        status: result.status,
        count: 0,
        syncedAt: null,
      };
    }

    const syncedAt = new Date().toISOString();
    await Promise.all([
      writeJson(keys.DEVICE_CONTACTS, result.contacts),
      writeJson(keys.CONTACTS_SYNCED_AT, syncedAt),
    ]);

    return {
      supported: true,
      status: 'granted',
      count: result.contacts.length,
      syncedAt,
    };
  },

  async getDeviceContactsMeta() {
    const keys = await getScopedKeys();
    const [contacts, syncedAt] = await Promise.all([
      readJson(keys.DEVICE_CONTACTS, []),
      readJson(keys.CONTACTS_SYNCED_AT, null),
    ]);
    return {
      count: Array.isArray(contacts) ? contacts.length : 0,
      syncedAt,
    };
  },

  async seedInitialData(force = false) {
    const keys = await getScopedKeys();
    if (keys.SCOPE === 'guest' && !force) return;

    const demoSeed = getDemoSeedForScope(keys.SCOPE);
    const isInitialized = await AsyncStorage.getItem(keys.INITIALIZED);

    if (!force && isInitialized === 'true') {
      if (!demoSeed) return;
      const existingThreads = await readJson(keys.THREADS, []);
      if (existingThreads.length > 0) return;
      const demoApplied = await AsyncStorage.getItem(keys.DEMO_APPLIED);
      if (demoApplied === 'true') return;
    }

    if (!force) {
      if (demoSeed) {
        await applySeedPayload(
          keys,
          demoSeed.threads,
          demoSeed.messagesByThread,
          demoSeed.directoryContacts
        );
        await AsyncStorage.setItem(keys.DEMO_APPLIED, 'true');
      } else {
        await applySeedPayload(keys, [], {}, DIRECTORY_CONTACTS);
      }
      return;
    }

    let threadsToSave = demoSeed ? demoSeed.threads : INITIAL_THREADS;
    let messagesToSave = demoSeed ? demoSeed.messagesByThread : INITIAL_MESSAGES;
    let directoryToSave = demoSeed ? demoSeed.directoryContacts : DIRECTORY_CONTACTS;

    try {
      const remote = await chatApi.fetchRemoteThreadsAndContacts();
      if (remote.threads.length > 0) {
        threadsToSave = remote.threads;
        messagesToSave = remote.messagesByThread;
        if (remote.directoryContacts.length > 0) {
          directoryToSave = remote.directoryContacts;
        }
      }
    } catch {
      threadsToSave = demoSeed ? demoSeed.threads : INITIAL_THREADS;
      messagesToSave = demoSeed ? demoSeed.messagesByThread : INITIAL_MESSAGES;
      directoryToSave = demoSeed ? demoSeed.directoryContacts : DIRECTORY_CONTACTS;
    }

    await applySeedPayload(keys, threadsToSave, messagesToSave, directoryToSave);
    await AsyncStorage.setItem(keys.DEMO_APPLIED, 'true');
  },

  async syncWithRemoteApi() {
    const keys = await getScopedKeys();
    const remote = await chatApi.fetchRemoteThreadsAndContacts();
    const existingKeys = await AsyncStorage.getAllKeys();
    const msgKeys = filterKeysForUserMessageClear(existingKeys, keys.SCOPE);
    if (msgKeys.length > 0) {
      await AsyncStorage.multiRemove(msgKeys);
    }
    await applySeedPayload(
      keys,
      remote.threads,
      remote.messagesByThread,
      remote.directoryContacts
    );
    return remote.threads;
  },

  async resetAllData() {
    const keys = await getScopedKeys();
    const allKeys = await AsyncStorage.getAllKeys();
    const resetKeys = filterKeysForUserReset(allKeys, keys.SCOPE);
    if (resetKeys.length > 0) {
      await AsyncStorage.multiRemove(resetKeys);
    }
    await this.seedInitialData(true);
  },

  async clearAllThreadsAndMessages() {
    const keys = await getScopedKeys();
    const allKeys = await AsyncStorage.getAllKeys();
    const msgKeys = filterKeysForUserMessageClear(allKeys, keys.SCOPE);
    if (msgKeys.length > 0) {
      await AsyncStorage.multiRemove(msgKeys);
    }
    await writeJson(keys.THREADS, []);
    await AsyncStorage.setItem(keys.INITIALIZED, 'true');
    await AsyncStorage.setItem(keys.DEMO_APPLIED, 'true');
  },

  async getStorageStats() {
    const threads = await this.getThreads();
    let totalMessages = 0;
    await Promise.all(
      threads.map(async (t) => {
        const msgs = await this.getMessages(t.id);
        totalMessages += msgs.length;
      })
    );
    return {
      threadCount: threads.length,
      messageCount: totalMessages,
    };
  },
};
