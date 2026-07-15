# PsyStat security and privacy

Last audited: 16 July 2026. Scope: the source tree and dependencies in this repository, plus a response-header observation of `https://psystat.vercel.app/`. This was a code-focused security audit and hardening pass, not a penetration test.

## Security posture in one paragraph

PsyStat is a static/client-side questionnaire scoring application. Dataset contents are intended to stay within the active browser page, but browser-only processing is not the same as a complete security guarantee. Spreadsheet files are hostile input, the current SheetJS npm package has unresolved high-severity advisories, parsing occurs on the main browser thread, downloaded exports contain research data, and the browser, extensions, operating system, hosting platform, source repository, and user remain separate trust domains.

## Assets being protected

- Dataset cells, headers, filenames, worksheet names, participant identifiers, and demographic variables.
- Variable definitions, missing-value codes, reverse-scoring choices, completion thresholds, scale names, scoring results, reliability results, and feedback.
- Availability and integrity of the browser session and generated exports.
- User trust in the displayed calculations, warnings, privacy statements, and downloaded files.
- The application supply chain, public source repository, and deployment configuration.

## Trust boundaries

1. **User device to browser:** the operating system provides a user-selected `File`. PsyStat trusts neither its name, extension, MIME label, nor contents.
2. **Browser to parsing dependency:** bytes cross into `xlsx`, an external dependency running with page privileges. The library does not execute workbook macros or formula code, but parser defects remain relevant.
3. **Parsed values to React UI:** filenames, sheet names, headers, cells, scale names, and reports remain untrusted. React text nodes, form values, and attributes provide contextual escaping; no HTML rendering API is used.
4. **Analysis state to export:** untrusted strings enter CSV or JSON downloads. CSV requires extra formula neutralisation because spreadsheet applications may execute formula-like cells.
5. **Browser to hosting platform:** ordinary page, script, CSS, and navigation requests reach Vercel. Dataset bytes are not intentionally sent in these requests. Vercel, DNS, TLS, browser extensions, and network infrastructure are outside the application's direct control.
6. **Local repository to public repository/deployment:** anything committed may become public. Secrets and real datasets must never be committed.

## Threat model

### Malicious spreadsheets

Threats include corrupt ZIP/compound files, encrypted workbooks, misleading extensions or MIME labels, formula records, macros, huge sparse ranges, excessive sheets/rows/columns, very long cells, parser edge cases, prototype pollution, and regular-expression denial of service.

Controls:

- Extensions are restricted to `.csv`, `.xlsx`, and `.xls`.
- MIME labels are checked against the extension; empty MIME labels are tolerated because browsers do not always provide one.
- XLSX ZIP and XLS compound-file signatures are checked; binary-looking CSV input is rejected.
- Files over 10 MB and empty files are rejected before full parsing.
- Limits: 20 worksheets, 50,000 participant rows, 500 columns, and 10,000 characters per string cell.
- The first sheet only is converted to the active dataset. Sheet count and range metadata are checked before conversion where possible.
- Formula, HTML, style, file-container, and VBA extraction options are disabled. No workbook formula or macro is executed.
- File reading can be cancelled, and parsing that completes beyond a 15-second budget is rejected. Because `xlsx` parsing is synchronous, a pathological file can still block the main thread before cancellation or the elapsed-time check can run.
- Corrupt, encrypted, empty, and unsupported workbooks produce a generic actionable rejection without logging file data.

Residual risk: `xlsx@0.18.5` has unresolved prototype-pollution and ReDoS advisories in the npm distribution. Input limits reduce exposure but do not prove the parser safe. Replacing or isolating this parser in a worker is recommended before handling sensitive or adversarial data.

### Cross-site scripting

