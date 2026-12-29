# Embedded Q&A pilot

Start each title with a searchable board name such as [Uno], [ESP32], [Pico], [STM32] or [Pi 4]. Add a symptom and the bus or pin. Search for the same combination before posting.

| Space | Participation | Moderation and resolution |
| --- | --- | --- |
| [r/Codnivo](https://www.reddit.com/r/Codnivo/) under the proposed restricted rules | Approved posters start threads. Readers can ask under a weekly question thread. | Moderators review posting requests and pin the weekly thread. The author can edit the post to link the answer or reply with “Solved” and the fix. |
| [GitHub Discussions Q&A](https://docs.github.com/en/discussions) if enabled | People with GitHub accounts and access can ask in the category. | Maintainers moderate categories and duplicates. A question author or authorized moderator can mark the answer. This keeps solutions close to code and issues. |

For a two-week pilot use existing channels and count questions, solved threads and repeated topics. Review moderation effort before deciding whether to enable Discussions. This proposal changes no settings.

## Question template

- Which board, revision, simulator URL and browser?
- Which pins, supply and ground? Include the smallest circuit that shows the problem.
- What minimal code and input reproduce it?
- What did you expect and what appeared instead? What did you already try?
- Remove credentials, Wi-Fi passwords, tokens, private files and personal identifiers before posting.

When a solution exposes a repeatable simulator mismatch, [open a bug](https://github.com/vuppurohith10-lab/codnivo/issues/new?template=bug.yml) with a minimal test. If the result matches the model but a lesson misleads readers, [file a correction](https://github.com/vuppurohith10-lab/codnivo/issues/new?template=lesson.yml) with the exact step and clearer wording. Link the issue back to the public answer. Report security concerns [privately](../SECURITY.md).
