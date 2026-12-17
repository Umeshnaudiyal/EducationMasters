/**
 * Prevents mouse wheel scroll events inside a container from chaining to the page viewport
 * when reaching the top/bottom boundary or when the container has no vertical overflow.
 */
export function containElementScroll(el) {
  if (!el) return () => {};

  const handleWheel = (e) => {
    if (e.ctrlKey || e.deltaY === 0) return;

    const { scrollTop, scrollHeight, clientHeight } = el;
    const hasVerticalOverflow = scrollHeight > clientHeight + 1;
    if (!hasVerticalOverflow) {
      e.preventDefault();
      return;
    }

    const atTop = scrollTop <= 0 && e.deltaY < 0;
    const atBottom = scrollTop + clientHeight >= scrollHeight - 1 && e.deltaY > 0;
    if (atTop || atBottom) {
      e.preventDefault();
    }
  };

  el.addEventListener('wheel', handleWheel, { passive: false });
  return () => el.removeEventListener('wheel', handleWheel);
}

/**
 * Locks page viewport wheel scrolling while an overlay/dropdown filter panel is open,
 * while still allowing nested `[data-filter-scroll="true"]` containers to scroll within bounds.
 */
export function lockBackgroundWheelWhileOpen() {
  if (typeof window === 'undefined') return () => {};

  const handleWindowWheel = (e) => {
    if (e.ctrlKey) return;

    const targetEl = e.target instanceof Element ? e.target : null;
    const scroller = targetEl?.closest('[data-filter-scroll="true"]');
    if (!scroller) {
      e.preventDefault();
      return;
    }

    const { scrollTop, scrollHeight, clientHeight } = scroller;
    const hasVerticalOverflow = scrollHeight > clientHeight + 1;
    if (!hasVerticalOverflow) {
      e.preventDefault();
      return;
    }

    const atTop = scrollTop <= 0 && e.deltaY < 0;
    const atBottom = scrollTop + clientHeight >= scrollHeight - 1 && e.deltaY > 0;
    if (atTop || atBottom) {
      e.preventDefault();
    }
  };

  window.addEventListener('wheel', handleWindowWheel, { passive: false });
  return () => window.removeEventListener('wheel', handleWindowWheel);
}

