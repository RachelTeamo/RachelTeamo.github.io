(() => {
  const home = document.getElementById('journal-home');
  const find = selector => home.querySelector(selector);
  const all = selector => Array.from(home.querySelectorAll(selector));

  // Cite: each paper names its BibTeX entry with data-bib="<key>"; the entries
  // live in data/publications.bib, which loads the first time someone opens one.
  let bibFile;
  const loadBib = () => bibFile ??= fetch('data/publications.bib')
    .then(response => {
      if (!response.ok) throw new Error(response.status);
      return response.text();
    })
    .then(text => {
      const entries = new Map();
      for (const entry of text.split(/\n(?=@)/)) {
        const key = entry.match(/^@\w+\{([^,\s]+),/)?.[1];
        if (key) entries.set(key, entry.trim());
      }
      return entries;
    });
  // Show an entry with each field on as few lines as the box allows:
  // dblp puts every author on a line of its own.
  function tidyBib(entry, columns) {
    const lines = [];
    for (const line of entry.replace(/\n {17,}/g, ' ').split('\n')) {
      const field = line.match(/^(\s+[\w-]+\s*=\s*)(.*)$/);
      if (!field || line.length <= columns) {
        lines.push(line);
        continue;
      }
      const indent = ' '.repeat(field[1].length + 1);
      // Break author lists only between names, other fields between words.
      const words = /^\s+(author|editor)\b/.test(line)
        ? field[2].split(' and ').map((name, i, names) => i < names.length - 1 ? name + ' and' : name)
        : field[2].split(' ');
      let current = field[1];
      let start = true;
      for (const word of words) {
        if (!start && current.length + 1 + word.length > columns) {
          lines.push(current);
          current = indent + word;
        } else {
          current += (start ? '' : ' ') + word;
        }
        start = false;
      }
      lines.push(current);
    }
    return lines.join('\n');
  }
  function columnsOf(pre) {
    const probe = document.createElement('span');
    probe.textContent = '0'.repeat(20);
    probe.style.visibility = 'hidden';
    pre.append(probe);
    const width = probe.getBoundingClientRect().width / 20;
    probe.remove();
    const inner = pre.clientWidth - parseFloat(getComputedStyle(pre).paddingLeft) * 2;
    return Math.max(40, Math.floor(inner / width) - 3);  // room for a scrollbar
  }

  function addCite(node, after) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'disclosure pub-cite';
    button.textContent = 'Cite';
    button.setAttribute('aria-expanded', 'false');
    after.after(button);
    let panel;
    button.addEventListener('click', async () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', open);
      if (panel) {
        panel.hidden = !open;
        return;
      }
      panel = document.createElement('div');
      panel.className = 'pub-bib';
      const pre = document.createElement('pre');
      pre.textContent = 'Loading…';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'pub-bib-copy';
      copy.textContent = 'Copy';
      panel.append(pre, copy);
      node.append(panel);  // spans the text and the figure
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent);
          copy.textContent = 'Copied';
        } catch {
          getSelection().selectAllChildren(pre);
          copy.textContent = 'Press ⌘C';
        }
        setTimeout(() => { copy.textContent = 'Copy'; }, 1600);
      });
      try {
        const entry = (await loadBib()).get(node.dataset.bib);
        pre.textContent = entry ? tidyBib(entry, columnsOf(pre)) : 'BibTeX not found.';
      } catch {
        bibFile = undefined;
        pre.textContent = 'Could not load the BibTeX. Please try again later.';
      }
    });
  }

  // Keep the paper markup editable. Only the displayed numbers depend on the view.
  const groups = [];
  for (const node of find('.pub-list').children) {
    if (node.matches('h3')) {
      groups.push({ heading: node, papers: [] });
      continue;
    }
    if (!node.matches('.pub')) continue;

    const title = node.querySelector('.title');
    const place = node.querySelector('.place');
    const paper = node.querySelector('.tag');
    let labels = node.querySelector('.pub-card-labels');
    if (!labels) {
      labels = document.createElement('div');
      labels.className = 'pub-card-labels';
      const venue = document.createElement('span');
      venue.className = 'pub-venue-badge';
      venue.textContent = place.textContent.trim();
      labels.append(venue);
    }

    const prefix = title.textContent.match(/^\[([CJP])\d+\]\s*/);
    const number = document.createElement('span');
    labels.prepend(number);
    title.before(labels);
    if (prefix) title.textContent = title.textContent.slice(prefix[0].length);
    if (paper && paper.getAttribute('href') !== '#') {
      const link = paper.cloneNode(false);
      link.className = 'paper-title';
      link.textContent = title.textContent;
      title.replaceChildren(link);
    }

    const venueDetails = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Venue';
    place.before(venueDetails);
    venueDetails.append(summary, place);
    if (node.dataset.bib) addCite(node, venueDetails);
    groups.at(-1).papers.push({ node, number, prefix: prefix?.[1] });
  }

  const filters = all('[data-view]');
  function showPapers(view) {
    for (const button of filters) {
      button.setAttribute('aria-pressed', button.dataset.view === view);
    }
    for (const { heading, papers } of groups) {
      const visible = papers.filter(({ node }) => {
        node.hidden = view === 'selected' && node.dataset.selected !== 'true';
        return !node.hidden;
      });
      heading.hidden = visible.length === 0;
      visible.forEach(({ number, prefix }, index) => {
        if (prefix) number.textContent = '[' + prefix + (visible.length - index) + ']';
      });
    }
  }
  for (const button of filters) {
    button.addEventListener('click', () => showPapers(button.dataset.view));
  }
  showPapers('selected');
  find('#publications .pub-toggle-group').hidden = false;

  // Experience: Work / Internship / All, like the Publications switch. Each record
  // belongs to the group heading (Work or Internship) above it.
  const expButtons = all('[data-exp]');
  const expItems = [];
  let expGroup = '';
  for (const node of find('#timeline').children) {
    if (node.matches('.exp-work')) expGroup = 'work';
    else if (node.matches('.exp-intern')) expGroup = 'intern';
    if (expGroup && (node.matches('.exp-group') || node.matches('.record'))) expItems.push({ node, group: expGroup });
  }
  function showExperience(view) {
    for (const button of expButtons) button.setAttribute('aria-pressed', button.dataset.exp === view);
    for (const { node, group } of expItems) node.hidden = view !== 'full' && group !== view;
  }
  for (const button of expButtons) {
    button.addEventListener('click', () => showExperience(button.dataset.exp));
  }
  showExperience('work');
  find('.exp-toggle').hidden = false;

  // Map: Leaflet loads the first time the map opens, so it costs nothing until then.
  const leaflet = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
  const n5 = [36.37397, 127.36392];
  let leafletReady, drawn;
  function loadLeaflet() {
    const add = (tag, attrs) => new Promise((resolve, reject) => {
      const el = Object.assign(document.createElement(tag), attrs, { crossOrigin: 'anonymous' });
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
    return leafletReady ??= Promise.all([
      add('link', { rel: 'stylesheet', href: leaflet + 'leaflet.min.css',
        integrity: 'sha384-c6Rcwz4e4CITMbu/NBmnNS8yN2sC3cUElMEMfP3vqqKFp7GOYaaBBCqmaWBjmkjb' }),
      add('script', { src: leaflet + 'leaflet.min.js',
        integrity: 'sha384-NElt3Op+9NBMCYaef5HxeJmU4Xeard/Lku8ek6hoPTvYkQPh3zLIrJP7KiRocsxO' }),
    ]);
  }
  async function drawMap(canvas) {
    if (drawn) {
      drawn.invalidateSize();
      return;
    }
    try {
      await loadLeaflet();
    } catch {
      leafletReady = undefined;
      canvas.innerHTML = '<p class="map-note">The map could not load.</p>';
      return;
    }
    canvas.replaceChildren();
    drawn = L.map(canvas, { center: n5, zoom: 16, scrollWheelZoom: true });
    drawn.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(drawn);
    const pin = L.divIcon({
      className: 'map-pin',
      html: '<svg width="26" height="34" viewBox="0 0 26 34" aria-hidden="true"><path d="M13 33s11-11.6 11-20A11 11 0 0 0 2 13c0 8.4 11 20 11 20Z" fill="currentColor" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13" r="4.2" fill="#fff"/></svg>',
      iconSize: [26, 34],
      iconAnchor: [13, 33],
    });
    L.marker(n5, { icon: pin, title: 'KAIST N5' }).addTo(drawn)
      .bindTooltip('KAIST N5', { permanent: true, direction: 'right', offset: [12, -18], className: 'map-label' });
  }

  // "Show map" / "Hide map", and close it on a click elsewhere or Esc.
  const map = find('.map');
  if (map) {
    const label = map.querySelector('summary');
    map.addEventListener('toggle', () => {
      label.textContent = map.open ? 'Hide map' : 'Show map';
      if (map.open) drawMap(map.querySelector('.map-canvas'));
      // Open upwards when there is not enough room below.
      map.classList.remove('map-up');
      if (map.open && map.querySelector('.map-pop').getBoundingClientRect().bottom > innerHeight - 8) {
        map.classList.add('map-up');
      }
    });
    document.addEventListener('click', event => { if (map.open && !map.contains(event.target)) map.open = false; });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && map.open) map.open = false; });
  }

  // Mark news from this month and last month with a "New" badge. It goes away on its own.
  const today = new Date();
  const thisMonth = today.getFullYear() * 12 + today.getMonth();
  for (const date of all('.news-date')) {
    const match = date.firstChild?.textContent.trim().match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/);
    if (!match) continue;
    const month = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(match[1].toLowerCase());
    if (month < 0 || month % 3) continue;
    const age = thisMonth - (Number(match[2]) * 12 + month / 3);
    if (age < 0 || age > 1) continue;
    const badge = document.createElement('span');
    badge.className = 'news-new';
    badge.textContent = 'New';
    date.nextElementSibling?.prepend(badge);
  }

  // Exclude announcements deliberately hidden in the HTML from both news views.
  const olderNews = all('.news-item:not([hidden])').slice(2);
  function disclosure(id, onChange) {
    const button = find('[aria-controls="' + id + '"]');
    const initialLabel = button.textContent;
    function setOpen(open) {
      button.setAttribute('aria-expanded', open);
      button.textContent = open ? 'Show less' : initialLabel;
      onChange(open);
    }
    setOpen(button.getAttribute('aria-expanded') === 'true');
    button.hidden = false;
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  }
  disclosure('bio-history', open => { find('#bio-history').hidden = !open; });
  if (olderNews.length) {
    disclosure('news-feed', open => {
      for (const item of olderNews) item.hidden = !open;
      find('#news-feed').classList.toggle('expanded', open);
    });
  }

  // Both triggers open the same list next to the text that was clicked.
  const emails = find('#email-list');
  const triggers = all('[aria-controls="email-list"]');
  const copyStatus = find('.copy-status');
  const copyControl = find('#copy-control').content.firstElementChild;
  let feedbackTimer;

  function clearFeedback() {
    clearTimeout(feedbackTimer);
    emails.querySelector('.copied')?.classList.remove('copied');
    copyStatus.replaceChildren();
  }

  async function copyAddress(button, address) {
    clearFeedback();
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      // If clipboard access is blocked, offer the real address for manual copy.
      const field = document.createElement('input');
      field.readOnly = true;
      field.value = address;
      field.setAttribute('aria-label', 'Email address to copy');
      copyStatus.append('Copy the selected address manually.', field);
      field.focus({ preventScroll: true });
      field.select();
      field.scrollIntoView({ block: 'nearest' });
      return;
    }
    clearFeedback();
    button.classList.add('copied');
    copyStatus.textContent = 'Copied!';
    feedbackTimer = setTimeout(clearFeedback, 1800);
  }

  // Keep readable AT labels in the page. Only assemble an address on user action.
  for (const label of all('.email-address')) {
    const address = () => label.textContent.trim().replace(' AT ', '@');
    label.addEventListener('click', () => { window.location.href = 'mailto:' + address(); });
    if (!emails.contains(label)) continue;
    const button = copyControl.cloneNode(true);
    button.setAttribute('aria-label', 'Copy ' + label.textContent);
    button.title = 'Copy email address';
    button.addEventListener('click', () => copyAddress(button, address()));
    label.after(button);
  }

  let emailOwner;
  function showEmails(owner) {
    clearFeedback();
    emailOwner = owner;
    emails.hidden = !owner;
    if (owner) {
      owner.parentElement.after(emails);
      emails.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    for (const trigger of triggers) trigger.setAttribute('aria-expanded', trigger === owner);
  }
  showEmails(null);
  for (const trigger of triggers) {
    trigger.hidden = false;
    trigger.addEventListener('click', () => showEmails(emailOwner === trigger ? null : trigger));
  }

  const theme = find('#theme-toggle');
  function setTheme(value) {
    document.documentElement.dataset.theme = value;
    theme.setAttribute('aria-pressed', value === 'dark');
  }
  let savedTheme;
  try { savedTheme = localStorage.getItem('site-theme'); } catch {}
  setTheme(savedTheme === 'dark' ? 'dark' : 'light');
  theme.hidden = false;
  theme.addEventListener('click', () => {
    const next = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('site-theme', next); } catch {}
  });

  const menu = find('#menu-toggle');
  const nav = find('#site-nav');
  const links = all('#site-nav a');
  const header = find('.masthead');
  const profile = find('.profile');
  const scroller = document.scrollingElement;
  const sections = links.map(link => find(link.hash));
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.hidden = false;
  home.classList.add('enhanced');
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    } else if (emailOwner) {
      emailOwner.focus();
      showEmails(null);
    }
  });

  function highlightSection() {
    const start = header.getBoundingClientRect().bottom + 32;
    let active = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= start) active = index;
    });
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
      // On tall screens the last two links can lead to the same scroll position.
      const target = sections.findIndex(section =>
        section.matches(':target') && section.getBoundingClientRect().top >= header.offsetHeight
      );
      active = target === -1 ? links.length - 1 : target;
    }
    if (links[active].hasAttribute('aria-current')) return;
    links.forEach(link => link.removeAttribute('aria-current'));
    links[active].setAttribute('aria-current', 'location');
  }
  // On short screens shrink the portrait so the whole profile fits under the header.
  // Only if it still does not fit, let the profile scroll into view before pinning it.
  const portrait = find('.portrait');
  const stacked = matchMedia('(max-width: 720px)');
  function sizeProfile() {
    const pinned = header.offsetHeight + 20;
    portrait.style.width = profile.style.maxHeight = '';
    profile.classList.remove('profile-scroll');
    if (!stacked.matches) {
      const room = scroller.clientHeight - pinned - 16;
      const over = profile.offsetHeight - room;
      if (over > 0) portrait.style.width = Math.max(72, portrait.offsetWidth - over) + 'px';
      // Very short window: keep the portrait pinned and let the rest of the column scroll.
      if (profile.offsetHeight > room) {
        profile.style.maxHeight = room + 'px';
        profile.classList.add('profile-scroll');
      }
    }
    const top = Math.min(pinned, scroller.clientHeight - profile.offsetHeight - 16);
    profile.style.setProperty('--profile-top', top + 'px');
    highlightSection();
  }
  // Give each logo in a record about the same visual weight, whatever its shape:
  // wide wordmarks get shorter, square marks taller, and none overflows its tile.
  const logos = all('.record:not(.school) .org-logos img');
  const narrow = matchMedia('(max-width: 480px)');
  function sizeLogo(img) {
    if (!img.naturalWidth) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    const column = img.closest('.org-logos').clientWidth;
    const tile = narrow.matches ? 6 : 12;  // the dark-mode tile padding, both sides
    // The column is a little wider than the others need, so very wide wordmarks
    // (such as Tencent) can grow while the rest keep their size.
    const base = column * 0.89;
    const height = Math.min(base * 0.47 / Math.sqrt(ratio), (column - tile) / ratio, base * 0.3);
    // data-logo-scale on an <img> fine-tunes one logo by hand.
    img.style.height = (height * (Number(img.dataset.logoScale) || 1)).toFixed(1) + 'px';
  }
  for (const img of logos) {
    if (img.complete) sizeLogo(img);
    else img.addEventListener('load', () => sizeLogo(img));
  }
  window.addEventListener('resize', () => logos.forEach(sizeLogo));

  const observer = new ResizeObserver(sizeProfile);
  for (const el of [profile, header, find('main')]) observer.observe(el);
  window.addEventListener('resize', sizeProfile);
  window.addEventListener('hashchange', highlightSection);
  window.addEventListener('scroll', highlightSection, { passive: true });
  sizeProfile();
})();
