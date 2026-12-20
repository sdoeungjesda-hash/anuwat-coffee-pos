// Lock the page behind any open full-screen overlay (modal / drawer / bottom sheet)
// so swiping inside the panel never scrolls the home page underneath.
let lockedY = null;

function hasOverlay() {
  return !!document.querySelector('.fixed.inset-0');
}

function sync() {
  const body = document.body;
  if (hasOverlay()) {
    if (lockedY === null) {
      lockedY = window.scrollY;
      body.style.top = `-${lockedY}px`;
      body.classList.add('scroll-locked');
    }
  } else if (lockedY !== null) {
    body.classList.remove('scroll-locked');
    body.style.top = '';
    window.scrollTo(0, lockedY);
    lockedY = null;
  }
}

export function initScrollLock() {
  const obs = new MutationObserver(sync);
  obs.observe(document.body, { childList: true, subtree: true });
  sync();
}
