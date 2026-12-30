/* Aether CalendarWidget — local calendar dates, a persistent selection indicator. */
(function () {
  'use strict';
  const dateAt = (year, month, day) => new Date(year, month, day, 12);
  const localToday = () => { const d = new Date(); return dateAt(d.getFullYear(), d.getMonth(), d.getDate()); };
  const iso = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) throw new RangeError('Expected a local ISO date');
    const [year, month, day] = value.split('-').map(Number);
    const date = dateAt(year, month - 1, day);
    if (iso(date) !== value) throw new RangeError('Invalid calendar date');
    return date;
  }
  const addDays = (date, delta) => dateAt(date.getFullYear(), date.getMonth(), date.getDate() + delta);
  const weekIndex = (date) => (date.getDay() + 6) % 7;
  const weekStart = (date) => addDays(date, -weekIndex(date));
  function addMonths(date, delta) {
    const first = dateAt(date.getFullYear(), date.getMonth() + delta, 1);
    const last = dateAt(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return dateAt(first.getFullYear(), first.getMonth(), Math.min(last, date.getDate()));
  }
  function monthGrid(date) {
    const first = dateAt(date.getFullYear(), date.getMonth(), 1);
    const start = weekStart(first);
    const days = dateAt(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const rows = Math.ceil((weekIndex(first) + days) / 7);
    return { rows, dates: Array.from({ length: rows * 7 }, (_, index) => addDays(start, index)) };
  }

  // Pure date functions also run in the repository's Node-based tests.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { iso, parseDate, addDays, addMonths, weekStart, monthGrid };
    return;
  }

  const longDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' });
  const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
  const monthYear = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
  const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"></path></svg>';

  function setupCalendarWidget(root, options = {}) {
    let selected = options.date ? parseDate(options.date) : localToday();
    let mode = options.view === 'month' ? 'month' : 'week';
    let events = Array.isArray(options.events) ? options.events.slice() : [];
    let lastISO = '';
    let currentMonth = '';
    let gridAnchor = selected;
    let syncFrame = 0;
    let dateFrame = 0;
    let renderDates = [];
    let selectedButton;
    root.classList.add('aether-calendar-widget', 'aw-no-transition');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Calendrier et agenda');
    root.innerHTML = `
      <div class="aw-toolbar">
        <div class="tabs segmented aw-segment" role="group" aria-label="Vue du calendrier">
          <button type="button" data-aw-view="week" aria-pressed="true">Semaine</button>
          <button type="button" data-aw-view="month" aria-pressed="false">Mois</button>
        </div>
        <div class="aw-nav">
          <button type="button" class="icon-button aw-icon" data-aw-step="-1" aria-label="Période précédente">${icon('m15 6-6 6 6 6')}</button>
          <button type="button" class="icon-button aw-icon" data-aw-step="1" aria-label="Période suivante">${icon('m9 6 6 6-6 6')}</button>
        </div>
      </div>
      <div class="aw-header" aria-hidden="true">
        <span class="aw-big-day"></span>
        <div class="aw-date-detail"><span class="aw-weekday"></span><span class="aw-month-year"></span></div>
      </div>
      <div class="aw-calendar" role="group" aria-label="Jours du calendrier">
        <div class="aw-weekdays" aria-hidden="true"><span>Lun</span><span>Mar</span><span>Mer</span><span>Jeu</span><span>Ven</span><span>Sam</span><span>Dim</span></div>
        <div class="aw-viewport">
          <div class="aw-grid" role="group" aria-label="Sélectionner un jour">
            <div class="aw-puck" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      <div class="aw-agenda-heading"><strong>Événements</strong><button class="button ghost small aw-today" type="button">Aujourd’hui</button></div>
      <div class="aw-agenda"><ul class="aw-events" aria-label="Événements du jour"></ul>
        ${options.onAdd ? '<button type="button" class="icon-button aw-icon aw-add" aria-label="Ajouter un événement">' + icon('M12 5v14M5 12h14') + '</button>' : ''}
      </div>
      <div class="aw-sr-only" role="status" aria-live="polite" aria-atomic="true"></div>`;

    const viewport = root.querySelector('.aw-viewport');
    const header = root.querySelector('.aw-header');
    const grid = root.querySelector('.aw-grid');
    const puck = root.querySelector('.aw-puck');
    const status = root.querySelector('[role="status"]');
    const rows = [];
    const buttons = [];
    // Reuse the same nodes in both views: selection and week expansion never remount.
    for (let rowIndex = 0; rowIndex < 6; rowIndex++) {
      const row = document.createElement('div');
      row.className = 'aw-row';
      for (let col = 0; col < 7; col++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'aw-day';
        button.append(document.createElement('span'));
        button.tabIndex = -1;
        row.append(button);
        buttons.push(button);
      }
      grid.append(row);
      rows.push(row);
    }

    function syncWithoutJump() {
      root.classList.add('aw-no-transition');
      cancelAnimationFrame(syncFrame);
      // Commit the new grid coordinates before re-enabling transitions.
      void grid.offsetWidth;
      syncFrame = requestAnimationFrame(() => { root.classList.remove('aw-no-transition'); });
    }

    function render({ focus = false } = {}) {
      const selectedISO = iso(selected);
      const todayISO = iso(localToday());
      // A week spanning two months keeps its physical cells when selecting either
      // side of that boundary. In month mode, show the selected date's own month.
      let calendar = monthGrid(gridAnchor);
      if (mode === 'month' || !calendar.dates.some(date => iso(date) === selectedISO)) {
        gridAnchor = selected;
        calendar = monthGrid(gridAnchor);
      }
      const month = iso(gridAnchor).slice(0, 7);
      renderDates = calendar.dates;
      const selectedIndex = renderDates.findIndex(date => iso(date) === selectedISO);
      const selectedRow = Math.floor(selectedIndex / 7);
      const col = selectedIndex % 7;
      const newMonth = currentMonth !== month;
      if (newMonth) root.classList.add('aw-no-transition');
      currentMonth = month;
      const counts = new Map();
      for (const event of events) counts.set(event.date, (counts.get(event.date) || 0) + 1);

      rows.forEach((row, i) => {
        const visible = i < calendar.rows && (mode === 'month' || i === selectedRow);
        row.hidden = i >= calendar.rows;
        row.inert = !visible;
        row.setAttribute('aria-hidden', String(!visible));
      });
      buttons.forEach((button, index) => {
        const date = renderDates[index];
        if (!date) {
          button.tabIndex = -1;
          button.dataset.date = '';
          return;
        }
        const value = iso(date);
        const count = counts.get(value) || 0;
        const chosen = value === selectedISO;
        button.dataset.date = value;
        button.dataset.outside = String(mode === 'month' && date.getMonth() !== gridAnchor.getMonth());
        button.dataset.events = String(count > 0);
        button.firstElementChild.textContent = date.getDate();
        button.setAttribute('aria-label', longDate.format(date) + (count ? ', ' + count + (count === 1 ? ' événement' : ' événements') : ''));
        button.setAttribute('aria-pressed', String(chosen));
        if (value === todayISO) button.setAttribute('aria-current', 'date');
        else button.removeAttribute('aria-current');
        button.tabIndex = chosen ? 0 : -1;
      });
      selectedButton = buttons[selectedIndex];
      root.dataset.view = mode;
      root.querySelector('.aw-segment').style.setProperty('--tab-index', mode === 'month' ? '1' : '0');
      root.querySelectorAll('[data-aw-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.awView === mode)));
      viewport.style.setProperty('--aw-visible-rows', mode === 'month' ? calendar.rows : 1);
      grid.style.setProperty('--aw-offset', mode === 'month' ? 0 : selectedRow);
      puck.style.setProperty('--aw-col', col);
      puck.style.setProperty('--aw-selected-row', selectedRow);
      root.querySelector('[data-aw-step="-1"]').setAttribute('aria-label', mode === 'week' ? 'Semaine précédente' : 'Mois précédent');
      root.querySelector('[data-aw-step="1"]').setAttribute('aria-label', mode === 'week' ? 'Semaine suivante' : 'Mois suivant');
      if (lastISO !== selectedISO) {
        header.querySelector('.aw-big-day').textContent = String(selected.getDate()).padStart(2, '0');
        header.querySelector('.aw-weekday').textContent = weekday.format(selected);
        header.querySelector('.aw-month-year').textContent = monthYear.format(selected);
        if (lastISO) {
          header.classList.remove('aw-changing');
          cancelAnimationFrame(dateFrame);
          dateFrame = requestAnimationFrame(() => header.classList.add('aw-changing'));
        }
        lastISO = selectedISO;
      }
      const list = root.querySelector('.aw-events');
      const dayEvents = events.filter(event => event.date === selectedISO)
        .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      list.replaceChildren();
      if (!dayEvents.length) {
        const empty = document.createElement('li');
        empty.className = 'aw-event aw-empty';
        empty.textContent = 'Aucun événement prévu';
        list.append(empty);
      } else {
        for (const event of dayEvents) {
          const item = document.createElement('li');
          item.className = 'aw-event';
          if (event.time) {
            const time = document.createElement('time');
            time.dateTime = event.time;
            time.textContent = event.time;
            item.append(time);
          }
          const title = document.createElement('span');
          title.textContent = event.title;
          item.append(title);
          list.append(item);
        }
      }
      status.textContent = longDate.format(selected) + ', ' + (dayEvents.length === 0 ? 'aucun événement' : dayEvents.length + (dayEvents.length === 1 ? ' événement' : ' événements')) + '. Vue ' + (mode === 'week' ? 'semaine' : 'mois') + '.';
      if (newMonth) syncWithoutJump();
      if (focus || grid.contains(document.activeElement)) selectedButton.focus({ preventScroll: true });
    }

    function change(nextDate, nextMode = mode, focus = false) {
      const changed = iso(nextDate) !== iso(selected) || nextMode !== mode;
      selected = nextDate;
      mode = nextMode;
      render({ focus });
      if (changed) options.onChange?.({ date: iso(selected), view: mode });
    }

    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || !root.contains(button)) return;
      if (button.dataset.awView) change(selected, button.dataset.awView);
      else if (button.dataset.awStep) {
        const delta = Number(button.dataset.awStep);
        change(mode === 'week' ? addDays(selected, delta * 7) : addMonths(selected, delta));
      } else if (button.dataset.date) change(parseDate(button.dataset.date), mode, true);
      else if (button.classList.contains('aw-today')) change(localToday());
      else if (button.classList.contains('aw-add')) options.onAdd?.(iso(selected), button);
    });
    grid.addEventListener('keydown', event => {
      if (!event.target.classList.contains('aw-day')) return;
      let next;
      switch (event.key) {
        case 'ArrowLeft': next = addDays(selected, -1); break;
        case 'ArrowRight': next = addDays(selected, 1); break;
        case 'ArrowUp': next = addDays(selected, -7); break;
        case 'ArrowDown': next = addDays(selected, 7); break;
        case 'Home': next = weekStart(selected); break;
        case 'End': next = addDays(weekStart(selected), 6); break;
        case 'PageUp': next = addMonths(selected, event.shiftKey ? -12 : -1); break;
        case 'PageDown': next = addMonths(selected, event.shiftKey ? 12 : 1); break;
        default: return;
      }
      event.preventDefault();
      change(next, mode, true);
    });
    render();
    return {
      getState: () => ({ date: iso(selected), view: mode }),
      setDate: (value) => change(parseDate(value)),
      setView: (view) => { if (view === 'week' || view === 'month') change(selected, view); },
      setEvents: (value) => { events = value.slice(); render(); }
    };
  }

  let demoSequence = 0;
  function setupDemo(root) {
    const today = localToday();
    const events = [
      { date: iso(today), time: '10:00', title: 'Point d’équipe' },
      { date: iso(today), time: '15:30', title: 'Revue du projet' },
      { date: iso(addDays(today, 1)), time: '09:00', title: 'Rendez-vous' },
      { date: iso(addDays(today, 3)), time: '18:30', title: 'Dîner' },
      { date: iso(addDays(today, -2)), title: 'Journée libre' }
    ];
    let addingDate = iso(today);
    const widget = setupCalendarWidget(root, {
      events,
      onChange({ date }) {
        // Keep the add form associated with the date for which it was opened.
        if (!form.hidden && date !== addingDate) closeForm(false);
      },
      onAdd(date) {
        addingDate = date;
        form.querySelector('[data-aw-add-date]').textContent = longDate.format(parseDate(date));
        form.hidden = false;
        form.elements.title.focus({ preventScroll: true });
      }
    });
    const form = document.createElement('form');
    form.className = 'aw-demo-form';
    form.hidden = true;
    const timeId = 'aw-demo-time-' + (++demoSequence);
    form.innerHTML = `
      <strong data-aw-add-date></strong>
      <div class="field aw-title-field"><label for="${timeId}-title">Événement</label><input id="${timeId}-title" name="title" type="text" required maxlength="120" placeholder="Nom de l’événement"></div>
      <div class="date-time-field aw-time-field">
        <label id="${timeId}-label" for="${timeId}-trigger">Heure (facultative)</label>
        <input id="${timeId}" name="time" type="hidden" value="">
        <button id="${timeId}-trigger" type="button" class="date-time-control calendar-trigger"
          data-time-input="${timeId}" aria-haspopup="dialog" aria-controls="aether-time-popover"
          aria-expanded="false" aria-labelledby="${timeId}-label ${timeId}-value">
          <span id="${timeId}-value" data-calendar-value data-empty>Choisir une heure</span>
          <span class="date-time-icon date-time-icon-clock" aria-hidden="true"></span>
        </button>
        <button type="button" class="button ghost small aw-time-clear" data-aw-clear-time hidden>Effacer l’heure</button>
      </div>
      <div class="aw-form-actions"><button class="button secondary" type="button" data-aw-cancel>Annuler</button><button class="button primary" type="submit">Ajouter</button></div>`;
    root.append(form);
    const timeInput = form.elements.time;
    const timeTrigger = form.querySelector('[data-time-input]');
    const timeLabel = timeTrigger.querySelector('[data-calendar-value]');
    const clearTime = form.querySelector('[data-aw-clear-time]');
    timeInput.addEventListener('change', () => { clearTime.hidden = !timeInput.value; });
    function resetTime(restoreFocus = false) {
      window.AetherTimePicker?.dismiss(timeTrigger);
      timeInput.value = '';
      timeLabel.textContent = 'Choisir une heure';
      timeLabel.setAttribute('data-empty', '');
      clearTime.hidden = true;
      if (restoreFocus) timeTrigger.focus({ preventScroll: true });
    }
    clearTime.addEventListener('click', () => resetTime(true));
    function closeForm(restoreFocus = true) {
      resetTime();
      form.hidden = true;
      form.reset();
      if (restoreFocus) root.querySelector('.aw-add').focus({ preventScroll: true });
    }
    form.querySelector('[data-aw-cancel]').addEventListener('click', () => closeForm());
    form.addEventListener('keydown', event => {
      // Escape dismisses the shared time popup before it can dismiss the add form.
      if (event.key === 'Escape' && timeTrigger.getAttribute('aria-expanded') !== 'true') {
        event.preventDefault();
        closeForm();
      }
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const title = form.elements.title.value.trim();
      if (!title) { form.elements.title.focus(); return; }
      events.push({ date: addingDate, title, time: form.elements.time.value });
      widget.setEvents(events);
      closeForm();
    });
    return widget;
  }

  window.AetherCalendarWidget = { setup: setupCalendarWidget };
  document.querySelectorAll('[data-calendar-widget-demo]').forEach(setupDemo);
})();
