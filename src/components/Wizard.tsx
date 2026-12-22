'use client';

import { useEffect, useState } from 'react';
import { BUSINESS, STUDENT } from '@/lib/constants';
import { enquirySchema } from '@/lib/schema';
import { api, Copy, ErrorBox, download } from './common';

type Data = {
  audience: 'BUSINESS' | 'STUDENT';
  name: string;
  email: string;
  category: string;
  message: string;
  company: string;
  industry: string;
  budget: string;
  timeline: string;
  college: string;
  year: string;
  github: string;
  source: string;
  consent: boolean;
  website: string;
  requestId: string;
};

const draftKey = 'connect-enquiry-draft-v2';

const contactKeys = [
  'name',
  'email',
  'consent'
];

const requirementKeys = [
  'category',
  'message',
  'company',
  'industry',
  'budget',
  'timeline',
  'college',
  'year',
  'github'
];

const labels: Record<string, string> = {
  category: 'Service or lab',
  message: 'Requirements',
  company: 'Company',
  industry: 'Industry',
  budget: 'Budget',
  timeline: 'Timeline',
  college: 'College',
  year: 'Graduation year',
  github: 'GitHub profile',
  name: 'Full name',
  email: 'Email address',
  consent: 'Consent',
  website: 'Spam protection',
  source: 'Enquiry source',
  requestId: 'Request ID'
};

// Generate a valid UUID for submission and duplicate prevention.
function uuid() {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16));

  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;

  const h = Array.from(
    bytes,
    b => b.toString(16).padStart(2, '0')
  ).join('');

  return (
    h.slice(0, 8) + '-' +
    h.slice(8, 12) + '-' +
    h.slice(12, 16) + '-' +
    h.slice(16, 20) + '-' +
    h.slice(20)
  );
}

// Remove fields that do not apply to the current audience.
function payload(v: Data): Data {
  return {
    ...v,
    source: v.source.slice(0, 200),

    ...(v.audience === 'BUSINESS'
      ? {
          college: '',
          year: '',
          github: ''
        }
      : {
          company: '',
          industry: '',
          budget: '',
          timeline: ''
        })
  };
}

