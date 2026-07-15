import type { Metadata } from 'next';
import { InformationPage } from '@/components/layout/information-page';

export const metadata: Metadata = { title: 'Privacy' };

export default function PrivacyPage() {
  return (
    <InformationPage
      eyebrow="Privacy"
      title="Your dataset stays in your browser"
      introduction="PsyStat processes questionnaire files locally in your browser. It does not upload questionnaire datasets to a PsyStat server, and no account is required."
    >
      <section>
        <h2>What PsyStat can see</h2>
        <p>Your browser reads the filename, dataset content, variable names, and scoring settings so the app can display and analyse them. The current implementation does not send any of those details off your device. Files are read with browser file APIs; calculations and exports are created locally.</p>
      </section>
      <section>
        <h2>Session and storage</h2>
        <p>The imported file, dataset values, variable configuration, scoring settings, and analysis results exist only in the current page&apos;s in-memory React state. PsyStat does not put them in URLs, cookies, local storage, session storage, or analytics events. Refreshing or closing the page removes the workflow state; Reset analysis clears it immediately.</p>
        <p>Feedback entered on the beta-feedback page is held in that page&apos;s memory only until you export it as a JSON file or leave the page.</p>
      </section>
      <section>
        <h2>Use research data responsibly</h2>
        <p>Avoid importing direct identifiers or other identifiable participant information. Use study IDs or de-identified data wherever possible. You remain responsible for following your institution&apos;s ethics approval, consent, data-protection, retention, and secure-storage requirements.</p>
      </section>
      <section>
        <h2>Scope of this statement</h2>
        <p>This statement describes the current PsyStat application code. Your browser, operating system, downloaded files, device backups, or the service used to host the static application may have separate policies and logs. PsyStat cannot protect data copied into other tools or included in feedback.</p>
      </section>
    </InformationPage>
  );
}
