import { notifications } from "@mantine/notifications";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { getErrorText } from "@/api";
import { endSession } from "@/auth";

// The API refused the stored User's access token. A new try gets the same answer.
const isUnauthorized = (error: unknown) => isAxiosError(error) && error.response?.status === 401;

// React Query's default: 3 more tries.
const MAX_RETRIES = 3;

// Every failed request comes through here. A 401 ends the session, for a read and a change alike, with no pop-up
// message. Every other failed change shows its own pop-up message. The API Hooks and the Pages don't show errors of
// changes. A failed read shows in the Page, as the useListTodos query's isError.
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (isUnauthorized(error)) {
        void endSession();
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      if (isUnauthorized(error)) {
        void endSession();
        return;
      }
      notifications.show({ color: "red", message: getErrorText(error) });
    },
  }),
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => !isUnauthorized(error) && failureCount < MAX_RETRIES,
    },
  },
});
