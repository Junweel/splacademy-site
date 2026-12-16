// The master includes the original animated mark, including the yellow square.
// Never overlay a second logo. Hold the decoded final frame through the dissolve.
export function handoff(dialog, skipped, complete) {
  const immediate = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (immediate) return complete();
  dialog.classList.toggle('is-skipped', skipped);
  dialog.classList.add('is-exiting');
  const guard = setTimeout(finish, skipped ? 240 : 1050);
  function finish(event) {
    if (event && (event.target !== dialog || event.propertyName !== 'opacity')) return;
    clearTimeout(guard);
    dialog.removeEventListener('transitionend', finish);
    complete();
  }
  dialog.addEventListener('transitionend', finish);
}
