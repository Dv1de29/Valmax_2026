import { ApiError, apiErrorMessage } from '@/services/api/api-error';

export interface AuthFormErrors<Field extends string> {
  fieldErrors: Partial<Record<Field, string>>;
  formError: string | null;
}

/**
 * Turns a failed login/register request into messages for the form:
 * - `validation_failed`: each backend field message under its field
 * - codes listed in `fieldForCode` (e.g. `email_taken` → `email`): message under that field
 * - offline: a connection message; anything else: the server's message or a fallback
 */
export function toAuthFormErrors<Field extends string>(
  error: unknown,
  fieldForCode: Partial<Record<string, Field>> = {},
): AuthFormErrors<Field> {
  if (error instanceof ApiError) {
    if (error.code === 'validation_failed') {
      return { fieldErrors: error.fieldErrors as Partial<Record<Field, string>>, formError: null };
    }
    const field = error.code ? fieldForCode[error.code] : undefined;
    if (field) {
      return { fieldErrors: { [field]: apiErrorMessage(error, '') } as Partial<Record<Field, string>>, formError: null };
    }
    if (error.isNetworkError) {
      return { fieldErrors: {}, formError: "Can't reach the server. Check your connection and try again." };
    }
  }
  return { fieldErrors: {}, formError: apiErrorMessage(error, 'Something went wrong. Please try again.') };
}

export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
/** Same rule as the backend's `RegisterRequest.username`. */
export const USERNAME_PATTERN = /^[A-Za-z0-9._]{3,30}$/;
/** BCrypt limit on the backend. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
