import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/hooks/use-theme';
import { useNotifications } from '@/context/NotificationContext';
import { useSettings } from '@/context/SettingsContext';
import { storageService } from '@/services/storage';
import { chatApi } from '@/services/chatApi';
import { persistMediaFile } from '@/services/mediaPersistence';
import { formatShortTime } from '@/utils/formatters';
import { BorderRadius, Spacing } from '@/constants/theme';
import { ChatHeader } from '@/components/one-ui/ChatHeader';
import { MessageBubble } from '@/components/one-ui/MessageBubble';
import { ChatInputBar } from '@/components/one-ui/ChatInputBar';
import { ChatOptionsModal } from '@/components/one-ui/ChatOptionsModal';

export default function ChatThreadScreen() {
  const theme = useTheme();
  const settingsContext = useSettings();
  const notifications = useNotifications();
  const isDark = settingsContext?.resolvedColorScheme === 'dark';
  const { id } = useLocalSearchParams();
  const threadId = Array.isArray(id) ? id[0] : id;

  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(Boolean(threadId));
  const [errorMsg, setErrorMsg] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const isTyping = notifications?.typingThreadId === threadId;
  const setActiveThreadId = notifications?.setActiveThreadId;
  const subscribeIncoming = notifications?.subscribeIncoming;

  const flatListRef = useRef(null);
  const timersRef = useRef([]);
  const isMountedRef = useRef(true);
  const swipeBackResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
          dx > 30 && Math.abs(dx) > Math.abs(dy) * 1.5,
        onPanResponderRelease: (_, { dx, vx }) => {
          if (dx >= 100 || (dx >= 60 && vx >= 0.5)) {
            router.back();
          }
        },
      }),
    []
  );

  useEffect(() => {
    isMountedRef.current = true;
    const activeTimers = timersRef.current;

    if (!threadId) {
      return () => {
        isMountedRef.current = false;
      };
    }

    setActiveThreadId?.(threadId);

    Promise.all([
      storageService.getThreadById(threadId),
      storageService.getMessages(threadId),
      storageService.markThreadAsRead(threadId),
    ])
      .then(([loadedThread, loadedMessages]) => {
        if (!isMountedRef.current) return;
        setErrorMsg(null);
        setThread(loadedThread);
        setMessages(loadedMessages);
        setLoading(false);
      })
      .catch(() => {
        if (isMountedRef.current) {
          setErrorMsg('Failed to load conversation messages.');
          setLoading(false);
        }
      });

    return () => {
      isMountedRef.current = false;
      setActiveThreadId?.(null);
      activeTimers.forEach((t) => clearTimeout(t));
    };
  }, [setActiveThreadId, threadId]);

  useEffect(() => {
    if (!subscribeIncoming || !threadId) return undefined;
    return subscribeIncoming((event) => {
      if (event.threadId !== threadId || !isMountedRef.current) return;
      setMessages(event.messages);
      const scrollTimer = setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 60);
      timersRef.current.push(scrollTimer);
    });
  }, [subscribeIncoming, threadId]);

  const scrollToBottom = () => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  };

  const dispatchMessage = async (draftMessage, triggerReplyText) => {
    setIsSending(true);
    setErrorMsg(null);
    setMessages((prev) => {
      const exists = prev.some((m) => m.id === draftMessage.id);
      if (exists) {
        return prev.map((m) =>
          m.id === draftMessage.id ? { ...m, status: 'sending' } : m
        );
      }
      return [...prev, { ...draftMessage, status: 'sending' }];
    });

    const scrollTimer = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 60);
    timersRef.current.push(scrollTimer);

    try {
      const persistedMessage = { ...draftMessage, status: 'sent' };
      const updated = await storageService.saveMessage(threadId, persistedMessage);
      if (!isMountedRef.current) return;
      setMessages(updated);

      chatApi.postSimulatedMessage(persistedMessage.text);

      const deliveryTimer = setTimeout(async () => {
        if (!isMountedRef.current) return;
        const deliveredList = await storageService.updateMessageStatus(
          threadId,
          persistedMessage.id,
          'delivered'
        );
        if (isMountedRef.current) setMessages(deliveredList);
      }, 450);
      timersRef.current.push(deliveryTimer);

      const settings = await storageService.getSettings();
      if (settings.autoReply && isMountedRef.current) {
        const activeThread = thread || (await storageService.getThreadById(threadId));
        notifications?.scheduleIncomingReply({
          threadId,
          contactName: activeThread?.contactName || '',
          avatarColor: activeThread?.avatarColor,
          avatarUrl: activeThread?.avatarUrl || null,
          outgoingText: triggerReplyText || persistedMessage.text,
          outgoingMessageId: persistedMessage.id,
        });
      }
    } catch {
      if (isMountedRef.current) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === draftMessage.id ? { ...m, status: 'failed' } : m
          )
        );
        setErrorMsg('Could not send message. Tap Retry on the message.');
      }
    } finally {
      if (isMountedRef.current) setIsSending(false);
    }
  };

  const handleSend = async (rawText, attachment = null) => {
    const cleanText = (rawText ?? inputText).trim();
    const tempImageUri = attachment?.imageUri || null;
    const tempAudioUri = attachment?.audioUri || null;
    const audioDuration = attachment?.durationLabel || null;
    if ((!cleanText && !tempImageUri && !tempAudioUri) || !threadId || isSending) return;

    if (rawText === undefined || rawText === inputText) {
      setInputText('');
    }

    const messageText =
      cleanText ||
      (tempAudioUri ? `[Voice message ${audioDuration || '0:01'}]` : '[Photo attachment]');

    let finalImageUri = tempImageUri;
    let finalAudioUri = tempAudioUri;
    let mediaStorage = 'none';

    if (tempImageUri) {
      const savedImage = await persistMediaFile(tempImageUri, 'image');
      finalImageUri = savedImage.uri;
      mediaStorage = savedImage.mediaStorage;
    } else if (tempAudioUri) {
      const savedAudio = await persistMediaFile(tempAudioUri, 'audio');
      finalAudioUri = savedAudio.uri;
      mediaStorage = savedAudio.mediaStorage;
    }

    const draftMessage = {
      id: `msg_${Date.now()}`,
      threadId,
      text: messageText,
      imageUri: finalImageUri,
      audioUri: finalAudioUri,
      audioDuration,
      mediaStorage,
      sender: 'me',
      timestamp: formatShortTime(),
      status: 'sending',
    };

    await dispatchMessage(draftMessage, cleanText || messageText);
  };

  const handleRetryMessage = (failedMsg) => {
    if (!failedMsg || isSending) return;
    dispatchMessage(failedMsg, failedMsg.text);
  };

  const handleMessageLongPress = (msg) => {
    Alert.alert(
      'Message Options',
      msg.text.length > 60 ? `${msg.text.slice(0, 60)}...` : msg.text,
      [
        {
          text: 'Delete message',
          style: 'destructive',
          onPress: async () => {
            try {
              const updated = await storageService.deleteMessage(threadId, msg.id);
              if (isMountedRef.current) setMessages(updated);
            } catch {
              if (isMountedRef.current) setErrorMsg('Failed to delete message.');
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleTogglePin = async () => {
    if (!thread) return;
    try {
      await storageService.togglePin(thread.id);
      setThread((prev) => (prev ? { ...prev, isPinned: !prev.isPinned } : prev));
    } catch {
      setErrorMsg('Failed to update pin status.');
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Messages',
      'Remove all messages in this conversation? This cannot be undone.',
      [
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await storageService.clearThreadMessages(threadId);
              if (isMountedRef.current) setMessages([]);
            } catch {
              setErrorMsg('Failed to clear messages.');
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleDeleteThread = () => {
    Alert.alert(
      'Delete Conversation',
      `Delete your entire conversation with ${thread?.contactName || 'this contact'}?`,
      [
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await storageService.deleteThread(threadId);
              router.replace('/');
            } catch {
              setErrorMsg('Failed to delete conversation.');
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <SafeAreaView
      {...swipeBackResponder.panHandlers}
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ChatHeader
          thread={thread}
          onBack={() => router.back()}
          onTitlePress={() => setOptionsVisible(true)}
          onMenuPress={() => setOptionsVisible(true)}
        />

        {errorMsg ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: `${theme.danger}15` },
            ]}>
            <Text style={[styles.errorText, { color: theme.danger }]}>
              {errorMsg}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View
            style={[
              styles.centerState,
              { backgroundColor: isDark ? theme.background : theme.cardSubtle },
            ]}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              Loading conversation...
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            style={{ backgroundColor: isDark ? theme.background : theme.cardSubtle }}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={scrollToBottom}
            renderItem={({ item, index }) => {
              const nextMsg = messages[index + 1];
              const isLastInGroup =
                !nextMsg ||
                nextMsg.sender !== item.sender ||
                nextMsg.timestamp !== item.timestamp;

              return (
                <MessageBubble
                  message={item}
                  isLastInGroup={isLastInGroup}
                  onLongPress={handleMessageLongPress}
                  onRetry={handleRetryMessage}
                />
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: theme.backgroundElement },
                  ]}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={36}
                    color={theme.primary}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  Start the conversation
                </Text>
                <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                  Send a text message to {thread?.contactName || 'this contact'} below.
                </Text>
              </View>
            }
            ListFooterComponent={
              isTyping ? (
                <View style={styles.typingRow}>
                  <View
                    style={[
                      styles.typingPill,
                      { backgroundColor: theme.incomingBubble },
                    ]}>
                    <Text
                      style={[styles.typingText, { color: theme.textSecondary }]}>
                      {thread?.contactName || 'Contact'} is typing...
                    </Text>
                  </View>
                </View>
              ) : null
            }
          />
        )}

        <ChatInputBar
          value={inputText}
          onChangeText={setInputText}
          onSend={handleSend}
          isSending={isSending}
        />

        <ChatOptionsModal
          visible={optionsVisible}
          thread={thread}
          onClose={() => setOptionsVisible(false)}
          onTogglePin={handleTogglePin}
          onClearHistory={handleClearHistory}
          onDeleteThread={handleDeleteThread}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  errorBanner: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  listContent: {
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    flexGrow: 1,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stateText: {
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.five,
    gap: Spacing.two,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  typingRow: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.two,
    alignItems: 'flex-start',
  },
  typingPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.bubble,
    borderBottomLeftRadius: 5,
  },
  typingText: {
    fontSize: 13,
    fontStyle: 'italic',
  },
});
