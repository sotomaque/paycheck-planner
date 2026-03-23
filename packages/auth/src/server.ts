export type { AuthSession } from "./types";

import * as clerk from "./adapters/clerk/server";

/**
 * Returns the current user's session from the server context (RSC / API route).
 * Returns `{ userId: null }` when no user is authenticated.
 */
export async function getServerSession() {
  return clerk.getServerSession();
}
