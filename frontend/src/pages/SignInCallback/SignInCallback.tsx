import { type FC, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router";

import { userManager, useSignInStatus } from "@/auth";
import { PageLoader } from "@/components";
import type { SignInPageState } from "@/types";

type CallbackResult = "pending" | "succeeded" | "failed";

// The Page at /auth/callback, where Cognito sends the browser back after Google. The library checks the state, and
// exchanges the code for the tokens. The redirect to the next Page removes the code and the state from the address.
export const SignInCallback: FC = () => {
  const [result, setResult] = useState<CallbackResult>("pending");
  const status = useSignInStatus();
  // A ref, so the callback runs once, also when StrictMode runs the effect twice: the library deletes the stored state
  // on the first run.
  const callbackStarted = useRef(false);

  useEffect(() => {
    if (callbackStarted.current) {
      return;
    }
    callbackStarted.current = true;
    void userManager.signinRedirectCallback().then(
      () => setResult("succeeded"),
      () => setResult("failed"),
    );
  }, []);

  if (result === "pending" || status === "loading") {
    return <PageLoader />;
  }
  // A failed callback keeps the stored User, so a signed-in person stays signed in, with no text.
  if (result === "failed" && status === "signed-out") {
    const signInPageState: SignInPageState = { signInFailed: true };
    return <Navigate to="/sign-in" replace state={signInPageState} />;
  }
  return <Navigate to="/" replace />;
};
