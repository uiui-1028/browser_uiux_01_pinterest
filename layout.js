(() => {
  // Pinterest Gestalt 177.0.12, Apache-2.0. See LICENSE-GESTALT.
  const iconPaths = {
    home: "M7.54 23.15q-.2-2.05.26-3.93L9 14.04a7 7 0 0 1-.35-2.07c0-1.68.81-2.88 2.09-2.88.88 0 1.53.62 1.53 1.8q0 .57-.23 1.28l-.52 1.72q-.15.5-.15.92c0 1.2.91 1.87 2.08 1.87 2.09 0 3.57-2.16 3.57-4.96 0-3.12-2.04-5.12-5.05-5.12-3.36 0-5.49 2.19-5.49 5.24 0 1.22.38 2.36 1.11 3.14-.24.41-.5.48-.88.48-1.2 0-2.34-1.69-2.34-4 0-4 3.2-7.17 7.68-7.17 4.7 0 7.66 3.29 7.66 7.33s-2.88 7.15-5.98 7.15a3.8 3.8 0 0 1-3.06-1.48l-.62 2.5a11 11 0 0 1-1.62 3.67A11.98 11.98 0 0 0 24 12a11.99 11.99 0 1 0-24 0 12 12 0 0 0 7.54 11.15",
    board: "M5 1h5.75v22H5c-2.2 0-4-1.8-4-4V5c0-2.2 1.8-4 4-4m18 4v5.75h-9.75V1H19c2.2 0 4 1.8 4 4m-9.75 8.25H23V19c0 2.2-1.8 4-4 4h-5.75z",
    pin: "M18 14a6 6 0 0 0-2.75-5.04V2.37A2.5 2.5 0 0 0 17 0H7a2.5 2.5 0 0 0 1.75 2.37v6.6A6 6 0 0 0 6 14h5v7.56c0 .95.38 1.8 1 2.44.62-.63 1-1.5 1-2.44V14z",
    settings: "M12 16.25a4.25 4.25 0 1 1 0-8.5 4.25 4.25 0 0 1 0 8.5M12 0 1.5 6v12L12 24l10.5-6V6z",
  };
  const svgNamespace = "http://www.w3.org/2000/svg";
  const iconSources = new WeakMap();
  const profile = "/uiuiui_0424";
  const boards = profile + "/";
  const pins = profile + "/_pins/";
  const prefix = "pf-";
  const controlSelector = 'button, a[href], [role="button"], [role="tab"]';
  const visible = element => element.getClientRects().length > 0;
  const label = element => (element.getAttribute("aria-label") || element.textContent).trim();
  let actions;
  let previousPath;
  let searchOpen = false;
  let searchTrigger;
  let scheduled = false;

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
    if (icon === "create") graphic.textContent = "+";
    control.append(graphic);
    return control;
  }

  function makeActions() {
    const bar = document.createElement("nav");
    bar.className = "pf-actions";
    bar.setAttribute("aria-label", "Pinterest");
    const home = iconControl("ホーム", "home", "/");
    const board = iconControl("自分のボード", "board", boards);
    const pin = iconControl("自分のピン", "pin", pins);
    const settings = iconControl("設定", "settings");
    const create = iconControl("作成", "create");
    create.className = "pf-create";
    for (const tab of [home, board, pin, settings]) {
      const caption = document.createElement("span");
      caption.className = "pf-tab-label";
      caption.setAttribute("aria-hidden", "true");
      caption.textContent = tab.getAttribute("aria-label");
      tab.append(caption);
    }
    bar.append(home, board, pin, settings);
    document.body.append(bar, create);
    return { bar, home, board, pin, settings, create };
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
    const search = document.querySelector('[data-test-id="search-box-container"], #searchBoxContainer');
    const input = search?.querySelector('input[data-test-id="search-box-input"], input[role="combobox"], input');
    const nativeTrigger = search?.querySelector('button[aria-label="検索アイコン"], button[aria-label="Search" i]');
    const row = search?.closest('[data-test-id="button-container"]');
    const profileControl = row?.querySelector('[data-test-id="header-profile"]');
    const accountControl = row?.querySelector('[data-test-id="header-accounts-options-button"]');
    const ready = (input || nativeTrigger) && row && profileControl && accountControl;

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
    mark("header-profile", ready ? profileControl : null);
    mark("header-account", ready ? accountControl : null);
    mark("native-search-trigger", ready ? nativeTrigger : null);
    mark("search", ready && input ? search : null);
    if (!ready || !input || nativeTrigger) {
      searchTrigger?.remove();
      searchTrigger = undefined;
      if (!ready) searchOpen = false;
    } else {
      if (!searchTrigger) {
        searchTrigger = iconControl("検索", "search");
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

  function refreshHomeTabs(path) {
    const list = path === "/" ? document.querySelector('#homefeed[role="tab"]')?.closest('[role="tablist"]') : null;
    const area = list?.closest('[data-root-margin="more-ideas-tabs"]');
    const shell = area?.closest(".sticky_K") || area;
    mark("home-tablist", list);
    mark("home-tabs-shell", shell);
    mark("home-tabs-area", area);
    const wrappers = [];
    if (area) {
      for (let node = list.parentElement; node && node !== shell; node = node.parentElement) {
        wrappers.push(node);
      }
    }
    mark("home-tabs-wrapper", ...wrappers);
    mark("home-tabs-track", list?.closest('[style*="transition: left"]'));
    mark("home-tabs-fallback", shell ? null : list);
  }

  function refresh() {
    scheduled = false;
    const path = location.pathname.replace(/\/?$/, "/");
    if (path !== previousPath) searchOpen = false;
    previousPath = path;
    refreshHeader();
    refreshHomeTabs(path);
    const saved = path === boards || path === pins;
    const preview = path === profile + "/_profile/";
    const active = saved || preview || path === "/";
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

    const settings = nav && [...nav.querySelectorAll(controlSelector)].find(element =>
      /設定|settings/i.test([label(element), element.getAttribute("title"),
        element.closest('[data-test-id*="setting" i]')?.getAttribute("data-test-id"), element.querySelector("svg")?.getAttribute("aria-label")].join(" "))
    );
    const homeLogo = nav && [...nav.querySelectorAll(controlSelector)].find(element =>
      /pinterest/i.test([label(element), element.getAttribute("title"),
        element.getAttribute("data-test-id"), element.querySelector("svg")?.getAttribute("aria-label")].join(" "))
    );
    reclaimRail(settings ? nav : null);

    if (!active) {
      actions?.bar.remove();
      actions?.create.remove();
      actions = undefined;
      mark("native-create", null);
      return;
    }

    actions ||= makeActions();
    renderIcon(actions.home.firstElementChild, "home", homeLogo?.querySelector("svg"));
    renderIcon(actions.settings.firstElementChild, "settings", settings?.querySelector("svg"));
    const activeLink = path === "/" ? actions.home : path === pins ? actions.pin : actions.board;
    if (activeLink.getAttribute("aria-current") !== "page") {
      for (const link of [actions.home, actions.pin, actions.board]) link.removeAttribute("aria-current");
      activeLink.setAttribute("aria-current", "page");
    }
    actions.settings.hidden = !settings;
    actions.settings.onclick = () => settings?.click();

    const nativeCreate = saved && controls.find(element =>
      label(element) === "作成する" && (element.hasAttribute("data-pf-native-create") || visible(element)));
    mark("native-create", nativeCreate);
    actions.create.hidden = !nativeCreate;
    actions.create.onclick = () => nativeCreate?.click();

  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(refresh);
  }

  document.addEventListener("click", event => {
    if (event.target.closest?.("[data-pf-native-search-trigger]")) searchOpen = true;
  }, true);

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !searchOpen) return;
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
