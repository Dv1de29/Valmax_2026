import { useState } from 'react';

import { ThemedText } from '@/components/ThemedText';
import { ApiError, apiErrorMessage } from '@/services/api/api-error';
import { BottomSheet, ElevatedButton, TextField, type TextFieldProps } from '@/ui-components';

export interface SingleFieldSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description: string;
  label: string;
  submitLabel: string;
  /** Message when the trimmed value is empty. */
  emptyError: string;
  /** Message when the request fails without a more specific one. */
  failureMessage: string;
  /** Request field whose `validation_failed` message goes under the input. */
  fieldName: string;
  /** Sends the trimmed value; rejects with the API error, which shows under the input. */
  onSubmit: (value: string) => Promise<void>;
  /** Extra input settings (placeholder, maxLength, autoCapitalize, …). */
  inputProps?: Omit<TextFieldProps, 'label' | 'value' | 'onChangeText' | 'error' | 'ref'>;
  /** Shown under the input when there's no error (e.g. a character counter). */
  hint?: (value: string) => string;
  showCloseButton?: boolean;
}

/**
 * A drawer with one text field and a submit button, used to create or join a squad.
 * Starts empty every time it opens and stays open while the request runs.
 */
export function SingleFieldSheet({
  visible,
  onClose,
  title,
  description,
  label,
  submitLabel,
  emptyError,
  failureMessage,
  fieldName,
  onSubmit,
  inputProps,
  hint,
  showCloseButton,
}: SingleFieldSheetProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const trimmed = value.trim();

  // Start empty every time the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setValue('');
      setError(null);
    }
  }

  const submit = async () => {
    if (!trimmed) {
      setError(emptyError);
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (cause) {
      const fieldError = cause instanceof ApiError ? cause.fieldErrors[fieldName] : undefined;
      setError(fieldError ?? apiErrorMessage(cause, failureMessage));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      title={title}
      onClose={onClose}
      isDismissDisabled={isSubmitting}
      showCloseButton={showCloseButton}>
      <ThemedText themeColor="secondary">{description}</ThemedText>
      <TextField
        autoFocus
        returnKeyType="done"
        {...inputProps}
        label={label}
        value={value}
        onChangeText={(text) => {
          setValue(text);
          if (error) setError(null);
        }}
        onSubmitEditing={() => void submit()}
        editable={!isSubmitting}
        error={error}
      />
      {hint && !error ? (
        <ThemedText type="small" themeColor="secondary">
          {hint(trimmed)}
        </ThemedText>
      ) : null}
      <ElevatedButton isFullWidth isLoading={isSubmitting} disabled={!trimmed} onPress={() => void submit()}>
        {submitLabel}
      </ElevatedButton>
    </BottomSheet>
  );
}
