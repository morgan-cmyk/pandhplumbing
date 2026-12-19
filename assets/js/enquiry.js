(function () {
  'use strict';
  const form = document.getElementById('quote-form');
  if (!form) return;
  const service = document.getElementById('enquiry-service');
  const query = new URLSearchParams(location.search);
  const selected = query.get('service');
  const showTiming = query.get('check') === 'timing';
  if (selected && Array.from(service.options).some(option => option.value === selected)) service.value = selected;
  const submit = form.querySelector('[type="submit"]');
  const copy = document.getElementById('copy-enquiry');
  const status = document.getElementById('enquiry-status');
  const fallback = document.getElementById('enquiry-fallback');
  const fields = Array.from(form.querySelectorAll('input, textarea, select'));
  let busy = false;
  let pending = null;

  function enquiryError(phone, postcode, details) {
    const local = phone.replace(/[\s().-]/g, '').replace(/^(?:\+44|0044)0?/, '0');
    if (!/^0(?:1\d{8,9}|[23789]\d{9}|5[56]\d{8})$/.test(local) || /(\d)\1{7}/.test(local)) return 'phone';

    const code = postcode.trim().toUpperCase();
    if (!/^(?:GIR\s*0AA|(?:[A-PR-UWYZ]\d(?:\d|[A-HJKPSTUW])?|[A-PR-UWYZ][A-HK-Y]\d(?:\d|[ABEHMNPRVWXY])?)\s*\d[ABD-HJLNP-UW-Z]{2})$/.test(code)) return 'postcode';

    // A brief description such as "Tap" or "Leak" is enough. A phone number alone isn't.
    if ((details.match(/https?:\/\//gi) || []).length > 2) return 'details';
    const text = details.replace(/(?:https?:\/\/|www\.)\S+/gi, '').replace(/\b(?:phone|mobile|tel|telephone|number|call|me|on|please)\b/gi, '');
    const letters = text.replace(/[^\p{L}]/gu, '').toLowerCase();
    if (letters.length < 3 || /^(.)\1+$/u.test(letters)) return 'details';
    return '';
  }

  function values() {
    const formData = new FormData(form);
    const params = new URLSearchParams();
    for (const key of ['name', 'phone', 'postcode', 'service', 'details', 'email', '_honey', 'website']) {
      const value = (formData.get(key) || '').trim();
      if (key !== 'email' || value) params.set(key, value);
    }
    return params;
  }

  // Keep the activated browser submission independent of receipt time.
  async function notifyMorgan(job, label, receipt, started) {
    const details = new URLSearchParams();
    for (const key of ['name','phone','postcode','email','details']) {
      if (job.get(key)) details.set(key, job.get(key));
    }
    details.set('service', label);
    details.set('_subject', 'P&H website enquiry - ' + label + ' [' + receipt.reference + ']');
    details.set('reference', receipt.reference);
    details.set('_url', 'https://pandhplumbing.uk/contact.html');
    if (showTiming) details.set('submitted_utc', new Date(performance.timeOrigin + started).toISOString());
    let result = 'uncertain';
    try {
      const validRoute = typeof receipt.route === 'string' && /^https:\/\/formsubmit\.co\/ajax\/[A-Za-z0-9]{32}$/.test(receipt.route);
      const response = validRoute ? await fetch(receipt.route, {
        method: 'POST', headers: {Accept:'application/json'}, body: details,
        credentials: 'omit', referrerPolicy: 'origin', redirect: 'error', keepalive: true
      }) : null;
      if (response?.ok) {
        const answer = await response.json();
        if ((answer.success === true || answer.success === 'true') && !answer.error &&
            !/activat|verif|confirm your|not sent|error|fail|captcha|spam|unable/i.test(answer.message || '')) {
          result = 'accepted';
        }
      } else if (response?.status === 429 || response?.status === 503) {
        result = 'rejected';
      }
    } catch { /* Retain the saved job if the reply is interrupted. */ }
    if (result !== 'accepted' && status.dataset.state === 'success') {
      statusLine('enquiry-follow-up',' Your enquiry is saved. Email delivery is unconfirmed. For urgent work, please call Morgan.');
      fallback.hidden = false;
    }
    const ack = new URLSearchParams({_event:'notification',request_id:job.get('request_id'),
      reference:receipt.reference,token:receipt.token,result});
    await fetch(form.action, {method:'POST',body:ack,credentials:'omit',keepalive:true,
      redirect:'error',referrerPolicy:'origin'});
  }

  function statusLine(className, text) {
    const line = document.createElement('span');
    line.className = className;
    line.textContent = text;
    status.appendChild(line);
  }

  form.addEventListener('input', event => event.target.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    const started = performance.now();
    event.preventDefault();
    if (busy) return;
    for (const field of fields) {
      if (field.required && !field.value.trim()) field.setCustomValidity('Please fill in this field.');
    }
    const {phone, postcode, details} = form.elements;
    const error = enquiryError(phone.value, postcode.value, details.value);
    if (error === 'phone') phone.setCustomValidity('Enter a UK mobile number or a landline with its area code, for example 01332 123456.');
    if (error === 'postcode') postcode.setCustomValidity('Enter the full UK postcode for the job, for example DE1 2FS.');
    if (error === 'details') details.setCustomValidity('Briefly describe the job, for example “Leaking tap” or “Boiler service”.');
    if (!form.reportValidity()) return;
    const data = values();
    if (data.get('_honey') || data.get('website')) return;
    busy = true;
    submit.disabled = copy.disabled = true;
    fields.forEach(field => { field.disabled = true; });
    fallback.hidden = true;
    form.setAttribute('aria-busy', 'true');
    submit.textContent = 'Sending…';
    delete status.dataset.state;
    status.textContent = 'Sending your enquiry…';
    let timer, slowTimer;
    let explanation = 'We couldn’t confirm receipt of your enquiry.';
    try {
      // Keep the retry key only in memory. No customer data goes in the URL or browser storage.
      const payload = data.toString();
      if (!pending || pending.payload !== payload) pending = {payload, id: crypto.randomUUID()};
      data.set('request_id', pending.id);
      data.set('_transport', 'web');
      const request = new AbortController();
      slowTimer = setTimeout(() => {
        status.textContent = 'Still waiting for confirmation. Please keep this page open and avoid sending twice.';
      }, 5000);
      timer = setTimeout(() => request.abort(), 30000);
      const response = await fetch(form.action, {
        method: 'POST', body: data, signal: request.signal,
        credentials: 'omit', redirect: 'error', referrerPolicy: 'origin'
      });
      if (![200, 201, 202].includes(response.status)) {
        if (response.status === 429) explanation = 'Please wait a moment before trying again.';
        throw new Error('Request failed');
      }
      const result = await response.json();
      if (!result || result.status !== 'received' || typeof result.reference !== 'string' ||
          !/^PH-[A-F0-9]{10}$/.test(result.reference)) throw new Error('Receipt not confirmed');

      const serviceLabel = service.options[service.selectedIndex].text;
      pending = null;
      submit.textContent = 'Enquiry received';
      copy.hidden = true;
      form.reset();
      document.getElementById('enquiry-hint').hidden = true;
      status.dataset.state = 'success';
      status.textContent = 'Thank you. P&H has received your enquiry. We’ll be in touch to discuss your job.';
      statusLine('enquiry-reference', 'Your reference is ' + result.reference);
      if (result.notification === 'web' && /^[0-9a-f]{64}$/.test(result.token)) {
        void notifyMorgan(data, serviceLabel, result, started).catch(() => {});
      }
    } catch (error) {
      busy = false;
      fields.forEach(field => { field.disabled = false; });
      submit.disabled = copy.disabled = false;
      submit.textContent = 'Try again';
      status.dataset.state = 'error';
      if (error.name === 'AbortError') explanation = 'Confirmation is taking longer than expected.';
      status.textContent = explanation + ' Your details are still here. You can try again, call Morgan or email your details directly.';
      fallback.hidden = false;
    } finally {
      clearTimeout(timer);
      clearTimeout(slowTimer);
      form.removeAttribute('aria-busy');
      status.focus();
      if (showTiming && status.dataset.state === 'success') {
        const elapsed = (performance.now() - started) / 1000;
        statusLine('enquiry-timing', 'Received in ' + elapsed.toFixed(1) + ' seconds');
      }
    }
  });
  submit.disabled = false;
  form.hidden = false;
}());
