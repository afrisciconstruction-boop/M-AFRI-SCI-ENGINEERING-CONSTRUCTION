(function(){
  function qs(id){return document.getElementById(id);} 
  function valueOf(id, fallback = ''){
    const el = qs(id);
    return el ? el.value : fallback;
  }
  function checkedOf(id, fallback = false){
    const el = qs(id);
    return el ? Boolean(el.checked) : fallback;
  }
  function notify(message){
    if (typeof window === 'undefined' || typeof window.alert !== 'function') return;
    if (/jsdom/i.test(window.navigator?.userAgent || '')) return;
    try {
      window.alert(message);
    } catch (_error) {
      // jsdom does not implement alert; ignore in non-browser environments.
    }
  }
  function saveItContent(content){
    state.itcontent = Object.assign(state.itcontent || {}, content);
    localStorage.setItem('itcontent', JSON.stringify(state.itcontent));
    applyManagedAppearance(state.itcontent);
    renderPreview();
  }
  function renderPreview(){
    const c = state.itcontent || {};
    qs('website-preview-title').textContent = c.website_title || 'Untitled';
    qs('website-preview-theme').textContent = c.theme || '';
    qs('website-preview-industry').textContent = c.website_industry_focus || '';
    qs('website-preview-tagline').textContent = c.website_tagline || '';
    qs('website-preview-about').textContent = c.website_about || '';
    qs('website-preview-cta').textContent = c.website_cta || '';
    qs('website-preview-sections').innerHTML = '';
    (c.website_sections || []).forEach(s=>{ const li=document.createElement('li'); li.textContent = s.title || s; qs('website-preview-sections').appendChild(li); });
    qs('website-preview-services').innerHTML = '';
    (c.website_services||[]).forEach(s=>{ const li=document.createElement('li'); li.textContent = typeof s==='string'?s:(s.title||JSON.stringify(s)); qs('website-preview-services').appendChild(li); });
    renderMediaPreview(qs('website-preview-media'), c.website_media_url || c.media_url);
    setText('website-preview-state', c.website_enabled ? 'Published' : 'Draft');
  }
  function stripDeletedAssetReferences(assetUrl){
    if (!state.itcontent || !assetUrl) return;
    ['media_url', 'background_url', 'website_media_url'].forEach((key) => {
      if (state.itcontent[key] === assetUrl) state.itcontent[key] = '';
    });
    if (Array.isArray(state.itcontent.website_sections)) {
      state.itcontent.website_sections = state.itcontent.website_sections.map((section) =>
        section?.asset_url === assetUrl ? { ...section, asset_url: '' } : section
      );
    }
    localStorage.setItem('itcontent', JSON.stringify(state.itcontent));
  }
  function renderAssets(){
    const list = qs('it-asset-list'); list.innerHTML = '';
    (state.itAssets || []).forEach((asset, idx)=>{
      const li = document.createElement('li');
      li.innerHTML = `<strong>${escapeHtml(asset.name)}</strong> <span class="asset-meta">${escapeHtml(asset.target||'')}</span> <span class="form-actions"><button class="btn" type="button" data-action="open" data-idx="${idx}">Open</button><button class="btn" type="button" data-action="delete" data-idx="${idx}">Delete</button></span>`;
      li.querySelector('[data-action="open"]')?.addEventListener('click', ()=> window.open(asset.url, '_blank'));
      li.querySelector('[data-action="delete"]')?.addEventListener('click', async ()=>{
        const confirmed = typeof window.confirm === 'function'
          ? window.confirm(`Delete uploaded asset "${asset.name}"?`)
          : true;
        if (!confirmed) return;
        try{
          await deleteAssetFromServer(asset);
          state.itAssets.splice(idx, 1);
          localStorage.setItem('itAssets', JSON.stringify(state.itAssets));
          stripDeletedAssetReferences(asset.url);
          renderPreview();
          renderAssets();
        }catch(error){
          console.warn('deleteAssetFromServer', error);
          notify(`Delete failed for ${asset.name}`);
        }
      });
      list.appendChild(li);
    });
    setText('it-health-count', String((state.itHealth && state.itHealth.items?.length) || state.itAssets.length || 0));
  }
  function renderUsers(){ const ul = qs('it-user-quick-list'); ul.innerHTML=''; const users = state.users && state.users.length ? state.users : [{username:'alice',role:'admin'},{username:'bob',role:'it'}]; users.slice(0,10).forEach(u=>{ const li=document.createElement('li'); li.textContent = `${u.username} (${u.role})`; ul.appendChild(li); }); }
  function renderSessions(){ const ul=qs('it-session-list'); ul.innerHTML=''; (state.itSessions||[]).forEach(s=>{ const li=document.createElement('li'); li.textContent = `${s.username||'anon'} — ${s.page||'unknown'}`; ul.appendChild(li); }); }
  function renderHealth(){ const ul=qs('it-health-list'); ul.innerHTML=''; const items = (state.itHealth && state.itHealth.items) || [{file:'index.html',ok:true,mtime:Date.now()}]; items.forEach(it=>{ const li=document.createElement('li'); li.textContent = `${it.file} — ${it.ok ? 'OK' : 'MISSING'}`; ul.appendChild(li); }); setText('it-health-count', String(items.length)); }
  function renderActivity(){ const ul=qs('it-activity-list'); ul.innerHTML=''; (state.itActivity||[]).slice(0,20).forEach(a=>{ const li=document.createElement('li'); li.textContent = `${a.user||'system'}: ${a.action||'view'} ${a.page||''}`; ul.appendChild(li); }); }

  async function uploadFileToServer(file, target){
    const form = new FormData();
    form.append('file', file);
    form.append('target', target);
    try{
      const headers = await prepareHeaders(false);
      const res = await fetch(apiUrl('/it/upload'), { method: 'POST', headers, body: form });
      if (!res.ok) throw new Error(`Upload failed ${res.status}`);
      const body = await res.json();
      return body;
    }catch(err){ console.warn('uploadFileToServer', err); throw err; }
  }

  async function deleteAssetFromServer(asset){
    const assetName = String(asset?.name || '').trim();
    if (!assetName) throw new Error('Missing asset name');
    try{
      const headers = await prepareHeaders(false);
      const res = await fetch(apiUrl(`/it/assets/${encodeURIComponent(assetName)}`), { method: 'DELETE', headers });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Delete failed ${res.status}`);
      }
      return await res.json();
    }catch(err){ console.warn('deleteAssetFromServer', err); throw err; }
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    try{
      const saved = JSON.parse(localStorage.getItem('itcontent')||'null');
      if (saved) { state.itcontent = Object.assign(getDefaultITContent(), saved); applyManagedAppearance(state.itcontent); }
      const assets = JSON.parse(localStorage.getItem('itAssets')||'null'); if (Array.isArray(assets)) state.itAssets = assets;
      const sessions = JSON.parse(localStorage.getItem('itSessions')||'null'); if (Array.isArray(sessions)) state.itSessions = sessions;
      const activity = JSON.parse(localStorage.getItem('itActivity')||'null'); if (Array.isArray(activity)) state.itActivity = activity;
    }catch(e){console.warn('it-control load', e);} 
    renderPreview(); renderAssets(); renderUsers(); renderSessions(); renderHealth(); renderActivity();

    qs('theme-toggle')?.addEventListener('click', ()=>{
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('appTheme', next);
      updateThemeToggleLabel();
    });

    window.logout = function(){ localStorage.removeItem('session'); window.location.href='login.html'; };

    qs('it-content-form')?.addEventListener('submit', (ev)=>{
      ev.preventDefault();
      const content = {
        phone: valueOf('it-phone'),
        hero_text: valueOf('it-hero-text'),
        layout: valueOf('it-layout'),
        theme: valueOf('it-theme'),
        font_family: valueOf('it-font-family'),
        primary_color: valueOf('it-primary-color'),
        accent_color: valueOf('it-accent-color'),
        surface_color: valueOf('it-surface-color'),
        text_color: valueOf('it-text-color'),
        background_url: valueOf('it-background-url'),
        media_url: valueOf('it-media-url'),
        website_enabled: checkedOf('website-enabled'),
        website_title: valueOf('website-title'),
        website_tagline: valueOf('website-tagline'),
        website_about: valueOf('website-about'),
        website_cta: valueOf('website-cta'),
        website_media_url: valueOf('website-media-url'),
        website_sections: buildWebsiteSectionsFromInputs(),
        website_services: parseStructuredLines(valueOf('website-services-builder'),['title','subtitle','meta']),
        website_stats: parseStructuredLines(valueOf('website-stats-builder'),['value','label','meta']),
        website_testimonials: parseStructuredLines(valueOf('website-testimonials-builder'),['text','author','meta']),
        operations_notes: valueOf('it-operations-notes')
      };
      saveItContent(content);
      notify('Saved IT content locally');
    });

    qs('it-open-website')?.addEventListener('click', ()=> renderPreview());

    qs('it-upload-btn')?.addEventListener('click', async ()=>{
      const fileInput = qs('it-upload-file');
      const target = qs('it-upload-target')?.value || 'media_url';
      if (!fileInput || !fileInput.files || !fileInput.files.length) return notify('Pick a file first');
      const uploads = Array.from(fileInput.files).map(async (file)=>{
        try{
          const result = await uploadFileToServer(file, target);
          // server returns { path, url, filename }
          state.itAssets = state.itAssets || [];
          state.itAssets.push({ name: result.filename || file.name, url: result.url || result.path || '', target, uploadedAt: new Date().toISOString() });
          localStorage.setItem('itAssets', JSON.stringify(state.itAssets));
        }catch(e){ notify('Upload failed for ' + file.name); }
      });
      await Promise.all(uploads);
      renderAssets();
      fileInput.value = '';
    });

  });
})();
