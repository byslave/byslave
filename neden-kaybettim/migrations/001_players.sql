create table if not exists players (
  id text primary key,
  plan text not null default 'free' check (plan in ('free', 'paid')),
  created_at timestamptz not null default now()
);

create table if not exists review_usage (
  player_id text not null references players (id),
  day date not null,
  review_count integer not null default 0 check (review_count >= 0),
  primary key (player_id, day)
);
