(() => {
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // Phone is optional. After removing spaces, dashes, dots and brackets: optional "+" and 7-15 digits.
  const PHONE = /^\+?\d{7,15}$/;

  const $ = (id) => document.getElementById(id);
  const form = $('invite-form');
  const submit = $('submit');
  const formAlert = $('form-alert');
  const viewForm = $('view-form');
  const viewSuccess = $('view-success');
  const copyStatus = $('copy-status');

  const fields = {
    firstName: {
      input: $('firstName'),
      validate: (v) => (v ? (v.length > 100 ? 'Please use 100 characters or fewer.' : '') : 'Enter the first name.'),
    },
    lastName: {
      input: $('lastName'),
      validate: (v) => (v ? (v.length > 100 ? 'Please use 100 characters or fewer.' : '') : 'Enter the last name.'),
    },
    email: {
      input: $('email'),
      validate: (v) => (!v ? 'Enter an email address.' : EMAIL.test(v) && v.length <= 254 ? '' : 'Enter a valid email, like name@example.com.'),
    },
    phone: {
      input: $('phone'),
      validate: (v) => (!v ? '' : PHONE.test(normalizePhone(v)) ? '' : 'Use digits with the country code, e.g. +91 98765 43210.'),
    },
  };
  const touched = new Set();
  let lastSent = null;

  function normalizePhone(value) {
    return value.replace(/[\s().-]/g, '');
  }

  function valueOf(name) {
    return fields[name].input.value.trim();
  }

  function setFieldState(name, showErrors) {
    const { input, validate } = fields[name];
    const wrapper = input.closest('.field');
    const errorEl = $(`${name}-error`);
    const message = validate(valueOf(name));
    const show = showErrors && touched.has(name);
    errorEl.textContent = show ? message : '';
    wrapper.classList.toggle('is-invalid', show && !!message);
    wrapper.classList.toggle('is-valid', show && !message && valueOf(name) !== '');
    input.setAttribute('aria-invalid', show && message ? 'true' : 'false');
    if (show && message) input.setAttribute('aria-describedby', `${name}-error`);
    else input.removeAttribute('aria-describedby');
    return !message;
  }

  function validateAll(showErrors) {
    let ok = true;
    for (const name of Object.keys(fields)) {
      if (!setFieldState(name, showErrors)) ok = false;
    }
    return ok;
  }

  function showAlert(text) {
    formAlert.textContent = text;
    formAlert.hidden = !text;
  }

  function setLoading(loading) {
    submit.disabled = loading;
    submit.classList.toggle('is-loading', loading);
    submit.querySelector('.btn__label').textContent = loading ? 'Sending...' : 'Send invitation';
    for (const { input } of Object.values(fields)) input.disabled = loading;
  }

  for (const [name, { input }] of Object.entries(fields)) {
    input.addEventListener('blur', () => {
      touched.add(name);
      setFieldState(name, true);
    });
    input.addEventListener('input', () => {
      showAlert('');
      // Re-validate live once the field has been visited, so errors clear as soon as they are fixed.
      if (touched.has(name)) setFieldState(name, true);
    });
  }

  function pickReference(body) {
    if (!body || typeof body !== 'object') return '';
    const candidates = [body.inviteId, body.invitationId, body.id, body.data && body.data.id, body.data && body.data.inviteId];
    const found = candidates.find((c) => typeof c === 'string' || typeof c === 'number');
    return found === undefined ? '' : String(found);
  }

  function formatTime(date) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  function showView(view) {
    viewForm.hidden = view !== 'form';
    viewSuccess.hidden = view !== 'success';
    const heading = view === 'form' ? $('form-title') : $('success-title');
    heading.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showSuccess(details) {
    lastSent = details;
    $('sum-name').textContent = `${details.firstName} ${details.lastName}`;
    $('sum-email').textContent = details.email;
    $('sum-phone-row').hidden = !details.phone;
    $('sum-phone').textContent = details.phone || '';
    $('sum-time').textContent = formatTime(details.sentAt);
    $('sum-ref-row').hidden = !details.reference;
    $('sum-ref').textContent = details.reference || '';
    copyStatus.textContent = '';
    showView('success');
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    for (const name of Object.keys(fields)) touched.add(name);
    if (!validateAll(true)) {
      const firstBad = Object.values(fields).find(({ input }) => input.getAttribute('aria-invalid') === 'true');
      if (firstBad) firstBad.input.focus();
      return;
    }

    const payload = {
      firstName: valueOf('firstName'),
      lastName: valueOf('lastName'),
      email: valueOf('email'),
    };
    if (valueOf('phone')) payload.phone = normalizePhone(valueOf('phone'));

    showAlert('');
    setLoading(true);
    try {
      const res = await fetch('/kyc/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (res.ok) {
        // Show the phone as typed; the normalized value is only what we sent to the API.
        showSuccess({ ...payload, phone: valueOf('phone') || undefined, sentAt: new Date(), reference: pickReference(body) });
        form.reset();
        touched.clear();
        validateAll(false);
      } else if (res.status === 429) {
        showAlert('Too many requests. Please wait a minute and try again.');
      } else if (res.status === 400) {
        showAlert((body && body.error) || 'Some details look wrong. Please check them and try again.');
      } else {
        const status = body && body.upstreamStatus ? ` (status ${body.upstreamStatus})` : '';
        showAlert(`We could not send the invitation${status}. Please try again, or contact support if it keeps happening.`);
      }
    } catch {
      showAlert('Network problem. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  });

  $('send-another').addEventListener('click', () => {
    showAlert('');
    showView('form');
    fields.firstName.input.focus();
  });

  $('copy-summary').addEventListener('click', async () => {
    if (!lastSent) return;
    const lines = [
      `Recipient: ${lastSent.firstName} ${lastSent.lastName}`,
      `Email: ${lastSent.email}`,
      lastSent.phone ? `Phone: ${lastSent.phone}` : null,
      `Sent: ${formatTime(lastSent.sentAt)}`,
      lastSent.reference ? `Reference: ${lastSent.reference}` : null,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      copyStatus.textContent = 'Details copied to clipboard.';
    } catch {
      copyStatus.textContent = 'Copy is not available in this browser.';
    }
  });
})();
