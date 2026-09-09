import { useCallback } from 'react';
import { useFocusEffect, router } from 'expo-router';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { useTheme } from '../../lib/ThemeContext';
import { fonts, type ThemePreference } from '../../lib/theme';
import { PrimaryFrameMark } from '../../components/ui/BrandMark';

export default function ProfileScreen() {
  const { colors, scheme, preference, setPreference } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, refresh, logout } = useAuth();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  async function performSignOut() {
    try {
      await logout();
      router.replace('/auth');
    } catch {
      router.replace('/auth');
    }
  }

  function handleSignOut() {
    if (Platform.OS === 'web') {
      const ok = typeof window !== 'undefined' && window.confirm
        ? window.confirm('Sign out of your neoCanvas circle?')
        : true;
      if (ok) {
        performSignOut();
      }
      return;
    }

    Alert.alert('Sign Out', 'Sign out of your neoCanvas circle?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => performSignOut(),
      },
    ]);
  }

  const displayName = user?.name || (user?.email ? user.email.split('@')[0] : 'Collector');
  const email = user?.email || 'Offline mode';
  const credits = user?.credits ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 16) + 72,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: 11,
                letterSpacing: 2,
                color: colors.muted,
                textTransform: 'uppercase',
              }}
            >
              PROFILE
            </Text>
            <Text
              style={{
                fontFamily: 'serif',
                fontSize: 32,
                lineHeight: 38,
                fontWeight: '700',
                color: colors.text,
                marginTop: 6,
                letterSpacing: -0.5,
              }}
            >
              {displayName}
            </Text>
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: 11,
                color: colors.muted,
                marginTop: 4,
              }}
            >
              {email}
            </Text>
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: 11,
                color: colors.muted,
                marginTop: 2,
              }}
            >
              Credits Â· {credits}
            </Text>
          </View>

          {/* Architectural Brand Mark in Header */}
          <View style={{ paddingTop: 8 }}>
            <PrimaryFrameMark width={40} gold={true} inverted={scheme === 'light'} />
          </View>
        </View>

        {/* neoCanvas PRO Gold Card */}
        <View style={{ paddingHorizontal: 20, marginBottom: 22 }}>
          <Pressable
            onPress={() => router.push('/credits' as any)}
            style={{
              borderWidth: 1,
              borderColor: 'rgba(196, 162, 101, 0.35)',
              backgroundColor: colors.panel,
              borderRadius: 3,
              padding: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 9,
                  letterSpacing: 1.5,
                  color: colors.gold,
                  textTransform: 'uppercase',
                }}
              >
                NEOCANVAS PRO
              </Text>
              <Text
                style={{
                  fontFamily: 'serif',
                  fontSize: 18,
                  lineHeight: 22,
                  fontWeight: '600',
                  color: colors.text,
                  marginTop: 4,
                }}
              >
                Get Pro
              </Text>
              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 12,
                  lineHeight: 16,
                  color: colors.muted,
                  marginTop: 4,
                }}
              >
                Unlimited sends, extra AI credits, and early features.
              </Text>
            </View>

            <View
              style={{
                width: 36,
                height: 36,
                backgroundColor: colors.gold,
                borderRadius: 2,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="flash" size={18} color="#0B0B09" />
            </View>
          </Pressable>
        </View>

        {/* APPEARANCE SEGMENTED CONTROL */}
        <View style={{ paddingHorizontal: 20, marginBottom: 22 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 10,
              letterSpacing: 1.5,
              color: colors.muted,
              textTransform: 'uppercase',
              marginBottom: 10,
            }}
          >
            APPEARANCE
          </Text>

          <View
            style={{
              flexDirection: 'row',
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 2,
              overflow: 'hidden',
              backgroundColor: colors.panel,
            }}
          >
            {(['system', 'light', 'dark'] as ThemePreference[]).map((mode) => {
              const active = preference === mode;
              const label = mode.charAt(0).toUpperCase() + mode.slice(1);
              return (
                <Pressable
                  key={mode}
                  onPress={() => setPreference(mode)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    backgroundColor: active ? colors.text : 'transparent',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 11,
                      letterSpacing: 1,
                      fontWeight: '600',
                      color: active ? colors.bg : colors.muted,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 10,
              color: colors.muted,
              marginTop: 8,
              lineHeight: 14,
            }}
          >
            System follows your phone's light or dark mode.
          </Text>
        </View>

        {/* ACCOUNT GROUP */}
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 10,
              letterSpacing: 1.5,
              color: colors.muted,
              textTransform: 'uppercase',
              marginBottom: 8,
            }}
          >
            ACCOUNT
          </Text>

          <View
            style={{
              backgroundColor: colors.panel,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 3,
            }}
          >
            {/* Account row */}
            <Pressable
              onPress={() => router.push('/settings/account')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 13,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
              }}
            >
              <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>Account</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginRight: 6 }}>
                  {email}
                </Text>
                <Ionicons name="chevron-forward" size={12} color={colors.muted} />
              </View>
            </Pressable>

            {/* Buy credits */}
            <Pressable
              onPress={() => router.push('/credits' as any)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 13,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
              }}
            >
              <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>Buy credits</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.muted} />
            </Pressable>

            {/* Redeem code */}
            <Pressable
              onPress={() => router.push('/settings/redeem')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 13,
              }}
            >
              <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>Redeem code</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        {/* PREFERENCES GROUP */}
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 10,
              letterSpacing: 1.5,
              color: colors.muted,
              textTransform: 'uppercase',
              marginBottom: 8,
            }}
          >
            PREFERENCES
          </Text>

          <View
            style={{
              backgroundColor: colors.panel,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 3,
            }}
          >
            <Pressable
              onPress={() => router.push('/settings/language')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 13,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="globe-outline" size={14} color={colors.muted} style={{ marginRight: 10 }} />
                <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>Language</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginRight: 6 }}>
                  English
                </Text>
                <Ionicons name="chevron-forward" size={12} color={colors.muted} />
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push('/settings/wifi')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 13,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="wifi-outline" size={14} color={colors.muted} style={{ marginRight: 10 }} />
                <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>Wi-Fi / network</Text>
              </View>
              <Ionicons name="chevron-forward" size={12} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        {/* HELP & SIGN OUT GROUP */}
        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 10,
              letterSpacing: 1.5,
              color: colors.muted,
              textTransform: 'uppercase',
              marginBottom: 8,
            }}
          >
            HELP
          </Text>

          <View
            style={{
              backgroundColor: colors.panel,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 3,
            }}
          >
            <Pressable
              onPress={() => router.push('/settings/support')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 13,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="help-circle-outline" size={14} color={colors.muted} style={{ marginRight: 10 }} />
                <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>Support</Text>
              </View>
              <Ionicons name="chevron-forward" size={12} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={handleSignOut}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 13,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="log-out-outline" size={14} color={colors.danger} style={{ marginRight: 10 }} />
                <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.danger }}>Sign Out</Text>
              </View>
              <Ionicons name="chevron-forward" size={12} color={colors.muted} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
