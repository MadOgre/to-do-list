import type { FC, ReactNode } from "react";
import { Navigate } from "react-router";

import { useSignInStatus } from "@/auth";
// From its own file, not the `@/components` barrel, which re-exports this file too.
import { PageLoader } from "@/components/PageLoader/PageLoader";

export interface SignInRequiredProps {
  children: ReactNode;
}

// Shows its children only to a signed-in person. A signed-out person goes to the Sign-in Page, before the children
// render, so they send no request.
export const SignInRequired: FC<SignInRequiredProps> = ({ children }) => {
  const status = useSignInStatus();

  if (status === "loading") {
    return <PageLoader />;
  }
  if (status === "signed-out") {
    return <Navigate to="/sign-in" replace />;
  }
  return children;
};
