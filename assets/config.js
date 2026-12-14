// Public deployment URL only. Keep TEACHER_PIN in Apps Script Properties.
const webAppUrl = '';
window.KruSheetsUrl = /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(webAppUrl) ? webAppUrl : '';
