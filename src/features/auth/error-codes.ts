/** Códigos de negocio de calidoc-api que maneja el flujo de autenticación. */
export const AuthErrorCode = {
  OtpEmailRegistered: "AUTH_OTP_EMAIL_REGISTERED",
  OtpExpiredOrNotRequested: "AUTH_OTP_EXPIRED_OR_NOT_REQUESTED",
  OtpAttemptsExceeded: "AUTH_OTP_ATTEMPTS_EXCEEDED",
  OtpCodeIncorrect: "AUTH_OTP_CODE_INCORRECT",
  InvalidCredentials: "AUTH_INVALID_CREDENTIALS",
  AccountNotActive: "AUTH_ACCOUNT_NOT_ACTIVE",
  AccountLocked: "AUTH_ACCOUNT_LOCKED",
  ProviderTokenInvalid: "AUTH_PROVIDER_TOKEN_INVALID",
  ExternalAccountNotFound: "AUTH_EXTERNAL_ACCOUNT_NOT_FOUND",
  EmailNotVerifiedProvider: "AUTH_EMAIL_NOT_VERIFIED_PROVIDER",
  ResetLimitReached: "AUTH_RESET_LIMIT_REACHED",
  ResetTokenInvalid: "AUTH_RESET_TOKEN_INVALID",
  ResetTokenExpired: "AUTH_RESET_TOKEN_EXPIRED",
  ResetTokenUsed: "AUTH_RESET_TOKEN_USED",
} as const;
