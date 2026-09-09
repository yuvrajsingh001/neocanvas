import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { Artwork } from '../../lib/artic';
import { sendArtworksToFrames, type FrameRef } from '../../lib/sendArt';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { PrimaryFrameMark } from './BrandMark';

type Props = {
  visible: boolean;
  artworks: Artwork[];
  frames: FrameRef[];
  onClose: () => void;
  onSent?: () => void;
};

export function SendToFrameSheet({ visible, artworks, frames, onClose, onSent }: Props) {
  const { colors, scheme } = useTheme();
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    setDone(false);
    setSending(false);
    const next: Record<string, boolean> = {};
    if (frames.length === 1) next[frames[0].deviceId] = true;
    setPicked(next);
  }, [visible, frames]);

  const selectedFrames = useMemo(
    () => frames.filter((f) => picked[f.deviceId]),
    [frames, picked],
  );

  function toggle(deviceId: string) {
    setPicked((prev) => ({ ...prev, [deviceId]: !prev[deviceId] }));
  }

  async function onSend() {
    if (!artworks.length || !selectedFrames.length || sending) return;
    setSending(true);
    setError(null);
    try {
      await sendArtworksToFrames(artworks, selectedFrames);
      setDone(true);
      const frameNames = selectedFrames.map((f) => f.name || f.deviceId).join(', ');
      Alert.alert(
        'Sent to Canvas',
        `Successfully sent to ${frameNames}.`,
        [{ text: 'OK', onPress: onClose }],
      );
      onSent?.();
    } catch (e: any) {
      setError(
        (await import('../../lib/userFacingError')).userFacingFrameError(e),
      );
    } finally {
      setSending(false);
    }
  }

  function goPair() {
    onClose();
    router.push('/pair');
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.7)' }}>
        <Pressable style={{ position: 'absolute', inset: 0 }} onPress={onClose} accessibilityLabel="Dismiss" />
        <View
          style={{
            maxHeight: '80%',
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 32,
            backgroundColor: colors.panel,
            borderColor: colors.border,
            borderWidth: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.35,
            shadowRadius: 12,
            elevation: 12,
          }}
        >
          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.border,
                marginBottom: 12,
              }}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <PrimaryFrameMark width={24} gold={true} inverted={scheme === 'light'} />
              <Text
                style={{
                  fontFamily: 'serif',
                  fontSize: 20,
                  fontWeight: '600',
                  color: colors.text,
                  marginLeft: 8,
                }}
              >
                Send to Canvas
              </Text>
            </View>
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: 10,
                color: colors.muted,
                marginTop: 4,
                letterSpacing: 0.8,
              }}
            >
              {artworks.length} piece{artworks.length === 1 ? '' : 's'} Â· Choose target frame
            </Text>
          </View>

          {done ? (
            <View style={{ gap: 16, paddingVertical: 12, alignItems: 'center' }}>
              <Ionicons name="checkmark-circle-outline" size={42} color={colors.gold} />
              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 14,
                  lineHeight: 20,
                  color: colors.text,
                  textAlign: 'center',
                }}
              >
                Sent to {selectedFrames.map((f) => f.name || 'your frame').join(', ')}.
              </Text>
              <Pressable
                onPress={onClose}
                style={{
                  backgroundColor: colors.gold,
                  width: '100%',
                  paddingVertical: 13,
                  borderRadius: 3,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 11,
                    letterSpacing: 1.5,
                    color: '#0B0B09',
                    textTransform: 'uppercase',
                  }}
                >
                  DONE
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <ScrollView
                style={{ maxHeight: 260 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {frames.length ? (
                  <View style={{ gap: 8 }}>
                    {frames.map((f) => {
                      const active = !!picked[f.deviceId];
                      return (
                        <Pressable
                          key={f.deviceId}
                          onPress={() => toggle(f.deviceId)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            padding: 14,
                            borderRadius: 3,
                            borderWidth: 1,
                            borderColor: active ? colors.gold : colors.border,
                            backgroundColor: active ? colors.goldMuted : colors.elevated,
                          }}
                        >
                          <Ionicons
                            name={active ? 'checkbox' : 'square-outline'}
                            size={20}
                            color={active ? colors.gold : colors.muted}
                            style={{ marginRight: 12 }}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                fontFamily: 'serif',
                                fontSize: 16,
                                fontWeight: '600',
                                color: colors.text,
                              }}
                            >
                              {f.name || 'Living Room Canvas'}
                            </Text>
                            <Text
                              style={{
                                fontFamily: fonts.mono,
                                fontSize: 10,
                                color: colors.muted,
                                marginTop: 2,
                              }}
                            >
                              {f.localBaseUrl ? 'On this Wiâ€‘Fi' : 'Away'}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 13,
                      color: colors.muted,
                      textAlign: 'center',
                      paddingVertical: 20,
                    }}
                  >
                    No canvases paired yet. Pair a frame to hang this on your wall.
                  </Text>
                )}

                <Pressable
                  onPress={goPair}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 12,
                    paddingVertical: 12,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: colors.border,
                    borderRadius: 3,
                  }}
                >
                  <Ionicons name="add" size={16} color={colors.muted} style={{ marginRight: 6 }} />
                  <Text
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 10.5,
                      letterSpacing: 1.2,
                      color: colors.muted,
                      textTransform: 'uppercase',
                    }}
                  >
                    PAIR A NEW FRAME
                  </Text>
                </Pressable>
              </ScrollView>

              {error ? (
                <Text
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 11,
                    color: colors.danger,
                    textAlign: 'center',
                    marginTop: 10,
                  }}
                >
                  {error}
                </Text>
              ) : null}

              {/* Action Buttons: Cancel and Send */}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <Pressable
                  onPress={onClose}
                  style={{
                    flex: 1,
                    backgroundColor: colors.elevated,
                    borderWidth: 1,
                    borderColor: colors.border,
                    paddingVertical: 13,
                    borderRadius: 3,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 11,
                      letterSpacing: 1.5,
                      color: colors.text,
                      textTransform: 'uppercase',
                    }}
                  >
                    CANCEL
                  </Text>
                </Pressable>

                <Pressable
                  onPress={onSend}
                  disabled={sending || !selectedFrames.length || !artworks.length}
                  style={{
                    flex: 1,
                    backgroundColor: colors.gold,
                    paddingVertical: 13,
                    borderRadius: 3,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: sending || !selectedFrames.length ? 0.45 : 1,
                  }}
                >
                  {sending ? (
                    <ActivityIndicator color="#0B0B09" size="small" />
                  ) : (
                    <Text
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 11,
                        letterSpacing: 1.5,
                        color: '#0B0B09',
                        textTransform: 'uppercase',
                      }}
                    >
                      SEND
                    </Text>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
