'use client';

import { useState, type FormEvent } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { downloadTextFile } from '@/lib/export';

interface FeedbackState {
  easeOfUse: string;
  confusingStep: string;
  matchedExpectations: string;
  mostUseful: string;
  improvements: string;
  useAgain: string;
  contactEmail: string;
}

const initialState: FeedbackState = {
  easeOfUse: '', confusingStep: '', matchedExpectations: '', mostUseful: '',
  improvements: '', useAgain: '', contactEmail: '',
};

export function BetaFeedbackForm() {
  const [feedback, setFeedback] = useState(initialState);
  const [exported, setExported] = useState(false);

  const update = (field: keyof FeedbackState, value: string) => {
    setFeedback((current) => ({ ...current, [field]: value }));
    setExported(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    downloadTextFile(JSON.stringify({
      form: 'PsyStat private beta feedback',
      exportedAt: new Date().toISOString(),
      ...feedback,
    }, null, 2), 'psystat-beta-feedback.json', 'application/json;charset=utf-8');
    setExported(true);
  };

  return (
    <form onSubmit={handleSubmit} className="surface-card p-5 sm:p-7">
      <div className="rounded-xl border border-[rgba(251,191,36,0.28)] bg-[rgba(251,191,36,0.06)] p-4 text-sm leading-6 text-[var(--secondary-text)]">
        <strong className="text-[var(--warning)]">Do not paste sensitive research data.</strong> Never include dataset contents, filenames, column names, participant information, or other identifiable details in this form.
      </div>
      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-[var(--muted-text)]">
        <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
        Nothing is submitted to PsyStat. Your entries remain in this page&apos;s memory until you leave; Export feedback creates a local JSON file that you can send through the beta study&apos;s approved channel.
      </p>

      <fieldset className="mt-7">
        <legend className="text-sm font-semibold">Overall ease of use: 1–5</legend>
        <div className="mt-3 flex flex-wrap gap-3">
          {[1, 2, 3, 4, 5].map((rating) => (
            <label key={rating} className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3">
              <input required type="radio" name="ease" value={rating} checked={feedback.easeOfUse === String(rating)} onChange={(event) => update('easeOfUse', event.target.value)} />
              {rating}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="feedback-field">Which step was confusing?<textarea value={feedback.confusingStep} onChange={(event) => update('confusingStep', event.target.value)} rows={3} placeholder="Describe the step without copying research data." /></label>
      <label className="feedback-field">Did the result match expectations?
        <select required value={feedback.matchedExpectations} onChange={(event) => update('matchedExpectations', event.target.value)}>
          <option value="">Select an answer</option><option>Yes</option><option>Partly</option><option>No</option><option>Not sure</option>
        </select>
      </label>
      <label className="feedback-field">What feature was most useful?<textarea value={feedback.mostUseful} onChange={(event) => update('mostUseful', event.target.value)} rows={3} /></label>
      <label className="feedback-field">What should be improved?<textarea required value={feedback.improvements} onChange={(event) => update('improvements', event.target.value)} rows={3} /></label>
      <label className="feedback-field">Would you use PsyStat again?
        <select required value={feedback.useAgain} onChange={(event) => update('useAgain', event.target.value)}>
          <option value="">Select an answer</option><option>Yes</option><option>Maybe</option><option>No</option>
        </select>
      </label>
      <label className="feedback-field">Optional contact email<Input type="email" value={feedback.contactEmail} onChange={(event) => update('contactEmail', event.target.value)} placeholder="name@example.com" /></label>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit"><Download aria-hidden="true" className="h-4 w-4" />Export feedback as JSON</Button>
        {exported && <p role="status" className="text-sm text-[var(--success)]">Feedback exported. Share the file only through the approved beta channel.</p>}
      </div>
    </form>
  );
}
