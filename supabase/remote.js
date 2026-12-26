(() => {
  const config = window.SITELEDGER_SUPABASE || {};
  if (!config.url && !config.anonKey) {
    window.SiteLedgerRemote = null;
    return;
  }
  if (!config.url || !config.anonKey || !window.supabase?.createClient) {
    window.SiteLedgerRemote = { error: 'Supabase settings or the Supabase client library are missing.' };
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey);
  const fail = (error) => { if (error) throw error; };
  const fromCompany = row => row ? ({
    name: row.name || '', type: row.business_type || '', reg: row.registration_number || '',
    vat: row.vat_number || '', contact: row.contact_name || '', email: row.email || '',
    phone: row.phone || '', website: row.website || '', address: row.address || '', notes: row.notes || ''
  }) : ({ name: '', type: '', reg: '', vat: '', contact: '', email: '', phone: '', website: '', address: '', notes: '' });
  const toCompany = (c, userId) => ({
    user_id: userId, name: c.name || 'Company', business_type: c.type || null,
    registration_number: c.reg || null, vat_number: c.vat || null, contact_name: c.contact || null,
    email: c.email || null, phone: c.phone || null, website: c.website || null,
    address: c.address || null, notes: c.notes || null
  });
  const ownerRows = (rows, userId) => rows.map(({ id, ...row }) => ({ ...row, id: String(id), user_id: userId }));

  async function load(userId) {
    const results = await Promise.all([
      client.from('companies').select('*').eq('user_id', userId).maybeSingle(),
      client.from('clients').select('*').eq('user_id', userId).order('created_at'),
      client.from('projects').select('*').eq('user_id', userId).order('created_at'),
      client.from('documents').select('*').eq('user_id', userId).order('created_at')
    ]);
    results.forEach(result => fail(result.error));
    const [company, clients, projects, documents] = results.map(result => result.data);
    return {
      company: fromCompany(company), companyId: company?.id || null,
      clients: clients.map(c => ({ id: c.id, name: c.name, company: c.company, email: c.email || '', phone: c.phone || '', type: c.type, notes: c.notes || '' })),
      projects: projects.map(p => ({ id: p.id, name: p.name, code: p.code || '', clientId: p.client_id || '', site: p.site || '', status: p.status, start: p.start_date || '', end: p.end_date || '', value: Number(p.value || 0), lead: p.lead || '', notes: p.notes || '' })),
      docs: documents.map(d => ({ id: d.id, name: d.name, category: d.category, ref: d.reference_number || '', expiry: d.expiry_date || '', notes: d.notes || '' }))
    };
  }

  async function save(data, userId) {
    const companyResult = await client.from('companies').upsert(toCompany(data.company, userId), { onConflict: 'user_id' });
    fail(companyResult.error);
    if (data.clients.length) {
      const result = await client.from('clients').upsert(ownerRows(data.clients.map(c => ({
      id: c.id, name: c.name, company: c.company, email: c.email || null, phone: c.phone || null,
      type: c.type || 'Other', notes: c.notes || null
      })), userId));
      fail(result.error);
    }
    if (data.projects.length) {
      const result = await client.from('projects').upsert(ownerRows(data.projects.map(p => ({
      id: p.id, name: p.name, code: p.code || null, client_id: p.clientId || null, site: p.site || null,
      status: p.status || 'Planning', start_date: p.start || null, end_date: p.end || null,
      value: Number(p.value || 0), lead: p.lead || null, notes: p.notes || null
      })), userId));
      fail(result.error);
    }
    if (data.docs.length) {
      const result = await client.from('documents').upsert(ownerRows(data.docs.map(d => ({
      id: d.id, name: d.name, category: d.category || 'Other', reference_number: d.ref || null,
      expiry_date: d.expiry || null, notes: d.notes || null
      })), userId));
      fail(result.error);
    }
  }

  window.SiteLedgerRemote = {
    client,
    load,
    save,
    async remove(table, id, userId) {
      const { error } = await client.from(table).delete().eq('id', id).eq('user_id', userId);
      fail(error);
    }
  };
})();
