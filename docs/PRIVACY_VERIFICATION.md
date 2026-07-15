# Privacy verification

This note describes PsyStat v0.3 private-beta behaviour and the checks that protect its browser-only boundary.

## Data-flow review

- `src/components/upload/upload-screen.tsx` reads user-selected files through browser APIs.
- `src/lib/file-parsing/index.ts` parses CSV/XLS/XLSX content in the browser.
- Workflow data and settings are React state owned by `src/app/workspace/page.tsx`.
- Export functions construct a Blob and click a local object URL; they do not call an API.
- The application has no upload route, database, account, analytics SDK, cookie write, `localStorage` write, or `sessionStorage` write.
- Reset analysis replaces the file, parsed rows, headers, variable configuration, scoring state, reliability state, and navigation request with their empty/default values.

## Automated browser check

`tests/e2e/beta-readiness.spec.ts` uploads the fictional fixture while observing requests. It asserts that:

1. no request method other than GET is made;
2. imported dataset values do not appear in request URLs;
3. imported filename/data are absent from cookies, local storage, and session storage;
4. reset removes the filename and restores the empty workflow.

This check also provides evidence that no dataset values are placed in analytics events because no analytics or other POST request occurs during the workflow.

## Exactly what browser storage contains

PsyStat itself stores no dataset, filename, column name, participant value, scoring setting, result, or feedback in cookies, local storage, or session storage. Framework or hosting infrastructure may use caches and network logs independently; those are outside the in-memory analysis workflow and must not receive dataset values through application requests.

Run the verification with `npm run test:e2e` before each beta release.
