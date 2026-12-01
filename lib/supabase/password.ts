export type PasswordRuleResult = {
  id: string;
  label: string;
  met: boolean;
};

/**
 * Three password rules matching the Supabase Auth config & PDF p.2:
 * 1) Minimum 8 characters
 * 2) Contains a number
 * 3) Mixed case or a symbol
 */
export function evaluatePassword(password: string): PasswordRuleResult[] {
  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasMixedOrSymbol =
    (/[a-z]/.test(password) && /[A-Z]/.test(password)) || /[^A-Za-z0-9]/.test(password);

  return [
    { id: "length", label: "At least 8 characters", met: hasMinLength },
    { id: "number", label: "Includes a number", met: hasNumber },
    { id: "mixed", label: "Mixed case or a symbol", met: hasMixedOrSymbol },
  ];
}

export function isPasswordValid(password: string): boolean {
  return evaluatePassword(password).every((rule) => rule.met);
}
