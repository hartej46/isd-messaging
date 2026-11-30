import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Platform, Vibration } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { chatApi } from '@/services/chatApi';
import { storageService } from '@/services/storage';
import { openAppSettings } from '@/utils/alerts';
import { formatShortTime, pickAvatarColor } from '@/utils/formatters';
import { pickContextualReply } from '@/utils/replyGenerator';

const NotificationContext =
  globalThis.__ISD_NOTIFICATION_CONTEXT__ ||
  (globalThis.__ISD_NOTIFICATION_CONTEXT__ = createContext(undefined));

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const userEmail = user?.email || null;
  const settingsContext = useSettings();
  const notificationsEnabled = settingsContext?.settings?.notifications ?? true;

  const [activeNotification, setActiveNotification] = useState(null);
  const [typingThreadId, setTypingThreadId] = useState(null);

  const userEmailRef = useRef(userEmail);
  useEffect(() => {
    userEmailRef.current = userEmail;
  }, [userEmail]);
  const activeThreadIdRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const permissionStatusRef = useRef('undetermined');
  const dismissTimerRef = useRef(null);
  const pendingTimersRef = useRef([]);
  const listenersRef = useRef(new Set());

  const clearDismissTimer = useCallback(() => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  }, []);

  const requestNotificationPermissions = useCallback(async (showDeniedAlert = false) => {
    if (Platform.OS === 'web') {
      permissionStatusRef.current = 'granted';
      return 'granted';
    }
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('messages', {
          name: 'Messages',
          importance: 6,
        });
      }
      const existing = await Notifications.getPermissionsAsync();
      let finalStatus = existing.status;
      let canAskAgain = existing.canAskAgain ?? true;
      if (finalStatus !== 'granted') {
        const requested = await Notifications.requestPermissionsAsync();
        finalStatus = requested.status;
        canAskAgain = requested.canAskAgain ?? false;
      }
      permissionStatusRef.current = finalStatus;
      if (finalStatus !== 'granted' && showDeniedAlert) {
        const body =
          canAskAgain === false
            ? 'OS notifications were permanently denied. In-app banners will still appear, or open Settings to enable notifications.'
            : 'In-app banners will still appear, or open Settings to enable OS notifications.';
        Alert.alert('Notifications Disabled', body, [
          { text: 'OK', style: 'cancel' },
          { text: 'Open Settings', onPress: openAppSettings },
        ]);
      }
      return finalStatus;
    } catch {
      return 'undetermined';
    }
  }, []);

  useEffect(() => {
    const timers = pendingTimersRef.current;

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      const wasBackgrounded =
        appStateRef.current === 'background' || appStateRef.current === 'inactive';
      appStateRef.current = nextState;
      if (wasBackgrounded && nextState === 'active') {
        listenersRef.current.forEach((listener) =>
          listener({ threadId: null, messages: null, timestamp: Date.now() })
        );
      }
    });

    if (Platform.OS === 'web') {
      return () => {
        appStateSub.remove();
        clearDismissTimer();
        timers.forEach(clearTimeout);
      };
    }

    requestNotificationPermissions(false);

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const targetId = response?.notification?.request?.content?.data?.threadId;
        if (targetId && targetId !== 'demo') {
          router.push(`/chat/${targetId}`);
        }
      }
    );

    return () => {
      appStateSub.remove();
      responseSub.remove();
      clearDismissTimer();
      timers.forEach(clearTimeout);
    };
  }, [clearDismissTimer, requestNotificationPermissions]);

  const subscribeIncoming = useCallback((listener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const setActiveThreadId = useCallback((threadId) => {
    activeThreadIdRef.current = threadId || null;
    if (threadId) {
      setActiveNotification((prev) =>
        prev && prev.threadId === threadId ? null : prev
      );
    }
  }, []);

  const dismissNotification = useCallback(() => {
    clearDismissTimer();
    setActiveNotification(null);
  }, [clearDismissTimer]);

  const showNotification = useCallback(
    (payload, options = {}) => {
      const { force = false } = options;
      if (!force && !notificationsEnabled) return;
      if (!force && activeThreadIdRef.current === payload.threadId) return;

      clearDismissTimer();

      if (Platform.OS !== 'web') {
        Vibration.vibrate(40);
        if (appStateRef.current !== 'active' && permissionStatusRef.current === 'granted') {
          Notifications.scheduleNotificationAsync({
            content: {
              title: payload.senderName || 'New Message',
              body: payload.messageText || '',
              data: { threadId: payload.threadId },
            },
            trigger: null,
          }).catch(() => {});
        }
      }

      setActiveNotification({
        id: `notif_${Date.now()}`,
        threadId: payload.threadId,
        senderName: payload.senderName || 'New Message',
        avatarColor: payload.avatarColor || pickAvatarColor(payload.senderName || ''),
        avatarUrl: payload.avatarUrl || null,
        messageText: payload.messageText || '',
        timestamp: payload.timestamp || 'now',
      });

      dismissTimerRef.current = setTimeout(() => {
        setActiveNotification(null);
        dismissTimerRef.current = null;
      }, 4000);
    },
    [clearDismissTimer, notificationsEnabled]
  );

  const deliverIncomingMessage = useCallback(
    async ({ threadId, senderName, avatarColor, avatarUrl, text, forceBanner = false }) => {
      const isViewingThread = activeThreadIdRef.current === threadId;
      const timestamp = formatShortTime();
      const incomingMsg = {
        id: `msg_reply_${Date.now()}`,
        threadId,
        text,
        sender: 'them',
        timestamp,
        status: isViewingThread ? 'read' : 'delivered',
      };

      const updatedMessages = await storageService.saveMessage(threadId, incomingMsg, {
        incrementUnread: !isViewingThread,
      });

      const event = {
        threadId,
        messages: updatedMessages,
        timestamp: Date.now(),
      };
      listenersRef.current.forEach((listener) => listener(event));

      showNotification(
        {
          threadId,
          senderName,
          avatarColor,
          avatarUrl,
          messageText: text,
          timestamp: 'now',
        },
        { force: forceBanner }
      );

      return updatedMessages;
    },
    [showNotification]
  );

  const scheduleIncomingReply = useCallback(
    ({ threadId, contactName, avatarColor, avatarUrl, outgoingText, outgoingMessageId }) => {
      const scheduledOwner = userEmailRef.current;
      const typingTimer = setTimeout(() => {
        if (userEmailRef.current !== scheduledOwner) return;
        setTypingThreadId(threadId);
      }, 700);
      pendingTimersRef.current.push(typingTimer);

      const replyTimer = setTimeout(async () => {
        if (userEmailRef.current !== scheduledOwner) return;
        try {
          if (outgoingMessageId) {
            await storageService.updateMessageStatus(threadId, outgoingMessageId, 'read');
          }
          const remoteReply = await chatApi.fetchRandomReply();
          if (userEmailRef.current !== scheduledOwner) return;
          const replyText = remoteReply || pickContextualReply(outgoingText, contactName || '');

          setTypingThreadId((prev) => (prev === threadId ? null : prev));

          await deliverIncomingMessage({
            threadId,
            senderName: contactName,
            avatarColor,
            avatarUrl,
            text: replyText,
          });
        } catch (err) {
          console.error('Failed to deliver simulated reply:', err);
          setTypingThreadId((prev) => (prev === threadId ? null : prev));
        }
      }, 1800);
      pendingTimersRef.current.push(replyTimer);
    },
    [deliverIncomingMessage]
  );

  const triggerDemoNotification = useCallback(async () => {
    const threads = await storageService.getThreads();
    const target = threads[0];
    if (!target) {
      showNotification(
        {
          threadId: 'demo',
          senderName: 'Alex Morgan',
          messageText: 'Hey! Just checking if you got my last message.',
          timestamp: 'now',
        },
        { force: true }
      );
      return;
    }

    const sampleTexts = [
      'Hey! Are you free for a quick chat?',
      'Just sent over the latest updates.',
      'Let me know when you see this!',
    ];
    const text = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];

    await deliverIncomingMessage({
      threadId: target.id,
      senderName: target.contactName,
      avatarColor: target.avatarColor,
      avatarUrl: target.avatarUrl || null,
      text,
      forceBanner: true,
    });
  }, [deliverIncomingMessage, showNotification]);

  return (
    <NotificationContext.Provider
      value={{
        activeNotification,
        typingThreadId,
        requestNotificationPermissions,
        subscribeIncoming,
        setActiveThreadId,
        showNotification,
        dismissNotification,
        scheduleIncomingReply,
        triggerDemoNotification,
      }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
