import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

function getExtension(uri, fallbackExt) {
  const clean = (uri || '').split('?')[0];
  const match = clean.match(/\.([a-zA-Z0-9]{2,5})$/);
  return match ? match[1].toLowerCase() : fallbackExt;
}

export async function persistMediaFile(tempUri, kind = 'image') {
  if (!tempUri) {
    return { uri: null, mediaStorage: 'none' };
  }

  if (Platform.OS === 'web' || !tempUri.startsWith('file:')) {
    return { uri: tempUri, mediaStorage: 'temporary' };
  }

  try {
    const mediaDir = new Directory(Paths.document, 'persisted-media');
    if (!mediaDir.exists) {
      mediaDir.create({ intermediates: true, idempotent: true });
    }
    const ext = getExtension(tempUri, kind === 'audio' ? 'm4a' : 'jpg');
    const filename = `${kind}_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
    const sourceFile = new File(tempUri);
    const destFile = new File(mediaDir, filename);
    sourceFile.copy(destFile);
    return {
      uri: destFile.uri,
      mediaStorage: 'persisted',
    };
  } catch {
    return {
      uri: tempUri,
      mediaStorage: 'temporary',
    };
  }
}
