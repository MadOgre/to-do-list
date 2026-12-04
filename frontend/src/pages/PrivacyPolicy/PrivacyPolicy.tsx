import { Anchor, Card, List, Text, Title } from "@mantine/core";
import type { FC } from "react";
import { Link } from "react-router";

import { useSignInStatus } from "@/auth";
import { CardFooter, PageLayout, PageLoader } from "@/components";

import classes from "./PrivacyPolicy.module.scss";

const CONTACT_ADDRESS = "admin@todos.msemko.com";

const ContactLink: FC = () => (
  <Anchor href={`mailto:${CONTACT_ADDRESS}`} fz="inherit">{CONTACT_ADDRESS}</Anchor>
);

// The short policy at /privacy. Google and visitors read it with no account, so it needs no sign-in. Its footer link
// goes back to where the person came from: the to-do screen for a signed-in person, the Sign-in Page for the rest.
export const PrivacyPolicy: FC = () => {
  const status = useSignInStatus();

  if (status === "loading") {
    return <PageLoader />;
  }
  const back = status === "signed-in" ? { to: "/", text: "Back to todos" } : { to: "/sign-in", text: "Back to sign in" };
  return (
    <PageLayout>
      <Card shadow="card" className={classes.card}>
        <div className={classes.body}>
          <div className={classes.heading}>
            <Title order={2} className={classes.title}>Privacy Policy</Title>
            <Text className={classes.updated}>Last updated: December 3, 2026</Text>
          </div>
          <Text fz="inherit" className={classes.intro}>
            TODO is a small personal project. It keeps only what it needs to show you your own to-do list.
          </Text>

          <section className={classes.section}>
            <Title order={3} className={classes.sectionTitle}>What I store</Title>
            <List fz="inherit" lh="inherit" className={classes.text}>
              <List.Item>Your name and email address, which Google sends when you sign in.</List.Item>
              <List.Item>A user ID that the sign-in service creates for you.</List.Item>
              <List.Item>The to-dos that you create.</List.Item>
              <List.Item>
                A technical log of each request: which action ran and whether it worked. The log keeps no to-do text,
                and it is deleted after 14 days.
              </List.Item>
              <List.Item>
                Emails that you send to <ContactLink />. A copy goes to my inbox, and the stored original is deleted
                after 30 days.
              </List.Item>
            </List>
          </section>

          <section className={classes.section}>
            <Title order={3} className={classes.sectionTitle}>Where it is stored</Title>
            <Text fz="inherit" lh="inherit" className={classes.text}>
              Amazon Web Services stores the data in the United States. Amazon Cognito handles the sign-in. Google
              confirms who you are, and I never see your Google password.
            </Text>
          </section>

          <section className={classes.section}>
            <Title order={3} className={classes.sectionTitle}>What I don&apos;t do</Title>
            <Text fz="inherit" lh="inherit" className={classes.text}>
              No ads, no analytics and no tracking. I don&apos;t sell or share your data with anyone.
            </Text>
          </section>

          <section className={classes.section}>
            <Title order={3} className={classes.sectionTitle}>Your browser</Title>
            <Text fz="inherit" lh="inherit" className={classes.text}>
              Your browser keeps your sign-in and your light or dark theme. Nothing else.
            </Text>
          </section>

          <section className={classes.section}>
            <Title order={3} className={classes.sectionTitle}>Deleting your data</Title>
            <Text fz="inherit" lh="inherit" className={classes.text}>
              Email <ContactLink />, and I will delete your account and your to-dos.
            </Text>
          </section>

          <section className={classes.section}>
            <Title order={3} className={classes.sectionTitle}>Changes</Title>
            <Text fz="inherit" lh="inherit" className={classes.text}>
              If this policy changes, this page shows the new date.
            </Text>
          </section>
        </div>
        <CardFooter>
          <Anchor component={Link} to={back.to} fz="inherit">{back.text}</Anchor>
        </CardFooter>
      </Card>
    </PageLayout>
  );
};
