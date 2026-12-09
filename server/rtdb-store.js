/**
 * Speichert Konten in der bestehenden Realtime Database unter accounts/{Name}.
 * Der Name ist der Kontoschlüssel. Es gibt kein E-Mail-Konto.
 */
const { accountKey } = require('./catalog');

function rtdbStore(databaseUrl) {
  const root = databaseUrl.replace(/\/$/, '');

  async function request(name, method, body, etag) {
    const headers = { 'content-type': 'application/json' };
    if (etag) headers['if-match'] = etag;
    const response = await fetch(root + '/accounts/' + accountKey(name) + '.json', {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (response.status === 412) return { conflict: true };
    if (!response.ok) {
      const detail = await response.text();
      throw Object.assign(new Error('RTDB'), { status: 502, code: 'RTDB', detail: detail.slice(0, 180) });
    }
    return {
      etag: response.headers.get('etag'),
      value: method === 'DELETE' ? null : await response.json()
    };
  }

  return {
    async get(name) {
      const result = await request(name, 'GET');
      return result.value;
    },
    async put(name, account) {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const current = await request(name, 'GET');
        const written = await request(name, 'PUT', account, current.etag);
        if (!written.conflict) return;
      }
      throw Object.assign(new Error('CONFLICT'), { status: 409, code: 'STORE_CONFLICT' });
    },
    async remove(name) {
      await request(name, 'DELETE');
    },
    /** Kiosk-Einstellungen aus der Verwaltung: kioskCatalog/{Cosmetic-ID}. */
    async getConfig() {
      const response = await fetch(root + '/kioskCatalog.json');
      if (!response.ok) throw Object.assign(new Error('RTDB'), { status: 502, code: 'RTDB' });
      return (await response.json()) || {};
    },
    async putConfigItem(id, value) {
      const response = await fetch(root + '/kioskCatalog/' + encodeURIComponent(id) + '.json', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(value)
      });
      if (!response.ok) throw Object.assign(new Error('RTDB'), { status: 502, code: 'RTDB' });
    }
  };
}

module.exports = { rtdbStore };
