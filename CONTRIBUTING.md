# Contributing to Codnivo

A contribution can be a lesson correction, a reproducible bug report, a test or a change to the simulator. You can submit a documentation fix in GitHub’s editor. For a private security concern, follow [SECURITY.md](SECURITY.md).

## Choose a task

1. Browse [good first issues](https://github.com/vuppurohith10-lab/codnivo/issues?q=is%3Aopen%20is%3Aissue%20label%3A%22good%20first%20issue%22) or [help wanted](https://github.com/vuppurohith10-lab/codnivo/issues?q=is%3Aopen%20is%3Aissue%20label%3A%22help%20wanted%22). Check recent comments and linked pull requests for work already in progress.
2. Leave a short comment about your approach. For a new board, major UI change or lesson reorganization, [open a proposal](https://github.com/vuppurohith10-lab/codnivo/issues/new/choose) first so others can weigh in.
3. Read the [code of conduct](CODE_OF_CONDUCT.md). Keep each pull request focused on one outcome.

## Set up your fork

Fork [Codnivo](https://github.com/vuppurohith10-lab/codnivo/fork). Substitute your GitHub username and pick a branch name that describes the change. Use Node.js 22.23 or later and npm.

```sh
git clone https://github.com/YOUR-USERNAME/codnivo.git
cd codnivo
git remote add upstream https://github.com/vuppurohith10-lab/codnivo.git
git switch -c improve-signal-guide
npm ci
npm run build
npm start
```

Open [the local library](http://127.0.0.1:3000/?page=library). You can work as a guest without API keys. The first build installs the Pi lab dependencies. Rebuild after editing frontend files and restart the server after backend changes. Stop it with Ctrl+C.

## Find the right files

| Change | Start here | Check from the repository root |
| --- | --- | --- |
| Lessons and module challenges | [Courses](src/courses), [module checks](src/data/module-checks.js), [technical notes](src/data/technical-notes.js) | `node tests/academy-test.js` |
| Search, progress and practice | [Learning catalog](src/data/learning-catalog.js), [study logic](src/data/study.js) | `node tests/learning-test.js` |
| 3D circuits and wiring | [Hardware simulator](src/simulators/hardware) | `npm run test:builder` |
| Pin diagnostics, CSV and industry labs | [Diagnostics](src/simulators/hardware/diagnostics.js), [industry labs](src/data/industry-mastery.js) | `node --test tests/industry-diagnostics.test.js` |
| Raspberry Pi 4 | [Pi lab](apps/pi-lab), [course](src/courses/rpi) | `npm run test:rpi` |
| Nivo project setup | [Project builder](src/ai/project-builder.js) | `npm run test:nivo` |

Keep existing lesson and lab IDs stable. Learners use those IDs for saved work. For a curriculum correction, include a small example and a source that explains the behavior. Edit the source or [page generator](scripts/generate-seo.mjs) when changing generated pages. Rebuild and review the tracked output.

## Verify the change

- For code, run `npm run lint` and the relevant check above. Add a regression test when fixing a bug.
- For UI changes, try a narrow phone viewport and a desktop viewport. Use the keyboard and check that labels and focus remain visible. Include screenshots with sample data when useful.
- Browser tests use the built site. Install Chromium with `npx playwright install chromium` for tests that use Playwright’s browser. Some scripts also require Google Chrome on Linux. See the [developer guide](docs/developer-guide.md) and [CI workflow](.github/workflows/checks.yml) for additional checks.
- Review code before running it. The native C test runner executes bundled examples with GCC. Use only trusted examples. Keep load tests local.
- Keep credentials, local databases, learner data and personal recordings out of commits and screenshots.

## Open a pull request

Review the diff and stage only the files you intended to change. The commands below use the example branch above.

```sh
git status --short
git add -p
git diff --cached --check
git diff --cached
git commit -m "Explain how to capture a button press on D2"
git push -u origin improve-signal-guide
```

Use `git add path/to/file` for a new file before committing. Open a pull request from your fork to `vuppurohith10-lab/codnivo` on `main`. Link the issue, explain what changed and share the checks you ran. If a check could not run, say why. Push follow-up edits to the same branch. Contributor pull requests need one approval, resolved conversations and a passing GitHub Actions `test` check on an up-to-date branch. Changes after approval require fresh review.

You retain copyright in your contributions. Submit original core contributions under [AGPL v3 only](LICENSE). Only submit work you have the right to share. See [license scope and third-party notices](LICENSING.md). Credit third-party sources and include any required notices. See [Contributors](CONTRIBUTORS.md) for recognition.

## Propose a lesson without running the site

Use the [lesson form](https://github.com/vuppurohith10-lab/codnivo/issues/new?template=proposal.yml). Preview the Markdown and check each public link before submitting. A reviewer can post the proposed exercise as a comment or link a rendered Markdown file from a fork. Ask a second person to predict the result before reading the answer. Record the tested board or compiler and any untested assumptions. Use only material you can share publicly.

For example, after C arrays, ask learners to [debug a four-slot queue](https://codnivo.in/?lesson=153&tab=notes). Use the C17 example in Notes. Start empty and insert 7, 8 and 9. Predict why 10 fails. Pop 7 and retry. The next reads are 8, 9 and 10. Losing the final item suggests the full check or retry is missing. The exercise models an interrupt with ordinary function calls. Reviewers can compare the [original lesson and assertions](src/data/technical-notes.js) with the compiler output.

Maintainers check teaching order, accuracy, permissions, mobile layout and tests before merging and publishing. Keep existing lesson IDs, checklist keys and saved progress stable. Use [community Q&A](docs/community-qa.md) for questions and the lesson correction form for existing errors.
