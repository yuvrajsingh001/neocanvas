import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { fonts } from '../lib/theme';
import { useTheme } from '../lib/ThemeContext';
import { Screen } from '../components/ui/Screen';

type Job = {
  id: string;
  prompt: string;
  status: string;
  kind?: string;
  creditsCharged: number;
  resultMediaId?: string | null;
  createdAt?: number;
};

export default function JobsScreen() {
  const { colors } = useTheme();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ jobs: Job[] }>('/api/ai/jobs');
      setJobs(data.jobs || []);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen brand={false} eyebrow="Studio" title="Creation history." subtitle="Review all synthesized imagery and videos.">
      <ScrollView className="min-h-0 flex-1" contentContainerStyle={{ paddingBottom: 40, paddingTop: 6 }}>
        {loading ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color={colors.gold} size="small" />
          </View>
        ) : jobs.length ? (
          <View style={{ gap: 12 }}>
            {jobs.map((item) => {
              const isDone = item.status === 'completed';
              return (
                <Pressable
                  key={item.id}
                  style={{
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.panel,
                    padding: 16,
                  }}
                  onPress={() => {
                    if (isDone && item.resultMediaId) {
                      router.push(`/media/${encodeURIComponent(item.resultMediaId)}`);
                    }
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View
                        style={{
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 2,
                          backgroundColor: isDone ? colors.goldMuted : colors.mutedSurface,
                          borderWidth: 1,
                          borderColor: isDone ? colors.gold : colors.border,
                          marginRight: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: fonts.mono,
                            fontSize: 9,
                            letterSpacing: 1,
                            color: isDone ? colors.gold : colors.muted,
                            textTransform: 'uppercase',
                          }}
                        >
                          {item.status}
                        </Text>
                      </View>
                      <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: colors.muted }}>
                        {item.kind ? `${item.kind.toUpperCase()} Â· ` : ''}{item.creditsCharged} credits
                      </Text>
                    </View>

                    {isDone && item.resultMediaId ? (
                      <Ionicons name="arrow-forward" size={14} color={colors.gold} />
                    ) : null}
                  </View>

                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 14,
                      lineHeight: 20,
                      color: colors.text,
                    }}
                    numberOfLines={2}
                  >
                    {item.prompt}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 20 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: colors.elevated,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Ionicons name="sparkles-outline" size={22} color={colors.muted} />
            </View>
            <Text style={{ fontFamily: 'serif', fontSize: 18, color: colors.text, textAlign: 'center', marginBottom: 6 }}>
              No generations yet.
            </Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 18 }}>
              Open Create tab to synthesize your first art piece using Gemini AI.
            </Text>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
