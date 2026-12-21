'use client';

import { useState } from 'react';

type ListedGame = {
  id: string;
  white: string;
  black: string;
  result: string;
  date: string;
  speed: string;
  pgn: string;
};

type ImportPanelProps = {
  onOpen: (pgn: string) => void;
};

export function ImportPanel({ onOpen }: ImportPanelProps) {
  return (
    <section className="mx-auto mt-10 flex w-full max-w-3xl flex-col gap-4 border-t border-line pt-8">
      <div>
        <h2 className="font-display text-2xl leading-none">Hesaptan getir</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Lichess veya Chess.com kullanıcı adını yaz. Yalnız herkese açık son oyunlar gelir. Bu
          uygulama Chess.com’a bağlı değildir ve onların işaretlerini kullanmaz.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SourceForm
          title="Lichess"
          placeholder="kullaniciadi"
          endpoint="/api/import/lichess"
          onOpen={onOpen}
        />
        <SourceForm
          title="Chess.com"
          placeholder="kullaniciadi"
          endpoint="/api/import/chesscom"
          onOpen={onOpen}
        />
      </div>
    </section>
  );
}

function SourceForm({
  title,
  placeholder,
  endpoint,
  onOpen,
}: {
  title: string;
  placeholder: string;
  endpoint: string;
  onOpen: (pgn: string) => void;
}) {
  const [username, setUsername] = useState('');
  const [games, setGames] = useState<ListedGame[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    setMessage(null);
    setGames([]);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        games?: ListedGame[];
        error?: string;
      };
      if (!response.ok) {
        setMessage(body.error ?? 'Oyunlar alınamadı.');
        return;
      }
      const list = body.games ?? [];
      setGames(list);
      if (list.length === 0) setMessage('Bu hesapta gösterilecek standart oyun yok.');
    } catch {
      setMessage('Bağlantı kurulamadı. Biraz sonra yeniden dene.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-md border border-line bg-raised p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void load();
      }}
    >
      <label className="text-sm font-medium" htmlFor={endpoint}>
        {title}
      </label>
      <input
        id={endpoint}
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="min-h-11 rounded-md border border-line bg-sunken px-3 text-sm text-ink placeholder:text-muted/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
      <button
        type="submit"
        disabled={busy || username.trim().length < 2}
        className="inline-flex min-h-11 items-center justify-center rounded-md border border-line px-3 text-sm font-medium hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
      >
        {busy ? 'Getiriliyor…' : 'Son oyunları getir'}
      </button>
      {message ? (
        <p role="alert" className="text-sm leading-6 text-danger">
          {message}
        </p>
      ) : null}
      {games.length > 0 ? (
        <ul
          className="flex max-h-64 flex-col gap-1 overflow-y-auto"
          aria-label={`${title} oyunları`}
        >
          {games.map((game) => (
            <li key={game.id}>
              <button
                type="button"
                onClick={() => onOpen(game.pgn)}
                className="flex w-full flex-col rounded-md px-2 py-2 text-left text-sm hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>
                  {game.white} – {game.black}
                </span>
                <span className="text-muted">
                  {[game.result, game.speed, game.date].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
