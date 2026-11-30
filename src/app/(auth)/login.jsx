import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';
import { BorderRadius, Spacing } from '@/constants/theme';

export default function LoginScreen() {
  const theme = useTheme();
  const { login, register } = useAuth();

  const [authMode, setAuthMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = authMode === 'register';

  const switchMode = (nextMode) => {
    setAuthMode(nextMode);
    setErrorMessage(null);
    setErrorCode(null);
  };

  const handleSubmit = async (overrideEmail, overridePassword, forceLogin = false) => {
    const targetEmail = overrideEmail !== undefined ? overrideEmail : email;
    const targetPass = overridePassword !== undefined ? overridePassword : password;

    setErrorMessage(null);
    setErrorCode(null);
    setIsSubmitting(true);

    try {
      const result =
        isRegister && !forceLogin
          ? await register(fullName, targetEmail, targetPass)
          : await login(targetEmail, targetPass);

      if (result.success) {
        router.replace('/');
      } else {
        setErrorMessage(result.error || 'Authentication failed.');
        setErrorCode(result.code || null);
      }
    } catch {
      setErrorMessage('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (demoEmail) => {
    setAuthMode('login');
    setEmail(demoEmail);
    setPassword('password123');
    handleSubmit(demoEmail, 'password123', true);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          <View style={styles.headerSection}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: theme.primaryLight },
              ]}>
              <Image
                source={require('../../../assets/images/app-logo.png')}
                style={[styles.logoImage, { tintColor: theme.primary }]}
                resizeMode="contain"
                accessibilityLabel="Messages logo"
              />
            </View>
            <Text style={[styles.mainTitle, { color: theme.text }]}>Messages</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {isRegister
                ? 'Create a local profile on this device with your own isolated inbox.'
                : 'Sign in with your local account or create a new profile.'}
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View
              style={[
                styles.modeToggle,
                {
                  backgroundColor: theme.cardSubtle,
                  borderColor: theme.border,
                },
              ]}>
              <Pressable
                style={[
                  styles.modeBtn,
                  !isRegister && {
                    backgroundColor: theme.primaryActionBackground,
                  },
                ]}
                onPress={() => switchMode('login')}
                accessibilityRole="button"
                accessibilityLabel="Sign In mode">
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color: !isRegister
                        ? theme.primaryActionText
                        : theme.textSecondary,
                    },
                  ]}>
                  Sign In
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.modeBtn,
                  isRegister && {
                    backgroundColor: theme.primaryActionBackground,
                  },
                ]}
                onPress={() => switchMode('register')}
                accessibilityRole="button"
                accessibilityLabel="Create Account mode">
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color: isRegister
                        ? theme.primaryActionText
                        : theme.textSecondary,
                    },
                  ]}>
                  Create Account
                </Text>
              </Pressable>
            </View>

            {errorMessage ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: `${theme.danger}15`, borderColor: `${theme.danger}40` },
                ]}>
                <Ionicons name="alert-circle-outline" size={18} color={theme.danger} />
                <View style={styles.errorTextWrap}>
                  <Text style={[styles.errorText, { color: theme.danger }]}>
                    {errorMessage}
                  </Text>
                  {errorCode === 'NOT_FOUND' ? (
                    <Pressable
                      onPress={() => switchMode('register')}
                      hitSlop={6}
                      accessibilityRole="button">
                      <Text style={[styles.switchHintText, { color: theme.primaryDark }]}>
                        Tap here to create an account
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {isRegister ? (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                  Full name
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: theme.inputBackground,
                      borderColor: theme.inputBorder,
                    },
                  ]}>
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={theme.textTertiary}
                    style={styles.fieldIcon}
                  />
                  <TextInput
                    style={[styles.textInput, { color: theme.text }]}
                    placeholder="Your name"
                    placeholderTextColor={theme.textTertiary}
                    accessibilityLabel="Full name"
                    value={fullName}
                    onChangeText={(val) => {
                      setFullName(val);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            ) : null}

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                Email or phone
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: theme.inputBackground,
                    borderColor: theme.inputBorder,
                  },
                ]}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={theme.textTertiary}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={[styles.textInput, { color: theme.text }]}
                  placeholder="name@example.com"
                  placeholderTextColor={theme.textTertiary}
                  accessibilityLabel="Email or phone"
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                />
                {email.length > 0 && (
                  <Pressable
                    onPress={() => setEmail('')}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Clear email or phone">
                    <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                Password
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: theme.inputBackground,
                    borderColor: theme.inputBorder,
                  },
                ]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={theme.textTertiary}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={[styles.textInput, { color: theme.text }]}
                  placeholder={isRegister ? 'Create a password (4+ chars)' : 'Enter password'}
                  placeholderTextColor={theme.textTertiary}
                  accessibilityLabel="Password"
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={theme.textSecondary}
                  />
                </Pressable>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                {
                  backgroundColor: theme.primaryActionBackground,
                  opacity: isSubmitting ? 0.7 : pressed ? 0.9 : 1,
                  transform: [{ scale: pressed ? 0.99 : 1 }],
                },
              ]}
              disabled={isSubmitting}
              onPress={() => handleSubmit()}
              accessibilityRole="button">
              {isSubmitting ? (
                <ActivityIndicator color={theme.primaryActionText} size="small" />
              ) : (
                <Text
                  style={[
                    styles.submitButtonText,
                    { color: theme.primaryActionText },
                  ]}>
                  {isRegister ? 'Create Account' : 'Sign In'}
                </Text>
              )}
            </Pressable>

            <View style={styles.quickAccessSection}>
              <Text style={[styles.quickAccessTitle, { color: theme.textTertiary }]}>
                QUICK SIGN IN (ONE-CLICK)
              </Text>
              <View style={styles.chipsRow}>
                <Pressable
                  style={[
                    styles.chip,
                    { backgroundColor: theme.cardSubtle, borderColor: theme.border },
                  ]}
                  onPress={() => handleQuickFill('hartej@galaxy.com')}
                  accessibilityRole="button"
                  accessibilityLabel="Start demo as Hartej">
                  <Text style={[styles.chipText, { color: theme.text }]}>Hartej</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.chip,
                    { backgroundColor: theme.cardSubtle, borderColor: theme.border },
                  ]}
                  onPress={() => handleQuickFill('alex.rivera@galaxy.com')}
                  accessibilityRole="button"
                  accessibilityLabel="Start demo as Alex Rivera">
                  <Text style={[styles.chipText, { color: theme.text }]}>Alex Rivera</Text>
                </Pressable>
              </View>
            </View>

            <View
              style={[
                styles.infoCard,
                { backgroundColor: theme.cardSubtle, borderColor: theme.border },
              ]}>
              <Ionicons name="information-circle-outline" size={20} color={theme.primary} />
              <Text style={[styles.infoCardText, { color: theme.textSecondary }]}>
                Local accounts only: profiles and messages are saved privately per
                user on this device with no backend server. AsyncStorage is not
                encrypted, so do not enter sensitive information.
              </Text>
            </View>
          </View>
        </ScrollView>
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
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: Spacing.four,
    paddingTop: Spacing.two,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.squircle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  logoImage: {
    width: 44,
    height: 44,
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginBottom: Spacing.one,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.three,
  },
  formContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  modeToggle: {
    flexDirection: 'row',
    borderRadius: BorderRadius.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    height: 40,
    borderRadius: BorderRadius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: BorderRadius.medium,
    borderWidth: 1,
  },
  errorTextWrap: {
    flex: 1,
    gap: 4,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
  },
  switchHintText: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  inputGroup: {
    gap: Spacing.one,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: Spacing.one,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.card,
    paddingHorizontal: Spacing.three,
    height: 54,
  },
  fieldIcon: {
    marginRight: Spacing.two,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  submitButton: {
    height: 52,
    borderRadius: BorderRadius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.two,
    shadowColor: '#2A9BA5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  quickAccessSection: {
    marginTop: Spacing.three,
    alignItems: 'center',
    gap: Spacing.two,
  },
  quickAccessTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: BorderRadius.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    marginTop: Spacing.two,
  },
  infoCardText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
