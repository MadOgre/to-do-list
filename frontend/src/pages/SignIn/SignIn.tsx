import { Button, Card, Image, Text, Title } from "@mantine/core";
import type { FC } from "react";
import { Navigate } from "react-router";

import { useSignInStatus } from "@/auth";
import { PageLayout, PageLoader } from "@/components";
import { googleIcon } from "@/images";

import classes from "./SignIn.module.scss";

// The Page where a signed-out person signs in. A signed-in person has nothing to do here, and goes to the to-do screen.
export const SignIn: FC = () => {
  const status = useSignInStatus();

  if (status === "loading") {
    return <PageLoader />;
  }
  if (status === "signed-in") {
    return <Navigate to="/" replace />;
  }
  return (
    <PageLayout className={classes.column}>
      <Card shadow="card" className={classes.card}>
        <Title order={2} className={classes.title}>Sign in</Title>
        <Text fz="inherit" className={classes.text}>Pick up your todos on any device.</Text>
        <Button
          fullWidth
          leftSection={<Image src={googleIcon} alt="" className={classes.googleIcon} />}
          classNames={{ root: classes.button, section: classes.buttonSection }}
        >
          Continue with Google
        </Button>
      </Card>
    </PageLayout>
  );
};
