import { Center, Loader } from "@mantine/core";
import type { FC } from "react";

// From its own file, not the `@/components` barrel, which re-exports this file too.
import { PageLayout } from "@/components/PageLayout/PageLayout";

// Shown while the sign-in library loads the stored User: the page's background and header, with a Loader where the
// card goes.
export const PageLoader: FC = () => (
  <PageLayout>
    <Center>
      <Loader />
    </Center>
  </PageLayout>
);
