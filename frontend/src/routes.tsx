import { createBrowserRouter } from "react-router";

import { SignInRequired } from "@/components";
import { Home, NotFound, SignIn } from "@/pages";

// Data-mode router. Only the to-do screen needs a sign-in.
export const router = createBrowserRouter([
  { path: "/", element: <SignInRequired><Home /></SignInRequired> },
  { path: "/sign-in", element: <SignIn /> },
  { path: "*", element: <NotFound /> },
]);
