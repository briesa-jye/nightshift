import { startSession } from "./auth";
import { addApprover, hasWorkspace, stamp, writeWorkspace } from "./store";
import { sampleWorkspace } from "./seed";

/** Open the preview without a login. Keeps a workspace already in this browser, otherwise adds the made-up sample. */
export function enterPreview(user: { name: string; email: string } | null) {
  const who = user ?? { name: "Preview user", email: "preview@nightshift.test" };
  if (!hasWorkspace()) writeWorkspace(sampleWorkspace("Sample Agency", "WA", who.name, "office", stamp().today));
  else addApprover(who.name);
  if (!user) startSession(who);
}
