import { UnstyledButton } from "@mantine/core";
import type { FC } from "react";

import { useSignOut } from "@/auth";

import classes from "./SignOutButton.module.scss";

export const SignOutButton: FC = () => {
  const signOut = useSignOut();

  return (
    <UnstyledButton className={classes.button} onClick={() => void signOut()}>
      <span className={classes.label}>Sign out</span>
    </UnstyledButton>
  );
};
