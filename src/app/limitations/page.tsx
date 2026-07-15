import type { Metadata } from 'next';
import { InformationPage } from '@/components/layout/information-page';

export const metadata: Metadata = { title: 'Limitations' };

export default function LimitationsPage() {
  return (
    <InformationPage
      eyebrow="Limitations"
      title="What PsyStat does—and does not—tell you"
      introduction="PsyStat currently supports questionnaire scoring and reliability analysis. Its output still requires statistical, methodological, and subject-matter judgment."
    >
      <section>
        <h2>Interpretation boundaries</h2>
        <ul>
          <li>Reliability does not establish validity or prove that a questionnaire is unidimensional.</li>
          <li>A high Cronbach&apos;s alpha does not by itself show that a measure is accurate, appropriate, or clinically useful.</li>
          <li>PsyStat does not replace inspection of item content, study design, sampling, assumptions, or published scoring guidance.</li>
          <li>Do not use PsyStat output as the sole basis for clinical, diagnostic, eligibility, or treatment decisions.</li>
        </ul>
      </section>
      <section>
        <h2>Current statistical scope</h2>
        <p>PsyStat does not yet support correlations, t-tests, ANOVA, regression, factor analysis, or non-parametric tests. It also does not provide validity analysis, norms, cut-off scores, imputation, confidence intervals, or automated item-selection advice.</p>
      </section>
      <section>
        <h2>Data and configuration risks</h2>
        <ul>
          <li>Unusual, password-protected, macro-enabled, inconsistent, or damaged spreadsheet files may not be interpreted correctly.</li>
          <li>Automatic variable-type detection is a starting point. Confirm every variable&apos;s coding and inclusion status.</li>
          <li>Confirm the response range, missing-value codes, selected questionnaire items, and reverse-scored items against the instrument&apos;s official scoring instructions.</li>
          <li>Out-of-range and missing responses can reduce the usable sample and make reliability unavailable or unstable.</li>
        </ul>
      </section>
    </InformationPage>
  );
}
