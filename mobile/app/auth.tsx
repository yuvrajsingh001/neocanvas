import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { Atmosphere } from '../components/ui/Atmosphere';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { fonts } from '../lib/theme';

export default function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email || !password) {
      Alert.alert('Required', 'Please enter your email and password');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register(email.trim(), password, name.trim() || undefined);
      router.replace('/(tabs)/discover');
    } catch (e: any) {
      Alert.alert('Authentication failed', e.message || 'Please check your credentials.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0B0B09' }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 28 }}>
        <Atmosphere />
        <View style={{ position: 'relative', zIndex: 10, width: '100%', maxWidth: 380, alignSelf: 'center' }}>
          {/* Official Stacked Brand Lockup */}
          <View style={{ marginBottom: 32, alignItems: 'center' }}>
            <BrandMark
              variant="stacked"
              size="lg"
              subtitle="Discover art, keep a library, create with AI, and send it all to your canvas."
            />
          </View>

          {/* Form Fields */}
          <View style={{ gap: 12 }}>
            {mode === 'register' ? (
              <Input
                placeholder="Your name"
                value={name}
                onChangeText={setName}
                style={{
                  backgroundColor: '#161614',
                  borderColor: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: 3,
                  color: '#EDE9E0',
                  fontFamily: fonts.sans,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                }}
              />
            ) : null}
            <Input
              placeholder="Email address"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              style={{
                backgroundColor: '#161614',
                borderColor: 'rgba(255, 255, 255, 0.08)',
                borderRadius: 3,
                color: '#EDE9E0',
                fontFamily: fonts.sans,
                paddingHorizontal: 14,
                paddingVertical: 12,
              }}
            />
            <Input
              placeholder="Password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={{
                backgroundColor: '#161614',
                borderColor: 'rgba(255, 255, 255, 0.08)',
                borderRadius: 3,
                color: '#EDE9E0',
                fontFamily: fonts.sans,
                paddingHorizontal: 14,
                paddingVertical: 12,
              }}
            />

            <Button
              style={{ marginTop: 8 }}
              label={busy ? 'PROCESSINGâ€¦' : mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
              disabled={busy}
              onPress={submit}
            />

            <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 13,
                  color: '#706A5F',
                  textAlign: 'center',
                  marginTop: 12,
                }}
              >
                {mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign in'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
