import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  AudioModule,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioRecorder,
} from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AI_API_BASE, api, getAccessToken } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import * as FileSystem from 'expo-file-system/legacy';
import { getSpeechModule } from '../../lib/liveSpeech';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import {
  createNewSession,
  deleteChatSession,
  getChatSession,
  getChatSessions,
  saveChatSession,
  type ChatGenOptions,
  type ChatMessage,
  type ChatSession,
} from '../../lib/chatStore';
import {
  completeAiJobSync,
  ensureAiJobPolling,
  failAiJob,
  resumePendingAiJobs,
  subscribeAiJobSessions,
  type AiJobContext,
} from '../../lib/aiJobRunner';
import { openImageEditor } from '../../lib/imageEdit/navigate';
import { MediaVideo } from '../../components/ui/MediaVideo';
import { SendMediaToFrameSheet } from '../../components/ui/SendMediaToFrameSheet';
import { listFramesForSend } from '../../lib/frames';
import type { FrameRef } from '../../lib/sendArt';

type OutputType = 'Image' | 'Video';
type Orientation = 'Landscape' | 'Portrait';

const SAMPLE_PROMPTS = [
  'Impressionist garden in morning mist',
  'Moody cinematic portrait in golden hour',
  'Minimalist Bauhaus composition in earth tones',
  'Oil painting of stormy ocean cliffs',
  'Kyoto temple garden with cherry blossoms',
  'Architectural brutalism in desert light',
];

const STYLE_OPTIONS = [
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'photoreal', label: 'Photoreal' },
  { value: 'fantasy', label: 'Fantasy' },
  { value: 'enchanted', label: 'Enchanted' },
  { value: 'illustration', label: 'Illustration' },
  { value: 'anime', label: 'Anime' },
  { value: 'vintage', label: 'Vintage' },
] as const;

const DURATION_OPTIONS = [
  { value: '5' as const, label: '5s', credits: 15 },
  { value: '10' as const, label: '10s', credits: 25 },
];

