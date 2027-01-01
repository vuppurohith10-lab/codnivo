// SPDX-License-Identifier: AGPL-3.0-only
// The exact HTTPS origin of this deployment. Independent hosts should set
// their own origin and identity before building. Never derive this from Host.
export const siteOrigin = "https://codnivo.in";
export const redirectOrigin = "https://www.codnivo.in";

export function isSiteOrigin(origin, allowLocal = true) {
  return (
    origin === siteOrigin ||
    (allowLocal &&
      /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(
        origin,
      ))
  );
}
