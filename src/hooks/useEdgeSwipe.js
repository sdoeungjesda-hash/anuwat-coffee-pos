import { useEffect, useRef } from 'react';
import { hapticLight } from '../utils/haptics';

function isInteractiveOrHorizontalScroll(target) {
  let el = target;
  while (el && el !== document.body) {
    const tag = el.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || el.dataset?.noSwipe === 'true') {
      return true;
    }
    if (el.classList?.contains('overflow-x-auto') && el.scrollWidth > el.clientWidth + 4) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function useEdgeSwipe({ onSwipeRight, onSwipeLeft }) {
  const startRef = useRef(null);

  useEffect(() => {
    const handleTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      if (isInteractiveOrHorizontalScroll(e.target)) {
        startRef.current = null;
        return;
      }
      const touch = e.touches[0];
      const vw = window.innerWidth;
      // Only activate near left edge (<= 44px) or right edge (>= vw - 44px)
      const isLeftEdge = touch.clientX <= 44;
      const isRightEdge = touch.clientX >= vw - 44;
      if (!isLeftEdge && !isRightEdge) {
        startRef.current = null;
        return;
      }
      startRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        isLeftEdge,
        isRightEdge,
      };
    };

    const handleTouchEnd = (e) => {
      if (!startRef.current || e.changedTouches.length !== 1) return;
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - startRef.current.x;
      const deltaY = touch.clientY - startRef.current.y;
      const { isLeftEdge, isRightEdge } = startRef.current;
      startRef.current = null;

      if (Math.abs(deltaX) < 55 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.2) {
        return;
      }

      if (deltaX >= 55 && isLeftEdge && onSwipeRight) {
        hapticLight();
        onSwipeRight();
      } else if (deltaX <= -55 && isRightEdge && onSwipeLeft) {
        hapticLight();
        onSwipeLeft();
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onSwipeRight, onSwipeLeft]);
}

export function scrollContainerToTop(containerEl) {
  hapticLight();
  if (containerEl && typeof containerEl.scrollTo === 'function') {
    containerEl.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
