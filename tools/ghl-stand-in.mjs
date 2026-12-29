// A stand-in for GoHighLevel, for tests and the practice copy: the few corners of its API (version v4) that
// supabase/functions/nyala-submit/crm.ts uses, with the refusals its documentation describes. Nothing reaches GoHighLevel.
export const TOKEN = 'pit-stand-in', LOCATION = 'loc-nyala';
export function standInGhl() {
  const stages = names => names.map((name, i) => ({ id: `stage-${name.toLowerCase()}-${names.length}`, name, position: i }));
  const ghl = {
    calls: [], contacts: [], cards: [], notes: [], folders: [], fields: [], several: true, // several: GHL's "Allow Multiple Opportunities per Contact"
    fail: null, // (method, path, body) => a status to answer with, or 'down'
    pipelines: [{ id: 'board-bookings', name: 'Bookings', locationId: LOCATION, stages: stages(['New', 'Payments', 'Held', 'Replied', 'Won', 'Lost']) },
      { id: 'board-messages', name: 'Messages', locationId: LOCATION, stages: stages(['New', 'Held', 'Replied', 'Won', 'Lost']) }],
    boxesOf: card => Object.fromEntries(ghl.fields.filter(f => f.id in card.boxes).map(f => [f.name, card.boxes[f.id]])), // as the assistant sees them
    stageOf: card => ghl.pipelines.flatMap(p => p.stages).find(s => s.id === card.pipelineStageId)?.name,
  };
  const KNOWN = { '/contacts/upsert': ['email', 'name', 'source'], '/contacts/': ['email', 'name', 'source'], '/opportunities/': ['pipelineId', 'pipelineStageId', 'name', 'status', 'contactId', 'source', 'customFields'], '/custom-fields/': ['objectKey', 'documentType', 'name', 'fieldKey', 'dataType', 'parentId'], '/notes/': ['title', 'body', 'relations'] };
  const no = (status, code, more = {}) => [status, { statusCode: status, code, message: 'refused', ...more }];
  // a card keeps the boxes it is sent by key; one that no field has is ignored, not refused
  const fill = (card, { customFields = [], ...rest }) => {
    for (const { key, fieldValue } of customFields) { const f = ghl.fields.find(f => f.fieldKey === `opportunity.${key}`); if (f) card.boxes[f.id] = fieldValue; }
    return Object.assign(card, rest);
  };
  function answer(method, path, headers, body, query) {
    if (headers.Authorization !== `Bearer ${TOKEN}`) return no(401, 'UNAUTHORIZED');
    if (headers.Version !== 'v4') return no(400, 'VALIDATION_ERROR');
    const known = KNOWN[path] ?? KNOWN[path.replace(/[^/]+$/, '')];
    if (body && (!known || Object.keys(body).some(k => !known.includes(k)))) return no(422, 'INVALID_FIELD_VALUE'); // a Location ID among them
    if (method === 'GET' && path === '/opportunities/pipelines') return [200, { pipelines: ghl.pipelines }];
    if (method === 'POST' && path === '/contacts/upsert') {
      let contact = ghl.contacts.find(c => c.email === body.email.toLowerCase());
      const made = !contact;
      if (made) ghl.contacts.push(contact = { id: `contact-${ghl.contacts.length + 1}`, locationId: LOCATION });
      Object.assign(contact, body, { email: body.email.toLowerCase() });
      return [201, { new: made, contact }];
    }
    if (method === 'PATCH' && path.startsWith('/contacts/')) {
      const contact = ghl.contacts.find(c => path.endsWith(`/${c.id}`));
      return contact ? [200, { contact: Object.assign(contact, body) }] : no(404, 'RESOURCE_NOT_FOUND');
    }
    if (path === '/custom-fields/') {
      if ((body?.objectKey ?? query.get('objectKey')) !== 'opportunity') return no(400, 'INVALID_FIELD_VALUE');
      if (method === 'GET') return [200, { customFields: ghl.fields, total: ghl.fields.length }];
      const folder = body.documentType === 'FOLDER', same = folder && ghl.folders.find(f => f.name === body.name);
      if (same) return [201, same];
      if (!folder && (!body.name || body.dataType !== 'TEXT' || !/^opportunity\.[a-z0-9_]+$/.test(body.fieldKey) || !ghl.folders.some(f => f.id === body.parentId))) return no(422, 'VALIDATION_ERROR');
      if (!folder && ghl.fields.some(f => f.fieldKey === body.fieldKey)) return no(409, 'RESOURCE_ALREADY_EXISTS');
      const list = folder ? ghl.folders : ghl.fields, made = { ...body, id: `${folder ? 'folder' : 'field'}-${list.length + 1}`, locationId: LOCATION };
      list.push(made);
      return [201, made];
    }
    if (path.startsWith('/opportunities/')) {
      const board = ghl.pipelines.find(p => p.id === body.pipelineId);
      if (!board?.stages.some(s => s.id === body.pipelineStageId)) return no(404, 'PIPELINE_NOT_FOUND');
      if (body.name?.length > 255 || !['open', 'won', 'lost', 'abandoned'].includes(body.status)) return no(422, 'INVALID_FIELD_VALUE');
      if (body.customFields?.some(f => !f.key || typeof f.fieldValue !== 'string')) return no(422, 'INVALID_FIELD_VALUE');
      if (method === 'PUT') { const card = ghl.cards.find(c => path.endsWith(`/${c.id}`)); return card ? [200, { opportunity: fill(card, body) }] : no(404, 'OPPORTUNITY_NOT_FOUND'); }
      const has = ghl.cards.find(c => c.contactId === body.contactId && c.pipelineId === body.pipelineId);
      if (has && !ghl.several) return no(400, 'OPPORTUNITY_NO_DUPLICATE', { meta: { existingId: has.id } });
      const card = fill({ id: `card-${ghl.cards.length + 1}`, boxes: {} }, body);
      ghl.cards.push(card);
      return [201, { opportunity: card }];
    }
    if (method === 'POST' && path === '/notes/') {
      if (!body.body || body.body.length > 65000 || body.title?.length > 255 || !body.relations?.length || body.relations.some(r => !r.recordId)) return no(422, 'INVALID_FIELD_VALUE');
      const saved = { id: `note-${ghl.notes.length + 1}`, ...body };
      ghl.notes.push(saved);
      return [201, saved];
    }
    return no(404, 'ENDPOINT_NOT_FOUND');
  }
  ghl.fetch = async (url, init = {}) => {
    const { pathname: path, searchParams } = new URL(url), method = init.method ?? 'GET', body = init.body ? JSON.parse(init.body) : null;
    ghl.calls.push({ method, path, body });
    const failing = ghl.fail?.(method, path, body);
    if (failing === 'down') throw new TypeError('no connection');
    const [status, said] = failing ? no(failing, 'REFUSED') : answer(method, path, init.headers ?? {}, body, searchParams);
    return new Response(JSON.stringify(said), { status });
  };
  return ghl;
}
