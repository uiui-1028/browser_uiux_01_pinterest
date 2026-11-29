(() => {
  // Pinterest Gestalt 177.0.12, Apache-2.0. See LICENSE-GESTALT.
  const iconPaths = {
    home: "M7.54 23.15q-.2-2.05.26-3.93L9 14.04a7 7 0 0 1-.35-2.07c0-1.68.81-2.88 2.09-2.88.88 0 1.53.62 1.53 1.8q0 .57-.23 1.28l-.52 1.72q-.15.5-.15.92c0 1.2.91 1.87 2.08 1.87 2.09 0 3.57-2.16 3.57-4.96 0-3.12-2.04-5.12-5.05-5.12-3.36 0-5.49 2.19-5.49 5.24 0 1.22.38 2.36 1.11 3.14-.24.41-.5.48-.88.48-1.2 0-2.34-1.69-2.34-4 0-4 3.2-7.17 7.68-7.17 4.7 0 7.66 3.29 7.66 7.33s-2.88 7.15-5.98 7.15a3.8 3.8 0 0 1-3.06-1.48l-.62 2.5a11 11 0 0 1-1.62 3.67A11.98 11.98 0 0 0 24 12a11.99 11.99 0 1 0-24 0 12 12 0 0 0 7.54 11.15",
    board: "M5 1h5.75v22H5c-2.2 0-4-1.8-4-4V5c0-2.2 1.8-4 4-4m18 4v5.75h-9.75V1H19c2.2 0 4 1.8 4 4m-9.75 8.25H23V19c0 2.2-1.8 4-4 4h-5.75z",
    pin: "M18 14a6 6 0 0 0-2.75-5.04V2.37A2.5 2.5 0 0 0 17 0H7a2.5 2.5 0 0 0 1.75 2.37v6.6A6 6 0 0 0 6 14h5v7.56c0 .95.38 1.8 1 2.44.62-.63 1-1.5 1-2.44V14z",
  };
  const svgNamespace = "http://www.w3.org/2000/svg";
  const iconSources = new WeakMap();
  const profile = "/uiuiui_0424";
  const boards = profile + "/";
  const boardFilterStorageKey = "pf-board-filters:" + profile;
  const selectedBoardThemes = loadBoardThemes();

  function loadBoardThemes() {
    try {
      const saved = JSON.parse(localStorage.getItem(boardFilterStorageKey));
      return new Set(Array.isArray(saved) ? saved.filter(theme => typeof theme === "string" && theme) : []);
    } catch {
      return new Set();
    }
  }

  function saveBoardThemes() {
    try {
      localStorage.setItem(boardFilterStorageKey, JSON.stringify([...selectedBoardThemes]));
    } catch {
      // Keep the current selection usable when browser storage is unavailable.
    }
  }
  const pins = profile + "/_pins/";
  const homePath = "/home";
  const isPinsPath = path => path === pins || path === boards + "pins/";
  const normalizePath = path => path.replace(/\/?$/, "/");
  const isHomePath = path => path === "/" || path === homePath + "/";
  const prefix = "pf-";
  const controlSelector = 'button, a[href], [role="button"], [role="tab"]';
  const visible = element => element.getClientRects().length > 0;
  const label = element => (element.getAttribute("aria-label") || element.textContent).trim();
  let actions;
  let previousPath;
  let searchOpen = false;
  let nativeSearchOpen = false;
  let searchTrigger;
  let scheduled = false;
  let boardGroups;
  let homeTablist;
  let homeTabsOffset = 0;
  const actionsSize = new ResizeObserver(([entry]) => {
    document.documentElement.style.setProperty("--pf-actions-width", entry.target.offsetWidth + "px");
  });

  function mark(name, ...elements) {
    const attribute = "data-" + prefix + name;
    for (const old of document.querySelectorAll("[" + attribute + "]")) {
      if (!elements.includes(old)) old.removeAttribute(attribute);
    }
    for (const element of elements) {
      if (element && !element.hasAttribute(attribute)) element.setAttribute(attribute, "");
    }
  }

  function sidebar() {
    const candidates = document.querySelectorAll(
      '[data-test-id="vertical-nav-bar"], [data-test-id="vertical-nav"], nav, [role="navigation"]'
    );
    return [...candidates].find(element => {
      if (element.hasAttribute("data-pf-sidebar")) return true;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.width <= 156 && rect.left <= 48 &&
        rect.height >= 180 && element.querySelectorAll(controlSelector).length >= 5;
    });
  }

  function renderIcon(graphic, fallback, nativeSvg) {
    if (iconSources.has(graphic) && iconSources.get(graphic) === nativeSvg) return;
    iconSources.set(graphic, nativeSvg);
    const svg = document.createElementNS(svgNamespace, "svg");
    svg.setAttribute("viewBox", nativeSvg?.getAttribute("viewBox") || "0 0 24 24");
    svg.setAttribute("focusable", "false");
    const nativePaths = nativeSvg?.querySelectorAll("path[d]");
    if (nativePaths?.length) {
      for (const source of nativePaths) {
        const path = document.createElementNS(svgNamespace, "path");
        path.setAttribute("d", source.getAttribute("d"));
        for (const name of ["fill-rule", "clip-rule", "transform", "stroke-width", "stroke-linejoin", "stroke-linecap"]) {
          if (source.hasAttribute(name)) path.setAttribute(name, source.getAttribute(name));
        }
        if (source.getAttribute("fill") === "none") path.setAttribute("fill", "none");
        if (source.hasAttribute("stroke") && source.getAttribute("stroke") !== "none") {
          path.setAttribute("stroke", "currentColor");
        }
        svg.append(path);
      }
    } else {
      const path = document.createElementNS(svgNamespace, "path");
      path.setAttribute("d", iconPaths[fallback]);
      svg.append(path);
    }
    graphic.replaceChildren(svg);
  }

  function iconControl(text, icon, url) {
    const control = document.createElement(url ? "a" : "button");
    if (url) control.href = url;
    else control.type = "button";
    control.setAttribute("aria-label", text);
    control.title = text;
    const graphic = document.createElement("span");
    graphic.className = "pf-icon pf-icon-" + icon;
    graphic.setAttribute("aria-hidden", "true");
    if (iconPaths[icon]) renderIcon(graphic, icon);
    control.append(graphic);
    return control;
  }

  function makeActions() {
    const bar = document.createElement("nav");
    bar.className = "pf-actions";
    bar.setAttribute("aria-label", "Pinterest");
    const home = iconControl("ホーム", "home", homePath);
    const board = iconControl("自分のボード", "board", boards);
    const pin = iconControl("自分のピン", "pin", pins);
    const create = iconControl("作成", "create");
    create.className = "pf-create";
    for (const tab of [home, board, pin]) {
      const caption = document.createElement("span");
      caption.className = "pf-tab-label";
      caption.setAttribute("aria-hidden", "true");
      caption.textContent = tab.getAttribute("aria-label");
      tab.append(caption);
      tab.addEventListener("click", navigateTab);
    }
    bar.append(home, board, pin);
    document.body.append(bar, create);
    actionsSize.observe(bar);
    return { bar, home, board, pin, create };
  }

  function navigateTab(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
    const destination = normalizePath(event.currentTarget.pathname);
    if (destination === normalizePath(location.pathname)) {
      event.preventDefault();
      return;
    }

    // Use Pinterest's own route handler when it exposes a link to the exact destination.
    const native = [...document.querySelectorAll(
      'a[data-test-id="boards-tab"][href], a[data-test-id="home-tab"][href], ' +
      '[data-test-id="header-profile"] a[href], [data-test-id="self-profile-header"] a[role="tab"][href], ' +
      '#__PWS_ROOT__ a[href="/home"], #__PWS_ROOT__ a[href="/home/"]'
    )].find(link => link.getAttribute("href") && link.origin === location.origin &&
      normalizePath(link.pathname) === destination && !link.target);
    if (!native) return;

    event.preventDefault();
    native.click();
  }

  function reclaimRail(nav) {
    const previous = document.querySelector("[data-pf-sidebar]");
    if (previous === nav) return;
    for (const node of document.querySelectorAll("[data-pf-gutter]")) {
      node.removeAttribute("data-pf-gutter");
    }
    let wrapper;
    if (nav) {
      const width = nav.getBoundingClientRect().width;
      for (let parent = nav.parentElement; parent && parent.childElementCount === 1; parent = parent.parentElement) {
        if (Math.abs(parent.getBoundingClientRect().width - width) > 2) break;
        wrapper = parent;
      }
      // Match offsets equal to the measured rail, keeping ordinary card padding.
      for (const node of document.querySelectorAll(
        'main, [role="main"], header, [data-test-id="header"], #HeaderContent, #__PWS_ROOT__ div'
      )) {
        if (node.contains(nav) || nav.contains(node)) continue;
        const rect = node.getBoundingClientRect();
        if (rect.width < innerWidth * .55 || rect.left > width + 32) continue;
        const style = getComputedStyle(node);
        const offsets = ["margin-inline-start", "padding-inline-start", "inset-inline-start"];
        const offset = offsets.find(property => {
          if (property === "inset-inline-start" && !["fixed", "absolute"].includes(style.position)) return false;
          return Math.abs(parseFloat(style.getPropertyValue(property)) - width) <= 2;
        });
        if (offset) node.setAttribute("data-pf-gutter", offset);
      }
    }
    mark("rail-wrapper", wrapper);
    mark("sidebar", nav);
  }

  function refreshHeader() {
    const header = document.querySelector('#HeaderContent, [data-test-id="header"]');
    const search = header?.querySelector('[data-test-id="search-box-container"], #searchBoxContainer');
    // At narrow widths Pinterest can render a search button without a search box.
    const row = search?.closest('[data-test-id="button-container"]') ||
      header?.querySelector('[data-test-id="button-container"]');
    const input = search?.querySelector('input[data-test-id="search-box-input"], input[role="combobox"], input');
    const nativeTrigger = row?.querySelector('button[aria-label="検索アイコン"], button[aria-label="Search" i]');
    const profileControl = row?.querySelector('[data-test-id="header-profile"]');
    const accountControl = row?.querySelector('[data-test-id="header-accounts-options-button"]');
    const ready = (input || nativeTrigger) && row;

    const layers = [];
    let headerDepth = -1;
    if (ready) {
      const main = document.querySelector(".appContent, main, [role=main]");
      for (let node = row; node && node !== document.body; node = node.parentElement) {
        if (node.contains(main) || node.matches('main, [role="main"]')) break;
        layers.push(node);
        const position = getComputedStyle(node).position;
        if (node.matches('header, [role="banner"], [data-test-id="header"], #HeaderContent') ||
            position === "fixed" || position === "sticky") {
          headerDepth = layers.length - 1;
        }
      }
    }
    // The opaque background can be on the row, an inner wrapper, or the outer shell.
    mark("header-wall", ...(ready ? layers.slice(0, Math.max(1, headerDepth + 1)) : []));
    mark("header-profile", profileControl);
    mark("header-account", accountControl);
    mark("native-search-trigger", ready ? nativeTrigger : null);
    mark("search-tooltip", ...[...document.querySelectorAll('[role="tooltip"]')]
      .filter(tooltip => /^(検索する|Search)$/i.test(label(tooltip))));
    mark("search", ready && input && !nativeTrigger && !nativeSearchOpen ? search : null);
    if (!ready || !input || nativeTrigger || nativeSearchOpen) {
      searchTrigger?.remove();
      searchTrigger = undefined;
      if (!ready) searchOpen = false;
    } else {
      if (!searchTrigger) {
        searchTrigger = iconControl("検索", "search");
        searchTrigger.removeAttribute("title");
        searchTrigger.className = "pf-search-trigger";
        document.body.append(searchTrigger);
      }
      searchTrigger.setAttribute("aria-expanded", String(searchOpen));
      searchTrigger.onclick = () => {
        if (searchOpen) input.blur();
        searchOpen = !searchOpen;
        refreshHeader();
        if (searchOpen) input.focus();
      };
    }
    document.documentElement.toggleAttribute("data-pf-search-open", searchOpen);
  }

  function keepHomeTabScroll(path) {
    const list = isHomePath(path) ? document.querySelector('#homefeed[role="tab"]')?.closest('[role="tablist"]') : null;
    if (!isHomePath(path)) homeTabsOffset = 0;
    if (list === homeTablist) return;
    homeTablist = list;
    if (!list) return;
    list.scrollLeft = homeTabsOffset;
    list.addEventListener("scroll", () => {
      if (homeTablist === list && list.isConnected) homeTabsOffset = list.scrollLeft;
    }, { passive: true });
  }

  function makeBoardGroups(source) {
    const view = document.createElement("div");
    view.className = "pf-board-groups";
    const filters = document.createElement("div");
    filters.className = "pf-board-filters";
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "ボードテーマ");
    const selected = selectedBoardThemes;
    const groups = new Map();
    const cards = new Map();

    function applyFilter() {
      for (const button of filters.children) {
        const theme = button.dataset.theme;
        button.setAttribute("aria-pressed", String(theme ? selected.has(theme) : !selected.size));
      }
      for (const [theme, group] of groups) {
        group.section.hidden = !group.grid.childElementCount || (selected.size > 0 && !selected.has(theme));
      }
    }

    function addFilter(theme) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.theme = theme;
      button.textContent = theme || "すべて";
      button.onclick = () => {
        if (!theme) selected.clear();
        else if (!selected.delete(theme)) selected.add(theme);
        saveBoardThemes();
        applyFilter();
      };
      filters.append(button);
      return button;
    }

    function addGroup(theme) {
      const section = document.createElement("section");
      const heading = document.createElement("h2");
      heading.textContent = theme;
      const grid = document.createElement("div");
      grid.className = "pf-board-group-grid";
      section.append(heading, grid);
      const button = addFilter(theme);
      const after = [...groups].sort(([a], [b]) => a.localeCompare(b, "ja"))
        .find(([name]) => name.localeCompare(theme, "ja") > 0)?.[1];
      view.insertBefore(section, after?.section ?? null);
      if (after) filters.insertBefore(button, after.button);
      const group = { section, grid, button };
      groups.set(theme, group);
      return group;
    }

    function addCard(href) {
      const wrapper = document.createElement("article");
      wrapper.className = "pf-board-group-card";
      const link = document.createElement("a");
      link.href = href;
      const title = document.createElement("span");
      title.className = "pf-board-group-title";
      link.append(title);
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "pf-board-group-edit";
      link.addEventListener("click", event => {
        const native = cards.get(href)?.native;
        if (!native?.isConnected || event.button !== 0 || event.metaKey || event.ctrlKey ||
            event.shiftKey || event.altKey) return;
        event.preventDefault();
        native.click();
      });
      edit.onclick = () => cards.get(href)?.nativeEdit?.click();
      wrapper.append(link, edit);
      const card = { wrapper, link, title, edit };
      cards.set(href, card);
      return card;
    }

    function update() {
      const seen = new Set();
      for (const nativeCard of source.querySelectorAll('[data-test-id="profile-board-card"] [data-test-id^="boardCard-"]')) {
        const native = nativeCard.closest("a[href]");
        const name = nativeCard.querySelector('[data-test-id="board-card-title"] h2')?.textContent.trim();
        const cover = nativeCard.firstElementChild;
        if (!native || !name || !cover) continue;
        const parts = name.split(/[｜|]/).map(part => part.trim());
        const theme = parts.length >= 3 && parts[0] && parts[1]
          ? parts.slice(0, 2).join("｜")
          : "その他";
        const group = groups.get(theme) || addGroup(theme);
        const href = native.getAttribute("href");
        seen.add(href);
        const card = cards.get(href) || addCard(href);
        card.native = native;
        card.nativeEdit = nativeCard.querySelector('button[aria-label="編集"]');
        card.edit.hidden = !card.nativeEdit;
        if (card.nativeEdit && !card.edit.firstChild) {
          const icon = card.nativeEdit.querySelector("svg");
          if (icon) card.edit.append(icon.cloneNode(true));
          else card.edit.textContent = "編集";
        }
        if (card.title.textContent !== name) {
          card.title.textContent = name;
          card.edit.setAttribute("aria-label", name + "を編集");
        }
        const images = [...cover.querySelectorAll("img")].map(image => image.getAttribute("src") + image.getAttribute("srcset"));
        const signature = JSON.stringify(images);
        if (card.signature !== signature) {
          card.cover?.remove();
          card.cover = cover.cloneNode(true);
          card.cover.classList.add("pf-board-group-cover");
          card.cover.setAttribute("aria-hidden", "true");
          for (const element of card.cover.querySelectorAll("[id]")) element.removeAttribute("id");
          card.link.prepend(card.cover);
          card.signature = signature;
        }
        if (card.wrapper.parentElement !== group.grid) group.grid.append(card.wrapper);
      }
      for (const [href, card] of cards) {
        if (seen.has(href)) continue;
        card.wrapper.remove();
        cards.delete(href);
      }
      for (const [theme, group] of groups) {
        if (group.grid.childElementCount) continue;
        group.section.remove();
        group.button.remove();
        groups.delete(theme);
      }
      applyFilter();
    }

    addFilter("");
    view.append(filters);
    source.before(view);
    const observer = new MutationObserver(update);
    observer.observe(source, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ["src", "srcset"] });
    update();
    return { source, remove() { observer.disconnect(); view.remove(); } };
  }

  function refreshBoardGroups(path) {
    const source = path === boards && document.querySelector(
      '[data-test-id="masonry-container"]:has([data-test-id="profile-board-card"])'
    );
    if (path === boards && boardGroups?.source.isConnected) return;
    boardGroups?.remove();
    boardGroups = source ? makeBoardGroups(source) : undefined;
    mark("board-source", source);
  }

  function refresh() {
    scheduled = false;
    const path = normalizePath(location.pathname);
    if (path !== previousPath) {
      searchOpen = false;
      nativeSearchOpen = false;
    }
    previousPath = path;
    refreshHeader();
    keepHomeTabScroll(path);
    const ownPins = isPinsPath(path);
    const saved = path === boards || ownPins;
    document.documentElement.toggleAttribute("data-pf-board-list", path === boards);
    refreshBoardGroups(path);
    const boardParts = path.startsWith(boards) ? path.slice(boards.length, -1).split("/") : [];
    const boardDetail = !ownPins && boardParts.length >= 1 && boardParts.length <= 2 &&
      boardParts.every(part => part && !part.startsWith("_"));
    const savedHeader = saved ? document.querySelector('[data-test-id="self-profile-header"]') : null;
    mark("saved-header", savedHeader?.closest('.sticky_K, [style*="position: sticky"]') ||
      savedHeader?.parentElement);
    const savedContent = savedHeader || (ownPins ? document.querySelector(".appContent .mainContainer") : null);
    mark("saved-header-spacer", savedContent?.closest('.appContent [style*="padding-top"]'));
    const main = boardDetail ? document.querySelector(".appContent .mainContainer") : null;
    mark("board-header-spacer", main?.closest('.appContent [style*="padding-top"]'));
    const preview = path === profile + "/_profile/";
    const active = saved || boardDetail || preview || isHomePath(path);
    const nav = active ? sidebar() : null;
    const controls = active
      ? [...document.querySelectorAll(controlSelector)].filter(element =>
        !element.closest(".pf-actions, .pf-create, .pf-search-trigger"))
      : [];
    const share = controls.find(element => /^(プロフィールをシェアする|シェアする)$/.test(label(element)));
    mark("share", share);
    const shareRow = share?.parentElement;
    mark("share-row", shareRow && getComputedStyle(shareRow).display.includes("flex")
      ? shareRow : null);

    // Hide the preview switch only when Pinterest already shows Saved.
    const savedTab = controls.find(element => label(element) === "保存済み");
    const createdTab = controls.find(element => label(element) === "作成コンテンツ");
    const group = savedTab?.closest('[role="tablist"]');
    const previewIsSaved = savedTab?.getAttribute("aria-selected") === "true" ||
      savedTab?.getAttribute("aria-current") === "page" || preview;
    mark("preview-tabs", previewIsSaved && group?.contains(createdTab) ? group : null);

    const homeLogo = nav && [...nav.querySelectorAll(controlSelector)].find(element =>
      /pinterest/i.test([label(element), element.getAttribute("title"),
        element.getAttribute("data-test-id"), element.querySelector("svg")?.getAttribute("aria-label")].join(" "))
    );
    reclaimRail(nav);

    if (!active) {
      if (actions) actionsSize.unobserve(actions.bar);
      actions?.bar.remove();
      actions?.create.remove();
      actions = undefined;
      mark("native-create", null);
      return;
    }

    actions ||= makeActions();
    renderIcon(actions.home.firstElementChild, "home", homeLogo?.querySelector("svg"));
    const activeLink = isHomePath(path) ? actions.home : ownPins ? actions.pin : actions.board;
    if (activeLink.getAttribute("aria-current") !== "page") {
      for (const link of [actions.home, actions.pin, actions.board]) link.removeAttribute("aria-current");
      activeLink.setAttribute("aria-current", "page");
    }

    const createLabel = boardDetail
      ? /^(ピンを作成またはサブボードを追加する|ピンを作成する)$/
      : /^(作成する|ピンまたはボードを作成する)$/;
    const nativeCreate = (saved || boardDetail) && controls.find(element =>
      createLabel.test(label(element)) &&
      (element.hasAttribute("data-pf-native-create") ||
        element.closest("[data-pf-saved-header]") || visible(element)));
    mark("native-create", nativeCreate);
    actions.create.hidden = !nativeCreate;
    actions.create.onclick = () => nativeCreate?.click();

  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(refresh);
  }

  // Pinterest can replace its search button with the input during activation.
  function noteNativeSearch(event) {
    if (event.button === 0 && event.target.closest?.("[data-pf-native-search-trigger]")) {
      nativeSearchOpen = true;
    }
  }
  document.addEventListener("pointerdown", noteNativeSearch, true);
  document.addEventListener("click", noteNativeSearch, true);

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || (!searchOpen && !nativeSearchOpen)) return;
    nativeSearchOpen = false;
    searchOpen = false;
    refreshHeader();
    searchTrigger?.focus();
  });
  new MutationObserver(schedule).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-selected", "aria-current"]
  });
  window.addEventListener("popstate", schedule);
  window.addEventListener("resize", schedule);
  refresh();
})();
