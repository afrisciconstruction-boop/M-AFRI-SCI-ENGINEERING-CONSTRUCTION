(function () {
  'use strict';

  const elements = {
    brandName: document.getElementById('brandName'),
    brandCaption: document.getElementById('brandCaption'),
    workspaceList: document.getElementById('workspaceList'),
    pageNavigation: null,
    workspaceNavigation: document.getElementById('workspaceNavigation'),
    breadcrumb: document.getElementById('breadcrumb'),
    toolbarCaption: document.getElementById('toolbarCaption'),
    heading: document.getElementById('workspaceHeading'),
    description: document.getElementById('workspaceDescription'),
    state: document.getElementById('workspaceState'),
    panelHost: document.getElementById('panelHost'),
    menuToggle: document.getElementById('menuToggle')
  };

  function showError(message) {
    const notice = document.createElement('p');
    notice.className = 'error';
    notice.setAttribute('role', 'alert');
    notice.textContent = message;
    elements.panelHost.replaceChildren(notice);
    elements.breadcrumb.textContent = 'Workspace unavailable';
    elements.heading.textContent = 'Unable to load workspace';
    elements.description.textContent = 'Check that the app configuration file is present and valid.';
    elements.state.textContent = 'CONFIGURATION ERROR';
  }

  function validateConfig(config) {
    return Boolean(
      config && config.configVersion === 1 && config.app &&
      typeof config.app.name === 'string' && Array.isArray(config.workspaces) &&
      config.workspaces.length > 0 && config.workspaces.every((workspace) =>
        typeof workspace.id === 'string' && typeof workspace.label === 'string' &&
        typeof workspace.entry === 'string' && Array.isArray(workspace.features)
      )
    );
  }

  function setWorkspace(config, workspace, button) {
    elements.workspaceList.querySelectorAll('button').forEach((item) => {
      item.removeAttribute('aria-current');
    });
    button.setAttribute('aria-current', 'page');
    renderPages(config, workspace);
    const firstPage = workspace.features.find((page) => page.entry === workspace.entry) || workspace.features[0];
    if (firstPage) {
      const firstButton = Array.from(elements.pageNavigation.querySelectorAll('.page-button'))
        .find((item) => item.dataset.pageId === firstPage.id);
      setPage(config, workspace, firstPage, firstButton);
    }
    elements.workspaceNavigation.classList.remove('is-open');
    elements.menuToggle.setAttribute('aria-expanded', 'false');
  }

  function setPage(config, workspace, page, button) {
    elements.pageNavigation.querySelectorAll('.page-button').forEach((item) => item.removeAttribute('aria-current'));
    if (button) button.setAttribute('aria-current', 'page');
    elements.breadcrumb.textContent = page.label;
    elements.heading.textContent = page.label;
    elements.description.textContent = page.description || workspace.description || config.app.description;
    elements.state.textContent = String(page.status || workspace.status || 'Workspace').toUpperCase();
    elements.toolbarCaption.textContent = workspace.label;
    const frame = document.createElement('iframe');
    frame.className = 'workspace-frame';
    frame.title = page.label;
    frame.loading = 'eager';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = page.entry;
    elements.panelHost.replaceChildren(frame);
  }

  function renderPages(config, workspace) {
    elements.pageNavigation.replaceChildren();
    let previousGroup = '';
    workspace.features.forEach((page) => {
      const group = page.group || 'Pages';
      if (group !== previousGroup) {
        const label = document.createElement('div');
        label.className = 'page-navigation-label';
        label.textContent = group;
        elements.pageNavigation.append(label);
        previousGroup = group;
      }
      const button = document.createElement('button');
      button.className = 'page-button';
      button.type = 'button';
      button.dataset.pageId = page.id;
      button.textContent = page.label;
      button.addEventListener('click', () => {
        setPage(config, workspace, page, button);
        elements.workspaceNavigation.classList.remove('is-open');
        elements.menuToggle.setAttribute('aria-expanded', 'false');
      });
      elements.pageNavigation.append(button);
    });
  }

  function render(config) {
    document.title = config.app.shortName + ' | Business Workspace';
    elements.brandName.firstChild.textContent = config.app.name.toUpperCase();
    elements.brandCaption.textContent = config.app.tagline.toUpperCase();
    document.querySelector('meta[name="theme-color"]').content = config.app.themeColor;

    const buttons = new Map();
    elements.pageNavigation = document.createElement('div');
    elements.pageNavigation.className = 'page-navigation';
    elements.pageNavigation.setAttribute('aria-label', 'App pages');
    elements.workspaceList.after(elements.pageNavigation);
    config.workspaces.forEach((workspace) => {
      const button = document.createElement('button');
      button.className = 'workspace-button';
      button.type = 'button';
      button.setAttribute('aria-label', workspace.label);
      const icon = document.createElement('span');
      icon.className = 'workspace-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = workspace.icon || workspace.label.slice(0, 1);
      const copy = document.createElement('span');
      copy.className = 'workspace-copy';
      const title = document.createElement('span');
      title.className = 'workspace-title';
      title.textContent = workspace.label;
      const subtitle = document.createElement('span');
      subtitle.className = 'workspace-subtitle';
      subtitle.textContent = workspace.features.length + ' included areas';
      copy.append(title, subtitle);
      button.append(icon, copy);
      button.addEventListener('click', () => setWorkspace(config, workspace, button));
      elements.workspaceList.append(button);
      buttons.set(workspace.id, button);
    });

    const preferredWorkspace = config.workspaces.find((item) => item.id === config.app.defaultWorkspace) || config.workspaces[0];
    setWorkspace(config, preferredWorkspace, buttons.get(preferredWorkspace.id));
  }

  elements.menuToggle.addEventListener('click', () => {
    const isOpen = elements.workspaceNavigation.classList.toggle('is-open');
    elements.menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  fetch('configall/app.config.json', { cache: 'no-cache' })
    .then((response) => {
      if (!response.ok) throw new Error('Could not load configall/app.config.json (' + response.status + ').');
      return response.json();
    })
    .then((config) => {
      if (!validateConfig(config)) throw new Error('The app configuration is missing required workspace settings.');
      render(config);
    })
    .catch((error) => showError(error.message || 'Unable to load app configuration.'));
}());
