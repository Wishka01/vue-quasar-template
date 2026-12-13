export interface UserSummary {
  id: string;
  name: string;
  email: string;
}

export type SignInResult =
  { ok: true; user: UserSummary } | { ok: false; code: 'invalid_credentials' | 'invalid_input' };
