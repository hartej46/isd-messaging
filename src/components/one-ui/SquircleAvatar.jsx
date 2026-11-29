import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export function SquircleAvatar({
  initials,
  name,
  size = 48,
  backgroundColor,
  color,
  avatarUrl,
  textColor,
  style,
}) {
  const borderRadius = Math.round(size * 0.38);
  const fontSize = Math.round(size * 0.4);
  const displayName = initials || name || '?';
  const resolvedBackgroundColor = backgroundColor || color || '#2A9BA5';
  const resolvedInitials = getInitials(displayName);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: resolvedBackgroundColor,
        },
        style,
      ]}>
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={[styles.image, { borderRadius }]}
          resizeMode="cover"
          accessible={false}
        />
      ) : (
        <Text
          style={[
            styles.text,
            { fontSize, color: textColor || getContrastTextColor(resolvedBackgroundColor) },
          ]}>
          {resolvedInitials}
        </Text>
      )}
    </View>
  );
}

function getInitials(value) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0] || '?').slice(0, 2).toUpperCase();
}

function getContrastTextColor(hexColor) {
  const hex = hexColor.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(hex)) return '#FFFFFF';

  const channels = [0, 2, 4].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;

  return luminance > 0.179 ? '#111215' : '#FFFFFF';
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  text: {
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
