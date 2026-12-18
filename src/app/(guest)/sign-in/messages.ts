const messages = {
  credentials: 'The login identifier or password is incorrect. Check both and try again.',
  invalid_input: 'Check the highlighted fields and try again.',
  rate_limited: 'Too many sign-in attempts. Wait a moment and try again.',
  internal_error: 'Something went wrong. Try again.',
} as const;

export function signInMessage(code: string | undefined) {
  if (code && Object.hasOwn(messages, code)) return messages[code as keyof typeof messages];
  return messages.credentials;
}

export type SignInState = {
  message?: string;
  loginError?: string;
  passwordError?: string;
};
