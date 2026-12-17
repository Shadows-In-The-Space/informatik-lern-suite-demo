/**
 * Reusable Beginner Glossary Dialog with live search filter & backdrop-click close.
 * Strictly textContent-rendered (zero innerHTML).
 */

export function bindGlossaryModal({ entries, modalEl, gridEl, openBtn, closeBtn, triggerContainer = null }) {
  // Ensure accessible aria-labelledby on modal
  if (modalEl && !modalEl.getAttribute('aria-labelledby')) {
    const h2 = modalEl.querySelector('h2');
    if (h2) {
      if (!h2.id) h2.id = 'glossary-modal-title';
      modalEl.setAttribute('aria-labelledby', h2.id);
    }
  }

  // Inject live search input once right before #glossary-grid
  let searchInput = modalEl?.querySelector('.gloss-search') || null;
  if (modalEl && gridEl && !searchInput) {
    searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'gloss-search';
    searchInput.placeholder = '🔍 Begriff, Abkürzung oder Alltagsbild suchen…';
    searchInput.setAttribute('aria-label', 'Begriffe im Glossar filtern');
    gridEl.insertAdjacentElement('beforebegin', searchInput);
  }

  const renderCards = (query = '', focusId = null) => {
    gridEl.replaceChildren();
    const q = String(query || '').trim().toLowerCase();
    let focusEl = null;
    let shown = 0;

    for (const item of entries) {
      const hay = `${item.term || ''} ${item.badge || ''} ${item.simple || ''} ${item.analogy || ''} ${item.inApp || ''}`.toLowerCase();
      if (q && !hay.includes(q)) continue;
      shown += 1;

      const card = document.createElement('div');
      card.className = 'gloss-card' + (item.id === focusId ? ' gloss-focus' : '');

      const head = document.createElement('div');
      head.className = 'gloss-card-head';
      const term = document.createElement('span');
      term.className = 'gloss-term';
      term.textContent = item.term;
      const badge = document.createElement('span');
      badge.className = 'gloss-badge';
      badge.textContent = item.badge || '';
      head.append(term, badge);

      const pSimple = document.createElement('p');
      pSimple.textContent = item.simple;
      const pAnalogy = document.createElement('p');
      pAnalogy.className = 'gloss-analogy';
      pAnalogy.textContent = `Alltag: ${item.analogy}`;
      const pApp = document.createElement('p');
      pApp.className = 'gloss-inapp';
      pApp.textContent = `Hier in der App: ${item.inApp}`;

      card.append(head, pSimple, pAnalogy, pApp);
      gridEl.appendChild(card);
      if (item.id === focusId) focusEl = card;
    }

    if (shown === 0) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = `Kein Begriff gefunden für „${query}“.`;
      gridEl.appendChild(empty);
    }
    return focusEl;
  };

  searchInput?.addEventListener('input', () => {
    renderCards(searchInput.value, null);
  });

  const open = (focusId = null) => {
    if (searchInput) searchInput.value = '';
    const focusEl = renderCards('', focusId);
    modalEl.showModal();
    if (focusEl) focusEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  openBtn?.addEventListener('click', () => open());
  closeBtn?.addEventListener('click', () => modalEl.close());
  // Backdrop click closes dialog cleanly
  modalEl?.addEventListener('click', (ev) => {
    if (ev.target === modalEl) modalEl.close();
  });
  triggerContainer?.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-gloss]');
    if (btn) open(btn.dataset.gloss);
  });

  return { open };
}
