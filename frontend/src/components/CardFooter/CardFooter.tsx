import type { FC, ReactNode } from "react";

import classes from "./CardFooter.module.scss";

export interface CardFooterProps {
  children: ReactNode;
}

// The strip at the bottom of a Page's card, under a top border, with the link or links that lead on to another Page.
export const CardFooter: FC<CardFooterProps> = ({ children }) => (
  <footer className={classes.footer}>{children}</footer>
);
