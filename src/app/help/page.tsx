import type { Metadata } from 'next';
import { Download } from 'lucide-react';
import { InformationPage } from '@/components/layout/information-page';

export const metadata: Metadata = { title: 'Help' };

const steps = [
  ['Upload a CSV or Excel file', 'Use one header row and one participant per row.'],
  ['Review the dataset', 'Check row and column counts, warnings, and sample values.'],
  ['Configure variable types', 'Confirm nominal, ordinal, and scale/continuous classifications; exclude columns not needed for analysis.'],
  ['Define missing-value codes', 'Apply codes such as 99 so they are not treated as questionnaire responses.'],
  ['Select questionnaire items', 'Choose only the columns belonging to the scale you want to score.'],
  ['Define the response range', 'Enter the lowest and highest valid response, such as 1 and 5.'],
  ['Mark reverse-scored items', 'Check the instrument instructions before selecting items to reverse.'],
  ['Set the completion threshold', 'Choose whether all responses are required or set a minimum percentage.'],
  ['Generate scale scores', 'Create a total, mean, and/or named subscale score, then inspect the preview.'],
  ['Run reliability analysis', 'Review alpha, item diagnostics, sample size, warnings, and the selected missing-data strategy.'],
  ['Export results', 'Download scored data and configuration or reliability results; keep them with your analysis record.'],
];

export default function HelpPage() {
  return (
    <InformationPage
      eyebrow="Help"
      title="From file to reliability result"
      introduction="Follow this short workflow for a first analysis. Confirm every setting against the questionnaire's scoring documentation."
    >
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2>Guided tutorial</h2>
            <p>Start with the fictional practice file if you do not yet have a de-identified dataset.</p>
          </div>
          <a className="primary-link-button" href="/examples/psystat-stress-example.csv" download>
            <Download aria-hidden="true" className="h-4 w-4" />Download example dataset
          </a>
        </div>
        <ol className="tutorial-list mt-6">
          {steps.map(([title, detail], index) => (
            <li key={title}>
              <span>{index + 1}</span>
              <div><h3>{title}</h3><p>{detail}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>Quick example</h2>
        <p>Upload the example CSV and configure <strong>Stress_1</strong> through <strong>Stress_10</strong> as questionnaire items on a <strong>1–5</strong> response scale. Set <strong>99</strong> as a missing-value code. Reverse <strong>Stress_4, Stress_5, Stress_7, and Stress_8</strong>. Use an <strong>80% completion threshold</strong>, create a total score, inspect the preview, and then run reliability analysis.</p>
        <p><a href="/examples/README.txt" className="text-[var(--light-blue)] underline underline-offset-4">Read the example codebook</a> before scoring.</p>
      </section>
      <section>
        <h2>Key terms</h2>
        <dl>
          <div><dt>Nominal</dt><dd>Categories with no meaningful order, such as study group or programme.</dd></div>
          <div><dt>Ordinal</dt><dd>Ordered categories where gaps are not assumed equal, including many single Likert-type items.</dd></div>
          <div><dt>Scale/continuous</dt><dd>Numeric measurements where arithmetic summaries are meaningful. PsyStat also allows these variables as questionnaire items.</dd></div>
          <div><dt>Reverse scoring</dt><dd>Flips an item so all selected items point in the same conceptual direction: minimum + maximum − response.</dd></div>
          <div><dt>Missing-value code</dt><dd>A value such as 99 used to mean “not answered,” not a genuine response.</dd></div>
          <div><dt>Cronbach&apos;s alpha</dt><dd>An internal-consistency coefficient for the selected items in this dataset; it is not evidence of validity by itself.</dd></div>
          <div><dt>Corrected item-total correlation</dt><dd>The association between an item and the total of the remaining items, excluding that item from its own total.</dd></div>
        </dl>
      </section>
    </InformationPage>
  );
}
