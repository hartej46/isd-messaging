import { Alert, Linking, Platform } from 'react-native';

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

export function openAppSettings() {
  return Linking.openSettings().catch(() => {});
}

export function promptPermissionSettings(permissionName, reason, canAskAgain = false) {
  const title = `${permissionName} Permission Required`;
  const body =
    canAskAgain === false
      ? `${reason} Permission was permanently denied. Open Settings to enable ${permissionName} access.`
      : reason;

  if (Platform.OS === 'web') {
    Alert.alert(title, body);
    return;
  }

  Alert.alert(title, body, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Open Settings',
      onPress: () => {
        openAppSettings();
      },
    },
  ]);
}
