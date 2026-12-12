import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import { ROUTES } from '@/navigation/routes';
import type { RegisterPayload } from '@/services/api/api.types';
import { useAppDispatch } from '@/store';
import { signUp } from '@/store/auth/auth.thunks';
import { ElevatedButton, TextField, type TextFieldRef } from '@/ui-components';

import { EMAIL_PATTERN, PASSWORD_MAX, PASSWORD_MIN, toAuthFormErrors, USERNAME_PATTERN } from './auth-errors';
import { AuthFormLayout } from './components/auth-form-layout';
import { AuthSwitchLink } from './components/auth-switch-link';

type Field = keyof RegisterPayload;
type FieldErrors = Partial<Record<Field, string>>;

/** Same rules as the backend's `RegisterRequest`, so most mistakes are caught before sending. */
function validate(form: RegisterPayload): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.displayName.trim()) errors.displayName = 'Enter your name.';
  if (!USERNAME_PATTERN.test(form.username.trim())) {
    errors.username = 'Use 3-30 letters, digits, dots or underscores.';
  }
  if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Enter a valid email.';
  if (form.password.length < PASSWORD_MIN || form.password.length > PASSWORD_MAX) {
    errors.password = `Use ${PASSWORD_MIN}-${PASSWORD_MAX} characters.`;
  }
  return errors;
}

/**
 * Creates an account and signs it in. On success the root layout's guard swaps
 * to the tabs, so there's no navigation here.
 */
export function RegisterPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const usernameRef = useRef<TextFieldRef>(null);
  const emailRef = useRef<TextFieldRef>(null);
  const passwordRef = useRef<TextFieldRef>(null);

  const [form, setForm] = useState<RegisterPayload>({ displayName: '', username: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (field: Field) => (value: string) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async () => {
    const errors = validate(form);
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await dispatch(
        signUp({
          displayName: form.displayName.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      );
      // On success this screen unmounts, so there's nothing to reset.
    } catch (error) {
      const result = toAuthFormErrors<Field>(error, { email_taken: 'email', username_taken: 'username' });
      setFieldErrors(result.fieldErrors);
      setFormError(result.formError);
      setIsSubmitting(false);
    }
  };

  const goToLogin = () => (router.canGoBack() ? router.back() : router.replace(ROUTES.login));

  return (
    <AuthFormLayout
      title="Create your account"
      subtitle="Join Valmax to explore the festival with your friends."
      formError={formError}
      footer={
        <AuthSwitchLink
          prompt="Already have an account?"
          action="Log in"
          disabled={isSubmitting}
          onPress={goToLogin}
        />
      }>
      <TextField
        label="Name"
        value={form.displayName}
        onChangeText={update('displayName')}
        placeholder="How friends will see you"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={60}
        returnKeyType="next"
        onSubmitEditing={() => usernameRef.current?.focus()}
        error={fieldErrors.displayName}
        editable={!isSubmitting}
      />
      <TextField
        ref={usernameRef}
        label="Username"
        value={form.username}
        onChangeText={update('username')}
        placeholder="e.g. festival_fan"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        maxLength={30}
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        error={fieldErrors.username}
        editable={!isSubmitting}
      />
      <TextField
        ref={emailRef}
        label="Email"
        value={form.email}
        onChangeText={update('email')}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={fieldErrors.email}
        editable={!isSubmitting}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={form.password}
        onChangeText={update('password')}
        placeholder={`At least ${PASSWORD_MIN} characters`}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        maxLength={PASSWORD_MAX}
        returnKeyType="go"
        onSubmitEditing={submit}
        error={fieldErrors.password}
        editable={!isSubmitting}
      />
      <ElevatedButton isFullWidth isLoading={isSubmitting} onPress={submit}>
        Create account
      </ElevatedButton>
    </AuthFormLayout>
  );
}