export default function CreateScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, refresh, applyCreditsBalance } = useAuth();
  const params = useLocalSearchParams<{ prompt?: string; mediaId?: string; chatId?: string }>();

  // Current session & message stream (transient draft until user sends first message)
  const [session, setSession] = useState<ChatSession>(() => createNewSession());
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Input & Options
  const [inputPrompt, setInputPrompt] = useState('');
  const [outputType, setOutputType] = useState<OutputType>('Image');
  const [orientation, setOrientation] = useState<Orientation>('Landscape');
  const [mode, setMode] = useState<'auto' | 'pro'>('auto');
  const [artStyle, setArtStyle] = useState('cinematic');
  const [videoDuration, setVideoDuration] = useState<'5' | '10'>('5');
  const [refImageUri, setRefImageUri] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);

  // Send sheet state
  const [frames, setFrames] = useState<FrameRef[]>([]);
  const [sendMediaId, setSendMediaId] = useState<string | null>(null);
  const [sendMediaPrompt, setSendMediaPrompt] = useState<string | null>(null);
  const [sendResultUrl, setSendResultUrl] = useState<string | null>(null);
  const [sendMime, setSendMime] = useState<string | undefined>(undefined);

  const flatListRef = useRef<FlatList>(null);
  const mediaRecorderRef = useRef<any>(null);
  const nativeRecordingRef = useRef<AudioRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const credits = user?.credits ?? 0;
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 60);
    });
    const onHide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, []);

  function creditsForOptions(opts: {
    outputType?: OutputType | string;
    duration?: string;
    hasRef?: boolean;
  }) {
    if (opts.outputType === 'Video') return opts.duration === '10' ? 25 : 15;
    // image_i2i is 3 credits when a reference photo is attached
    return opts.hasRef ? 3 : 2;
  }

  const cost = creditsForOptions({
    outputType,
    duration: videoDuration,
    hasRef: Boolean(refImageUri),
  });

  const isFirstMount = useRef(true);

  function currentGenOptions(): ChatGenOptions {
    return {
      mode,
      outputType,
      orientation,
      style: artStyle,
      duration: videoDuration,
    };
  }

  function applyGenOptions(opts?: ChatGenOptions | null) {
    if (!opts) return;
    if (opts.mode === 'auto' || opts.mode === 'pro') setMode(opts.mode);
    if (opts.outputType === 'Image' || opts.outputType === 'Video') setOutputType(opts.outputType);
    if (opts.orientation === 'Landscape' || opts.orientation === 'Portrait') {
      setOrientation(opts.orientation);
    }
    if (opts.style) setArtStyle(opts.style);
    else if (opts.artStyle) {
      const hit = STYLE_OPTIONS.find(
        (s) => s.label.toLowerCase() === String(opts.artStyle).toLowerCase() || s.value === opts.artStyle,
      );
      if (hit) setArtStyle(hit.value);
    }
    if (opts.duration === '5' || opts.duration === '10') setVideoDuration(opts.duration);
  }

  function sessionOptionsToApply(s: ChatSession): ChatGenOptions {
    if (s.options?.outputType || s.options?.mode || s.options?.orientation) {
      return { ...createNewSession().options, ...s.options };
    }
    const lastUser = [...(s.messages || [])].reverse().find((m) => m.sender === 'user' && m.genOptions);
    if (lastUser?.genOptions) {
      return { ...createNewSession().options, ...lastUser.genOptions };
    }
    return createNewSession().options!;
  }

  function applyBalanceFromResponse(payload: any) {
    const bal = payload?.balance ?? payload?.job?.balance;
    if (typeof bal === 'number' && Number.isFinite(bal)) {
      applyCreditsBalance(bal);
    }
  }

  const loadSessions = useCallback(async () => {
    const list = await getChatSessions();
    setSessions(list);
  }, []);

  useEffect(() => {
    return subscribeAiJobSessions((updated) => {
      setSession((prev) => {
        // Prefer the session that owns the in-flight job (survives remount / new draft id)
        if (prev.id === updated.id) return updated;
        if (updated.messages.some((m) => m.status === 'generating')) return updated;
        if (
          prev.messages.some((m) => m.status === 'generating') &&
          updated.messages.some((m) => m.id === prev.messages.find((x) => x.status === 'generating')?.id)
        ) {
          return updated;
        }
        return prev;
      });
      setSessions((prev) => {
        const idx = prev.findIndex((s) => s.id === updated.id);
        if (idx < 0) return [updated, ...prev].slice(0, 40);
        const next = [...prev];
        next[idx] = updated;
        return next;
      });
      void refresh();
    });
  }, [refresh]);

  useFocusEffect(
    useCallback(() => {
      refresh();
      loadSessions();
      void resumePendingAiJobs();
      listFramesForSend()
        .then(setFrames)
        .catch(() => setFrames([]));

      const chatId = typeof params.chatId === 'string' ? params.chatId : undefined;

      if (chatId) {
        void getChatSession(chatId).then((s) => {
          if (!s) return;
          setSession(s);
          applyGenOptions(sessionOptionsToApply(s));
          setRefImageUri(null);
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 80);
        });
        isFirstMount.current = false;
        return;
      }

      if (isFirstMount.current) {
        isFirstMount.current = false;
        if (params.prompt) {
          const newS = createNewSession(params.prompt.slice(0, 24));
          newS.messages.push({
            id: `msg_user_${Date.now()}`,
            sender: 'user',
            text: params.prompt,
            createdAt: Date.now(),
          });
          if (params.mediaId) {
            newS.messages.push({
              id: `msg_ai_${Date.now()}`,
              sender: 'assistant',
              status: 'done',
              media: {
                id: params.mediaId,
                url: params.mediaUrl
                  ? String(params.mediaUrl)
                  : String(params.mediaId),
                mime: 'image/png',
                prompt: params.prompt,
              },
              createdAt: Date.now() + 1,
            });
          }
          setSession(newS);
          saveChatSession(newS);
        } else {
          // Resume in-flight synthesize after remount / cold start
          void getChatSessions().then((list) => {
            const pending = list.find((s) =>
              s.messages.some((m) => m.status === 'generating'),
            );
            if (!pending) return;
            setSession(pending);
            applyGenOptions(sessionOptionsToApply(pending));
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 80);
          });
        }
      } else {
        if (!params.prompt) {
          void getChatSessions().then((list) => {
            const pending = list.find((s) =>
              s.messages.some((m) => m.status === 'generating'),
            );
            if (pending) {
              setSession(pending);
              applyGenOptions(sessionOptionsToApply(pending));
              return;
            }
            // Fresh draft when returning only if nothing is synthesizing
            setSession((prev) => {
              if (prev.messages.some((m) => m.status === 'generating')) return prev;
              if (prev.messages.some((m) => m.sender === 'user')) {
                return createNewSession();
              }
              return prev;
            });
            setInputPrompt('');
            setRefImageUri(null);
          });
        }
      }
    }, [params.prompt, params.mediaId, params.chatId, loadSessions, refresh]),
  );

  useEffect(() => {
    // Only persist if at least one user message exists
    if (session.messages.some((m) => m.sender === 'user')) {
      saveChatSession(session);
    }
  }, [session]);

  function handleStartNewChat() {
    const next = createNewSession();
    setSession(next);
    setInputPrompt('');
    setRefImageUri(null);
    applyGenOptions(next.options);
    setHistoryOpen(false);
  }

  function handleSelectSession(s: ChatSession) {
    setSession(s);
    applyGenOptions(sessionOptionsToApply(s));
    setRefImageUri(null);
    setHistoryOpen(false);
  }

  async function handleDeleteSession(id: string) {
    await deleteChatSession(id);
    const updated = sessions.filter((s) => s.id !== id);
    setSessions(updated);
    if (session.id === id) {
      handleStartNewChat();
    }
  }

  async function handlePickReferencePhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Please allow camera roll access to use reference photos.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    setRefImageUri(res.assets[0].uri);
  }

  async function handleToggleVoice() {
    // STOP RECORDING
    if (isRecording) {
      setIsRecording(false);

      // Stop native speech recognition
      const Speech = getSpeechModule();
      if (Speech && Platform.OS !== 'web') {
        try {
          await Speech.ExpoSpeechRecognitionModule.stop();
        } catch {}
      }

      // Stop native expo-audio recording and transcribe
      if (nativeRecordingRef.current) {
        try {
          const rec = nativeRecordingRef.current;
          nativeRecordingRef.current = null;
          await rec.stop();
          const uri = rec.uri;
          if (uri) {
            const form = new FormData();
            const filename = uri.split('/').pop() || 'recording.m4a';
            form.append('audio', {
              uri,
              name: filename,
              type: 'audio/m4a',
            } as any);

            const res = await api<{ text: string }>('/api/ai/transcribe', {
              method: 'POST',
              formData: form,
            });
            if (res.text) {
              setInputPrompt((prev) => (prev ? `${prev} ${res.text}` : res.text));
            }
          }
        } catch (err: any) {
          console.warn('Native recording transcribe error:', err.message);
        }
      }

      // Stop web media recorder
      if (Platform.OS === 'web' && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      return;
    }

    // START RECORDING

    // 1. Native Android / iOS
    const Speech = getSpeechModule();
    if (Speech && Platform.OS !== 'web') {
      try {
        const { status } = await Speech.ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (status === 'granted') {
          setIsRecording(true);
          Speech.ExpoSpeechRecognitionModule.start({
            lang: 'en-US',
            interimResults: true,
            maxAlternatives: 1,
          });

          Speech.ExpoSpeechRecognitionModule.addListener('result', (ev: any) => {
            if (ev.results?.[0]?.transcript) {
              setInputPrompt(ev.results[0].transcript);
            }
          });
          Speech.ExpoSpeechRecognitionModule.addListener('end', () => {
            setIsRecording(false);
          });
          Speech.ExpoSpeechRecognitionModule.addListener('error', () => {
            setIsRecording(false);
          });
          return;
        }
      } catch (err) {
        console.warn('Native speech recognition unavailable, falling back to audio recording:', err);
      }

      // Fallback: expo-audio recording with backend Voxtral STT
      try {
        const { status } = await requestRecordingPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Microphone permission', 'Please enable microphone access in settings.');
          return;
        }

        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });

        const recording = new AudioModule.AudioRecorder(RecordingPresets.HIGH_QUALITY);
        await recording.prepareToRecordAsync();
        recording.record();
        nativeRecordingRef.current = recording;
        setIsRecording(true);
        return;
      } catch (e: any) {
        console.warn('Audio recording start error:', e.message);
        Alert.alert('Voice input', 'Could not access microphone on this device.');
        return;
      }
    }

    // 2. Web browser environment
    if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).navigator?.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];
        const recorder = new (window as any).MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (e: any) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = async () => {
          stream.getTracks().forEach((track) => track.stop());
          if (!audioChunksRef.current.length) return;
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          const formData = new FormData();
          formData.append('audio', audioBlob, 'audio.wav');

          try {
            const res = await api<{ text: string }>('/api/ai/transcribe', {
              method: 'POST',
              formData,
            });
            if (res.text) {
              setInputPrompt((prev) => (prev ? `${prev} ${res.text}` : res.text));
            }
          } catch (err: any) {
            console.warn('Transcription error:', err.message);
          }
        };

        recorder.start();
        setIsRecording(true);
      } catch {
        setIsRecording(false);
        Alert.alert('Microphone access', 'Please allow microphone access to dictate prompts.');
      }
      return;
    }

    Alert.alert('Voice input', 'Voice dictation is active in device build or modern web browser.');
  }

  async function handleSend(customPrompt?: string, optsOverride?: ChatGenOptions, refOverride?: string | null) {
    const promptText = (customPrompt || inputPrompt).trim();
    if (!promptText) return;

    const gen = { ...currentGenOptions(), ...optsOverride };
    const sendOutput = gen.outputType || outputType;
    const sendOrientation = (gen.orientation === 'Portrait' ? 'Portrait' : 'Landscape') as Orientation;
    const sendStyle = gen.style || artStyle;
    const sendDuration = gen.duration === '10' ? '10' : '5';
    const sendMode = gen.mode || mode;
    const attachedRef = refOverride !== undefined ? refOverride : refImageUri;
    const expectedCredits = creditsForOptions({
      outputType: sendOutput,
      duration: sendDuration,
      hasRef: Boolean(attachedRef),
    });

    Keyboard.dismiss();
    if (!customPrompt) setInputPrompt('');

    const userMsgId = `msg_user_${Date.now()}`;
    const assistantMsgId = `msg_ai_${Date.now()}`;

    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: promptText,
      genOptions: {
        mode: sendMode,
        outputType: sendOutput,
        orientation: sendOrientation,
        style: sendStyle,
        duration: sendDuration,
      },
      ...(attachedRef ? { refImageUri: attachedRef } : {}),
      createdAt: Date.now(),
    };

    const generatingMsg: ChatMessage = {
      id: assistantMsgId,
      sender: 'assistant',
      status: 'generating',
      statusText: `Synthesizing ${sendOutput.toLowerCase()} (${sendOrientation})...`,
      creditsCharged: expectedCredits,
      createdAt: Date.now() + 1,
    };

    const nextMessages = [...session.messages, userMsg, generatingMsg];
    const updatedSession: ChatSession = {
      ...session,
      title: session.title === 'New Session' ? promptText.slice(0, 24) : session.title,
      messages: nextMessages,
      updatedAt: Date.now(),
      options: {
        ...session.options,
        mode: sendMode,
        outputType: sendOutput,
        orientation: sendOrientation,
        style: sendStyle,
        duration: sendDuration,
      },
    };

    setSession(updatedSession);
    // Persist immediately so leaving Create does not lose the in-flight turn
    await saveChatSession(updatedSession);
    // Sync chips to what this send used (keeps cost label aligned if session switches later)
    applyGenOptions(updatedSession.options);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    const jobCtx: AiJobContext = {
      sessionId: updatedSession.id,
      assistantMsgId,
      prompt: promptText,
      outputType: sendOutput,
      orientation: sendOrientation,
      expectedCredits,
    };

    try {
      if (!user) {
        throw new Error('Please sign in to generate.');
      }

      let sourceImageBase64: string | null = null;
      if (attachedRef) {
        try {
          sourceImageBase64 = await FileSystem.readAsStringAsync(attachedRef, {
            encoding: FileSystem.EncodingType.Base64,
          });
        } catch {
          throw new Error('Could not read the reference image.');
        }
        setRefImageUri(null);
      }

      const token = await getAccessToken();
      if (!token) {
        throw new Error('Please sign in again.');
      }

      const optionsPayload: Record<string, unknown> = {
        aspectRatio: sendOrientation === 'Landscape' ? '16:9' : '9:16',
      };
      if (sendMode === 'pro' || sendStyle !== 'cinematic') {
        optionsPayload.style = sendStyle;
      }
      if (sendOutput === 'Video') {
        optionsPayload.duration = sendDuration;
      }

      const res = await fetch(`${AI_API_BASE}/api/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Supabase-Auth': `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: promptText,
          kind: sendOutput === 'Video' ? 'video' : 'image',
          options: optionsPayload,
          ...(sourceImageBase64
            ? { sourceImageBase64, sourceMime: 'image/jpeg' }
            : {}),
        }),
      });

      let data: any = {};
      const rawText = await res.text();
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Generation failed. Please try again.');
      }

      if (!res.ok) throw new Error(data.error || data.message || 'Generation failed. Please try again.');
      applyBalanceFromResponse(data);

      if (data.status === 'queued' && data.jobId) {
        // Attach jobId + continue poll in module scope (survives Create unmount)
        const withJob: ChatSession = {
          ...updatedSession,
          messages: updatedSession.messages.map((m) =>
            m.id === assistantMsgId ? { ...m, jobId: data.jobId } : m,
          ),
          updatedAt: Date.now(),
        };
        setSession(withJob);
        await saveChatSession(withJob);
        void ensureAiJobPolling(String(data.jobId), jobCtx).then(() => refresh());
        return;
      }

      // Sync / already-completed response
      await completeAiJobSync(jobCtx, data);
      applyBalanceFromResponse(data);
      await refresh();
    } catch (e: any) {
      await failAiJob(jobCtx, e);
      try {
        await refresh();
      } catch {
        /* ignore */
      }
    }
  }

  function handleRetryUserMessage(userMsg: ChatMessage, messageIndex: number) {
    const prompt = (userMsg.text || '').trim();
    if (!prompt) return;
    const following = session.messages[messageIndex + 1];
    if (following?.sender === 'assistant' && following.status === 'generating') return;
    void handleSend(prompt, userMsg.genOptions || currentGenOptions(), userMsg.refImageUri || null);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 8}
    >
      {/* Top Header Bar: Hamburger on left, Subtle Credit Balance in center, Cross button on right */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.bg,
        }}
      >
        {/* Hamburger History Drawer Button */}
        <Pressable
          onPress={() => setHistoryOpen(true)}
          style={{
            width: 36,
            height: 36,
            borderRadius: 2,
            backgroundColor: colors.elevated,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.border,
          }}
          accessibilityLabel="Previous Chats"
        >
          <Ionicons name="menu-outline" size={20} color={colors.text} />
        </Pressable>

        {/* Subtle Credit Balance in Center */}
        <Text
          style={{
            fontFamily: fonts.mono,
            fontSize: 11,
            fontWeight: '500',
            letterSpacing: 1.5,
            color: colors.gold,
            textTransform: 'uppercase',
          }}
        >
          {credits} CREDITS AVAILABLE
        </Text>

        {/* Cross Button: Closes Create tab and takes back to Discover */}
        <Pressable
          onPress={() => router.push('/(tabs)/discover')}
          style={{
            width: 36,
            height: 36,
            borderRadius: 2,
            backgroundColor: colors.elevated,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.border,
          }}
          accessibilityLabel="Close and return to Discover"
        >
          <Ionicons name="close" size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Main Chat Stream */}
      <FlatList
        ref={flatListRef}
        data={session.messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item, index }) => {
          const isUser = item.sender === 'user';

          if (isUser) {
            const following = session.messages[index + 1];
            const canRetry =
              !!item.text?.trim() &&
              following?.sender === 'assistant' &&
              following.status !== 'generating';
            return (
              <View style={{ alignItems: 'flex-end', marginBottom: 14 }}>
                <View
                  style={{
                    backgroundColor: colors.elevated,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 4,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    maxWidth: '82%',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 14,
                      lineHeight: 20,
                      color: colors.text,
                    }}
                  >
                    {item.text}
                  </Text>
                  {item.refImageUri ? (
                    <Image
                      source={{ uri: item.refImageUri }}
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: 3,
                        marginTop: 8,
                        backgroundColor: colors.panel,
                      }}
                      resizeMode="cover"
                      accessibilityLabel="Reference photo"
                    />
                  ) : null}
                </View>
                {canRetry ? (
                  <Pressable
                    onPress={() => handleRetryUserMessage(item, index)}
                    hitSlop={8}
                    style={{
                      marginTop: 6,
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                    }}
                    accessibilityLabel="Retry generation"
                  >
                    <Ionicons name="refresh-outline" size={12} color={colors.gold} style={{ marginRight: 4 }} />
                    <Text
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 10,
                        letterSpacing: 1.2,
                        color: colors.gold,
                        textTransform: 'uppercase',
                      }}
                    >
                      Retry
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }

          // Assistant Message
          return (
            <View style={{ alignItems: 'flex-start', marginBottom: 16, maxWidth: '94%' }}>
              {item.text && (
                <View
                  style={{
                    backgroundColor: colors.panel,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 4,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    marginBottom: 8,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 14,
                      lineHeight: 20,
                      color: colors.text,
                    }}
                  >
                    {item.text}
                  </Text>
                </View>
              )}

              {/* Generating Live Status Bubble */}
              {item.status === 'generating' && (
                <View
                  style={{
                    backgroundColor: colors.panel,
                    borderWidth: 1,
                    borderColor: colors.gold,
                    borderRadius: 4,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <ActivityIndicator color={colors.gold} size="small" style={{ marginRight: 12 }} />
                  <View>
                    <Text
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 11,
                        letterSpacing: 1,
                        color: colors.gold,
                        textTransform: 'uppercase',
                        fontWeight: '500',
                      }}
                    >
                      {item.statusText || 'SYNTHESIZING MASTERWORK...'}
                    </Text>
                    <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, color: colors.muted, marginTop: 2 }}>
                      Charged {item.creditsCharged ?? cost} credits upon completion
                    </Text>
                  </View>
                </View>
              )}

              {/* Failed Status */}
              {item.status === 'failed' && (
                <View
                  style={{
                    backgroundColor: 'rgba(229, 115, 115, 0.08)',
                    borderWidth: 1,
                    borderColor: colors.danger,
                    borderRadius: 4,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                  }}
                >
                  <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.danger }}>
                    {item.error || 'Generation encountered an error.'}
                  </Text>
                </View>
              )}

              {/* Synthesized Media Card — tap opens AI detail */}
              {item.status === 'done' && item.media && (
                <View
                  style={{
                    width: 300,
                    backgroundColor: scheme === 'dark' ? '#141412' : '#F7F5F0',
                    borderWidth: 2,
                    borderColor: scheme === 'dark' ? '#EDE9E0' : '#C4A265',
                    borderRadius: 4,
                    padding: 8,
                    overflow: 'hidden',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: scheme === 'dark' ? 0.4 : 0.1,
                    shadowRadius: 12,
                    elevation: 6,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open generation details"
                    onPress={() => {
                      const detailId = item.jobId || item.media!.id;
                      router.push(`/ai/${encodeURIComponent(detailId)}` as any);
                    }}
                  >
                    <View
                      style={{
                        borderWidth: 1,
                        borderColor: scheme === 'dark' ? 'rgba(237, 233, 224, 0.45)' : 'rgba(196, 162, 101, 0.55)',
                        borderRadius: 2,
                        overflow: 'hidden',
                      }}
                    >
                      {item.media.mime.startsWith('video/') ? (
                        <MediaVideo
                          uri={item.media.url}
                          accessibilityLabel="Generated video"
                          aspectRatio={item.media.aspectRatio === 'Portrait' ? 9 / 16 : 16 / 9}
                        />
                      ) : (
                        <Image
                          source={{ uri: item.media.url }}
                          style={{
                            width: '100%',
                            aspectRatio: item.media.aspectRatio === 'Portrait' ? 9 / 16 : 16 / 9,
                          }}
                          resizeMode="cover"
                        />
                      )}
                    </View>
                  </Pressable>

                  <View style={{ marginTop: 10, gap: 8 }}>
                    <Pressable
                      onPress={() => {
                        setSendMediaId(item.media!.id);
                        setSendMediaPrompt(item.media!.prompt || null);
                        setSendResultUrl(item.media!.resultUrl || item.media!.url || null);
                        setSendMime(item.media!.mime);
                      }}
                      style={{
                        backgroundColor: colors.gold,
                        paddingVertical: 10,
                        borderRadius: 3,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="tv-outline" size={14} color="#0B0B09" style={{ marginRight: 6 }} />
                      <Text
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 10.5,
                          letterSpacing: 1.5,
                          fontWeight: '500',
                          color: '#0B0B09',
                          textTransform: 'uppercase',
                        }}
                      >
                        SEND TO CANVAS
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        openImageEditor({
                          sourceType: 'media',
                          sourceId: item.media!.id,
                          imageUrl: item.media!.url,
                          title: item.media!.prompt || 'AI Masterwork',
                          mediaKind: item.media!.mime.startsWith('video/') ? 'video' : 'image',
                        })
                      }
                      style={{
                        backgroundColor: colors.elevated,
                        borderWidth: 1,
                        borderColor: colors.border,
                        paddingVertical: 9,
                        borderRadius: 3,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="crop-outline" size={13} color={colors.text} style={{ marginRight: 5 }} />
                      <Text
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 10,
                          letterSpacing: 1.2,
                          fontWeight: '500',
                          color: colors.text,
                          textTransform: 'uppercase',
                        }}
                      >
                        EDIT CROP
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          );
        }}
      />

      {/* Prompts in a SEPARATE component ABOVE composer */}
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.bg,
          paddingVertical: 8,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}
        >
          {SAMPLE_PROMPTS.map((p) => (
            <Pressable
              key={p}
              onPress={() => handleSend(p)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 3,
                backgroundColor: colors.elevated,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontFamily: fonts.mono, fontSize: 10.5, color: colors.muted }} numberOfLines={1}>
                {p}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Bottom Unified Studio Composer Section */}
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.panel,
          paddingHorizontal: 12,
          paddingTop: 10,
          paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 12),
        }}
      >
        {/* Describe line with 2 lines for describe and placeholder in top line */}
        <TextInput
          value={inputPrompt}
          onChangeText={setInputPrompt}
          onFocus={() => setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80)}
          placeholder={isRecording ? 'Listening to spoken prompt...' : 'Describe what belongs on your wall...'}
          placeholderTextColor={colors.muted}
          multiline
          numberOfLines={2}
          textAlignVertical="top"
          style={{
            fontFamily: fonts.sans,
            fontSize: 14,
            lineHeight: 20,
            color: colors.text,
            minHeight: 46,
            maxHeight: 76,
            paddingVertical: 6,
            paddingHorizontal: 8,
            marginBottom: 6,
          }}
        />

        {/* All in ONE line: Image upload on left, Orientation & Model in center, Mic & Send on right */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Left: Image upload button */}
          <Pressable
            onPress={handlePickReferencePhoto}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 9,
              paddingVertical: 7,
              borderRadius: 3,
              backgroundColor: refImageUri ? colors.goldMuted : colors.elevated,
              borderWidth: 1,
              borderColor: refImageUri ? colors.gold : colors.border,
              marginRight: 6,
            }}
            accessibilityLabel="Attach photo"
          >
            <Ionicons
              name={refImageUri ? 'image' : 'image-outline'}
              size={15}
              color={refImageUri ? colors.gold : colors.muted}
            />
            {refImageUri && (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setRefImageUri(null);
                }}
                hitSlop={6}
                style={{ marginLeft: 4 }}
              >
                <Ionicons name="close-circle" size={13} color={colors.gold} />
              </Pressable>
            )}
          </Pressable>

          {/* Center: Orientation, Model, Auto/Pro (+ Pro chips) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ alignItems: 'center', gap: 6, flexGrow: 1 }}
          >
            <Pressable
              onPress={() => setOrientation(orientation === 'Landscape' ? 'Portrait' : 'Landscape')}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 6,
                borderRadius: 3,
                backgroundColor: colors.elevated,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 10.5,
                  fontWeight: '500',
                  color: colors.gold,
                }}
              >
                {orientation}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setOutputType(outputType === 'Image' ? 'Video' : 'Image')}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 6,
                borderRadius: 3,
                backgroundColor: colors.elevated,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 10.5,
                  fontWeight: '500',
                  color: colors.gold,
                }}
              >
                {outputType === 'Image' ? `Image (${cost}c)` : `Video (${cost}c)`}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setMode(mode === 'auto' ? 'pro' : 'auto')}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 6,
                borderRadius: 3,
                backgroundColor: mode === 'pro' ? colors.goldMuted : colors.elevated,
                borderWidth: 1,
                borderColor: mode === 'pro' ? colors.gold : colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 10.5,
                  fontWeight: '500',
                  color: mode === 'pro' ? colors.gold : colors.muted,
                }}
              >
                {mode === 'pro' ? 'Pro' : 'Auto'}
              </Text>
            </Pressable>

            {mode === 'pro' && outputType === 'Video'
              ? DURATION_OPTIONS.map((d) => {
                  const active = videoDuration === d.value;
                  return (
                    <Pressable
                      key={d.value}
                      onPress={() => setVideoDuration(d.value)}
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 6,
                        borderRadius: 3,
                        backgroundColor: active ? colors.gold : colors.elevated,
                        borderWidth: 1,
                        borderColor: active ? colors.gold : colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 10.5,
                          fontWeight: '500',
                          color: active ? '#0B0B09' : colors.muted,
                        }}
                      >
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })
              : null}

            {mode === 'pro'
              ? STYLE_OPTIONS.map((s) => {
                  const active = artStyle === s.value;
                  return (
                    <Pressable
                      key={s.value}
                      onPress={() => setArtStyle(s.value)}
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 6,
                        borderRadius: 3,
                        backgroundColor: active ? colors.gold : colors.elevated,
                        borderWidth: 1,
                        borderColor: active ? colors.gold : colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 10.5,
                          fontWeight: '500',
                          color: active ? '#0B0B09' : colors.muted,
                        }}
                      >
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })
              : null}
          </ScrollView>

          {/* Right: Mic & Send button */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 6 }}>
            {/* Audio Microphone Icon */}
            <Pressable
              onPress={handleToggleVoice}
              style={{
                width: 34,
                height: 34,
                borderRadius: 3,
                backgroundColor: isRecording ? colors.danger : colors.elevated,
                borderWidth: 1,
                borderColor: isRecording ? colors.danger : colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Audio Dictation"
            >
              <Ionicons
                name={isRecording ? 'mic' : 'mic-outline'}
                size={16}
                color={isRecording ? '#EDE9E0' : colors.muted}
              />
            </Pressable>

            {/* Send Arrow Button */}
            <Pressable
              onPress={() => handleSend()}
              disabled={!inputPrompt.trim()}
              style={{
                width: 34,
                height: 34,
                borderRadius: 3,
                backgroundColor: inputPrompt.trim() ? colors.gold : colors.elevated,
                borderWidth: 1,
                borderColor: inputPrompt.trim() ? colors.gold : colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Send Prompt"
            >
              <Ionicons
                name="arrow-up"
                size={17}
                color={inputPrompt.trim() ? '#0B0B09' : colors.muted}
              />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Hamburger Previous Chats Drawer Modal (Simple Line View) */}
      <Modal
        visible={historyOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setHistoryOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', flexDirection: 'row' }}>
          <View
            style={{
              width: '82%',
              maxWidth: 340,
              backgroundColor: colors.panel,
              height: '100%',
              paddingTop: Math.max(insets.top, 14),
              paddingHorizontal: 18,
              paddingBottom: Math.max(insets.bottom, 16),
              borderRightWidth: 1,
              borderRightColor: colors.border,
            }}
          >
            {/* Drawer Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
                paddingBottom: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  letterSpacing: 1.5,
                  color: colors.gold,
                  textTransform: 'uppercase',
                  fontWeight: '600',
                }}
              >
                PREVIOUS SESSIONS
              </Text>
              <Pressable onPress={() => setHistoryOpen(false)}>
                <Ionicons name="close" size={20} color={colors.text} />
              </Pressable>
            </View>

            {/* + New Chat CTA */}
            <Pressable
              onPress={handleStartNewChat}
              style={{
                backgroundColor: colors.gold,
                paddingVertical: 12,
                borderRadius: 3,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 18,
              }}
            >
              <Ionicons name="add" size={16} color="#0B0B09" style={{ marginRight: 6 }} />
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  letterSpacing: 1.5,
                  fontWeight: '500',
                  color: '#0B0B09',
                  textTransform: 'uppercase',
                }}
              >
                START NEW CHAT
              </Text>
            </Pressable>

            {/* Simple Line View List */}
            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
              {sessions.length === 0 ? (
                <Text
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 13,
                    color: colors.muted,
                    textAlign: 'center',
                    marginTop: 24,
                  }}
                >
                  No previous chat sessions saved yet.
                </Text>
              ) : (
                sessions.map((s) => {
                  const isCurrent = s.id === session.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => handleSelectSession(s)}
                      style={{
                        paddingVertical: 14,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.line,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text
                          style={{
                            fontFamily: 'serif',
                            fontSize: 14,
                            fontWeight: isCurrent ? '700' : '500',
                            color: isCurrent ? colors.gold : colors.text,
                          }}
                          numberOfLines={1}
                        >
                          {s.title || 'Untitled Studio Session'}
                        </Text>
                        <Text
                          style={{
                            fontFamily: fonts.mono,
                            fontSize: 10,
                            color: colors.muted,
                            marginTop: 3,
                          }}
                        >
                          {new Date(s.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} Â· {s.messages.length} messages
                        </Text>
                      </View>

                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(s.id);
                        }}
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={15} color={colors.muted} />
                      </Pressable>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>

          <Pressable style={{ flex: 1 }} onPress={() => setHistoryOpen(false)} />
        </View>
      </Modal>

      {/* Send Media Sheet */}
      <SendMediaToFrameSheet
        visible={sendMediaId !== null}
        onClose={() => {
          setSendMediaId(null);
          setSendMediaPrompt(null);
          setSendResultUrl(null);
          setSendMime(undefined);
        }}
        mediaId={sendMediaId}
        mediaLabel={sendMediaPrompt || undefined}
        resultUrl={sendResultUrl}
        mime={sendMime}
        frames={frames}
      />
    </KeyboardAvoidingView>
  );
}
