import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslationAssistant } from '../context/TranslationAssistantContext';

function getResourceIdFromPath(pathname) {
  const match = /^\/learner\/resources\/(\d+)/.exec(pathname || '');
  return match ? Number(match[1]) : null;
}

/**
 * Displays a compact floating contextual toolbar near learner text selections
 * on supported reading surfaces (descriptions, PDF text layers, video transcripts, notes).
 */
export default function TextSelectionMenu() {
  const { isLearner, handleSelectedTextAction } = useTranslationAssistant();
  const location = useLocation();
  const menuRef = useRef(null);
  const [menuState, setMenuState] = useState(null); // { text, top, left }

  useEffect(() => {
    setMenuState(null);
  }, [location.pathname]);

  useEffect(() => {
    if (!isLearner) {
      setMenuState(null);
      return undefined;
    }

    let timer = null;

    function checkSelection() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setMenuState(null);
        return;
      }

      const text = sel.toString().trim();
      if (text.length < 2 || text.length > 2500) {
        setMenuState(null);
        return;
      }

      const anchorEl = sel.anchorNode?.nodeType === 1
        ? sel.anchorNode
        : sel.anchorNode?.parentElement;

      if (!anchorEl) {
        setMenuState(null);
        return;
      }

      // Ignore editable inputs and selections made inside the floating chatbot panel itself
      if (
        anchorEl.closest('input, textarea, select, [data-translation-panel="true"], .op-selection-popover')
      ) {
        return;
      }

      // Restrict to learner main study surfaces
      const inStudyArea = anchorEl.closest('.op-shell-main, main');
      if (!inStudyArea) {
        setMenuState(null);
        return;
      }

      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        setMenuState(null);
        return;
      }

      const menuWidth = 278;
      const top = rect.top > 56 ? rect.top - 48 : Math.min(window.innerHeight - 54, rect.bottom + 8);
      const rawLeft = rect.left + rect.width / 2 - menuWidth / 2;
      const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rawLeft));

      setMenuState({ text, top, left });
    }

    function scheduleCheck() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(checkSelection, 90);
    }

    function handleMouseDown(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        // Defer clear so drag-selection can compute cleanly
        setTimeout(() => {
          const s = window.getSelection();
          if (!s || s.isCollapsed) setMenuState(null);
        }, 50);
      }
    }

    document.addEventListener('mouseup', scheduleCheck);
    document.addEventListener('keyup', scheduleCheck);
    document.addEventListener('touchend', scheduleCheck);
    document.addEventListener('mousedown', handleMouseDown);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('mouseup', scheduleCheck);
      document.removeEventListener('keyup', scheduleCheck);
      document.removeEventListener('touchend', scheduleCheck);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [isLearner]);

  if (!isLearner || !menuState) {
    return null;
  }

  const resourceId = getResourceIdFromPath(location.pathname);

  function trigger(mode) {
    const chosen = menuState.text;
    setMenuState(null);
    window.getSelection()?.removeAllRanges();
    handleSelectedTextAction(chosen, mode, resourceId);
  }

  return (
    <div
      ref={menuRef}
      className="op-selection-popover"
      style={{ top: `${menuState.top}px`, left: `${menuState.left}px` }}
      role="toolbar"
      aria-label="Selected text translation actions"
    >
      <button type="button" className="op-selection-btn op-selection-btn-primary" onClick={() => trigger('TRANSLATE')}>
        <i className="bi bi-translate" aria-hidden="true"></i> Translate
      </button>
      <button type="button" className="op-selection-btn" onClick={() => trigger('EXPLAIN_SIMPLE')}>
        Explain Simply
      </button>
      <button type="button" className="op-selection-btn" onClick={() => trigger('ASK_AI')}>
        Ask AI
      </button>
    </div>
  );
}
