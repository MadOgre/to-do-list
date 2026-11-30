// The errors that say the AWS login is missing or no longer good, for the dev tools that reach AWS.
// The first two: the credentials or the login token can't be loaded. The others: AWS rejects the credentials.
const CREDENTIALS_ERROR_NAMES = [
  "CredentialsProviderError",
  "TokenProviderError",
  "ExpiredTokenException",
  "UnrecognizedClientException",
  "InvalidSignatureException",
];

export const isCredentialsError = (error: unknown) =>
  error instanceof Error && CREDENTIALS_ERROR_NAMES.includes(error.name);
