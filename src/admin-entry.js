// SPDX-License-Identifier: AGPL-3.0-only
import { siteReady } from "./site-guard.js";

if (siteReady) import("./components/Admin.jsx");
