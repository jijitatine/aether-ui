const shapes = {
  projects: [
    ['82%', '44%'], ['60%'], ['86%'], ['74%']
  ],
  products: [
    ['16px'], ['84%', '41%'], ['68%'], ['62%'], ['55%'], ['76%']
  ]
};

// Placeholders occupy the real columns; they do not represent accessible rows.
export function renderTableLoading(body, kind, count = 3) {
  body.dataset.corTable = 'loading';
  body.replaceChildren();
  for (let i = 0; i < count; i++) {
    const row = body.insertRow();
    row.setAttribute('aria-hidden', 'true');
    row.style.setProperty('--cor-row-delay', i * 55 + 'ms');
    shapes[kind].forEach((widths, column) => {
      const cell = row.insertCell();
      const stack = document.createElement('span');
      stack.className = 'cor-table-skeleton';
      stack.dataset.shape = kind === 'products' && column === 0 ? 'check' : 'line';
      widths.forEach((width, line) => {
        const bar = document.createElement('i');
        bar.style.setProperty('--cor-bar-width', width);
        bar.style.setProperty('--cor-bar-delay', (column * 28 + line * 26) + 'ms');
        stack.append(bar);
      });
      cell.append(stack);
    });
  }
}

export function animateTableLoaded(body) {
  body.dataset.corTable = 'revealed';
  [...body.rows].forEach((row, i) => row.style.setProperty('--cor-row-delay', Math.min(i, 7) * 32 + 'ms'));
}
