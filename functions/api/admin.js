import { siteOrigin } from "../../src/site-policy.js";
import { readPost } from "../../server/request-policy.js";
import { initializeAccounts } from "../../server/cloud-accounts.js";
import { adminRequest } from "../../server/admin-access.js";

export async function onRequest({ request, env }) {
  // Keep the administrative session on the canonical production host.
  if (
    new URL(request.url).origin !== siteOrigin ||
    request.headers.get("origin") !== siteOrigin
  )
    return Response.json({ error: "Access denied." }, { status: 403 });
  const input = await readPost(request);
  if (input.error) return input.error;
  try {
    return await adminRequest(request, env, input.body, initializeAccounts);
  } catch {
    return Response.json({ error: "Dashboard unavailable." }, { status: 503 });
  }
}
