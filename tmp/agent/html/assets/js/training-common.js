const byId = (id) => document.getElementById(id);
const setText = (id, value) => { byId(id).textContent = value; };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function reveal(element) {
  if (!reducedMotion.matches) {
    element.animate(
      [{ opacity: 0.5, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 220, easing: 'ease-out' }
    );
  }
}

function choose(buttons, selected) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected));
}
