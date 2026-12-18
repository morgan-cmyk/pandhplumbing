if (new URLSearchParams(location.search).get('check')==='timing'){
 document.getElementById('quote-form').action='https://ph-enquiries.purposefulholly3.chatgpt.site/api/enquiries';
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

  function values() {
    const formData = new FormData(form);
    const params = new URLSearchParams();
    for (const key of ['name', 'phone', 'postcode', 'service', 'details', 'email', '_honey']) {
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
      const response = await fetch('https://formsubmit.co/ajax/92f665e9dc1d5b135dfce4cd8210598e', {
        method: 'POST', headers: {Accept:'application/json'}, body: details,
        credentials: 'omit', referrerPolicy: 'origin', redirect: 'error', keepalive: true
      });
      if (response.ok) {
        const answer = await response.json();
        if ((answer.success === true || answer.success === 'true') && !answer.error &&
            !/activat|verif|confirm your|not sent|error|fail|captcha|spam|unable/i.test(answer.message || '')) {
          result = 'accepted';
        }
      } else if (response.status === 429 || response.status === 503) {
        result = 'rejected';
      }
    } catch { /* Retain the saved job if the reply is interrupted. */ }
    if (result !== 'accepted' && status.dataset.state === 'success') {
      statusLine('enquiry-follow-up','Your enquiry is saved. Email delivery is unconfirmed. For urgent work, please call Morgan.');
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
    const digits = form.elements.phone.value.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) form.elements.phone.setCustomValidity('Enter a valid telephone number with the area code.');
    if (!form.reportValidity()) return;
    const data = values();
    if (data.get('_honey')) return;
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

      if (result.notification === 'web' && /^[0-9a-f]{64}$/.test(result.token)) {
        const serviceLabel = service.options[service.selectedIndex].text;
        void notifyMorgan(data, serviceLabel, result, started).catch(() => {});
      }
      pending = null;
      submit.textContent = 'Enquiry received';
      copy.hidden = true;
      form.reset();
      document.getElementById('enquiry-hint').hidden = true;
      status.dataset.state = 'success';
      status.textContent = 'Thank you. P&H has received your enquiry. We’ll be in touch to discuss your job.';
      statusLine('enquiry-reference', 'Your reference is ' + result.reference);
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

} else {
(function () {
  'use strict';
  const form = document.getElementById('quote-form');
  if (!form) return;
  const service = document.getElementById('enquiry-service');
  const selected = new URLSearchParams(location.search).get('service');
  if (selected && Array.from(service.options).some(option => option.value === selected)) service.value = selected;
  const submit = form.querySelector('[type="submit"]');
  const copy = document.getElementById('copy-enquiry');
  const status = document.getElementById('enquiry-status');
  const fallback = document.getElementById('enquiry-fallback');
  const email = document.getElementById('enquiry-email-fallback');
  const fields = Array.from(form.querySelectorAll('input, textarea, select'));
  const title = () => 'P&H website enquiry - ' + service.options[service.selectedIndex].text;
  let busy = false;

  function values() {
    const params = new URLSearchParams(new FormData(form));
    for (const [key, value] of params) params.set(key, value.trim());
    params.set('service', service.options[service.selectedIndex].text);
    if (!params.get('email')) params.delete('email');
    params.set('_subject', title());
    params.set('_url', 'https://pandhplumbing.uk/contact.html');
    return params;
  }

  function fallbackEmail() {
    const data = values();
    const lines = ['Hello P&H,', '', data.get('service'), 'Name: ' + data.get('name'),
      'Telephone: ' + data.get('phone'), 'Postcode: ' + data.get('postcode')];
    if (data.has('email')) lines.push('Email: ' + data.get('email'));
    lines.push('', data.get('details'));
    email.href = 'mailto:Morgan@pandhplumbing.uk?subject=' + encodeURIComponent(title()) +
      '&body=' + encodeURIComponent(lines.join('\r\n'));
  }
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    if (!fallback.hidden) fallbackEmail();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    for (const field of fields) {
      if (field.required && !field.value.trim()) field.setCustomValidity('Please fill in this field.');
    }
    const digits = form.elements.phone.value.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) form.elements.phone.setCustomValidity('Enter a valid telephone number with the area code.');
    if (!form.reportValidity()) return;
    const data = values();
    if (data.get('_honey')) return;
    busy = true;
    submit.disabled = copy.disabled = true;
    fields.forEach(field => { field.disabled = true; });
    fallback.hidden = true;
    email.removeAttribute('href');
    form.setAttribute('aria-busy', 'true');
    submit.textContent = 'Sending…';
    delete status.dataset.state;
    status.textContent = 'Sending your enquiry…';
    let timer, slowTimer;
    let explanation = 'The delivery service hasn’t confirmed your message yet.';
    try {
      const request = new AbortController();
      slowTimer = setTimeout(() => {
        status.textContent = 'Still waiting for confirmation. Please keep this page open and avoid sending twice.';
      }, 10000);
      timer = setTimeout(() => request.abort(), 120000);
      const response = await fetch(form.action, {
        method: 'POST', headers: {Accept: 'application/json'}, body: data,
        signal: request.signal, credentials: 'omit', redirect: 'error'
      });
      if (!response.ok) {
        explanation = 'The delivery service returned an error (' + response.status + ').';
        throw new Error('Request failed');
      }
      explanation = 'The delivery service returned an unexpected response.';
      const result = await response.json();
      if ((result.success !== true && result.success !== 'true') || result.error ||
        /activat|verif|confirm your|not sent|error|fail|captcha|spam|unable/i.test(result.message || '')) {
        explanation = 'The delivery service could not accept your enquiry.';
        throw new Error('Delivery not confirmed');
      }
      submit.textContent = 'Enquiry sent';
      copy.hidden = true;
      status.dataset.state = 'success';
      status.textContent = 'Thank you. Your enquiry has been sent to P&H. We’ll be in touch to discuss the work.';
      form.reset();
      document.getElementById('enquiry-hint').hidden = true;
    } catch (error) {
      busy = false;
      fields.forEach(field => { field.disabled = false; });
      submit.disabled = copy.disabled = false;
      submit.textContent = 'Try again';
      status.dataset.state = 'error';
      if (error.name === 'AbortError') explanation = 'Confirmation is taking longer than expected.';
      status.textContent = explanation + ' Your details are still here. Please call Morgan or email your details if you need help.';
      fallbackEmail();
      fallback.hidden = false;
    } finally {
      clearTimeout(timer);
      clearTimeout(slowTimer);
      form.removeAttribute('aria-busy');
      status.focus();
    }
  });
  submit.disabled = false;
  form.hidden = false;
}());

}
