'use strict';
// One stable chapter order for the library, QR links, lessons and mission dashboard.
globalThis.KruM2 = (() => {
  const files = [
    'pythagoras', 'basic-real-numbers', 'prism-cylinder', 'transformations',
    'exponents', 'polynomials', 'statistics', 'congruence', 'parallel-lines',
    'geometric-reasoning', 'factoring-quadratic'
  ].map(slug => 'media-' + slug + '.html');

  function link(file, challenge = false) {
    const chapter = files.indexOf(file) + 1;
    return chapter ? 'm2.html?chapter=' + chapter + (challenge ? '&task=2' : '') : '';
  }

  function practice(file,challenge=false) {
    const route=link(file,challenge);
    return route?route+'&mode=student':'';
  }

  function file(chapter) {
    return files[Number(chapter) - 1] || '';
  }

  // Keep existing printed links usable. Explicit full lessons and anchors stay intact.
  if (globalThis.document?.currentScript?.hasAttribute('data-m2-entry')) {
    const target = link(location.pathname.split('/').pop());
    if (target && !location.search && (!location.hash || location.hash.startsWith('#library?'))) {
      location.replace(target + location.hash);
    }
  }
  return {link, file, practice};
})();
