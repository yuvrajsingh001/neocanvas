import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/ThemeContext';
import { fonts } from '../lib/theme';
import { Screen } from '../components/ui/Screen';
import {
  IAP_PACKS,
  IAP_STORE_PRODUCT_IDS,
  type IapPack,
  type IapPackId,
  isIapPackId,
} from '../lib/iapProducts';

type ApiPack = { id: string; credits: number; priceCents: number; label: string };

function mergePacks(apiPacks: ApiPack[]): IapPack[] {
  const byId = new Map(apiPacks.map((p) => [p.id, p]));
  return IAP_PACKS.map((canonical) => {
    const remote = byId.get(canonical.id);
    if (!remote) return canonical;
    return {
      ...canonical,
      credits: remote.credits,
      priceCents: remote.priceCents,
      label: remote.label,
    };
  });
}

/**
 * Purchase flow: production must use StoreKit / Play Billing for
 * IAP_STORE_PRODUCT_IDS, then POST /api/billing/grant with the real receipt.
 * Dogfood (__DEV__ or EXPO_PUBLIC_ALLOW_DEV_IAP) may grant without a store sheet.
 */
export default function CreditsScreen() {
  const { refresh, user } = useAuth();
  const { colors } = useTheme();
  const [packs, setPacks] = useState<IapPack[]>([...IAP_PACKS]);
  const [busyId, setBusyId] = useState<IapPackId | null>(null);

  const allowDevGrant =
    typeof __DEV__ !== 'undefined' &&
    __DEV__ &&
    Constants.expoConfig?.extra?.allowDevIap === true;

  useEffect(() => {
    api<{ packs: ApiPack[] }>('/api/billing/packs')
      .then((d) => setPacks(mergePacks(d.packs || [])))
      .catch(() => setPacks([...IAP_PACKS]));
  }, []);

  const buy = useCallback(
    async (pack: IapPack) => {
      if (!isIapPackId(pack.id)) {
        Alert.alert('Unknown pack', pack.id);
        return;
      }

      setBusyId(pack.id);
      try {
        if (!allowDevGrant) {
          Alert.alert(
            'Get credits',
            `Purchase â€œ${pack.label}â€ from ${Platform.OS === 'ios' ? 'the App Store' : 'Google Play'} when billing is available for your account.`,
          );
          return;
        }

        const data = await api<{ credits: number; granted: number }>('/api/billing/grant', {
          method: 'POST',
          json: {
            packId: pack.id,
            productId: pack.storeProductId,
            platform: 'dev',
            receipt: 'dev',
          },
        });
        await refresh();
        Alert.alert('Credits added', `+${data.granted}. Balance: ${data.credits}`);
      } catch (e: any) {
        const { userFacingError } = await import('../lib/userFacingError');
        Alert.alert('Purchase failed', userFacingError(e, 'Couldnâ€™t complete purchase.'));
      } finally {
        setBusyId(null);
      }
    },
    [allowDevGrant, refresh]
  );

  return (
    <Screen
      brand={false}
      eyebrow="Billing"
      title="Purchase credits."
      subtitle={`Available balance Â· ${user?.credits ?? 0} credits`}
    >
      <Text style={{ fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.muted }}>
        Consumable IAPs: {IAP_STORE_PRODUCT_IDS.join(', ')}. Prices shown are USD guides; the store
        charges the localized amount.
        {allowDevGrant ? ' Dev builds can grant without the store sheet.' : ''}
      </Text>
      <FlatList
        style={{ marginTop: 20 }}
        data={packs}
        keyExtractor={(p) => p.storeProductId}
        contentContainerStyle={{ gap: 12, paddingTop: 4, paddingBottom: 40 }}
        renderItem={({ item }) => (
          <Pressable
            disabled={busyId === item.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 4,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.panel,
              paddingHorizontal: 18,
              paddingVertical: 14,
              opacity: busyId === item.id ? 0.6 : 1,
            }}
            onPress={() => buy(item)}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ fontFamily: 'serif', fontSize: 17, fontWeight: '600', color: colors.text }}>
                {item.label}
              </Text>
              <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginTop: 2 }}>
                {item.credits} credits Â· {item.storeProductId}
              </Text>
            </View>
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderWidth: 1,
                borderColor: colors.gold,
                backgroundColor: colors.goldMuted,
                borderRadius: 2,
              }}
            >
              <Text style={{ fontFamily: fonts.mono, fontSize: 13, fontWeight: '600', color: colors.gold }}>
                ${(item.priceCents / 100).toFixed(2)}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}
