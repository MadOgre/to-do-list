import type { FC, ReactNode } from "react";
import { Navigate } from "react-router";

import { useSessionEnded, useSignInStatus } from "@/auth";
// From its own file, not the `@/components` barrel, which re-exports this file too.
import { PageLoader } from "@/components/PageLoader/PageLoader";
import type { SignInPageState } from "@/types";

export interface SignInRequiredProps {
  children: ReactNode;
}

// Shows its children only to a signed-in person. A signed-out person goes to the Sign-in Page, before the children
// render, so they send no request. When the session ends on this screen, the Sign-in Page says so.
export const SignInRequired: FC<SignInRequiredProps> = ({ children }) => {
  const status = useSignInStatus();
  const sessionEnded = useSessionEnded();

  if (status === "loading") {
    return <PageLoader />;
  }
  if (status === "signed-out") {
    const signInPageState: SignInPageState = { sessionEnded };
    return <Navigate to="/sign-in" replace state={signInPageState} />;
  }
  return children;
};
