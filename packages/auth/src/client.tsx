"use client";

export type { ClientAuthSession } from "./types";

import * as clerk from "./adapters/clerk/client";

export const AuthProvider = clerk.AuthProvider;
export const SignedIn = clerk.SignedIn;
export const SignedOut = clerk.SignedOut;
export const SignInButton = clerk.SignInButton;
export function useAuthSession() {
  return clerk.useAuthSession();
}
