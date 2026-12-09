const { createHash, randomUUID } = require('node:crypto');
const { cleanAccountName } = require('./catalog');

const PATH = 'abzBox';
const berlinCalendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  calendar: 'gregory',
  numberingSystem: 'latn',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});
const nameOrder = new Intl.Collator('de');
const sendReward = { xp: 50, kohle: 10 };
const giftReward = { xp: 10, kohle: 10 };

function dayKey(time) {
  const parts = Object.fromEntries(berlinCalendar.formatToParts(time).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function presenceKey(name) {
  return createHash('sha256').update(name, 'utf16le').digest('base64url');
}

function activeRecipients(node, sender, eligible) {
  return Object.keys(node.active || {}).filter((key) => key !== sender && node.active[key] === true && eligible.has(key));
}

function createAbzBox(store, { now = Date.now, creditActivity }) {
  async function eligibleAccounts() {
    const [accounts, leaderboard] = await Promise.all([store.listAccounts(), store.listLeaderboard?.(true) || []]);
    const archived = new Set(leaderboard.filter((row) => row?.isArchived).map((row) => cleanAccountName(row.name)));
    const eligible = new Map();
    // Resolve the existing hashed presence against accounts, not leaderboard participation.
    for (const account of accounts) {
      const name = cleanAccountName(account?.name);
      if (name && !archived.has(name)) eligible.set(presenceKey(name), name);
    }
    return eligible;
  }

  async function record(name, token, includeRecipients = false) {
    name = cleanAccountName(name);
    if (!name) throw Object.assign(new Error('NAME'), { status: 400, code: 'NAME' });
    const key = presenceKey(name);
    const eligible = includeRecipients ? await eligibleAccounts() : null;
    const node = await store.gameTransaction(PATH, (previous) => {
      const date = dayKey(now());
      // Only unsettled credits carry over. A retry or a slow worker cannot roll back the day.
      const current = previous?.date >= date ? previous : { date, pending: previous?.pending || {} };
      const recipients = token && !current.sends?.[key] ? activeRecipients(current, key, eligible) : [];
      if (!recipients.length && current.active?.[key]) return undefined;
      const active = { ...current.active, [key]: true };
      if (!recipients.length) return { ...current, active };

      // Presence, the send marker, gift counts, and all credit obligations commit together.
      const gifts = { ...current.gifts };
      const pending = { ...current.pending };
      const enqueue = (user, id, reward) => {
        pending[user] = { ...pending[user], [id]: reward };
      };
      enqueue(key, `abz:send:${current.date}`, sendReward);
      for (const recipient of recipients) {
        gifts[recipient] = (gifts[recipient] || 0) + 1;
        enqueue(recipient, `abz:receive:${current.date}:${key}`, giftReward);
      }
      return {
        ...current,
        active,
        sends: { ...current.sends, [key]: { token, count: recipients.length } },
        gifts,
        pending
      };
    });
    const activeNames = eligible ? activeRecipients(node, key, eligible).map((recipient) => eligible.get(recipient))
      .sort((a, b) => nameOrder.compare(a, b) || (a > b) - (a < b)) : [];
    return { name, key, node, activeNames };
  }

  async function deliver(name, key, queue) {
    let account = null;
    const delivered = new Set();
    const undelivered = new Set();
    for (const [id, reward] of Object.entries(queue)) {
      try {
        account = await creditActivity(name, { id, ...reward });
        delivered.add(id);
      } catch {
        // A later status request retries this same ID, even after the Berlin day changes.
        undelivered.add(id);
      }
    }
    if (delivered.size) {
      try {
        await store.gameTransaction(PATH, (current) => {
          const grants = { ...current?.pending?.[key] };
          if (!Object.keys(grants).some((id) => delivered.has(id))) return undefined;
          for (const id of delivered) delete grants[id];
          const pending = { ...current.pending };
          if (Object.keys(grants).length) pending[key] = grants;
          else delete pending[key];
          return { ...current, pending };
        });
      } catch {
        // The account is already credited; repeating the acknowledgement is safe.
      }
    }
    return { account, undelivered };
  }

  async function result(name, token) {
    const { name: accountName, key, node, activeNames } = await record(name, token, true);
    const { account, undelivered } = await deliver(accountName, key, node.pending?.[key] || {});
    const send = node.sends?.[key];
    return {
      date: node.date,
      sentToday: !!send,
      gifts: node.gifts?.[key] || 0,
      count: send?.count || 0,
      activeNames,
      pending: undelivered.size,
      rewardPending: undelivered.has(`abz:send:${node.date}`),
      account,
      ...(token ? { sent: send?.token === token, ...(!send && !activeNames.length && { noRecipients: true }) } : {})
    };
  }

  return {
    async activity(name) {
      await record(name);
    },
    status: (name) => result(name),
    send: (name) => result(name, randomUUID())
  };
}

module.exports = { createAbzBox };
