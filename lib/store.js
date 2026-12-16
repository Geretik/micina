// Leaderboard storage: one row per player holding that player's best flight.
// Production uses Postgres. LEADERBOARD_MEMORY=1 keeps the rows in memory for local play and tests.

function memoryStore() {
  const rows = new Map();
  let clock = 0;
  const ranked = () =>
    [...rows.values()].sort((a, b) => b.score - a.score || a.updated - b.updated);
  return {
    async top(limit) {
      return ranked().slice(0, limit);
    },
    async standing(player) {
      const index = ranked().findIndex(row => row.player === player);
      return index < 0 ? null : { rank: index + 1, score: ranked()[index].score };
    },
    async has(player) {
      return rows.has(player);
    },
    async newPlayers(ipHash) {
      return [...rows.values()].filter(row => row.ipHash === ipHash).length;
    },
    async rename(player, name) {
      if (rows.has(player)) rows.get(player).name = name;
    },
    async submit({ player, name, score, age, ipHash }) {
      const old = rows.get(player);
      if (!old) rows.set(player, { player, name, score, age, ipHash, updated: ++clock });
      else if (score > old.score) Object.assign(old, { name, score, age, ipHash, updated: ++clock });
      else old.name = name;
    },
  };
}

function postgresStore(url) {
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(url);
  // Create the table on the first request of a fresh instance. A failure is retried next time.
  let ready;
  const ensure = () =>
    ready ||
    (ready = (async () => {
      await sql`
        create table if not exists scores (
          player uuid primary key,
          name text not null,
          score integer not null,
          age real not null,
          ip_hash text not null,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now()
        )`;
      await sql`create index if not exists scores_rank on scores (score desc, updated_at asc)`;
      await sql`create index if not exists scores_ip on scores (ip_hash, created_at)`;
    })().catch(err => {
      ready = null;
      throw err;
    }));
  return {
    async top(limit) {
      await ensure();
      return sql`select player, name, score, age from scores order by score desc, updated_at asc limit ${limit}`;
    },
    // Equal scores rank by who reached them first.
    async standing(player) {
      await ensure();
      const found = await sql`
        select s.score,
          (select count(*) from scores o
            where o.score > s.score or (o.score = s.score and o.updated_at < s.updated_at)) + 1 as rank
        from scores s where s.player = ${player}`;
      return found.length ? { rank: Number(found[0].rank), score: found[0].score } : null;
    },
    async has(player) {
      await ensure();
      return (await sql`select 1 from scores where player = ${player}`).length > 0;
    },
    async newPlayers(ipHash) {
      await ensure();
      const found = await sql`
        select count(*) as count from scores
        where ip_hash = ${ipHash} and created_at > now() - interval '1 hour'`;
      return Number(found[0].count);
    },
    async rename(player, name) {
      await ensure();
      await sql`update scores set name = ${name} where player = ${player}`;
    },
    async submit({ player, name, score, age, ipHash }) {
      await ensure();
      await sql`
        insert into scores (player, name, score, age, ip_hash)
        values (${player}, ${name}, ${score}, ${age}, ${ipHash})
        on conflict (player) do update set
          name = excluded.name,
          age = case when excluded.score > scores.score then excluded.age else scores.age end,
          updated_at = case when excluded.score > scores.score then now() else scores.updated_at end,
          score = greatest(scores.score, excluded.score)`;
    },
  };
}

let store;
// Returns null when no storage is configured; the API then answers 503.
function getStore() {
  if (store) return store;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) store = postgresStore(url);
  else if (process.env.LEADERBOARD_MEMORY === '1') store = memoryStore();
  return store || null;
}

module.exports = { getStore };
