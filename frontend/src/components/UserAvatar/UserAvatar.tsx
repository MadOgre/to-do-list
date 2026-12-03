import { Avatar, Tooltip } from "@mantine/core";
import type { FC } from "react";
import { useAuth } from "react-oidc-context";

import classes from "./UserAvatar.module.scss";

// Splits text into the characters that a person sees. A flag, an emoji with a skin tone, or a letter and its accent is one
// such character, but several Unicode code points.
const characterSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export const UserAvatar: FC = () => {
  const { user } = useAuth();
  if (!user) {
    return null;
  }
  const { email } = user.profile;
  // An empty name, or a name of only spaces, counts as no name.
  const name = user.profile.name?.trim() ? user.profile.name : undefined;
  const shownName = name ?? email ?? "";
  const [firstCharacter] = characterSegmenter.segment(shownName.trim());
  const tooltip = name ? `${name} · ${email}` : email;

  return (
    <Tooltip label={tooltip}>
      <Avatar role="img" aria-label={`Signed in as ${shownName}`} className={classes.avatar}>
        <span className={classes.letter}>{firstCharacter?.segment.toUpperCase()}</span>
      </Avatar>
    </Tooltip>
  );
};
