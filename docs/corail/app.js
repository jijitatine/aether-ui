import { renderTableLoading, animateTableLoaded } from './table-motion.js?v=13';
import { setupSelects } from './select.js?v=corail12';
import { setupPagination } from '../pagination.js?v=2';
import { setupBulkActions } from '../bulk-actions.js';
import { setupStepper, updateStepperSummary } from '../stepper.js';
import { setupCombobox } from './combobox.js?v=12';
import { createToast } from '../toast.js?v=wallet13';

(() => {
  const examples = [
    { label: 'Lampe Halo', detail: 'PRD-101 · Actif' },
    { label: 'Fauteuil Rivage', detail: 'PRD-102 · Actif' },
    { label: 'Vase Dune', detail: 'PRD-103 · Brouillon' }
  ];
  setupCombobox(document.querySelector('#demo-combobox'), {
    getOptions: (query) => examples.filter(({ label, detail }) =>
      (label + ' ' + detail).toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'))),
    onSelect: ({ label, detail }) => {
      document.querySelector('#combobox-result').textContent = label + ' · ' + detail;
    }
  });

  const stepperForm = document.querySelector('#demo-stepper');
  const stepper = setupStepper(stepperForm, {
    review() {
      const { name, category, price, status } = stepperForm.elements;
      updateStepperSummary(stepperForm, {
        name: name.value, category: category.value,
        price: new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(price.valueAsNumber),
        status: status.value ? status.value : 'Brouillon'
      });
    }
  });
  stepperForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!stepper.readyToSubmit()) return;
    stepperForm.reset();
    stepper.reset();
    document.querySelector('#demo-step-name').focus();
    document.querySelector('#demo-stepper-result').textContent = 'Démonstration terminée.';
  });
  stepper.reset();

  const root = document.documentElement;
  const body = document.body;
  const themeToggle = document.querySelector('#theme-toggle');
  const menuToggle = document.querySelector('#menu-toggle');
  const sidebar = document.querySelector('#sidebar');
  const backdrop = document.querySelector('#sidebar-backdrop');
  const search = document.querySelector('#doc-search');
  const navLinks = [...document.querySelectorAll('.side-nav a')];

  const preferredTheme = () => {
    try {
      return localStorage.getItem('aether-corail-mode') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } catch {
      return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  };

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre');
    try { localStorage.setItem('aether-corail-mode', theme); } catch { /* Storage may be disabled. */ }
  };

  applyTheme(preferredTheme());
  themeToggle.addEventListener('click', () => applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  const closeNavigation = () => {
    body.classList.remove('nav-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };
  menuToggle.addEventListener('click', () => {
    const isOpen = body.classList.toggle('nav-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });
  backdrop.addEventListener('click', closeNavigation);
  navLinks.forEach((link) => link.addEventListener('click', closeNavigation));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeNavigation();
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      search.focus();
    }
  });

  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase('fr');
    document.querySelectorAll('[data-search-group]').forEach((group) => {
      let matches = 0;
      group.querySelectorAll('a').forEach((link) => {
        const match = !query || link.textContent.toLocaleLowerCase('fr').includes(query);
        link.hidden = !match;
        if (match) matches += 1;
      });
      group.hidden = matches === 0;
    });
  });

  const showToast = createToast();
  const bulkDemo = document.querySelector('#demo-bulk-actions');
  const resetBulkDemo = bulkDemo.querySelector('[data-bulk-reset]');
  const demoBoxes = [...bulkDemo.querySelectorAll('[data-bulk-row]')];
  const bulkActions = setupBulkActions(bulkDemo, {
    archive(ids) {
      for (const checkbox of demoBoxes.filter(box => ids.includes(box.value))) {
        checkbox.disabled = true;
        checkbox.checked = false;
        const badge = checkbox.closest('tr').querySelector('.badge');
        badge.className = 'badge neutral';
        badge.textContent = 'Archivé';
      }
    },
    showToast,
    fallbackFocus: resetBulkDemo
  });
  resetBulkDemo.addEventListener('click', () => {
    for (const checkbox of demoBoxes) {
      if (checkbox.checked) {
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      }
      checkbox.disabled = false;
      const badge = checkbox.closest('tr').querySelector('.badge');
      badge.className = 'badge success';
      badge.textContent = 'Actif';
    }
    bulkActions.sync();
  });

  document.querySelectorAll('[data-toast-tone]').forEach((button) => {
    button.addEventListener('click', () => {
      const { toastTone, toastTitle, toastMessage } = button.dataset;
      showToast(button, toastTone, toastTitle, toastMessage);
    });
  });

  const dismissibleAlert = document.querySelector('#dismissible-alert');
  const alertClose = dismissibleAlert.querySelector('[data-alert-close]');
  const alertRestore = document.querySelector('[data-alert-restore]');
  alertClose.hidden = false;
  alertClose.addEventListener('click', () => {
    dismissibleAlert.hidden = true;
    alertRestore.hidden = false;
    alertRestore.focus();
  });
  alertRestore.addEventListener('click', () => {
    dismissibleAlert.hidden = false;
    alertRestore.hidden = true;
    alertClose.focus();
  });

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        showToast(button, 'success', 'Copié dans le presse-papiers');
      } catch {
        showToast(button, 'danger', 'Copie indisponible dans ce navigateur');
      }
    });
  });

  const tabList = document.querySelector('[role="tablist"]');
  if (tabList) {
    const tabs = [...tabList.querySelectorAll('[role="tab"]')];
    const panelFor = tab => document.getElementById(tab.getAttribute('aria-controls'));
    let requested = tabs.find(item => item.getAttribute('aria-selected') === 'true');
    let transition = null;
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || tabList.closest('[data-motion="off"]');
    const selectTab = async tab => {
      if (!tab || tab.disabled || tab === requested) return;
      requested = tab;
      tab.focus();
      tabList.style.setProperty('--tab-index', tabs.indexOf(tab));
      if (transition) return;
      const previous = tabs.find(item => !panelFor(item).hidden);
      const outgoing = previous && panelFor(previous);
      if (outgoing && !reduced() && outgoing.animate) {
        outgoing.classList.remove('motion-panel-enter');
        const direction = tabs.indexOf(tab) > tabs.indexOf(previous) ? 1 : -1;
        transition = outgoing.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX('+(-direction*12)+'px)'}],{duration:180,easing:'ease-in',fill:'forwards'});
        try { await transition.finished; } catch {}
      }
      const target = requested;
      tabs.forEach(item => {
        const selected = item === target;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        const panel = panelFor(item);
        panel.hidden = !selected;
        panel.classList.remove('motion-panel-enter');
      });
      transition?.cancel();
      transition = null;
      const incoming = panelFor(target);
      if (!reduced() && target !== previous) {
        incoming.style.setProperty('--motion-direction', tabs.indexOf(target) > tabs.indexOf(previous) ? '1' : '-1');
        void incoming.offsetWidth;
        incoming.classList.add('motion-panel-enter');
      }
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        selectTab(tabs[nextIndex]);
      });
    });
  }

  setupSelects();

  document.querySelectorAll('[data-toggle]').forEach((toggle) => {
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-checked', String(toggle.getAttribute('aria-checked') !== 'true'));
    });
  });

  document.querySelectorAll('[data-table-demo]').forEach((demo) => {
    const table = demo.querySelector('table');
    const body = demo.querySelector('[data-table-rows]');
    const status = demo.querySelector('[data-table-status]');
    const sortButtons = [...demo.querySelectorAll('[data-table-sort]')];
    const stateButtons = [...demo.querySelectorAll('[data-table-state]')];
    const rows = [...body.rows];
    let demoState = 'ready';
    const pagination = setupPagination(demo.closest('.doc-section').querySelector('.pagination'), { onChange: renderPage, unit: 'projets' });

    function renderPage() {
      const loading = demoState === 'loading';
      const wasLoading = body.dataset.corTable === 'loading';
      const page = pagination.slice(demoState === 'ready' ? rows : []);
      if (loading) {
        if (!wasLoading) renderTableLoading(body, 'projects', 2);
      } else {
        delete body.dataset.corTable;
        body.replaceChildren(...page);
        if (wasLoading && demoState === 'ready') animateTableLoaded(body);
      }
    }
    renderPage();
    const collator = new Intl.Collator(document.documentElement.lang, { numeric: true });
    const messages = {
      ready: '',
      loading: 'Chargement des projets…',
      empty: 'Aucun projet à afficher.',
      error: 'Impossible de charger les projets.',
    };

    function sortValue(row, index) {
      const cell = row.cells[index];
      return cell.dataset.sortValue ?? cell.querySelector('time')?.dateTime ?? cell.textContent.trim();
    }

    sortButtons.forEach((button, index) => {
      button.addEventListener('click', () => {
        const header = button.parentElement;
        const ascending = header.getAttribute('aria-sort') !== 'ascending';
        sortButtons.forEach((other) => other.parentElement.removeAttribute('aria-sort'));
        header.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
        rows.sort((left, right) =>
          (ascending ? 1 : -1) * collator.compare(sortValue(left, index), sortValue(right, index))
        );
        renderPage();
      });
    });

    for (const [selector, className] of [
      ['[data-table-density]', 'compact'],
      ['[data-table-striped]', 'striped'],
    ]) {
      const button = demo.querySelector(selector);
      button.addEventListener('click', () => {
        button.setAttribute('aria-pressed', String(table.classList.toggle(className)));
      });
    }

    stateButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const state = button.dataset.tableState;
        const ready = state === 'ready';
        demoState = state;
        table.setAttribute('aria-busy', String(state === 'loading'));
        body.hidden = !ready && state !== 'loading';
        renderPage();
        sortButtons.forEach((sortButton) => { sortButton.disabled = !ready; });
        stateButtons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
        status.textContent = messages[state];
      });
    });
  });

  document.querySelectorAll('[data-navigation-bar-demo]').forEach((navigation) => {
    const links = [...navigation.querySelectorAll('a')];
    const defaultLink = links.find((link) => link.hasAttribute('aria-current'));

    function updateCurrentLink() {
      const current = links.find((link) => link.hash === window.location.hash) ?? defaultLink;
      links.forEach((link) => {
        if (link === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    window.addEventListener('hashchange', updateCurrentLink);
    updateCurrentLink();
  });

  document.querySelectorAll('[data-date-time-demo]').forEach(form => {
    const isRange=form.dataset.dateTimeDemo==='range';
    const start=form.elements.namedItem(isRange?'start':'date');
    const end=form.elements.namedItem(isRange?'end':'time');
    const result=form.querySelector('output');
    const formatDate=new Intl.DateTimeFormat(root.lang,{dateStyle:'long',timeZone:'UTC'});
    const control=input=>document.querySelector('[data-calendar-input="'+input.id+'"],[data-time-input="'+input.id+'"]')||input;
    function error(input,text){
      const target=control(input), message=document.getElementById(input.getAttribute('aria-describedby'));
      if(text)target.setAttribute('aria-invalid','true');else target.removeAttribute('aria-invalid');
      message.textContent=text;message.hidden=!text;
    }
    function validate(){
      const a=start.value?'':'Choisissez une date.';
      const b=!end.value?(isRange?'Choisissez une date.':'Choisissez une heure.'):isRange&&end.value<start.value?'La date de fin doit être égale ou postérieure à la date de début.':'';
      error(start,a);error(end,b);return !a&&!b;
    }
    form.addEventListener('change',()=>{result.textContent='';if(form.dataset.validated)validate();});
    form.addEventListener('submit',event=>{
      event.preventDefault();form.dataset.validated='true';
      if(!validate()){form.querySelector('[aria-invalid="true"]')?.focus();return;}
      const label=value=>formatDate.format(new Date(value+'T00:00:00Z'));
      result.textContent=isRange?`Période choisie du ${label(start.value)} au ${label(end.value)}.`:`Créneau choisi le ${label(start.value)} à ${end.value}.`;
    });
  });

  document.querySelectorAll('[data-action-menu]').forEach((control) => {
    const trigger = control.querySelector('[aria-haspopup="menu"]');
    const menu = control.querySelector('[role="menu"]');
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    const status = control.closest('.action-menu-demo').querySelector('[data-action-menu-status]');
    const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches
      || document.documentElement.dataset.motion === 'off';
    let closeTimer;

    function open(item = items[0]) {
      clearTimeout(closeTimer);
      if (menu.hidden) {
        control.style.setProperty('--cor-menu-folded', trigger.offsetWidth + 'px');
        control.style.setProperty('--cor-menu-header', trigger.offsetHeight + 'px');
        control.dataset.connectedMenu = 'primed';
        menu.hidden = false;
        control.style.setProperty('--cor-menu-content', menu.offsetHeight + 'px');
        // Commit the folded geometry before asking CSS to extend it.
        void control.offsetWidth;
      }
      menu.inert = false;
      trigger.setAttribute('aria-expanded', 'true');
      control.dataset.connectedMenu = 'open';
      item?.focus({preventScroll:true});
    }

    function close(restoreFocus = false) {
      if (trigger.getAttribute('aria-expanded') !== 'true') return;
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus({preventScroll:true});
      menu.inert = true;
      control.dataset.connectedMenu = 'closing';
      const finish = () => {
        menu.hidden = true;
        menu.inert = false;
        delete control.dataset.connectedMenu;
      };
      if (motionOff()) finish();
      else closeTimer = setTimeout(finish, 230);
    }

    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') close(true);
      else open();
    });
    trigger.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      open(event.key === 'ArrowUp' ? items.at(-1) : items[0]);
    });
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close(true);
        return;
      }
      if (event.key === 'Tab') {
        setTimeout(() => close(), 0);
        return;
      }
      const index = items.indexOf(document.activeElement);
      const next = {
        ArrowDown: (index + 1) % items.length,
        ArrowUp: (index - 1 + items.length) % items.length,
        Home: 0,
        End: items.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      items[next].focus();
    });
    items.forEach((item) => {
      item.addEventListener('click', () => {
        close(true);
        status.textContent = `Action sélectionnée : ${item.textContent.trim()}.`;
      });
    });
    control.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !control.contains(event.relatedTarget)) close();
    });
    document.addEventListener('pointerdown', (event) => {
      if (!control.contains(event.target)) close();
    });
  });

  document.querySelectorAll('[data-chip-demo]').forEach((demo) => {
    const removable = [...demo.querySelectorAll('[data-chip-remove]')];
    const reset = demo.querySelector('[data-chip-reset]');
    const status = demo.querySelector('[data-chip-status]');

    demo.querySelectorAll('[data-chip-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
      });
    });

    removable.forEach((chip, index) => {
      chip.addEventListener('click', () => {
        chip.hidden = true;
        reset.disabled = false;
        const next = removable.slice(index + 1).find((item) => !item.hidden)
          ?? removable.find((item) => !item.hidden)
          ?? reset;
        next.focus();
        status.textContent = `${chip.dataset.chipRemove} retiré de la sélection.`;
      });
    });

    reset.addEventListener('click', () => {
      removable.forEach((chip) => { chip.hidden = false; });
      removable[0].focus();
      reset.disabled = true;
      status.textContent = 'Sélection rétablie.';
    });
  });

  const progressSlider = document.querySelector('#demo-progress-slider');
  if (progressSlider) {
    const sliderValue = document.querySelector('#demo-slider-value');
    const progressBar = document.querySelector('#demo-progress-bar');
    const progressValue = document.querySelector('#demo-progress-value');

    function updateProgress() {
      const label = `${progressSlider.value} %`;
      const minimum = Number(progressSlider.min);
      const maximum = Number(progressSlider.max);
      const range = maximum - minimum;
      const position = range > 0
        ? ((progressSlider.valueAsNumber - minimum) / range) * 100
        : 0;

      progressSlider.setAttribute('aria-valuetext', label);
      progressSlider.style.setProperty('--aether-slider-progress', `${position}%`);
      sliderValue.textContent = label;
      progressBar.value = progressSlider.valueAsNumber;
      progressBar.textContent = label;
      progressValue.textContent = label;
    }

    progressSlider.addEventListener('input', updateProgress);
    updateProgress();
  }

  const spinnerToggle = document.querySelector('#demo-spinner-toggle');
  if (spinnerToggle) {
    const spinner = document.querySelector('#demo-spinner');
    const status = document.querySelector('#demo-spinner-status');
    spinnerToggle.addEventListener('click', () => {
      const loading = spinner.hidden;
      spinner.hidden = !loading;
      status.textContent = loading ? 'Chargement en cours…' : 'Chargement arrêté.';
      spinnerToggle.textContent = loading ? 'Arrêter' : 'Démarrer';
    });
  }

  document.querySelectorAll('[data-file-uploader]').forEach((uploader) => {
    const input = uploader.querySelector('input[type="file"]');
    const dropzone = uploader.querySelector('.upload-dropzone');
    const list = uploader.querySelector('.upload-list');
    const template = uploader.querySelector('template');
    const status = uploader.querySelector('[data-upload-status]');
    const errors = uploader.querySelector('[data-upload-errors]');
    const acceptedTypes = input.accept.split(',');
    const maxBytes = Number(uploader.dataset.maxBytes);
    const maxFiles = Number(uploader.dataset.maxFiles);
    const sizeFormat = new Intl.NumberFormat(root.lang, { maximumFractionDigits: 1 });
    const files = new Map();

    function describeSize(bytes) {
      return bytes >= 1_000_000
        ? `${sizeFormat.format(bytes / 1_000_000)} Mo`
        : `${sizeFormat.format(bytes / 1_000)} ko`;
    }

    function validationError(file, key) {
      if (!acceptedTypes.includes(file.type)) return 'format non accepté';
      if (file.size > maxBytes) return 'fichier trop volumineux';
      if (files.has(key)) return 'fichier déjà sélectionné';
      if (files.size >= maxFiles) return 'nombre maximal de fichiers atteint';
      return '';
    }

    function appendFile(file, key) {
      const row = template.content.firstElementChild.cloneNode(true);
      row.querySelector('[data-upload-name]').textContent = file.name;
      row.querySelector('[data-upload-size]').textContent = describeSize(file.size);
      const preview = row.querySelector('.upload-preview');
      const type = preview.querySelector('[data-upload-type]');
      let previewURL;
      if (file.type.startsWith('image/')) {
        previewURL = URL.createObjectURL(file);
        const image = document.createElement('img');
        image.alt = '';
        image.addEventListener('error', () => {
          image.remove();
          type.hidden = false;
        }, { once: true });
        type.hidden = true;
        image.src = previewURL;
        preview.append(image);
      } else {
        type.textContent = 'PDF';
      }

      const remove = row.querySelector('[data-upload-remove]');
      remove.setAttribute('aria-label', `Retirer ${file.name}`);
      remove.addEventListener('click', () => {
        const neighbor = row.nextElementSibling ?? row.previousElementSibling;
        files.delete(key);
        row.remove();
        if (previewURL) URL.revokeObjectURL(previewURL);
        list.hidden = files.size === 0;
        errors.replaceChildren();
        status.textContent = `${file.name} retiré de la sélection.`;
        (neighbor?.querySelector('[data-upload-remove]') ?? input).focus();
      });

      files.set(key, file);
      list.append(row);
    }

    function addFiles(selected) {
      errors.replaceChildren();
      let added = 0;
      for (const file of selected) {
        const key = JSON.stringify([file.name, file.size, file.lastModified]);
        const error = validationError(file, key);
        if (error) {
          const item = document.createElement('li');
          item.textContent = `${file.name} : ${error}.`;
          errors.append(item);
        } else {
          appendFile(file, key);
          added++;
        }
      }
      list.hidden = files.size === 0;
      status.textContent = added === 1 ? '1 fichier ajouté.' : added ? `${added} fichiers ajoutés.` : '';
    }

    input.addEventListener('change', () => {
      addFiles(input.files);
      input.value = '';
    });
    dropzone.addEventListener('dragover', (event) => {
      if (!Array.from(event.dataTransfer.types).includes('Files')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      dropzone.dataset.dragging = '';
    });
    dropzone.addEventListener('dragleave', (event) => {
      if (!dropzone.contains(event.relatedTarget)) delete dropzone.dataset.dragging;
    });
    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      delete dropzone.dataset.dragging;
      if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
    });
  });

  const indeterminate = document.querySelector('#indeterminate-check');
  if (indeterminate) indeterminate.indeterminate = true;

  const dialog = document.querySelector('#demo-dialog');
  const openDialog = document.querySelector('#open-dialog');
  openDialog.addEventListener('click', () => dialog.showModal());

  const drawer = document.querySelector('#demo-drawer');
  document.querySelector('#open-drawer').addEventListener('click', () => drawer.showModal());
  dialog.addEventListener('click', (event) => {
    const bounds = dialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) dialog.close('cancel');
  });

  document.querySelectorAll('[data-chart]').forEach((chart) => {
    const kind = chart.dataset.chart;
    const rows = [...chart.querySelectorAll({
      line: '.chart-data tbody tr',
      bar: '.chart-bars > div',
      donut: '.chart-legend > div',
    }[kind])];
    const marks = [...chart.querySelectorAll({
      line: '.chart-points circle',
      bar: '.chart-bars > div',
      donut: '.chart-donut path',
    }[kind])];

    const readout = document.createElement('div');
    readout.className = 'chart-readout';
    readout.setAttribute('aria-hidden', 'true');
    const value = document.createElement('span');
    value.className = 'chart-value';
    value.hidden = true;
    readout.append(value);
    chart.querySelector('figcaption').after(readout);

    const labels = rows.map((row) => {
      const [label, amount] = [...row.children].map((cell) => cell.textContent.trim());
      return kind === 'donut' ? `${label} · ${amount}` : `${label} · ${amount} commandes`;
    });

    // Reserve room for wrapped labels so the plot stays under the pointer.
    labels.forEach((label) => {
      const placeholder = document.createElement('span');
      placeholder.className = 'chart-value chart-readout-placeholder';
      placeholder.textContent = label;
      readout.append(placeholder);
    });

    const pointTargets = chart.querySelector('[data-chart-points]');
    const focusTargets = rows.map((row, index) => {
      if (kind === 'line') {
        const target = document.createElement('button');
        target.type = 'button';
        target.setAttribute('aria-label', labels[index]);
        pointTargets.append(target);
        return target;
      }
      row.tabIndex = 0;
      return row;
    });

    const targets = new Map(focusTargets.map((target, index) => [target, index]));
    if (kind === 'donut') marks.forEach((mark, index) => targets.set(mark, index));
    targets.forEach((_, target) => target.setAttribute('data-chart-point', ''));

    let activeIndex;
    const show = (index) => {
      if (index === activeIndex) return;
      marks[activeIndex]?.removeAttribute('data-active');
      if (kind === 'donut') focusTargets[activeIndex]?.removeAttribute('data-active');
      activeIndex = index;
      value.hidden = index === undefined;
      if (index === undefined) return;
      value.textContent = labels[index];
      marks[index].setAttribute('data-active', '');
      if (kind === 'donut') focusTargets[index].setAttribute('data-active', '');
    };

    const findIndex = (node) => targets.get(node?.closest?.('[data-chart-point]'));
    const focusedIndex = () => chart.contains(document.activeElement) &&
      document.activeElement.matches(':focus-visible') ? findIndex(document.activeElement) : undefined;

    chart.addEventListener('pointermove', (event) => {
      const target = event.pointerType === 'touch'
        ? document.elementFromPoint(event.clientX, event.clientY)
        : event.target;
      show(findIndex(target) ?? focusedIndex());
    });
    chart.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch') show(focusedIndex());
    });
    chart.addEventListener('pointercancel', () => show(focusedIndex()));
    chart.addEventListener('focusin', (event) => show(findIndex(event.target)));
    chart.addEventListener('focusout', (event) => show(findIndex(event.relatedTarget)));
    document.addEventListener('pointerdown', (event) => show(findIndex(event.target)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') show(undefined);
    });
  });

  document.querySelectorAll('[data-map]').forEach((map) => {
    const viewport = map.querySelector('[data-map-viewport]');
    const canvas = viewport.querySelector('.map-canvas');
    const controls = map.querySelector('[data-map-controls]');
    const details = map.querySelector('[data-map-details]');
    const zoomButtons = [...controls.querySelectorAll('[data-map-zoom]')];
    const markers = [...map.querySelectorAll('[data-map-marker]')];
    const rows = [...map.querySelectorAll('[data-map-locations] li')];
    const zoomLevels = [100, 150, 225];
    let zoomIndex = 0;

    const centerAt = (x, y) => {
      viewport.scrollTo({
        left: x - viewport.clientWidth / 2,
        top: y - viewport.clientHeight / 2,
      });
    };

    const places = markers.map((marker, index) => {
      const row = rows[index];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'map-location-button';
      button.setAttribute('aria-pressed', 'false');
      button.append(...row.children);
      row.append(button);
      marker.hidden = false;
      return {
        marker,
        button,
        name: button.querySelector('strong').textContent,
        region: button.querySelector('small').textContent,
      };
    });

    const selectPlace = (selected) => {
      places.forEach((place) => {
        const pressed = String(place === selected);
        place.marker.setAttribute('aria-pressed', pressed);
        place.button.setAttribute('aria-pressed', pressed);
      });
      details.textContent = `${selected.name} · ${selected.region}`;
    };

    places.forEach((place) => {
      place.marker.addEventListener('click', () => selectPlace(place));
      place.button.addEventListener('click', () => {
        selectPlace(place);
        centerAt(place.marker.offsetLeft, place.marker.offsetTop);
      });
    });

    zoomButtons.forEach((button) => {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-disabled') === 'true') return;
        const step = Number(button.dataset.mapZoom);
        const x = (viewport.scrollLeft + viewport.clientWidth / 2) / canvas.offsetWidth;
        const y = (viewport.scrollTop + viewport.clientHeight / 2) / canvas.offsetHeight;
        zoomIndex = step === 0 ? 0 : zoomIndex + step;
        canvas.style.setProperty('--map-scale', `${zoomLevels[zoomIndex]}%`);
        centerAt(x * canvas.offsetWidth, y * canvas.offsetHeight);
        zoomButtons.forEach((control) => {
          const direction = Number(control.dataset.mapZoom);
          const unavailable = direction > 0 ? zoomIndex === zoomLevels.length - 1 : zoomIndex === 0;
          control.setAttribute('aria-disabled', String(unavailable));
        });
      });
    });

    viewport.tabIndex = 0;
    controls.hidden = false;
    details.hidden = false;
  });

  if ('IntersectionObserver' in window) {
    const sections = [...document.querySelectorAll('.doc-section[id]')];
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach((link) => link.classList.toggle('active', link.hash === `#${visible.target.id}`));
    }, { rootMargin: '-18% 0px -66% 0px', threshold: [0, .15, .4] });
    sections.forEach((section) => observer.observe(section));
  }
})();
