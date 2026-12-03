import { useEffect, useRef, useState } from "react";
import { useAuth } from "react-oidc-context";

import { endSession } from "./session-end";

export type SignInStatus = "loading" | "signed-in" | "signed-out";

// Whether a person is signed in, for the Pages that depend on it. A stored User whose access token has expired is
// still signed in while its refresh token is valid: the hook renews the access token first, and reports "loading"
// until the renewal ends. A failed renewal ends the session (endSession). The library's automatic renewal runs only
// before the token expires, not after a reload.
export const useSignInStatus = (): SignInStatus => {
  const auth = useAuth();
  const { isAuthenticated, isLoading, user } = auth;
  // A ref, so the renewal starts once, also when StrictMode runs the effect twice.
  const renewalStarted = useRef(false);
  const [renewalEnded, setRenewalEnded] = useState(false);
  const canRenew = !isAuthenticated && Boolean(user?.refresh_token);

  useEffect(() => {
    if (isLoading || !canRenew || renewalStarted.current) {
      return;
    }
    renewalStarted.current = true;
    // signinSilent uses the refresh token. It never rejects: on a failure it returns null, and puts the error into
    // auth.error. A failed renewal ends the session before the hook reports "signed-out", so the Page knows why.
    void auth.signinSilent().then(async (renewedUser) => {
      if (!renewedUser) {
        await endSession();
      }
      setRenewalEnded(true);
    });
  }, [auth, canRenew, isLoading]);

  if (isLoading) {
    return "loading";
  }
  if (isAuthenticated) {
    return "signed-in";
  }
  if (canRenew && !renewalEnded) {
    return "loading";
  }
  return "signed-out";
};
