import { Alert, Platform } from 'react-native';

export function confirmDestructiveAction(title, message, actionLabel, onConfirm) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: actionLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

export function confirmSignOut(onConfirm) {
  confirmDestructiveAction(
    'Sign Out',
    'Are you sure you want to sign out of Messages?',
    'Sign Out',
    onConfirm
  );
}
