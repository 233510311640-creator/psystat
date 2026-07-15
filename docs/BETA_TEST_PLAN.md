# PsyStat private beta test plan

## Tester profile

- 5–10 psychology students who have completed at least an introductory research-methods or statistics course.
- A mix of questionnaire-analysis confidence levels and desktop/mobile familiarity.
- Testers must use only the supplied fictional dataset. No real participant data is permitted.

## Test instructions

1. Open PsyStat in a current Chromium, Firefox, or WebKit-based browser on a laptop or desktop.
2. Read the private-beta notice and privacy page.
3. Download the fictional example dataset and its codebook.
4. Complete the five tasks without coaching. The observer may clarify the test protocol but must not explain the interface.
5. Think aloud where comfortable. The observer records behaviour, not the tester's dataset or screen contents.
6. Export results and feedback locally. Send files only through the study's approved channel.

## Five core tasks

1. Find the privacy explanation and state whether the dataset leaves the device.
2. Download and inspect the fictional example dataset and codebook.
3. **Upload the example dataset, configure the questionnaire, reverse four items, create a total score, run reliability analysis, and export the result without receiving assistance.**
4. Identify which participants fail the 80% completion rule and explain one reliability warning or limitation.
5. Reset the analysis, confirm the file is no longer shown, and export the beta-feedback form as JSON without entering sensitive data.

## Observation checklist

- [ ] Finds the example download without assistance
- [ ] Understands CSV/XLSX support and local processing
- [ ] Reviews structural warnings before continuing
- [ ] Correctly distinguishes demographic and questionnaire variables
- [ ] Applies missing code 99
- [ ] Selects Stress_1 through Stress_10 only
- [ ] Sets response range to 1–5
- [ ] Reverses Stress_4, Stress_5, Stress_7, and Stress_8
- [ ] Sets the 80% threshold and creates a total score
- [ ] Notices excluded/out-of-range rows in preview
- [ ] Reaches reliability results and notices valid N/warnings
- [ ] Exports the requested result
- [ ] Uses help content, if needed, without observer coaching
- [ ] Resets successfully
- [ ] Avoids entering research data in feedback
- [ ] Completes at 200% browser zoom and/or narrow viewport without a blocker

Record time on task, wrong turns, hesitations longer than 10 seconds, terminology questions, errors encountered, and whether recovery was independent.

## Interview questions

1. What did you think PsyStat would do before you uploaded the file?
2. Which step felt least clear, and what did you expect to happen?
3. How confident are you that missing codes and reverse scoring were applied correctly? Why?
4. What did Cronbach's alpha and the item diagnostics mean to you?
5. Which warning or limitation was most useful?
6. Did the export contain what you expected?
7. What would prevent you from using PsyStat for coursework?
8. What one change would improve the workflow most?

## Bug-report template

```text
Title:
Date/time and time zone:
Browser and version:
Operating system:
Viewport/device:
Task and step:
Expected result:
Actual result:
Exact visible error text (do not include data):
Can it be reproduced with the fictional example dataset? Yes / No
Reproduction steps using only the fictional dataset:
Severity: S1 / S2 / S3 / S4
Screenshot attached? Yes / No (inspect for sensitive data first)
```

## Severity definitions

- **S1 Critical:** Data exposure, corrupted export presented as valid, or a crash/blocker with no safe workaround in the core task. Stop testing and escalate immediately.
- **S2 High:** A core task cannot be completed, or results/settings are materially misleading, but no exposure is observed.
- **S3 Medium:** The task can be completed with a workaround; confusing behaviour causes repeated errors or loss of time.
- **S4 Low:** Cosmetic, wording, or minor accessibility issue that does not block completion.

## Success criteria

- At least 80% of testers complete the core end-to-end task without assistance.
- At least 90% correctly configure all ten items, four reverse-scored items, missing code 99, range 1–5, and 80% threshold.
- Median core-task time is 15 minutes or less after the dataset is downloaded.
- Every tester can explain that processing is local and that alpha does not establish validity.
- No S1 issue; no unresolved S2 issue affecting the core workflow.
- All testers export a result and reset state; at least 80% export feedback independently.
- Automated lint, TypeScript, unit, Playwright, accessibility, and production-build checks pass on the release candidate.
