// SPDX-License-Identifier: AGPL-3.0-only
import { siteReady } from "../../../src/site-guard.js";

if (siteReady) import("./shell.jsx");
