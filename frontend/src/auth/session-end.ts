import { useEffect, useState } from "react";

import { userManager } from "./user-manager";

type SessionEndListener = () => void;

const sessionEndListeners = new Set<SessionEndListener>();

// Ends the session when the stored tokens are useless: deletes the stored User. "Sign out" doesn't use it, so a
// session that ends here can be told apart from a sign-out, and the Sign-in Page can say why.
export const endSession = async () => {
  // The listeners run first, so a Page knows why the stored User is gone when it next renders.
  for (const listener of sessionEndListeners) {
    listener();
  }
  await userManager.removeUser();
};

// The library's automatic renewal, before the access token expires, reports its failure only through this event.
userManager.events.addSilentRenewError(() => {
  void endSession();
});

// Whether the session ended while the calling component is on the screen.
export const useSessionEnded = () => {
  const [sessionEnded, setSessionEnded] = useState(false);

  useEffect(() => {
    const listener = () => setSessionEnded(true);
    sessionEndListeners.add(listener);
    return () => {
      sessionEndListeners.delete(listener);
    };
  }, []);

  return sessionEnded;
};
