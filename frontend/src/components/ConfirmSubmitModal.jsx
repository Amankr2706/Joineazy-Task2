import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorNote, Modal, Spinner } from './ui.jsx';

export default function ConfirmSubmitModal({ assignment, onClose, onDone }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isGroup = assignment?.submissionType === 'group';

  useEffect(() => {
    setStep(1);
    setError('');
    setBusy(false);
  }, [assignment]);

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await api.confirmSubmission(assignment.id);
      toast(isGroup ? 'Acknowledged for your whole group' : 'Submission acknowledged');
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(assignment)}
      onClose={onClose}
      title={step === 1 ? 'Have you submitted?' : 'Acknowledge submission'}
      subtitle={assignment?.title}
    >
      {error && <ErrorNote message={error} />}

      {step === 1 ? (
        <>
          <p className="text-sm text-ink/70">
            Only continue once your work is uploaded to the OneDrive link
            shared by your professor.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-soft" onClick={onClose}>
              Not yet
            </button>
            <button className="btn-primary" onClick={() => setStep(2)}>
              Yes, I have submitted
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex gap-3 rounded-lg bg-brand-50 p-4">
            <ShieldCheck className="shrink-0 text-brand-600" size={22} />
            <p className="text-sm text-brand-900">
              {isGroup ? (
                <>
                  As group leader, this marks the assignment as submitted for
                  all of <strong>{assignment?.group?.name}</strong>. Every
                  member will see it as acknowledged.
                </>
              ) : (
                <>
                  This marks the assignment as submitted for you and records
                  the time.
                </>
              )}
            </p>
          </div>
          <div className="mt-6 flex justify-between gap-2">
            <button
              className="btn-soft"
              onClick={() => setStep(1)}
              disabled={busy}
            >
              <ArrowLeft size={15} /> Back
            </button>
            <button className="btn-primary" onClick={confirm} disabled={busy}>
              {busy ? (
                <>
                  <Spinner /> Confirming…
                </>
              ) : (
                'Confirm submission'
              )}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
