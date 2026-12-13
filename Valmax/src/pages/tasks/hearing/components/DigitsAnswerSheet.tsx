import { useEffect, useState } from 'react';

import { ThemedText } from '@/components/ThemedText';
import { BottomSheet, ElevatedButton, TextField } from '@/ui-components';

import { HEARING } from '../hearing-strings';

const DIGIT_COUNT = 3;

type DigitsAnswerSheetProps = {
  visible: boolean;
  isLastRound: boolean;
  onSubmit: (answer: string) => void;
};

/**
 * The drawer that opens after each round's sound: a number field for the three digits heard. It can't be
 * dismissed (every round needs an answer); "Stop the test" on the screen behind it ends the test.
 */
export function DigitsAnswerSheet({ visible, isLastRound, onSubmit }: DigitsAnswerSheetProps) {
  const [answer, setAnswer] = useState('');
  const isComplete = answer.length === DIGIT_COUNT;

  useEffect(() => {
    if (visible) setAnswer('');
  }, [visible]);

  const submit = () => {
    if (isComplete) onSubmit(answer);
  };

  return (
    <BottomSheet visible={visible} title={HEARING.answerTitle} onClose={() => {}} isDismissDisabled>
      <TextField
        label={HEARING.answerLabel}
        value={answer}
        onChangeText={(text) => setAnswer(text.replace(/\D/g, '').slice(0, DIGIT_COUNT))}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={DIGIT_COUNT}
        placeholder={HEARING.answerPlaceholder}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <ThemedText type="small" themeColor="secondary">
        {HEARING.answerHelp}
      </ThemedText>
      <ElevatedButton isFullWidth disabled={!isComplete} onPress={submit}>
        {isLastRound ? HEARING.finish : HEARING.nextRound}
      </ElevatedButton>
    </BottomSheet>
  );
}
