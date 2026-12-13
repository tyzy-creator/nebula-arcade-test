// All games page: search by name and filter by type.
// Each game is a card in games/index.html with data-name, data-type and data-keywords.
// To add a game, copy a card there. A new data-type (for example "minecraft") gets its own filter button by itself;
// TYPE_LABELS below only sets the button's wording.
(() => {
  const TYPE_LABELS = { original: 'Nebula Arcade originals', minecraft: 'Minecraft' };
  const grid = document.getElementById('agGrid');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.ag-card')];
  const input = document.getElementById('agSearch');
  const clearBtn = document.getElementById('agClear');
  const chips = document.getElementById('agTypes');
  const countEl = document.getElementById('agCount');
  const empty = document.getElementById('agEmpty');
  const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const label = (t) => TYPE_LABELS[t] || t.replace(/(^|[-\s])\w/g, (m) => m.toUpperCase()).replace(/-/g, ' ');

  // the type buttons: All, then each type that has games, with how many
  const types = [];
  for (const c of cards) if (!types.includes(c.dataset.type)) types.push(c.dataset.type);
  const chip = (value, text, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ag-chip'; b.dataset.type = value;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<span></span><b></b>';
    b.firstChild.textContent = text; b.lastChild.textContent = n;
    b.addEventListener('click', () => { type = value; apply(true); });
    chips.appendChild(b);
  };
  chip('', 'All types', cards.length);
  for (const t of types) chip(t, label(t), cards.filter((c) => c.dataset.type === t).length);

  // start from the link (?q=…&type=…), so a filtered page can be shared
  const params = new URLSearchParams(location.search);
  let type = types.includes(params.get('type')) ? params.get('type') : '';
  input.value = params.get('q') || '';

  function apply(fromUser) {
    const q = fold(input.value.trim());
    let shown = 0;
    for (const c of cards) {
      const text = fold(c.dataset.name + ' ' + (c.dataset.keywords || ''));
      const ok = (!type || c.dataset.type === type) && (!q || q.split(/\s+/).every((w) => text.includes(w)));
      c.hidden = !ok;
      if (ok) shown++;
    }
    for (const b of chips.children) b.setAttribute('aria-pressed', String(b.dataset.type === type));
    clearBtn.hidden = !input.value;
    countEl.textContent = shown === 1 ? '1 game' : shown + ' games';
    empty.hidden = shown > 0;
    if (fromUser) {
      const p = new URLSearchParams();
      if (input.value.trim()) p.set('q', input.value.trim());
      if (type) p.set('type', type);
      const qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  }

  input.addEventListener('input', () => apply(true));
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { input.value = ''; apply(true); } });
  clearBtn.addEventListener('click', () => { input.value = ''; apply(true); input.focus(); });
  document.getElementById('agReset').addEventListener('click', () => { input.value = ''; type = ''; apply(true); input.focus(); });
  apply(false);
})();
