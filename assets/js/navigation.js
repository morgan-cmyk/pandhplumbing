(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  var services = document.querySelector('.services-menu');
  if (toggle && nav) {
    toggle.hidden = false;
    function closeMenu() {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (services) services.open = false;
    }
    toggle.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (nav.contains(document.activeElement)) toggle.focus();
        closeMenu();
      }
    });
    document.addEventListener('click', function (event) {
      if (!event.target.closest('.header-shell')) closeMenu();
    });
    window.matchMedia('(max-width: 760px)').addEventListener('change', closeMenu);
  }
  // Homepage is the existing review updater's source. Keep this static fallback
  // in sync when visitors open the dedicated reviews page.
  var reviewSection = document.querySelector('[data-sync-home-reviews]');
  if (reviewSection) {
    fetch('./', { credentials: 'same-origin' })
      .then(function (response) { if (!response.ok) throw new Error('Unavailable'); return response.text(); })
      .then(function (source) {
        var doc = new DOMParser().parseFromString(source, 'text/html');
        var reviews = doc.querySelector('#reviews .review-grid');
        var target = reviewSection.querySelector('.review-grid');
        if (reviews && target) target.replaceWith(document.importNode(reviews, true));
      }).catch(function () { /* The complete static reviews remain visible. */ });
  }
}());
