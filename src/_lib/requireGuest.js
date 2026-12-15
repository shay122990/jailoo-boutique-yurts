import "server-only";
import { auth } from "./auth";

export async function requireGuest() {
  const session = await auth();

  if (!session?.user?.guestId) {
    throw new Error("You must be logged in");
  }

  return session.user.guestId;
}
