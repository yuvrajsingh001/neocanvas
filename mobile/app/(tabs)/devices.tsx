import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listAllDevices, type DeviceListItem } from '../../lib/frames';
import { removeLocalFrame } from '../../lib/localFrames';
import { tryRevokeCompanion } from '../../lib/localFrameClient';
import { api } from '../../lib/api';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';

export default function DevicesScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [frames, setFrames] = useState<DeviceListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listAllDevices();
      setFrames(list);
      if (list.length > 0 && !expandedId) {
        setExpandedId(list[0].deviceId);
      }
    } catch {
      setFrames([]);
    } finally {
      setLoading(false);
    }
  }, [expandedId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function performUnpair(frame: DeviceListItem) {
    try {
      if (frame.kind === 'local' && frame.localBaseUrl && frame.localToken) {
        await tryRevokeCompanion({
          deviceId: frame.deviceId,
          name: frame.name,
          baseUrl: frame.localBaseUrl,
          token: frame.localToken,
          pairedAt: frame.pairedAt || 0,
        });
        await removeLocalFrame(frame.deviceId);
      } else {
        await api(`/api/frames/${encodeURIComponent(frame.deviceId)}`, {
          method: 'DELETE',
        });
      }
      load();
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || 'Could not unpair frame');
      } else {
        Alert.alert('Error', e.message || 'Could not unpair frame');
      }
    }
  }

  async function handleUnpair(frame: DeviceListItem) {
    const msg = `Disconnect ${frame.name || 'this canvas'} from this companion?`;
    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined' && window.confirm ? window.confirm(msg) : true;
      if (ok) await performUnpair(frame);
      return;
    }

    Alert.alert('Unpair Canvas', msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unpair', style: 'destructive', onPress: () => performUnpair(frame) },
    ]);
  }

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
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              letterSpacing: 2,
              color: colors.muted,
              textTransform: 'uppercase',
            }}
          >
            DEVICES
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
            Your canvases.
          </Text>
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 13,
              lineHeight: 18,
              color: colors.muted,
              marginTop: 6,
            }}
          >
            Local frames sync over Wiâ€‘Fi. Account is only needed for AI credits.
          </Text>
        </View>

        <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
          <Pressable
            onPress={() => router.push('/pair')}
            style={{
              borderWidth: 1,
              borderColor: 'rgba(196, 162, 101, 0.45)',
              backgroundColor: colors.goldMuted,
              paddingVertical: 14,
              borderRadius: 3,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
          >
            <Ionicons name="add" size={16} color={colors.gold} style={{ marginRight: 6 }} />
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: 11,
                letterSpacing: 2,
                fontWeight: '600',
                color: colors.gold,
                textTransform: 'uppercase',
              }}
            >
              ADD A FRAME
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color={colors.gold} size="small" />
          </View>
        ) : frames.length === 0 ? (
          <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 28 }}>
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: colors.elevated,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Ionicons name="tv-outline" size={24} color={colors.muted} />
            </View>
            <Text
              style={{
                fontFamily: 'serif',
                fontSize: 18,
                color: colors.text,
                textAlign: 'center',
                marginBottom: 6,
              }}
            >
              No canvases paired yet.
            </Text>
            <Text
              style={{
                fontFamily: fonts.sans,
                fontSize: 13,
                color: colors.muted,
                textAlign: 'center',
                lineHeight: 18,
                marginBottom: 20,
              }}
            >
              Put the phone on the same Wiâ€‘Fi as your neoCanvas, then discover it and enter the 4-digit
              PIN. No account required for local photos.
            </Text>
          </View>
        ) : (
          <View style={{ paddingHorizontal: 20 }}>
            {frames.map((frame) => {
              const isExpanded = expandedId === frame.deviceId;
              const isOnline = frame.online !== false;
              const kindLabel = frame.kind === 'local' ? 'LOCAL' : 'REMOTE';

              return (
                <View
                  key={`${frame.kind}-${frame.deviceId}`}
                  style={{
                    backgroundColor: colors.panel,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 4,
                    marginBottom: 16,
                    overflow: 'hidden',
                  }}
                >
                  <Pressable
                    onPress={() => setExpandedId(isExpanded ? null : frame.deviceId)}
                    style={{
                      padding: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, flexWrap: 'wrap', gap: 6 }}>
                        <Text
                          style={{
                            fontFamily: 'serif',
                            fontSize: 18,
                            fontWeight: '600',
                            color: colors.text,
                            marginRight: 4,
                          }}
                        >
                          {frame.name || 'Living Room'}
                        </Text>
                        <View
                          style={{
                            backgroundColor: frame.kind === 'local' ? colors.goldMuted : colors.mutedSurface,
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: fonts.mono,
                              fontSize: 9,
                              letterSpacing: 1,
                              color: frame.kind === 'local' ? colors.gold : colors.muted,
                              textTransform: 'uppercase',
                            }}
                          >
                            {kindLabel}
                          </Text>
                        </View>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: isOnline ? 'rgba(76, 175, 80, 0.12)' : colors.mutedSurface,
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: 2,
                          }}
                        >
                          <View
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: 2.5,
                              backgroundColor: isOnline ? '#4CAF50' : colors.muted,
                              marginRight: 5,
                            }}
                          />
                          <Text
                            style={{
                              fontFamily: fonts.mono,
                              fontSize: 9,
                              letterSpacing: 1,
                              color: isOnline ? '#4CAF50' : colors.muted,
                              textTransform: 'uppercase',
                            }}
                          >
                            {isOnline ? 'ACTIVE' : 'OFFLINE'}
                          </Text>
                        </View>
                      </View>

                      <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted }}>
                        {frame.kind === 'local'
                          ? isOnline
                            ? 'On this Wiâ€‘Fi'
                            : 'Unreachable on Wiâ€‘Fi'
                          : 'Away'}
                      </Text>
                    </View>

                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.muted}
                    />
                  </Pressable>

                  {isExpanded && (
                    <View
                      style={{
                        borderTopWidth: 1,
                        borderTopColor: colors.line,
                        padding: 16,
                        backgroundColor: colors.elevated,
                      }}
                    >
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <Pressable
                          onPress={() =>
                            router.push(`/frame/${encodeURIComponent(frame.deviceId)}` as any)
                          }
                          style={{
                            flex: 1,
                            backgroundColor: colors.gold,
                            paddingVertical: 10,
                            borderRadius: 2,
                            alignItems: 'center',
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: fonts.mono,
                              fontSize: 10,
                              letterSpacing: 1.5,
                              fontWeight: '600',
                              color: '#0B0B09',
                              textTransform: 'uppercase',
                            }}
                          >
                            MANAGE FRAME
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => handleUnpair(frame)}
                          style={{
                            paddingHorizontal: 14,
                            paddingVertical: 10,
                            borderWidth: 1,
                            borderColor: colors.border,
                            borderRadius: 2,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons name="trash-outline" size={15} color={colors.danger} />
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
