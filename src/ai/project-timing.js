// SPDX-License-Identifier: AGPL-3.0-only
// A blink cycle contains two states. Other projects refresh once per delay.
export function readTiming(text, blink = false) {
  const pattern =
    /(?:[+\-−]\s*)?(?:\d+(?:\.\d+)?|\.\d+)\s*(?:milliseconds?|ms|seconds?|secs?|s|hz)\b/gi;
  const matches = [...text.matchAll(pattern)].filter(
    ([raw]) => blink || !/hz$/i.test(raw),
  );
  if (!matches.length) return null;
  const [raw] = matches[0];
  const invalid = { raw, ms: "" };
  // Never pick a number out of a range, a malformed decimal or two durations.
  const prefix = text.slice(0, matches[0].index);
  if (
    matches.length !== 1 ||
    /[\w.,/+\-−]$/.test(prefix) ||
    /\d\s*(?:to|or|[/–-])\s*$/i.test(prefix)
  )
    return invalid;
  const amount = parseFloat(raw.replace(/\s/g, "").replace("−", "-"));
  const unit = raw.match(/[a-z]+$/i)[0].toLowerCase();
  const ms =
    unit === "hz"
      ? 500 / amount
      : unit.startsWith("s")
        ? 1000 * amount
        : amount;
  if (!Number.isFinite(ms)) return invalid;
  if (ms < 100 || ms > 5000) return { raw, ms };
  return { raw, ms: Math.round(ms) };
}
