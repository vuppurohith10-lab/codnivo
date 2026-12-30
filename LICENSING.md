# Codnivo licensing

## Public core

Effective 30 December 2026, the combined public core and new original contributions to it are offered under the [GNU Affero General Public License, version 3 only](LICENSE) (AGPL-3.0-only), unless marked otherwise. This release changes the site interfaces and build to publish source and license notices. The Git history records the dates and authors of changes.

The [earlier snapshot through 3e9e5d1](https://github.com/vuppurohith10-lab/codnivo/tree/3e9e5d1d82da2e5abdfb15ab1746a3ec4db48ef1) remains available on its original terms. Its ISC-covered material retains the [original ISC notice](LICENSES/ISC.txt). Keep that notice in copies containing it. This transition does not withdraw prior permissions.

You may run the core locally, fork it and use it commercially. When distributing covered work, follow the license's notice, licensing and corresponding source requirements. If you modify the program and users interact with your version over a network, prominently offer those users its corresponding source free of charge under section 13. Include the scripts needed to build and install it. Preserve the notices for separately licensed material.

## Publishing a build

Run `npm run build` from a clean checkout of a published commit. The site links to `/source`, with a revision-specific archive and build instructions. A fork on GitHub can set `SOURCE_REPOSITORY=owner/repository` and `SOURCE_REVISION` to the full published commit hash. For other hosting, adapt [the source page generator](scripts/source-page.mjs) to serve your complete source. Verify the archive is public, corresponds to the deployed files and stays available. An upstream link alone is insufficient for a modified build. Never publish secrets, user records or private configuration.

## Separate works

- The Linux guest and firmware retain their own terms. See the [guest notices](apps/pi-lab/public/linux/NOTICE.txt) and [corresponding source and build recipes](https://github.com/vuppurohith10-lab/codnivo/releases/tag/linux-guest-v1).
- The unmodified Pyodide distribution is separate. See [MPL 2.0](LICENSES/MPL-2.0.txt), [upstream sources](https://github.com/pyodide/pyodide) and the version in the Pi lockfile. Python wheels in apps/pi-lab/wheels retain their bundled notices.
- See the [site font](public/fonts/OFL.txt), [Pi font](apps/pi-lab/public/fonts/OFL.txt), [YuNet](apps/pi-lab/public/models/face_detection_yunet.LICENSE.txt) and [NanoDet](apps/pi-lab/public/models/object_detection_nanodet.LICENSE.txt) notices.
- Dependencies, included toolchains and external resources retain their upstream terms. The site build collects production package notices from both lockfiles. Review upstream terms when changing dependencies or redistributing a bundle.

## Name and logo

Use the Codnivo name to identify the project, give credit and describe compatibility. Clearly identify independently operated forks and services. Please use your own name and logo when branding them. Do not imply official operation, sponsorship or endorsement without permission. This guidance does not restrict software rights under the licenses above or claim a registered trademark.