export default function Wizard({
  initial
}: {
  initial: Record<string, string | undefined>
}) {
  const [d, setD] = useState<Data>({
    audience:
      initial.for === 'student'
        ? 'STUDENT'
        : 'BUSINESS',

    name: '',
    email: '',

    category:
      typeof initial.category === 'string'
        ? initial.category
        : '',

    message: '',
    company: '',
    industry: '',
    budget: '',
    timeline: '',
    college: '',
    year: '',
    github: '',

    source:
      typeof initial.source === 'string'
        ? initial.source.slice(0, 200)
        : 'Direct',

    consent: false,
    website: '',
    requestId: ''
  });

  const [step, setStep] = useState(0);

  const [errors, setErrors] = useState<
    Record<string, string[]>
  >({});

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [success, setSuccess] = useState<{
    referenceId: string;
    token: string;
  } | null>(null);

  const [saved, setSaved] = useState<any>(null);
  const [remember, setRemember] = useState(false);

  // Initialize the request ID and recover saved preferences.
  useEffect(() => {
    const id = uuid();

    setD(v => ({
      ...v,
      requestId: v.requestId || id
    }));

    try {
      const raw = localStorage.getItem(draftKey);

      if (raw) {
        const draft = JSON.parse(raw);

        if (Date.now() - draft.time < 86400000) {
          setSaved(draft);
        } else {
          localStorage.removeItem(draftKey);
        }
      }
    } catch {}
  }, []);

  // Save non-sensitive draft choices.
  useEffect(() => {
    if (remember) {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          time: Date.now(),
          audience: d.audience,
          category: d.category,
          budget: d.budget,
          timeline: d.timeline,
          year: d.year
        })
      );
    }
  }, [d, remember]);

  const set = (k: keyof Data, v: any) =>
    setD(previous => ({
      ...previous,
      [k]: v
    }));

  const options =
    d.audience === 'BUSINESS'
      ? BUSINESS
      : STUDENT;

  // Display actual validation errors.
  function showErrors(
    errs: Record<string, string[]>,
    goToStep = false
  ) {
    setErrors(errs);

    setError(
      Object.entries(errs)
        .map(([k, v]) => {
          const message =
            k === 'website'
              ? 'An autofilled field was detected. Clear it using the button below and retry.'
              : k === 'consent'
                ? 'Please provide consent.'
                : v[0];

          return `${labels[k] || k}: ${message}`;
        })
        .join(' • ')
    );

    if (goToStep) {
      const keys = Object.keys(errs);

      if (keys.some(k => requirementKeys.includes(k))) {
        setStep(0);
      } else if (keys.some(k => contactKeys.includes(k))) {
        setStep(1);
      } else {
        setStep(2);
      }
    }

    window.scrollTo({
      top: 0,
      behavior: 'instant'
    });
  }

  // Validate the current step independently.
  function next() {
    const data = payload(d);

    const parsed = enquirySchema.safeParse(
      step === 0
        ? {
            ...data,
            name: 'Step check',
            email: 'check@example.com',
            consent: true
          }
        : data
    );

    const errs = parsed.success
      ? {}
      : parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >;

    const keys =
      step === 0
        ? requirementKeys
        : contactKeys;

    const picked = Object.fromEntries(
      Object.entries(errs).filter(([k]) =>
        keys.includes(k)
      )
    );

    if (Object.keys(picked).length) {
      showErrors(picked);
      return;
    }

    setErrors({});
    setError('');
    setStep(step + 1);

    window.scrollTo({
      top: 0,
      behavior: 'instant'
    });
  }

  // Reset incompatible fields when switching audiences.
  function chooseAudience(audience: Data['audience']) {
    if (d.audience === audience) return;

    setD(v =>
      payload({
        ...v,
        audience,
        category: ''
      })
    );

    setStep(0);
    setErrors({});
    setError('');
  }

  // Reusable input field.
  function input(
    k: keyof Data,
    label: string,
    type = 'text',
    optional = false
  ) {
    return (
      <div className="field">
        <label htmlFor={k}>
          {label}
          {optional ? ' (optional)' : ' *'}
        </label>

        <input
          id={k}
          type={type}
          value={String(d[k])}
          onChange={e => set(k, e.target.value)}
          aria-invalid={!!errors[k]}
          aria-describedby={
            errors[k] ? k + '-error' : undefined
          }
          maxLength={
            k === 'name'
              ? 80
              : k === 'email'
                ? 254
                : k === 'year'
                  ? 4
                  : 200
          }
        />

        {errors[k] && (
          <div
            id={k + '-error'}
            className="field-error"
          >
            {errors[k][0]}
          </div>
        )}
      </div>
    );
  }

  // Validate and submit the actual enquiry.
  async function submit() {
    const parsed = enquirySchema.safeParse(payload(d));

    if (!parsed.success) {
      showErrors(
        parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >,
        true
      );

      return;
    }

    setBusy(true);
    setError('');
    setErrors({});

    try {
      const response = await api<{
        referenceId: string;
        token: string;
      }>(
        'enquiries',
        parsed.data
      );

      setSuccess(response);

      try {
        localStorage.removeItem(draftKey);
      } catch {}

    } catch (e: any) {
      if (e.fields && Object.keys(e.fields).length) {
        showErrors(e.fields, true);
      } else {
        setError(
          e.message ||
          'Unable to submit. Please try again.'
        );
      }
    } finally {
      setBusy(false);
    }
  }

  // Filter the fields shown on the review screen.
  const summary = () =>
    Object.entries(d).filter(([k, v]) =>
      ![
        'website',
        'requestId',
        'consent',
        'source'
      ].includes(k) &&
      v &&
      (
        (
          d.audience === 'BUSINESS' &&
          !['college', 'year', 'github'].includes(k)
        ) ||
        (
          d.audience === 'STUDENT' &&
          ![
            'company',
            'industry',
            'budget',
            'timeline'
          ].includes(k)
        )
      )
    );

  // Successful submission screen.
  if (success) {
    return (
      <div className="form-area">
        <span className="kicker">Thank you</span>

        <h1>Enquiry received.</h1>

        <div className="connect-card">
          <p>
            Save both credentials. Your private key is
            needed to view progress and replies.
          </p>

          <label>Reference ID</label>

          <div className="secret">
            {success.referenceId}
          </div>

          <Copy value={success.referenceId} />

          <label style={{ marginTop: 20 }}>
            Private tracking key
          </label>

          <div className="secret">
            {success.token}
          </div>

          <Copy value={success.token} />

          <div className="connect-actions">
            <button
              className="connect-btn secondary"
              onClick={() =>
                download(
                  success.referenceId + '-tracking.txt',
                  'Reference: ' +
                    success.referenceId +
                    '\nPrivate tracking key: ' +
                    success.token
                )
              }
            >
              Save credentials
            </button>

            <a className="connect-btn" href="/track">
              Track enquiry
            </a>

            <button
              className="connect-btn secondary"
              onClick={() =>
                download(
                  success.referenceId + '-summary.txt',
                  summary()
                    .map(([k, v]) => k + ': ' + v)
                    .join('\n')
                )
              }
            >
              Download enquiry summary
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main enquiry wizard.
  return (
    <div className="form-area">
      <span className="kicker">Project intelligence</span>

      <h1>Start your enquiry.</h1>

      <p>
        Choose a service or lab and tell us how we can help.
      </p>

      {/* Audience selection */}
      <div className="segmented">
        <button
          type="button"
          aria-pressed={d.audience === 'BUSINESS'}
          onClick={() => chooseAudience('BUSINESS')}
        >
          For Businesses
        </button>

        <button
          type="button"
          aria-pressed={d.audience === 'STUDENT'}
          onClick={() => chooseAudience('STUDENT')}
        >
          For Students
        </button>
      </div>

      {/* Draft recovery */}
      {saved && (
        <div className="notice-box">
          Recover last saved choices?

          <button
            className="connect-btn secondary"
            onClick={() => {
              setD(v => ({
                ...v,
                audience:
                  saved.audience === 'STUDENT'
                    ? 'STUDENT'
                    : 'BUSINESS',
                category: saved.category || '',
                budget: saved.budget || '',
                timeline: saved.timeline || '',
                year: saved.year || ''
              }));

              setSaved(null);
              setRemember(true);
            }}
          >
            Restore
          </button>

          <button
            className="connect-btn secondary"
            onClick={() => {
              setSaved(null);
              localStorage.removeItem(draftKey);
            }}
          >
            Discard
          </button>
        </div>
      )}

      {/* Step indicator */}
      <ol className="stepper">
        {[
          'Requirements',
          'Contact details',
          'Review & submit'
        ].map((label, i) => (
          <li
            key={label}
            className={
              i === step
                ? 'active'
                : i < step
                  ? 'done'
                  : ''
            }
            aria-current={i === step ? 'step' : undefined}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      <ErrorBox error={error} />

      {errors.website && (
        <button
          type="button"
          className="connect-btn secondary"
          onClick={() => {
            set('website', '');
            setErrors({});
            setError('');
          }}
        >
          Clear autofilled field
        </button>
      )}

      <form
        className="connect-card"
        noValidate
        onSubmit={e => {
          e.preventDefault();

          if (step < 2) {
            next();
          } else {
            submit();
          }
        }}
      >

        {/* Hidden spam protection field */}
        <div hidden aria-hidden="true">
          <input
            type="text"
            name="connect_website_check"
            tabIndex={-1}
            autoComplete="off"
            value={d.website}
            onChange={e =>
              set('website', e.target.value)
            }
          />
        </div>

        {/* STEP 1: Requirements */}
        {step === 0 ? (
          <>
            <h3>
              {d.audience === 'BUSINESS'
                ? 'Project requirements'
                : 'Program enquiry'}
            </h3>

            <div className="field">
              <label htmlFor="category">
                {d.audience === 'BUSINESS'
                  ? 'Service or product'
                  : 'Preferred lab'} *
              </label>

              <select
                id="category"
                aria-invalid={!!errors.category}
                value={
                  options.includes(d.category as never)
                    ? d.category
                    : ''
                }
                onChange={e =>
                  set('category', e.target.value)
                }
              >
                <option value="">
                  Select an option
                </option>

                {options.map(option => (
                  <option key={option}>
                    {option}
                  </option>
                ))}
              </select>

              {errors.category && (
                <div className="field-error">
                  {errors.category[0]}
                </div>
              )}
            </div>

            {/* Business fields */}
            {d.audience === 'BUSINESS' ? (
              <div className="form-row">
                {input('company', 'Company', 'text', true)}

                {input('industry', 'Industry', 'text', true)}

                <div className="field">
                  <label htmlFor="budget">
                    Budget (optional)
                  </label>

                  <select
                    id="budget"
                    value={d.budget}
                    onChange={e =>
                      set('budget', e.target.value)
                    }
                  >
                    <option value="">
                      Not specified
                    </option>

                    {[
                      'Below ₹1 lakh',
                      '₹1–5 lakh',
                      '₹5 lakh or above',
                      'Need consultation'
                    ].map(x => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="timeline">
                    Timeline (optional)
                  </label>

                  <select
                    id="timeline"
                    value={d.timeline}
                    onChange={e =>
                      set('timeline', e.target.value)
                    }
                  >
                    <option value="">
                      Not specified
                    </option>

                    {[
                      'Within 1 month',
                      '1–3 months',
                      '3–6 months',
                      'Flexible'
                    ].map(x => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              /* Student fields */
              <div className="form-row">
                {input(
                  'college',
                  'College',
                  'text',
                  true
                )}

                {input(
                  'year',
                  'Graduation year',
                  'text',
                  true
                )}

                {input(
                  'github',
                  'GitHub profile',
                  'url',
                  true
                )}
              </div>
            )}

            <div className="field">
              <label htmlFor="message">
                Your requirements or question *
              </label>

              <textarea
                id="message"
                aria-invalid={!!errors.message}
                value={d.message}
                onChange={e =>
                  set('message', e.target.value)
                }
                maxLength={2000}
              />

              <p className="small">
                {d.message.length}/2000 characters
                · minimum 20
              </p>

              {errors.message && (
                <div className="field-error">
                  {errors.message[0]}
                </div>
              )}
            </div>

            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={e => {
                  setRemember(e.target.checked);

                  if (!e.target.checked) {
                    localStorage.removeItem(draftKey);
                  }
                }}
              />

              {' '}Save non-sensitive draft choices
              on this device
            </label>
          </>

        ) : step === 1 ? (

          /* STEP 2: Contact information */
          <>
            <h3>Contact details</h3>

            {input('name', 'Full name')}

            {input('email', 'Email address', 'email')}

            <label>
              <input
                type="checkbox"
                checked={d.consent}
                onChange={e =>
                  set('consent', e.target.checked)
                }
              />

              {' '}I agree to the storage of this
              enquiry and communication about it.
            </label>

            {errors.consent && (
              <div className="field-error">
                Please provide consent.
              </div>
            )}

            <p className="small">
              This independent assessment application
              stores submissions separately from
              Cynbit’s official systems.
            </p>
          </>

        ) : (

          /* STEP 3: Review */
          <>
            <h3>Review your enquiry</h3>

            <dl className="review">
              {summary().map(([k, v]) => (
                <ReactFragment
                  key={k}
                  name={k}
                  value={String(v)}
                />
              ))}
            </dl>

            <p className="small">
              You can go back to edit your entries
              before submitting.
            </p>
          </>
        )}

        {/* Navigation buttons */}
        <div className="connect-actions">

          {step > 0 && (
            <button
              type="button"
              className="connect-btn secondary"
              onClick={() => setStep(step - 1)}
              disabled={busy}
            >
              Previous
            </button>
          )}

          <button
            type="submit"
            className="connect-btn"
            disabled={busy || !d.requestId}
          >
            {busy
              ? 'Submitting…'
              : step === 2
                ? 'Submit enquiry'
                : 'Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}

function ReactFragment({
  name,
  value
}: {
  name: string;
  value: string;
}) {
  return (
    <>
      <dt style={{ textTransform: 'capitalize' }}>
        {name}
      </dt>

      <dd>{value}</dd>
    </>
  );
}