The audit searched source for `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, `eval`, `new Function`, dynamically created scripts, and unsafe Markdown/HTML rendering. None is used by application code. Untrusted values are rendered through React text, textarea values, input values, or attributes. Download names are reduced to ASCII letters, numbers, underscores, and hyphens before derived exports are named.

Adversarial browser tests cover HTML tags, script tags, event-handler payloads, `javascript:` text, hostile filenames and sheet names, long strings, and Unicode direction-control text. This does not establish the absence of every XSS defect; future code must preserve text-only rendering.

### CSV formula injection

Every CSV header and cell passes through `neutralizeSpreadsheetFormula`. Text beginning with `=`, `+`, `-`, `@`, tab, or carriage return is prefixed with an apostrophe before normal CSV quoting. Numeric JavaScript values and strings consisting entirely of a finite negative number are not changed. This prevents common spreadsheet formula interpretation while preserving legitimate negative measurements. JSON exports are unaffected.

### Denial of service

The byte, sheet, row, column, cell-length, and elapsed-time controls bound common accidental and malicious resource use. They do not fully prevent decompression bombs or parser algorithmic attacks inside `xlsx`, and the current parser runs on the UI thread. Browsers may terminate a tab under memory pressure.

### Dependency risks

Audit snapshot on 16 July 2026:

- `xlsx@0.18.5`, direct, **high**: prototype pollution and ReDoS; npm reports no fix in its registry. Exploit relevance is high because users supply spreadsheet files.
- Next.js' bundled `postcss@8.4.31`, transitive through direct `next@16.2.10`, **moderate**: CSS stringification XSS. Uploaded data never enters CSS and PostCSS is used in the build chain, so current exploit relevance is low. The current Next package pins the affected transitive version; forcing an unsupported override was rejected in favour of preserving a valid dependency tree.
- `npm outdated` found no update within the declared ranges. It did report newer releases outside those ranges: patch releases for React/React DOM and major releases for `@types/node`, ESLint, and TypeScript. These were not changed during a security hardening pass without a related advisory or compatibility review.
- `npm audit fix --force` was not used. npm's suggested Next.js downgrade is not a safe or appropriate fix.

Dependency tests cannot prove a package free of vulnerabilities. Re-run `npm audit`, `npm outdated`, and `npm ls` before each release, review the SheetJS replacement/isolation decision, and pin/review lockfile changes.

### Privacy leakage

The application source contains no dataset `fetch`, `XMLHttpRequest`, `sendBeacon`, server action, analytics SDK, error-reporting SDK, cookie write, local-storage write, session-storage write, or IndexedDB write. A safe error category—not the filename or file contents—is shown locally. Next.js still performs same-origin page and asset requests; the privacy test verifies dataset sentinels are absent from request URLs and that no non-GET dataset request occurs.

Browser extensions, autofill, accessibility tools, developer tools, operating-system swap/crash files, screenshots, clipboard contents, downloads, backups, and endpoint malware can observe data outside PsyStat's control. The hosting provider receives normal request metadata even though dataset values are not intentionally transmitted.

### Public-repository risks

The tracked-file audit found no `.env` file, credential, token, private key, personal dataset, generated user export, or absolute local user path. The tracked CSV is the documented fictional example. `.gitignore` excludes environment files, PEM keys, build/test output, common local data directories, and PsyStat-generated export names. Pattern scans are fallible; secret scanning in repository hosting and CI is still recommended.

### Hosting and shared responsibility

Vercel supplies TLS, HSTS, CDN infrastructure, and platform logging. PsyStat configures its application response headers. Deployment owners remain responsible for domain/DNS security, Vercel account MFA and access control, deployment logs, environment variables, preview deployments, dependency updates, incident response, and verifying that configured headers are present after deployment.

## Data-flow audit

| Stage | Location and content | Transmission or persistence |
|---|---|---|
| File selection | Browser `File`; name, MIME label, size | In memory only; filename is displayed as escaped text |
| Preflight | First 512 bytes, extension, MIME, size, signature | In memory only |
| Parsing | `FileReader` and `xlsx` in the browser | No application network call; no macros/formulas executed |
| Sheet handling | All sheet names briefly in memory; first worksheet selected and displayed | Not placed in URLs or storage |
| Dataset state | React state in `workspace/page.tsx` | Not stored in cookies, local/session storage, or IndexedDB |
| Scoring state | React state: item IDs, range, reversal, missing rules, subscales | In memory only |
| Reliability state | React state: scale name and missing-data strategy; results derived locally | In memory only |
| CSV/JSON export | Blob plus short-lived `blob:` object URL and local browser download | Leaves the page only as a user-requested local file |
| Feedback export | Form state converted to a local JSON Blob | No form submission or backend request |
| Reset | File reference, rows, headers, sheet, variable/scoring/reliability state, and navigation request reset | Object URLs are revoked after export; refresh also discards state |

No filename, header, cell, configuration, or result is intentionally included in an application URL, analytics event, log, cookie, browser database, or server request.

## Security headers

Configured for every route:

- `Content-Security-Policy` with same-origin defaults, no objects or media, no framing, self-only base/form actions, restricted connections, and HTTPS upgrading.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: no-referrer`.
- `Permissions-Policy` disables camera, microphone, geolocation, payment, USB, and browsing topics.
- `X-Frame-Options: DENY` as legacy clickjacking defence in depth.
- `Cross-Origin-Opener-Policy: same-origin`.

