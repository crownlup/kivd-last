class SearchLayer extends ol.control.Control {
  constructor(optOptions) {
    const options = optOptions || {};
    if (!options.layer) {
      throw new Error('Missing layer in options');
    }

    const maxResults = typeof options.maxResults === 'number' ? options.maxResults : 10;
    const map = options.map;
    const colName = options.colName;
    let source = options.layer instanceof ol.layer.Image &&
      options.layer.getSource() instanceof ol.source.ImageVector
      ? options.layer.getSource().getSource()
      : options.layer.getSource();
    if (source instanceof ol.source.Cluster) {
      source = source.getSource();
    }

    const element = document.createElement('div');
    element.className = 'search-layer ol-unselectable ol-control';

    const button = document.createElement('button');
    button.type = 'button';
    button.title = 'Cari Halte Transjakarta';
    button.setAttribute('aria-label', 'Cari Halte Transjakarta');

    const form = document.createElement('form');
    form.className = 'search-layer-form';

    const input = document.createElement('input');
    input.id = 'ol-search-input';
    input.type = 'text';
    input.autocomplete = 'off';
    input.placeholder = options.placeholder || 'Cari halte / jalan / koridor...';
    input.className = options.collapsed
      ? 'search-layer-input-search search-layer-collapsed'
      : 'search-layer-input-search';
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');

    const dropdown = document.createElement('div');
    dropdown.className = 'search-dropdown';
    dropdown.hidden = true;

    const dropdownHead = document.createElement('div');
    dropdownHead.className = 'search-dropdown-head';
    const dropdownStatus = document.createElement('span');
    const dropdownHint = document.createElement('span');
    dropdownHint.className = 'search-dropdown-kbd';
    dropdownHint.textContent = 'Enter pilih';
    dropdownHead.appendChild(dropdownStatus);
    dropdownHead.appendChild(dropdownHint);

    const dropdownList = document.createElement('ul');
    dropdownList.className = 'search-dropdown-list';
    dropdownList.setAttribute('role', 'listbox');

    dropdown.appendChild(dropdownHead);
    dropdown.appendChild(dropdownList);

    form.appendChild(input);
    form.appendChild(dropdown);
    element.appendChild(button);
    element.appendChild(form);

    super({ element: element, target: options.target });

    const stopMapPropagation = (e) => e.stopPropagation();
    element.addEventListener('pointerdown', stopMapPropagation, { passive: true });
    element.addEventListener('touchstart', stopMapPropagation, { passive: true });
    element.addEventListener('mousedown', stopMapPropagation);

    const select = new ol.interaction.Select({
      id: options.selectId || 'defaultSearchLayer',
      layers: [options.layer],
      condition: ol.events.condition.never
    });
    map.addInteraction(select);

    let items = [];
    let currentMatches = [];
    let activeIndex = -1;

    const addLayerItems = (lyr, src, kind, seen) => {
      src.getFeatures().forEach((feat, i) => {
        if (feat.getId() === undefined) feat.setId(kind + '_' + i);
        if (kind === 'route') {
          const code = String(feat.get('kodrute') || '').trim();
          const nm = String(feat.get('nmrute') || '').trim();
          const tp = String(feat.get('tprute') || '').trim();
          const name = code + ' \u00B7 ' + nm;
          const dedupKey = 'r|' + code.toLowerCase();
          if (!code || seen.has(dedupKey)) return;
          seen.add(dedupKey);
          items.push({
            feat: feat,
            layer: lyr,
            kind: 'route',
            name: name,
            nameLower: name.toLowerCase(),
            corridors: [],
            nonBrtChips: [code],
            isHub: false,
            place: tp + (feat.get('km') != null ? (' \u00B7 ' + feat.get('km') + ' km') : ''),
            searchText: (code + ' ' + nm + ' ' + tp + ' non-brt feeder').toLowerCase()
          });
          return;
        }
        if (kind === 'nonbrt-stop') {
          const name = String(feat.get('nama') || '').trim();
          const ruteRaw = String(feat.get('rute') || '');
          const kec = String(feat.get('kecamatan') || '').trim();
          const kota = String(feat.get('kota_admin') || '').trim();
          const dedupKey = 'nb|' + name.toLowerCase() + '|' + kec.toLowerCase();
          if (!name || seen.has(dedupKey)) return;
          seen.add(dedupKey);
          const routeCodes = ruteRaw ? ruteRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
          items.push({
            feat: feat,
            layer: lyr,
            kind: 'nonbrt-stop',
            name: name,
            nameLower: name.toLowerCase(),
            corridors: [],
            nonBrtChips: routeCodes.slice(0, 4),
            isHub: false,
            place: ['Bus Stop', kec, kota].filter(Boolean).join(' \u00B7 '),
            searchText: (name + ' ' + kec + ' ' + kota + ' ' + ruteRaw + ' bus stop').toLowerCase()
          });
          return;
        }
        const name = String(feat.get(colName) || '');
        const alamat = String(feat.get('alamat') || '');
        const dedupKey = 'brt|' + name.toLowerCase() + '|' + alamat.toLowerCase();
        if (seen.has(dedupKey)) return;
        seen.add(dedupKey);
        const kec = String(feat.get('kecamatan') || '');
        const koridorRaw = String(feat.get('koridor') || '');
        const corridors = koridorRaw ? koridorRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
        const place = ['Halte BRT', alamat, kec].filter(Boolean).join(' \u00B7 ');
        items.push({
          feat: feat,
          layer: lyr,
          kind: 'brt',
          name: name,
          nameLower: name.toLowerCase(),
          corridors: corridors,
          nonBrtChips: [],
          isHub: corridors.length > 1,
          place: place,
          searchText: (name + ' ' + alamat + ' ' + kec + ' koridor ' + koridorRaw).toLowerCase()
        });
      });
    };

    const indexFeatures = () => {
      if (source.getState() !== 'ready') return;
      const seen = new Set();
      items = [];
      addLayerItems(options.layer, source, 'brt', seen);
      if (Array.isArray(options.extraLayers)) {
        options.extraLayers.forEach((cfg) => {
          if (cfg && cfg.layer) {
            const extraSrc = cfg.layer.getSource();
            if (extraSrc && extraSrc.getState() === 'ready') {
              addLayerItems(cfg.layer, extraSrc, cfg.kind || 'nonbrt-stop', seen);
            }
          }
        });
      }
    };

    if (source.getState() === 'ready') {
      indexFeatures();
    } else {
      source.once('change', indexFeatures);
    }

    const closeDropdown = () => {
      dropdown.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      activeIndex = -1;
    };

    const selectFeature = (item) => {
      if (!item) return;
      const feat = item.feat;
      input.value = item.name;
      closeDropdown();

      if (typeof options.beforeZoom === 'function') {
        options.beforeZoom(feat);
      }

      const featType = feat.getGeometry().getType();
      if (featType === 'Point' || featType === 'MultiPoint') {
        const newCenter = ol.extent.getCenter(feat.getGeometry().getExtent());
        map.getView().setCenter(newCenter);
        map.getView().setZoom(options.zoom || 16);
      } else {
        map.getView().fit(feat.getGeometry().getExtent(), { size: map.getSize(), padding: [48, 48, 48, 48], duration: 400 });
      }

      select.getFeatures().clear();
      select.getFeatures().push(feat);

      if (typeof options.onSelect === 'function') {
        options.onSelect(feat, item.layer);
      }
    };

    const setActive = (idx) => {
      const children = dropdownList.children;
      if (activeIndex >= 0 && children[activeIndex]) {
        children[activeIndex].classList.remove('is-active');
      }
      activeIndex = idx;
      if (activeIndex >= 0 && children[activeIndex]) {
        children[activeIndex].classList.add('is-active');
        children[activeIndex].scrollIntoView({ block: 'nearest' });
      }
    };

    const appendHighlightedText = (parent, text, query) => {
      if (!query) {
        parent.textContent = text;
        return;
      }
      const idx = text.toLowerCase().indexOf(query);
      if (idx === -1) {
        parent.textContent = text;
        return;
      }
      if (idx > 0) parent.appendChild(document.createTextNode(text.slice(0, idx)));
      const mark = document.createElement('mark');
      mark.className = 'search-hl';
      mark.textContent = text.slice(idx, idx + query.length);
      parent.appendChild(mark);
      if (idx + query.length < text.length) {
        parent.appendChild(document.createTextNode(text.slice(idx + query.length)));
      }
    };

    const renderMatches = (query) => {
      const q = query.trim().toLowerCase();
      if (!q) {
        currentMatches = items.slice(0, maxResults);
      } else {
        const tokens = q.split(/\s+/);
        currentMatches = items
          .filter((it) => tokens.every((t) => it.searchText.includes(t)))
          .sort((a, b) => {
            const aStarts = a.nameLower.startsWith(q) ? 0 : a.nameLower.includes(q) ? 1 : 2;
            const bStarts = b.nameLower.startsWith(q) ? 0 : b.nameLower.includes(q) ? 1 : 2;
            return aStarts - bStarts || a.name.localeCompare(b.name);
          })
          .slice(0, maxResults);
      }

      dropdownStatus.textContent = q
        ? (currentMatches.length + ' hasil cocok')
        : ('Saran Lokasi (' + items.length + ' total)');
      dropdownList.textContent = '';
      activeIndex = -1;

      if (currentMatches.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'search-dropdown-empty';
        empty.textContent = 'Halte, bus stop, atau rute tidak ditemukan';
        dropdownList.appendChild(empty);
      } else {
        currentMatches.forEach((item, idx) => {
          const li = document.createElement('li');
          li.className = 'search-dropdown-item';
          li.setAttribute('role', 'option');

          const dot = document.createElement('span');
          dot.className = item.kind === 'brt'
            ? (item.isHub ? 'search-stop-dot is-hub' : 'search-stop-dot')
            : 'search-stop-dot is-nonbrt';
          dot.setAttribute('aria-hidden', 'true');

          const body = document.createElement('div');
          body.className = 'search-item-body';

          const title = document.createElement('span');
          title.className = 'search-item-title';
          appendHighlightedText(title, item.name, q);

          const metaRow = document.createElement('div');
          metaRow.className = 'search-item-meta-row';

          item.corridors.forEach((k) => {
            const chip = document.createElement('span');
            const c = typeof getCorridorChipColors === 'function'
              ? getCorridorChipColors(k)
              : { bg: '#0B4F8A', fg: '#FFFFFF' };
            chip.className = 'corridor-chip';
            chip.textContent = 'K' + k;
            chip.style.backgroundColor = c.bg;
            chip.style.color = c.fg;
            metaRow.appendChild(chip);
          });

          if (Array.isArray(item.nonBrtChips)) {
            item.nonBrtChips.forEach((code) => {
              const chip = document.createElement('span');
              chip.className = 'corridor-chip nonbrt-chip';
              chip.textContent = code;
              metaRow.appendChild(chip);
            });
          }

          if (item.place) {
            const sub = document.createElement('span');
            sub.className = 'search-item-meta';
            sub.textContent = item.place;
            metaRow.appendChild(sub);
          }

          body.appendChild(title);
          body.appendChild(metaRow);
          li.appendChild(dot);
          li.appendChild(body);

          li.addEventListener('mouseenter', () => setActive(idx));
          li.addEventListener('mousedown', (e) => {
            e.preventDefault();
            selectFeature(item);
          });
          dropdownList.appendChild(li);
        });
        if (q) setActive(0);
      }

      dropdown.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    };

    button.addEventListener('click', () => {
      if (input.classList.contains('search-layer-collapsed')) {
        input.classList.remove('search-layer-collapsed');
        input.focus();
        renderMatches(input.value);
      } else {
        input.value = '';
        input.classList.add('search-layer-collapsed');
        closeDropdown();
        select.getFeatures().clear();
      }
    });

    input.addEventListener('focus', () => renderMatches(input.value));
    input.addEventListener('input', () => renderMatches(input.value));

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (dropdown.hidden) renderMatches(input.value);
        else if (currentMatches.length > 0) setActive((activeIndex + 1) % currentMatches.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentMatches.length > 0) setActive((activeIndex - 1 + currentMatches.length) % currentMatches.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (currentMatches.length > 0) {
          selectFeature(currentMatches[activeIndex >= 0 ? activeIndex : 0]);
        }
      } else if (e.key === 'Escape') {
        closeDropdown();
        input.blur();
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (currentMatches.length > 0) {
        selectFeature(currentMatches[activeIndex >= 0 ? activeIndex : 0]);
      }
    });

    document.addEventListener('click', (e) => {
      if (!element.contains(e.target)) closeDropdown();
    });
  }
}
