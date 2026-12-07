(() => {
  const choices = [...document.querySelectorAll('[data-choice]')];
  const languages = choices.map(button => button.dataset.choice);
  const key = 'daifuku-site-language';

  let language = (navigator.language || 'en').toLowerCase().split('-')[0];
  try {
    const saved = localStorage.getItem(key);
    if (languages.includes(saved)) language = saved;
  } catch {
    // Keep language switching available when storage is blocked.
  }

  function applyLanguage(next) {
    document.documentElement.lang = next;
    document.querySelectorAll('[data-lang]').forEach(element => {
      element.hidden = element.dataset.lang !== next;
    });
    document.querySelectorAll('[data-label-ja]').forEach(element => {
      element.setAttribute('aria-label', element.getAttribute('data-label-' + next));
    });
    document.querySelectorAll('[data-alt-ja]').forEach(element => {
      element.alt = element.getAttribute('data-alt-' + next);
    });
    choices.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.choice === next));
    });
  }

  choices.forEach(button => {
    button.addEventListener('click', () => {
      const next = button.dataset.choice;
      applyLanguage(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        // This selection is still applied for the current page.
      }
    });
  });
  applyLanguage(languages.includes(language) ? language : 'en');
})();
