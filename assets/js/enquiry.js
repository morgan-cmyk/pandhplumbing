(function () {
  'use strict';
  var form = document.getElementById('quote-form');
  if (!form) return;
  var service = document.getElementById('enquiry-service');
  var selected = new URLSearchParams(window.location.search).get('service');
  if (selected && Array.from(service.options).some(function (o) { return o.value === selected; })) service.value = selected;
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    var data = new FormData(form);
    var label = service.options[service.selectedIndex].text;
    var body = ['Hello P&H,', '', 'I would like to enquire about: ' + label, 'Name: ' + data.get('name'), 'Telephone: ' + data.get('phone'), 'Postcode: ' + data.get('postcode'), '', 'Job details:', data.get('details'), '', 'Thank you.'].join('\r\n');
    document.getElementById('enquiry-status').textContent = 'Your email app should open with your enquiry. Please check the details, attach any photos and press Send. If it does not open, use the direct email or telephone links.';
    window.location.href = 'mailto:Morgan@pandhplumbing.uk?subject=' + encodeURIComponent('P&H website enquiry - ' + label) + '&body=' + encodeURIComponent(body);
  });
  form.querySelector('button[type="submit"]').disabled = false;
  form.hidden = false;
}());
