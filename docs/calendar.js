(() => { const root = document.documentElement;
  const calendar = document.querySelector('#calendar-dialog');
  if (calendar) {
    const title = calendar.querySelector('#calendar-title');
    const hint = calendar.querySelector('#calendar-hint');
    const month = calendar.querySelector('#calendar-month');
    const grid = calendar.querySelector('.calendar-grid');
    const weeks = grid.tBodies[0];
    const apply = calendar.querySelector('#calendar-apply');
    const monthFormat = new Intl.DateTimeFormat(root.lang, { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const dateFormat = new Intl.DateTimeFormat(root.lang, { dateStyle: 'long', timeZone: 'UTC' });
    const fieldDateFormat = new Intl.DateTimeFormat(root.lang, { dateStyle: 'medium', timeZone: 'UTC' });
    const fullDateFormat = new Intl.DateTimeFormat(root.lang, { dateStyle: 'full', timeZone: 'UTC' });
    const committed = new Map();
    const pairs = {"range-start":"range-end","date-from":"date-to"};
    const minDate = () => {
      const id = trigger?.dataset.calendarInput;
      const source = Object.keys(pairs).find(key => pairs[key] === id);
      const value = source && document.getElementById(source)?.value;
      return value ? new Date(value+'T00:00:00Z') : null;
    };
    let trigger, closing=false, closeTimer;
    let range;
    let current;
    let today;
    let start;
    let end;
    const hasNativePopover = typeof calendar.showPopover === 'function';
    const viewport = window.visualViewport;
    if (hasNativePopover) calendar.popover = 'manual';

    function positionCalendar() {
      if (calendar.hidden || closing) return;

      const styles = getComputedStyle(calendar);
      const edge = Number.parseFloat(styles.getPropertyValue('--aether-spacing-8'));
      const { left, top, bottom } = trigger.getBoundingClientRect();
      const viewportLeft = (viewport?.offsetLeft ?? 0) + edge;
      const viewportTop = (viewport?.offsetTop ?? 0) + edge;
      const viewportWidth = (viewport?.width ?? root.clientWidth) - 2 * edge;
      const viewportHeight = (viewport?.height ?? root.clientHeight) - 2 * edge;
      const viewportRight = viewportLeft + viewportWidth;
      const viewportBottom = viewportTop + viewportHeight;

      calendar.style.maxWidth = `${Math.max(0, viewportWidth)}px`;
      const height = calendar.offsetHeight;
      const below = bottom + edge;
      const above = top - edge - height;
      const fitsBelow = below >= viewportTop && below + height <= viewportBottom;
      const fitsAbove = above >= viewportTop && top - edge <= viewportBottom;
      const placement = fitsBelow ? 'below' : fitsAbove ? 'above' : 'floating';
      calendar.dataset.placement = placement;
      const desiredTop = placement === 'above' ? above : below;
      calendar.style.left = `${Math.max(viewportLeft, Math.min(left, viewportRight - calendar.offsetWidth))}px`;
      // Use the entire viewport when neither side of the trigger has enough room.
      calendar.style.top = `${Math.max(viewportTop, Math.min(desiredTop, viewportBottom - height))}px`;
    }

    function finishClose() {
      clearTimeout(closeTimer);
      if (hasNativePopover && calendar.matches(':popover-open')) calendar.hidePopover();
      calendar.hidden = true;
      calendar.classList.remove('picker-closing');
      calendar.inert = false;
      closing = false;
    }
    function closeCalendar(restoreFocus = false, immediate = false) {
      if (calendar.hidden) return;
      if (immediate) { trigger.setAttribute('aria-expanded','false'); finishClose(); return; }
      if (closing) return;
      closing = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus({preventScroll:true});
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === 'off') { finishClose(); return; }
      calendar.inert = true;
      calendar.classList.add('picker-closing');
      closeTimer = setTimeout(finishClose, 250);
    }

    function calendarDate(year, monthIndex, day) {
      const value = new Date(0);
      value.setUTCFullYear(year, monthIndex, day);
      return value;
    }

    function moveDay(date, offset) {
      return calendarDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + offset);
    }

    function moveMonth(date, offset) {
      const year = date.getUTCFullYear();
      const target = date.getUTCMonth() + offset;
      const lastDay = calendarDate(year, target + 1, 0).getUTCDate();
      return calendarDate(year, target, Math.min(date.getUTCDate(), lastDay));
    }

    function renderCalendar(focusDay = false) {
      const year = current.getUTCFullYear();
      const monthIndex = current.getUTCMonth();
      const first = calendarDate(year, monthIndex, 1);
      const offset = (first.getUTCDay() + 6) % 7;
      const count = calendarDate(year, monthIndex + 1, 0).getUTCDate();
      const monthLabel = monthFormat.format(first);
      if (month.textContent !== monthLabel) month.textContent = monthLabel;
      weeks.replaceChildren();

      for (let index = 0; index < Math.ceil((offset + count) / 7) * 7; index++) {
        const row = index % 7 === 0 ? weeks.insertRow() : weeks.lastElementChild;
        const cell = row.insertCell();
        const day = index - offset + 1;
        if (day < 1 || day > count) continue;
        const date = calendarDate(year, monthIndex, day);
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = String(day);
        button.disabled = Boolean((minDate() && date < minDate()) || (range && start && !end && date < start));
        button.tabIndex = !button.disabled && +date === +current ? 0 : -1;
        button.setAttribute('aria-label', fullDateFormat.format(date));
        if (+date === +today) button.setAttribute('aria-current', 'date');
        const endpoint = (start && +date === +start) || (end && +date === +end);
        const inRange = range && start && end && date > start && date < end;
        cell.setAttribute('aria-selected', String(Boolean(endpoint || inRange)));
        if (endpoint) cell.dataset.endpoint = '';
        if (inRange) cell.dataset.inRange = '';
        button.addEventListener('click', () => {
          current = date;
          if (!range || !start || end) {
            start = date;
            end = null;
          } else if (date < start) {
            return;
          } else {
            end = date;
          }
          renderCalendar(true);
        });
        cell.append(button);
      }

      apply.disabled = !start || (range && !end) || Boolean(minDate() && start < minDate());
      const message = start
        ? end
          ? `Du ${dateFormat.format(start)} au ${dateFormat.format(end)}.`
          : range
            ? `Début : ${dateFormat.format(start)}. Choisissez la date de fin.`
            : dateFormat.format(start)
        : range ? 'Choisissez la date de début.' : 'Choisissez un jour.';
      if (hint.textContent !== message) hint.textContent = message;
      positionCalendar();
      if (focusDay) (weeks.querySelector('[tabindex="0"]') || calendar.querySelector('#calendar-prev')).focus({preventScroll:true});
    }

    document.querySelectorAll('[data-calendar]').forEach((button) => {
      button.addEventListener('click', () => {
        if (!calendar.hidden && !closing && trigger === button) {
          closeCalendar();
          return;
        }
        closeCalendar(false, true);
        trigger = button;
        range = button.dataset.calendar === 'range';
        const now = new Date();
        today = calendarDate(now.getFullYear(), now.getMonth(), now.getDate());
        const input = document.getElementById(button.dataset.calendarInput);
        [start, end] = input ? [input.value ? new Date(input.value+'T00:00:00Z') : null, null] : (committed.get(button) ?? [null, null]);
        current = start ?? today;
        if (minDate() && current < minDate()) current = minDate();
        title.textContent = range ? 'Choisir une période' : 'Choisir une date';
        grid.setAttribute('aria-multiselectable', String(range));
        renderCalendar();
        // Keep the shared popover outside field layout in every example.
        document.body.append(calendar);
        calendar.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        if (hasNativePopover) calendar.showPopover();
        positionCalendar();
        (weeks.querySelector('[tabindex="0"]') || calendar.querySelector('#calendar-prev')).focus({preventScroll:true});
      });
    });

    for (const [id, offset] of [['#calendar-prev', -1], ['#calendar-next', 1]]) {
      calendar.querySelector(id).addEventListener('click', () => {
        current = moveMonth(current, offset);
        renderCalendar();
      });
    }

    grid.addEventListener('keydown', (event) => {
      const weekday = (current.getUTCDay() + 6) % 7;
      switch (event.key) {
        case 'ArrowLeft': current = moveDay(current, -1); break;
        case 'ArrowRight': current = moveDay(current, 1); break;
        case 'ArrowUp': current = moveDay(current, -7); break;
        case 'ArrowDown': current = moveDay(current, 7); break;
        case 'Home': current = moveDay(current, -weekday); break;
        case 'End': current = moveDay(current, 6 - weekday); break;
        case 'PageUp': current = moveMonth(current, event.shiftKey ? -12 : -1); break;
        case 'PageDown': current = moveMonth(current, event.shiftKey ? 12 : 1); break;
        default: return;
      }
      event.preventDefault();
      if (minDate() && current < minDate()) current = minDate();
      renderCalendar(true);
    });

    apply.addEventListener('click', () => {
      committed.set(trigger, [start, end]);
      const input = document.getElementById(trigger.dataset.calendarInput);
      if (input) { input.value = start.toISOString().slice(0,10);
        const other = document.getElementById(pairs[input.id]);
        if (other?.value && other.value < input.value) {
          other.value = '';
          const label = document.querySelector('[data-calendar-input="'+other.id+'"] [data-calendar-value]');
          if (label) { label.textContent='Choisir une date'; label.setAttribute('data-empty',''); }
          other.dispatchEvent(new Event('change',{bubbles:true}));
        }
         input.dispatchEvent(new Event('input',{bubbles:true})); input.dispatchEvent(new Event('change',{bubbles:true})); }
      const value = trigger.querySelector('[data-calendar-value]');
      value.textContent = end
        ? `${fieldDateFormat.format(start)} – ${fieldDateFormat.format(end)}`
        : fieldDateFormat.format(start);
      value.removeAttribute('data-empty');
      closeCalendar(true);
    });
    calendar.querySelector('#calendar-cancel').addEventListener('click', () => closeCalendar(true));

    document.addEventListener('pointerdown', (event) => {
      if (!calendar.hidden && !calendar.contains(event.target) && !trigger.contains(event.target)) {
        closeCalendar();
      }
    });
    document.addEventListener('focusin', (event) => {
      if (!calendar.hidden && !calendar.contains(event.target) && event.target !== trigger) {
        closeCalendar();
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !calendar.hidden && !closing) {
        event.preventDefault();
        closeCalendar(true);
      }
    });
    window.addEventListener('scroll', positionCalendar, { passive: true });
    window.addEventListener('resize', positionCalendar);
    viewport?.addEventListener('scroll', positionCalendar);
    viewport?.addEventListener('resize', positionCalendar);
  }


})();
