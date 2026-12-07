import { Alert, Anchor, Button, Card, Image, Text, Title } from "@mantine/core";
import { type FC, useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import { useSessionEnded, useSignInStatus } from "@/auth";
import { CardFooter, PageLayout, PageLoader } from "@/components";
import { googleIcon } from "@/images";
import type { SignInPageState } from "@/types";

import classes from "./SignIn.module.scss";

// The Page where a signed-out person signs in. A signed-in person has nothing to do here, and goes to the to-do screen.
export const SignIn: FC = () => {
  const auth = useAuth();
  const status = useSignInStatus();
  const location = useLocation();
  const navigate = useNavigate();
  // Each text shows once: the Page keeps the text, and removes it from the history entry, which a reload would read
  // again.
  const [pageState] = useState(() => (location.state as SignInPageState | null) ?? {});
  // Also when the session ends on this Page itself: a failed renewal of an expired stored User.
  const sessionEndedHere = useSessionEnded();
  const sessionEnded = Boolean(pageState.sessionEnded) || sessionEndedHere;

  // Only while the Page shows: for a signed-in person, this navigation would undo the <Navigate> to the to-do screen.
  useEffect(() => {
    if (status === "signed-out" && location.state) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate, status]);

  // With identity_provider, Cognito sends the browser straight on to Google, with no Cognito page in between. Cognito
  // passes prompt=select_account on to Google, which then always shows its account chooser: without it, Google can
  // sign the last account in again with no screen after "Sign out", because "Sign out" doesn't end Google's session.
  const continueWithGoogle = () => {
    void auth.signinRedirect({ extraQueryParams: { identity_provider: "Google" }, prompt: "select_account" });
  };

  if (status === "loading") {
    return <PageLoader />;
  }
  if (status === "signed-in") {
    return <Navigate to="/" replace />;
  }
  return (
    <PageLayout className={classes.column}>
      <Card shadow="card" className={classes.card}>
        <div className={classes.body}>
          <Title order={2} className={classes.title}>Sign in</Title>
          <Text fz="inherit" className={classes.text}>Pick up your todos on any device.</Text>
          {pageState.signInFailed && <Alert color="red">Could not sign you in. Try again.</Alert>}
          {sessionEnded && <Alert color="red">Your session ended. Sign in again.</Alert>}
          <Button
            fullWidth
            leftSection={<Image src={googleIcon} alt="" className={classes.googleIcon} />}
            classNames={{ root: classes.button, section: classes.buttonSection }}
            onClick={continueWithGoogle}
          >
            Continue with Google
          </Button>
        </div>
        <CardFooter>
          Read our <Anchor component={Link} to="/privacy" fz="inherit">Privacy Policy</Anchor>.
        </CardFooter>
      </Card>
    </PageLayout>
  );
};
