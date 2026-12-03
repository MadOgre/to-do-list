import { UserManager, WebStorageStateStore } from "oidc-client-ts";

const readCognitoSetting = (name: string, value: string | undefined) => {
  if (!value) {
    throw new Error(`${name} must be set in frontend/.env.local (see docs/local-development.md)`);
  }
  return value;
};

export const cognitoDomain = readCognitoSetting("VITE_COGNITO_DOMAIN", import.meta.env.VITE_COGNITO_DOMAIN);
export const cognitoClientId = readCognitoSetting("VITE_COGNITO_CLIENT_ID", import.meta.env.VITE_COGNITO_CLIENT_ID);

// The one UserManager of oidc-client-ts. <AuthProvider> runs the sign-in with it, and apiClient reads the access token
// from it.
export const userManager = new UserManager({
  // The library builds the stored User's localStorage key from the authority and the client ID.
  authority: cognitoDomain,
  client_id: cognitoClientId,
  redirect_uri: `${window.location.origin}/auth/callback`,
  scope: "openid email profile",
  // Cognito's endpoints on its domain, given here so that the library never sends a discovery request.
  metadata: {
    authorization_endpoint: `${cognitoDomain}/oauth2/authorize`,
    token_endpoint: `${cognitoDomain}/oauth2/token`,
  },
  // Renews the access token shortly before it expires.
  automaticSilentRenew: true,
  // localStorage, so a reload or a new tab finds the stored User (the library's default is sessionStorage).
  userStore: new WebStorageStateStore({ store: window.localStorage }),
});
