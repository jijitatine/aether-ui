import { connectedPopup } from './connected-popup.js?v=ux1';

export function setupSelects(root = document) {
  const customSelects = [...root.querySelectorAll('[data-select]')];
  const viewport = window.visualViewport;
  const touchLayout = matchMedia('(max-width: 640px), (pointer: coarse)');
  const topbar = document.querySelector('.topbar, .catalog-nav');
  const docked = new WeakMap();
  let activeMobile;
  let resizeFrame = 0;
  const closeSelect = (select, restoreFocus = false) => {
    const trigger = select.querySelector('.select-trigger');
    const popover = select.querySelector('.select-popover');
    if (!trigger || !popover || trigger.getAttribute('aria-expanded') !== 'true') return;
    if (activeMobile?.select === select) {
      cancelAnimationFrame(activeMobile.scrollFrame);
      clearTimeout(activeMobile.keyboardTimer);
      clearInterval(activeMobile.viewportWatch);
      activeMobile = null;
    }
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus({ preventScroll: true });
    docked.get(select).close();
    // Keep the mobile size and side while the shell folds back. The next open
    // will replace them before painting, even during a quick reopen.
  };
  const closeOtherSelects = (current) => {
    customSelects.forEach((select) => {
      if (select !== current) closeSelect(select);
    });
  };
  function visibleArea() {
    const top = viewport?.offsetTop ?? 0;
    const height = viewport?.height ?? document.documentElement.clientHeight;
    const header = topbar?.getBoundingClientRect();
    const headerBottom = header && header.top <= top + 8 ? header.bottom : top;
    return { top: Math.max(top, Math.min(top + height / 3, headerBottom)), bottom: top + height };
  }
  function scrollTarget(trigger) {
    const from = window.scrollY;
    const distance = trigger.getBoundingClientRect().top - visibleArea().top - 8;
    const doc = document.scrollingElement ?? document.documentElement;
    const max = Math.max(0, doc.scrollHeight - doc.clientHeight);
    const to = Math.max(from, Math.min(max, from + distance));
    return { from, to: to - from < 8 ? from : to };
  }
  function availableSpace(trigger) {
    const anchor = trigger.getBoundingClientRect();
    const area = visibleArea();
    return {
      above: Math.max(0, Math.min(anchor.top, area.bottom) - area.top - 12),
      below: Math.max(0, area.bottom - Math.max(anchor.bottom, area.top) - 20)
    };
  }
  function fitMobileMenu() {
    if (!activeMobile || activeMobile.popover.hidden) return;
    const { select, trigger, popover } = activeMobile;
    docked.get(select).direction(popover.dataset.mobileSelect);
    const space = availableSpace(trigger);
    const limit = Math.floor(space[popover.dataset.mobileSelect]);
    const height = limit + 'px';
    if (height !== popover.style.getPropertyValue('--select-available-height')) {
      popover.style.setProperty('--select-available-height', height);
    }
  }
  function queueFit() {
    if (!activeMobile || activeMobile.popover.hidden || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; fitMobileMenu(); });
  }
  function naturalHeight(popover) {
    const hidden = popover.hidden;
    const previousLimit = popover.style.getPropertyValue('--select-available-height');
    popover.style.setProperty('--select-available-height', 'none');
    popover.hidden = false;
    const height = popover.offsetHeight;
    popover.hidden = hidden;
    if (previousLimit) popover.style.setProperty('--select-available-height', previousLimit);
    else popover.style.removeProperty('--select-available-height');
    return height;
  }
  function placement(state, currentDirection) {
    const { trigger, popover } = state;
    const required = naturalHeight(popover);
    const space = availableSpace(trigger);
    const area = visibleArea();
    const rect = trigger.getBoundingClientRect();
    const otherDirection = currentDirection === 'above' ? 'below' : 'above';
    const triggerFits = rect.top >= area.top - 1 && rect.bottom <= area.bottom;
    if (triggerFits && space[currentDirection] >= required) return { direction: currentDirection, fits: true };
    if (triggerFits && space[otherDirection] >= required) return { direction: otherDirection, fits: true };
    return { direction: space.below >= space.above ? 'below' : 'above', fits: false };
  }
  function handleResize() {
    queueFit();
    const state = activeMobile;
    if (!state?.searchInput || state.popover.hidden) return;
    clearTimeout(state.keyboardTimer);
    state.keyboardTimer = setTimeout(() => {
      if (activeMobile !== state) return;
      // Safari can publish the new visual viewport after the initial resize event.
      const height = viewport?.height ?? document.documentElement.clientHeight;
      const shrank = height < state.viewportHeight - 1;
      state.viewportHeight = height;
      fitMobileMenu();
      if (!shrank || document.activeElement !== state.searchInput) return;
      const { trigger, popover } = state;
      let plan = placement(state, popover.dataset.mobileSelect);
      if (!plan.fits) {
        const { from, to } = scrollTarget(trigger);
        if (to !== from) window.scrollTo({top: to, behavior: 'instant'});
        plan = placement(state, 'below');
      }
      popover.dataset.mobileSelect = plan.direction;
      fitMobileMenu();
    }, 100);
  }
  window.addEventListener('scroll', queueFit, {passive:true});
  window.addEventListener('resize', handleResize);
  viewport?.addEventListener('resize', handleResize);
  viewport?.addEventListener('scroll', queueFit);

  function openMobile(select, trigger, popover, searchInput, reveal) {
    const state = {
      select, trigger, popover, searchInput, scrollFrame: 0,
      viewportHeight: viewport?.height ?? document.documentElement.clientHeight
    };
    activeMobile = state;
    // Some mobile engines delay viewport resize events while the keyboard animates.
    // Observe dimensions only during an open menu, and react only to a change.
    let observedHeight = state.viewportHeight;
    state.viewportWatch = setInterval(() => {
      const height = viewport?.height ?? document.documentElement.clientHeight;
      if (Math.abs(height - observedHeight) < 1) return;
      observedHeight = height;
      handleResize();
    }, 140);
    const preferred = select.classList.contains('pagination-size') ? 'above' : 'below';
    popover.dataset.mobileSelect = preferred;
    const initial = placement(state, preferred);
    const { from, to } = initial.fits ? {from: window.scrollY, to: window.scrollY} : scrollTarget(trigger);
    const show = () => {
      if (activeMobile !== state) return;
      const plan = initial.fits || from === to ? initial : placement(state, 'below');
      popover.dataset.mobileSelect = plan.direction;
      popover.hidden = false;
      fitMobileMenu();
      docked.get(select).open(plan.direction);
      reveal();
    };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
    if (searchInput || reduced || to === from) {
      // Synchronous focus is needed to bring up the iPhone keyboard from the same tap.
      // Move only once before painting the menu; viewport events only resize its list.
      if (to !== from) window.scrollTo({top: to, behavior: 'instant'});
      show();
      return;
    }
    // Ordinary dropdowns open only after the scroll, so there is no moving/fading panel.
    const start = performance.now();
    const step = (now) => {
      if (activeMobile !== state) return;
      const t = Math.max(0, Math.min(1, (now - start) / 170));
      window.scrollTo({top: from + (to - from) * (1 - (1 - t) ** 3), behavior: 'instant'});
      if (t < 1) state.scrollFrame = requestAnimationFrame(step);
      else show();
    };
    state.scrollFrame = requestAnimationFrame(step);
  }
  customSelects.forEach((select) => {
    const trigger = select.querySelector('.select-trigger');
    const popover = select.querySelector('.select-popover');
    if (!trigger || !popover) return;
    const dock = connectedPopup(select, trigger, popover);
    docked.set(select, dock);
    const options = [...popover.querySelectorAll('[role="option"]')];
    const optionList = popover.querySelector('.select-options');
    const multiple = select.hasAttribute('data-multiple');
    const searchInput = popover.querySelector('[data-select-search]');
    const clearSearch = popover.querySelector('[data-select-clear]');
    const emptyState = popover.querySelector('[data-select-empty]');
    const selected = (option) => option?.getAttribute('aria-selected') === 'true';
    const updateJoinedOptions = () => {
      if (!multiple) return;
      const visible = options.filter(option => !option.hidden);
      for (const option of options) {
        option.removeAttribute('data-joined-before');
        option.removeAttribute('data-joined-after');
      }
      visible.forEach((option, i) => {
        if (!selected(option)) return;
        option.toggleAttribute('data-joined-before', selected(visible[i - 1]));
        option.toggleAttribute('data-joined-after', selected(visible[i + 1]));
      });
    };
    const enabledOptions = () => options.filter((option) => !option.disabled && !option.hidden);
    const selectedOptions = () => options.filter((option) => option.getAttribute('aria-selected') === 'true');
    const optionLabel = (option) => option.dataset.label || option.textContent.trim();
    const updateSelectValue = () => {
      const selected = selectedOptions();
      const valueNode = select.querySelector('[data-select-value]');
      const input = select.querySelector('input[type="hidden"]');
      const summary = select.querySelector('[data-select-summary]');
      const label = select.querySelector('label')?.textContent.trim() || 'Sélecteur';
      const labels = selected.map(optionLabel);
      if (valueNode) {
        valueNode.replaceChildren();
        if (!selected.length) {
          valueNode.textContent = valueNode.dataset.placeholderText || 'Sélectionner';
        } else if (selected.some((option) => option.dataset.icon)) {
          const limit = multiple ? 2 : 1;
          selected.slice(0, limit).forEach((option) => {
            const chip = document.createElement('span');
            chip.className = 'select-selection-chip';
            if (option.dataset.icon) {
              const icon = document.createElement('span');
              icon.className = 'select-selection-chip-visual';
              icon.setAttribute('aria-hidden', 'true');
              icon.textContent = option.dataset.icon;
              chip.append(icon);
            }
            const name = document.createElement('span');
            name.className = 'select-selection-chip-label';
            name.textContent = optionLabel(option);
            chip.append(name);
            valueNode.append(chip);
          });
          if (selected.length > limit) {
            const more = document.createElement('span');
            more.className = 'select-selection-chip-more';
            more.textContent = `+${selected.length - limit}`;
            valueNode.append(more);
          }
        } else {
          valueNode.textContent = labels.join(' · ');
        }
        valueNode.toggleAttribute('data-placeholder', !selected.length);
      }
      trigger.setAttribute('aria-label', selected.length ? `${label} : ${labels.join(', ')}` : `${label} : ${valueNode?.dataset.placeholderText || 'aucune sélection'}`);
      if (input) input.value = selected.map((option) => option.dataset.value || '').filter(Boolean).join(',');
      if (summary) summary.textContent = selected.length ? `${selected.length} pays sélectionné${selected.length > 1 ? 's' : ''}.` : 'Aucun pays sélectionné.';
    };
    const normalize = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr').trim();
    const applyFilter = () => {
      const query = normalize(searchInput?.value || '');
      if (clearSearch) clearSearch.hidden = !searchInput?.value;
      let visible = 0;
      options.forEach((option) => {
        const matches = !query || normalize(optionLabel(option)).includes(query);
        option.hidden = !matches;
        if (matches) visible += 1;
      });
      if (emptyState) emptyState.hidden = visible !== 0;
      if (optionList) optionList.scrollTop = 0;
      updateJoinedOptions();
      queueFit();
    };
    const resetFilter = () => {
      if (!searchInput) return;
      searchInput.value = '';
      applyFilter();
    };
    const openSelect = (edge = 'selected') => {
      closeOtherSelects(select);
      if (trigger.getAttribute('aria-expanded') === 'true') return;
      resetFilter();
      trigger.setAttribute('aria-expanded', 'true');
      const reveal = () => {
        if (searchInput) {
          searchInput.focus({ preventScroll: touchLayout.matches });
          return;
        }
        const available = enabledOptions();
        const selected = available.find((option) => option.getAttribute('aria-selected') === 'true');
        const target = edge === 'last' ? available.at(-1) : edge === 'first' ? available[0] : selected || available[0];
        target?.focus({ preventScroll: touchLayout.matches });
      };
      if (touchLayout.matches) openMobile(select, trigger, popover, searchInput, reveal);
      else {
        popover.removeAttribute('data-mobile-select');
        popover.style.removeProperty('--select-available-height');
        dock.open(select.classList.contains('pagination-size') ? 'above' : 'below');
        reveal();
      }
    };
    const chooseOption = (option) => {
      if (multiple) option.setAttribute('aria-selected', String(option.getAttribute('aria-selected') !== 'true'));
      else options.forEach((item) => item.setAttribute('aria-selected', String(item === option)));
      const input = select.querySelector('input[type="hidden"]');
      const previousValue = input?.value;
      updateSelectValue();
      updateJoinedOptions();
      if (input && input.value !== previousValue) input.dispatchEvent(new Event('change', { bubbles: true }));
      if (select.classList.contains('error')) {
        select.classList.remove('error');
        trigger.removeAttribute('aria-invalid');
        trigger.removeAttribute('aria-describedby');
        const errorMessage = select.querySelector('small[id]');
        if (errorMessage) errorMessage.hidden = true;
      }
      if (!multiple) closeSelect(select, true);
    };
    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') closeSelect(select);
      else openSelect();
    });
    trigger.addEventListener('keydown', (event) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      openSelect(event.key === 'ArrowUp' || event.key === 'End' ? 'last' : 'first');
    });
    options.forEach((option) => {
      option.addEventListener('click', () => chooseOption(option));
      option.addEventListener('keydown', (event) => {
        const available = enabledOptions();
        const index = available.indexOf(option);
        if (event.key === 'Escape') {
          event.preventDefault();
          closeSelect(select, true);
          return;
        }
        if (event.key === 'Tab') {
          closeSelect(select);
          return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        let nextIndex = index;
        if (event.key === 'ArrowDown') nextIndex = (index + 1) % available.length;
        if (event.key === 'ArrowUp' && index === 0 && searchInput) {
          searchInput.focus({ preventScroll: true });
          return;
        }
        if (event.key === 'ArrowUp') nextIndex = (index - 1 + available.length) % available.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = available.length - 1;
        available[nextIndex]?.focus();
      });
    });
    if (searchInput) {
      searchInput.addEventListener('input', applyFilter);
      clearSearch?.addEventListener('click', () => {
        resetFilter();
        searchInput.focus({ preventScroll: true });
      });
      searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          closeSelect(select, true);
          return;
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        const available = enabledOptions();
        const target = event.key === 'ArrowDown' ? available[0] : available.at(-1);
        target?.focus();
      });
    }
    updateSelectValue();
    updateJoinedOptions();
  });
  document.addEventListener('pointerdown', (event) => {
    customSelects.forEach((select) => {
      if (!select.contains(event.target)) closeSelect(select);
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    customSelects.forEach((select) => closeSelect(select, select.querySelector('.select-trigger')?.getAttribute('aria-expanded') === 'true'));
  });
}
