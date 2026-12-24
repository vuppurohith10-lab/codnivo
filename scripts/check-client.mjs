import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const names = [
  "ADMIN_GOOGLE_EMAIL",
  "PROGRESS_KEY",
  "PROGRESS_PREVIOUS_KEY",
  "OTP_SECRET",
  "RESEND_API_KEY",
  "ACCOUNT_PROXY_SECRET",
  "SMTP_PASS",
];
const secrets = names
  .filter((name) => name !== "ADMIN_GOOGLE_EMAIL") // The support address is also public.
  .map((name) => process.env[name])
  .filter((value) => value?.length >= 12);
for (const name of names) {
  if (process.env["VITE_" + name])
    throw Error("A private key was assigned a public Vite variable");
}
export function checkClient(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      checkClient(file);
      continue;
    }
    if (!/\.(?:m?js|map|css|html|json|webmanifest|txt|xml)$/i.test(file))
      continue;
    const contents = readFileSync(file, "utf8");
    if (
      [...names, ...secrets].some((secret) => contents.includes(secret)) ||
      /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/.test(contents)
    ) {
      throw Error(
        "Private credentials or server configuration in a browser asset. Build stopped.",
      );
    }
  }
}
