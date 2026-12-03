import { useQueryClient } from "@tanstack/react-query";

import { cognitoClientId, cognitoDomain, userManager } from "./user-manager";

// After this, "Sign out" goes on as after a failed revoke.
const REVOKE_TIMEOUT_MS = 5000;

// A plain request, not the library's revokeTokens: that one has no timeout of its own, and it stores the User again
// after the revoke, so a late answer could bring back the deleted stored User.
const revokeRefreshToken = async (refreshToken: string) => {
  await fetch(`${cognitoDomain}/oauth2/revoke`, {
    method: "POST",
    body: new URLSearchParams({ token: refreshToken, client_id: cognitoClientId }),
    signal: AbortSignal.timeout(REVOKE_TIMEOUT_MS),
  });
};

// Sends the browser to Cognito's /logout, which ends Cognito's session and sends the browser back to the Sign-in Page.
const goToCognitoLogout = () => {
  const logoutUrl = new URL(`${cognitoDomain}/logout`);
  logoutUrl.searchParams.set("client_id", cognitoClientId);
  logoutUrl.searchParams.set("logout_uri", `${window.location.origin}/sign-in`);
  window.location.assign(logoutUrl);
};

// Ends the User's Sign In on this browser. The cache goes first, so one person's Todos never show for the next person
// on the same tab. Only /logout ends Cognito's session: without it, "Continue with Google" would sign the same person
// in again with no Google screen.
export const useSignOut = () => {
  const queryClient = useQueryClient();

  return async () => {
    queryClient.clear();
    const user = await userManager.getUser();
    if (user?.refresh_token) {
      try {
        await revokeRefreshToken(user.refresh_token);
      } catch {
        // A failed or timed-out revoke doesn't stop "Sign out": the stored User still goes, and /logout still ends
        // Cognito's session.
      }
    }
    await userManager.removeUser();
    goToCognitoLogout();
  };
};
