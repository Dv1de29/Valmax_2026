import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import { ROUTES } from '@/navigation/routes';
import { useAppDispatch } from '@/store';
import { logIn } from '@/store/auth/auth.thunks';
import { ElevatedButton, TextField, type TextFieldRef } from '@/ui-components';

import { EMAIL_PATTERN, toAuthFormErrors } from './auth-errors';
import { AuthFormLayout } from './components/auth-form-layout';
import { AuthSwitchLink } from './components/auth-switch-link';

type Field = 'email' | 'password';

function validate(email: string, password: string): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

/**
 * Email + password sign-in. On success the root layout's guard swaps to the tabs,
 * so there's no navigation here.
 */
export function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const passwordRef = useRef<TextFieldRef>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    const errors = validate(email, password);
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await dispatch(logIn({ email: email.trim(), password }));
      // On success this screen unmounts, so there's nothing to reset.
    } catch (error) {
      const result = toAuthFormErrors<Field>(error);
      setFieldErrors(result.fieldErrors);
      setFormError(result.formError);
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormLayout
      title="Welcome back"
      subtitle="Log in to continue to Valmax."
      formError={formError}
      footer={
        <>
          <AuthSwitchLink
            prompt="Don't have an account?"
            action="Sign up"
            disabled={isSubmitting}
            onPress={() => router.push(ROUTES.register)}
          />
          {/* Dev tools (map, colors, backend check) without logging in or a running backend. */}
          {__DEV__ && (
            <AuthSwitchLink
              prompt="Dev build?"
              action="Developer menu"
              disabled={isSubmitting}
              onPress={() => router.push(ROUTES.developer)}
            />
          )}
        </>
      }>
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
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
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        error={fieldErrors.password}
        editable={!isSubmitting}
      />
      <ElevatedButton isFullWidth isLoading={isSubmitting} onPress={submit}>
        Log in
      </ElevatedButton>
    </AuthFormLayout>
  );
}
