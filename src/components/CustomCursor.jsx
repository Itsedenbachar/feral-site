import { useEffect } from 'react';

// The site uses the normal browser pointer (arrow, hand over clickable things).
// This only keeps a side behavior: no right-click menu or text selection on the
// portfolio filter buttons and project titles.
export default function CustomCursor() {
  useEffect(() => {
    const TARGETS = '.fp__filter-btn, .fp__item button, .fp__item div[role="button"]';
    const block = (e) => {
      if (e.target.closest && e.target.closest(TARGETS)) e.preventDefault();
    };
    document.addEventListener('contextmenu', block);
    document.addEventListener('selectstart', block);
    return () => {
      document.removeEventListener('contextmenu', block);
      document.removeEventListener('selectstart', block);
    };
  }, []);

  return null;
}
