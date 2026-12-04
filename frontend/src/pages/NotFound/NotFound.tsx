import { Anchor, Card, Text, Title } from "@mantine/core";
import type { FC } from "react";
import { useAuth } from "react-oidc-context";
import { Link, Navigate } from "react-router";

import { useSessionEnded } from "@/auth";
import { PageLayout } from "@/components";
import type { SignInPageState } from "@/types";

import classes from "./NotFound.module.scss";

// Shown for any unknown URL, in the same layout as Home: one card, with a link back to the list.
export const NotFound: FC = () => {
  const { isAuthenticated } = useAuth();
  const sessionEnded = useSessionEnded();

  // When the library's automatic renewal fails on this Page, the person goes to the Sign-in Page, which says why.
  // The Page waits until the stored User is gone: before that, the Sign-in Page would send a signed-in person to "/".
  if (sessionEnded && !isAuthenticated) {
    const signInPageState: SignInPageState = { sessionEnded };
    return <Navigate to="/sign-in" replace state={signInPageState} />;
  }
  return (
    <PageLayout>
      <Card shadow="card" className={classes.card}>
        <Title order={2} className={classes.title}>Page not found</Title>
        <Text c="dimmed" fz="inherit" lh="inherit">There is no page at this address.</Text>
        <Anchor component={Link} to="/" fz="inherit" lh="inherit" className={classes.link}>Back to your todos</Anchor>
      </Card>
    </PageLayout>
  );
};
