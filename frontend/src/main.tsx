// Mantine's styles load in the packages section, the core styles first, before any `@/` import that brings in our styles
// (global.scss, and the Pages' SCSS modules through the routes). Our rules then come after Mantine's in the CSS
// and win where they overlap.
import { MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import "@mantine/notifications/styles.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "react-oidc-context";
import { RouterProvider } from "react-router/dom";

import { userManager } from "@/auth";
import { queryClient } from "@/query-client";
import { router } from "@/routes";
import "@/styles/global.scss";
import { cssVariablesResolver, theme } from "@/theme";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* "auto" starts from the OS setting; Mantine's default manager remembers the choice in localStorage. */}
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      {/* Renders the pop-up messages that `notifications.show` opens: one for each failed change (see query-client.ts). */}
      <Notifications />
      {/* Renders the dialogs that `modals.openConfirmModal` opens. */}
      <ModalsProvider>
        <QueryClientProvider client={queryClient}>
          {/* Loads the stored User and gives it to useAuth(). Its settings are in auth/user-manager.ts. The SignInCallback
              Page handles the return from Cognito, so the provider skips its own callback step, which loads no stored User
              after a failed callback. */}
          <AuthProvider userManager={userManager} skipSigninCallback>
            <RouterProvider router={router} />
          </AuthProvider>
          {/* Rendered only in development; production builds get an empty stub. */}
          <ReactQueryDevtools />
        </QueryClientProvider>
      </ModalsProvider>
    </MantineProvider>
  </StrictMode>,
);
