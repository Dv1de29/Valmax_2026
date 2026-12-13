import { Gift, Map as MapIcon, Music, Send, Swords, UtensilsCrossed, Volume2, VolumeX, X, type LucideIcon } from 'lucide-react-native';
import React, { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ModalSheet } from '../components/ModalSheet';
import type { ConciergeStop, ConciergeStopType } from '../services/aiTypes';
import { FONT, VX } from '../theme';
import { SellyPortrait } from './SellyPortrait';
import { SELLY_LIVE_INTRO, SELLY_LIVE_PROMPTS } from './sellyScript';
import type { SellyLive, SellyTurn } from './useSellyLive';

export interface SellyLiveSheetProps {
  visible: boolean;
  live: SellyLive;
  bottomInset: number;
  onClose: () => void;
  onShowPlan: (stops: ConciergeStop[]) => void;
  onFocusStop: (stops: ConciergeStop[], index: number) => void;
}

const STOP_STYLE: Record<ConciergeStopType, { icon: LucideIcon; color: string; label: string }> = {
  restaurant: { icon: UtensilsCrossed, color: VX.coral, label: 'Restaurant' },
  drop: { icon: Gift, color: VX.amber, label: 'Pachet ascuns' },
  quest: { icon: Swords, color: VX.magenta, label: 'Quest' },
  landmark: { icon: Music, color: VX.cyan, label: 'Scenă' },
};

const SCRIM = 'rgba(5, 5, 8, 0.6)';

