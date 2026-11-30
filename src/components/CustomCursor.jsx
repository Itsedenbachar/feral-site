import { useEffect, useRef } from 'react';

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      const mouseX = e.clientX;
      const mouseY = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.opacity = '1';
        // `translate`, not `transform`: the click shrink uses `scale`, which would also
        // shrink a transform-based position and yank the cursor toward the top-left corner.
        dotRef.current.style.translate = `${mouseX - 3}px ${mouseY - 3}px`;
      }
      if (ringRef.current) {
        ringRef.current.style.opacity = '1';
        ringRef.current.style.translate = `${mouseX - 16}px ${mouseY - 16}px`;
      }
    };

    const onDown = () => {
      dotRef.current?.classList.add('clicking');
      ringRef.current?.classList.add('clicking');
    };
    const onUp = () => {
      dotRef.current?.classList.remove('clicking');
      ringRef.current?.classList.remove('clicking');
    };

    // Decide big/small from whatever the pointer is over right now. This also runs when
    // the thing under the pointer disappears (e.g. the close button), so the ring can't stick.
    const HOVER_TARGETS = 'a, button, [role="button"], [data-cursor-hover]';
    const onOver = (e) => {
      const interactive = !!(e.target.closest && e.target.closest(HOVER_TARGETS));
      ringRef.current?.classList.toggle('hovering', interactive);
    };

    const onLeave = () => {
      if (dotRef.current) dotRef.current.style.opacity = '0';
      if (ringRef.current) ringRef.current.style.opacity = '0';
    };

    const CURSOR_TARGETS = '.fp__filter-btn, .fp__item button, .fp__item div[role="button"]';
    const onContextMenu = (e) => {
      if (e.target.closest && e.target.closest(CURSOR_TARGETS)) e.preventDefault();
    };
    const onSelectStart = (e) => {
      if (e.target.closest && e.target.closest(CURSOR_TARGETS)) e.preventDefault();
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('selectstart', onSelectStart);

    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('selectstart', onSelectStart);
    };
  }, []);

  return (
    <>
      <style>{`
        .cursor-dot {
          position: fixed;
          top: 0; left: 0;
          width: 6px; height: 6px;
          background: white;
          border-radius: 50%;
          pointer-events: none;
          z-index: 99999;
          mix-blend-mode: difference;
          will-change: translate;
          opacity: 0;
        }
        .cursor-ring {
          position: fixed;
          top: 0; left: 0;
          width: 32px; height: 32px;
          border: 1px solid white;
          border-radius: 50%;
          pointer-events: none;
          z-index: 99998;
          mix-blend-mode: difference;
          will-change: translate;
          transition: width 0.2s ease, height 0.2s ease, margin 0.2s ease;
          opacity: 0;
        }
        .cursor-dot.clicking { scale: 0.75; }
        .cursor-ring.hovering {
          width: 48px; height: 48px;
          margin-left: -8px; margin-top: -8px;
        }
        .cursor-ring.clicking { scale: 0.75; }
        /* Set by the video player after the mouse rests on a playing video */
        body.cursor-idle .cursor-dot {
          opacity: 0 !important;
          transition: opacity 250ms ease;
        }
        body.cursor-idle .cursor-ring {
          opacity: 0 !important;
          transition: opacity 250ms ease, width 0.2s ease, height 0.2s ease, margin 0.2s ease;
        }
        @media (max-width: 768px), (hover: none) {
          .cursor-dot, .cursor-ring { display: none; }
        }
      `}</style>
      <div ref={dotRef} className="cursor-dot" />
      <div ref={ringRef} className="cursor-ring" />
    </>
  );
}
