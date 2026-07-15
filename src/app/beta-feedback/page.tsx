import type { Metadata } from 'next';
import { InformationPage } from '@/components/layout/information-page';
import { BetaFeedbackForm } from '@/components/feedback/beta-feedback-form';

export const metadata: Metadata = { title: 'Beta feedback' };

export default function BetaFeedbackPage() {
  return (
    <InformationPage
      eyebrow="Private beta"
      title="Tell us what got in your way"
      introduction="Describe your experience with the workflow, results, and exports. Keep all research data out of your answers."
    >
      <BetaFeedbackForm />
    </InformationPage>
  );
}
