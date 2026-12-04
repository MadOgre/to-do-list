import { Center, Loader } from "@mantine/core";
import type { FC } from "react";

import { PageLayout } from "../PageLayout/PageLayout";

// Shown while the sign-in library loads the stored User: the page's background and header, with a Loader where the
// card goes.
export const PageLoader: FC = () => (
  <PageLayout>
    <Center>
      <Loader />
    </Center>
  </PageLayout>
);