Production CSP does not permit `unsafe-eval`. It does permit `unsafe-inline` for scripts because statically generated Next.js App Router pages contain inline hydration/bootstrap scripts; removing it breaks client hydration unless the application moves to request-time nonce rendering or a proven hash/SRI strategy. Development additionally requires `unsafe-eval`, inline styles, and WebSocket connections for Next.js debugging and hot reload. This exception should be revisited when Next.js supports a stable static strict-CSP path for this application.

## Residual risks and suitability

- **Fictional data:** appropriate for beta testing in a maintained browser.
- **Anonymised student data:** conditionally appropriate only with institutional approval, de-identification review, a trusted endpoint/browser, verified production headers, and independent result verification. The unresolved XLSX parser advisory should be explicitly accepted; CSV reduces but does not remove risk.
- **Identifiable research data:** not appropriate. PsyStat does not provide the governance, access controls, audit trail, endpoint assurance, incident response, or parser isolation expected for identifiable data.

Other residual risks include compromised dependencies or hosting, malicious browser extensions, local downloads/backups, main-thread parser blocking, spreadsheet applications with unusual formula interpretation, user misconfiguration, and future code introducing network or unsafe-rendering paths.

## Manual verification

1. Run `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run test:e2e`, and `npm run build`.
2. Run `npm audit`, `npm outdated`, and `npm ls`; record advisories separately from test results.
3. Start the production build and inspect `/` with browser developer tools or `curl -I`. Confirm every header listed above and confirm production CSP omits `unsafe-eval`.
4. Upload the fictional CSV. In the Network panel, confirm no request contains its filename, headers, or values and no dataset POST occurs.
5. Inspect Cookies, Local Storage, Session Storage, and IndexedDB before and after upload; confirm no PsyStat dataset entry appears.
6. Reset analysis; confirm filename, preview, scoring, and reliability state disappear.
7. Try a renamed PDF, corrupt workbook, binary CSV, file over 10 MB, 501-column CSV, 50,001-row CSV, 10,001-character cell, and workbook with more than 20 sheets. Confirm each is rejected with an actionable message.
8. Upload the automated adversarial fixture and confirm tags and URLs appear only as text and no script executes.
9. Export CSV cells beginning with each protected prefix. Open the file in a spreadsheet program and confirm they are text; confirm numeric `-12.5` remains numeric text without an added apostrophe.
10. Inspect the repository and deployment configuration for secrets and real datasets using an approved secret scanner. Do not print discovered secret values into logs or reports.
