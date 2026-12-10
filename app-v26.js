// Dartarossa V26 FINAL. Stable entry point; previous working modules are preserved.
import './app-v25-controls.js';
// V27 test extension, admin-only and read-only. No Firestore writes.
if (document.body.dataset.mode === 'admin') import('./app-v27-highlights-import.js');