export function SellyLiveSheet({ visible, live, bottomInset, onClose, onShowPlan, onFocusStop }: SellyLiveSheetProps) {
  const [draft, setDraft] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const latestSelly = [...live.turns].reverse().find((turn) => turn.role === 'selly');

  const send = (text: string) => {
    if (!text.trim() || live.thinking) return;
    live.ask(text);
    setDraft('');
  };

  return (
    <ModalSheet open={visible} onClose={onClose} bottomInset={bottomInset} background={VX.obsidian} border={VX.lineStrong} scrim={SCRIM} handle={VX.lineStrong} heightRatio={0.86} maxHeight={760}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <SellyPortrait size={44} speaking={live.speaking} />
          <View style={styles.headerText}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>Selly</Text>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE AI</Text>
              </View>
            </View>
            <Text style={styles.subtitle}>{live.speaking ? 'Vorbește...' : 'Co-pilotul tău la Nibiru'}</Text>
          </View>
          <Pressable
            onPress={live.toggleVoice}
            hitSlop={8}
            style={[styles.round, live.voiceOn && styles.roundActive]}
            accessibilityRole="button"
            accessibilityLabel={live.voiceOn ? 'Oprește vocea lui Selly' : 'Pornește vocea lui Selly'}>
            {live.voiceOn ? <Volume2 size={18} color={VX.obsidian} /> : <VolumeX size={18} color={VX.textDim} />}
          </Pressable>
          <Pressable onPress={onClose} hitSlop={8} style={styles.round} accessibilityRole="button" accessibilityLabel="Închide Selly Live">
            <X size={18} color={VX.textDim} />
          </Pressable>
        </View>

        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {live.turns.length === 0 ? (
            <View style={[styles.bubble, styles.sellyBubble]}>
              <Text style={styles.sellyText}>{SELLY_LIVE_INTRO}</Text>
            </View>
          ) : null}
          {live.turns.map((turn) => (
            <Turn key={turn.id} turn={turn} latest={turn.id === latestSelly?.id} onShowPlan={onShowPlan} onFocusStop={onFocusStop} />
          ))}
          {live.thinking ? (
            <View style={[styles.bubble, styles.sellyBubble, styles.thinking]}>
              <ActivityIndicator size="small" color={VX.cyan} />
              <Text style={styles.thinkingText}>Selly se gândește...</Text>
            </View>
          ) : null}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.promptScroll} contentContainerStyle={styles.prompts}>
          {SELLY_LIVE_PROMPTS.map((prompt) => (
            <Pressable
              key={prompt}
              onPress={() => send(prompt)}
              disabled={live.thinking}
              style={({ pressed }) => [styles.prompt, (pressed || live.thinking) && styles.dimmed]}
              accessibilityRole="button">
              <Text style={styles.promptText} numberOfLines={1}>
                {prompt}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => send(draft)}
            placeholder="Întreabă-l pe Selly orice despre Nibiru..."
            placeholderTextColor={VX.textMute}
            returnKeyType="send"
            maxLength={300}
            style={styles.input}
            accessibilityLabel="Întrebare pentru Selly"
          />
          <Pressable
            onPress={() => send(draft)}
            disabled={!draft.trim() || live.thinking}
            style={[styles.send, (!draft.trim() || live.thinking) && styles.dimmed]}
            accessibilityRole="button"
            accessibilityLabel="Trimite întrebarea">
            <Send size={18} color={VX.obsidian} strokeWidth={2.4} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ModalSheet>
  );
}

type TurnProps = {
  turn: SellyTurn;
  latest: boolean;
  onShowPlan: (stops: ConciergeStop[]) => void;
  onFocusStop: (stops: ConciergeStop[], index: number) => void;
};

function Turn({ turn, latest, onShowPlan, onFocusStop }: TurnProps) {
  if (turn.role === 'user') {
    return (
      <View style={[styles.bubble, styles.userBubble]}>
        <Text style={styles.userText}>{turn.text}</Text>
      </View>
    );
  }
  return (
    <View style={styles.sellyBlock}>
      <View style={[styles.bubble, styles.sellyBubble]}>
        <Text style={styles.sellyText}>{turn.text}</Text>
        <Text style={[styles.source, { color: turn.source === 'gemini' ? VX.violet : VX.textMute }]}>{turn.source === 'gemini' ? '✨ Gemini AI' : '⚡ AI Offline'}</Text>
      </View>
      {turn.stops.map((stop, index) => {
        const look = STOP_STYLE[stop.type];
        const Icon = look.icon;
        return (
          <Pressable
            key={stop.id}
            onPress={() => onFocusStop(turn.stops, index)}
            style={({ pressed }) => [styles.stop, pressed && styles.dimmed]}
            accessibilityRole="button"
            accessibilityLabel={`Oprirea ${index + 1}: ${stop.name}, ${stop.subtitle}`}>
            <View style={[styles.stopNumber, { backgroundColor: look.color }]}>
              <Text style={styles.stopNumberText}>{index + 1}</Text>
            </View>
            <View style={styles.stopInfo}>
              <Text style={styles.stopName} numberOfLines={1}>
                {stop.name}
              </Text>
              <Text style={styles.stopSubtitle} numberOfLines={1}>
                {look.label} · {stop.subtitle}
              </Text>
            </View>
            <Icon size={18} color={look.color} />
          </Pressable>
        );
      })}
      {latest && turn.stops.length > 0 ? (
        <Pressable onPress={() => onShowPlan(turn.stops)} style={({ pressed }) => [styles.planButton, pressed && styles.dimmed]} accessibilityRole="button">
          <MapIcon size={18} color={VX.obsidian} strokeWidth={2.4} />
          <Text style={styles.planText}>Arată planul pe hartă</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: VX.line },
  headerText: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: VX.white, fontSize: 20, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 20, paddingHorizontal: 8, borderRadius: 10, backgroundColor: VX.violetSoft, borderWidth: 1, borderColor: VX.violet },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: VX.magenta },
  liveText: { color: VX.white, fontSize: 10, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  subtitle: { color: VX.textDim, fontSize: 12, fontFamily: FONT.body },
  round: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: VX.lineStrong },
  roundActive: { backgroundColor: VX.cyan, borderColor: VX.cyan },
  messages: { paddingHorizontal: 18, paddingVertical: 14, gap: 10 },
  bubble: { maxWidth: '88%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: VX.magenta, borderBottomRightRadius: 6 },
  userText: { color: VX.white, fontSize: 15, lineHeight: 21, fontWeight: '600', fontFamily: FONT.body },
  sellyBlock: { gap: 8 },
  sellyBubble: { alignSelf: 'flex-start', backgroundColor: VX.glass, borderWidth: 1, borderColor: VX.line, borderBottomLeftRadius: 6, gap: 6 },
  sellyText: { color: VX.white, fontSize: 15, lineHeight: 22, fontFamily: FONT.body },
  source: { fontSize: 11, fontWeight: '800', fontFamily: FONT.body },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thinkingText: { color: VX.textDim, fontSize: 14, fontFamily: FONT.body },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: VX.glassSoft, borderWidth: 1, borderColor: VX.line },
  stopNumber: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  stopNumberText: { color: VX.obsidian, fontSize: 14, fontWeight: '900', fontFamily: FONT.display },
  stopInfo: { flex: 1, gap: 2 },
  stopName: { color: VX.white, fontSize: 15, fontWeight: '800', fontFamily: FONT.body },
  stopSubtitle: { color: VX.textDim, fontSize: 12.5, fontFamily: FONT.body },
  planButton: { height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: VX.cyan },
  planText: { color: VX.obsidian, fontSize: 15, fontWeight: '900', fontFamily: FONT.body },
  promptScroll: { flexGrow: 0, borderTopWidth: 1, borderTopColor: VX.line },
  prompts: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  prompt: { height: 34, maxWidth: 300, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center', borderWidth: 1, borderColor: VX.cyan, backgroundColor: 'rgba(85, 221, 245, 0.10)' },
  promptText: { color: VX.white, fontSize: 13, fontWeight: '700', fontFamily: FONT.body },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 12, paddingTop: 2 },
  input: { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 16, color: VX.white, fontSize: 15, backgroundColor: VX.glassSoft, borderWidth: 1, borderColor: VX.lineStrong },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: VX.cyan },
  dimmed: { opacity: 0.5 },
});
