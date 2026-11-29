import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pin } from 'lucide-react-native';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { SquircleAvatar } from './SquircleAvatar';

export function ConversationItem({
  thread,
  isFirst = false,
  isLast = false,
  showUnreadBadge = true,
  onPress,
  onLongPress,
}) {
  const theme = useTheme();
  const hasUnread = showUnreadBadge && thread.unreadCount > 0;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? theme.backgroundSelected : theme.card,
          borderTopLeftRadius: isFirst ? 26 : 0,
          borderTopRightRadius: isFirst ? 26 : 0,
          borderBottomLeftRadius: isLast ? 26 : 0,
          borderBottomRightRadius: isLast ? 26 : 0,
        },
      ]}
      onPress={() => onPress(thread)}
      onLongPress={() => onLongPress(thread)}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={`Conversation with ${thread.contactName}. ${thread.lastMessage}${hasUnread ? ` ${thread.unreadCount} unread` : ''}`}
      accessibilityHint="Double-tap to open the conversation. Long-press for conversation options.">
      <SquircleAvatar
        name={thread.contactName}
        color={thread.avatarColor}
        avatarUrl={thread.avatarUrl}
        size={44}
      />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.nameRow}>
            <Text
              style={[
                styles.name,
                {
                  color: theme.text,
                  fontWeight: hasUnread ? '700' : '600',
                },
              ]}
              numberOfLines={1}>
              {thread.contactName}
            </Text>
            {thread.isPinned ? (
              <Pin size={13} color={theme.primary} strokeWidth={2.2} />
            ) : null}
          </View>
          <Text
            style={[
              styles.timestamp,
              {
                color: hasUnread ? theme.primaryDark : theme.textTertiary,
                fontWeight: hasUnread ? '700' : '400',
              },
            ]}>
            {thread.timestamp}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <Text
            style={[
              styles.preview,
              {
                color: hasUnread ? theme.text : theme.textSecondary,
                fontWeight: hasUnread ? '600' : '400',
              },
            ]}
            numberOfLines={2}>
            {thread.lastMessage}
          </Text>
          {hasUnread ? (
            <View
              style={[
                styles.unreadBadge,
                { backgroundColor: theme.unreadBadge },
              ]}>
              <Text
                style={[
                  styles.unreadBadgeText,
                  { color: theme.unreadBadgeText },
                ]}>
                {thread.unreadCount > 99 ? '99+' : thread.unreadCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three + 2,
    paddingVertical: 13,
    gap: 14,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.two,
    gap: 5,
  },
  name: {
    fontSize: 16,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  timestamp: {
    fontSize: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  preview: {
    fontSize: 13.5,
    flex: 1,
    marginRight: Spacing.two,
    lineHeight: 18,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginTop: 2,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
