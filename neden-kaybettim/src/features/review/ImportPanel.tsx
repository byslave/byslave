'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  readChessComAccount,
  serverChessComAccount,
  subscribeChessCom,
  writeChessComAccount,
} from './chessComAccount';

type ListedGame = {
  id: string;
  white: string;
  black: string;
  result: string;
  date: string;
  speed: string;
  pgn: string;
  outcome?: 'win' | 'loss' | 'draw';
};

type ImportPanelProps = {
  onOpen: (pgn: string) => void;
};

const outcomeLabel = {
  win: 'Kazandın',
  loss: 'Kaybettin',
  draw: 'Berabere',
} as const;

export function ImportPanel({ onOpen }: ImportPanelProps) {
  return (
    <section className="mx-auto mt-10 flex w-full max-w-3xl flex-col gap-4 border-t border-line pt-8">
      <div>
        <h2 className="font-display text-2xl leading-none">Chess.com hesabını ekle</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Kullanıcı adını yaz. Şifre istemiyoruz. Chess.com herkese açık son oyunlarını listeler;
          birine basınca inceleme açılır. Bu uygulama Chess.com’a bağlı değildir ve onların
          işaretlerini kullanmaz.
        </p>
      </div>
      <ChessComAccount onOpen={onOpen} />
      <div>
        <h2 className="font-display text-2xl leading-none">Lichess</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Lichess kullanıcı adını yaz. Yalnız herkese açık son oyunlar gelir.
        </p>
      </div>
      <SourceForm
        title="Lichess"
        placeholder="kullaniciadi"
        endpoint="/api/import/lichess"
        onOpen={onOpen}
      />
    </section>
  );
}

function ChessComAccount({ onOpen }: ImportPanelProps) {
  const saved = useSyncExternalStore(subscribeChessCom, readChessComAccount, serverChessComAccount);
  const [username, setUsername] = useState(saved);
  const [games, setGames] = useState<ListedGame[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const loadedFor = useRef('');

  useEffect(() => {
    if (!saved || loadedFor.current === saved) return;
    loadedFor.current = saved;
    setUsername(saved);
    void loadGames(saved, setGames, setMessage, setBusy);
  }, [saved]);

  async function connect() {
    const next = username.trim();
    setMessage(null);
    setGames([]);
    const loaded = await loadGames(next, setGames, setMessage, setBusy);
    if (!loaded) return;
    loadedFor.current = next;
    writeChessComAccount(next);
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-md border border-line bg-raised p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void connect();
      }}
    >
      <label className="text-sm font-medium" htmlFor="chesscom-username">
        Chess.com kullanıcı adı
      </label>
      <input
        id="chesscom-username"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        placeholder="kullaniciadi"
        autoComplete="username"
        spellCheck={false}
        className="min-h-11 rounded-md border border-line bg-sunken px-3 text-sm text-ink placeholder:text-muted/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          disabled={busy || username.trim().length < 2}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-line px-3 text-sm font-medium hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
        >
          {busy
            ? 'Oyunlar getiriliyor…'
            : saved
              ? 'Oyunları yenile'
              : 'Hesabı ekle ve oyunları getir'}
        </button>
        {saved ? (
          <button
            type="button"
            onClick={() => {
              writeChessComAccount('');
              loadedFor.current = '';
              setUsername('');
              setGames([]);
              setMessage(null);
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-line px-3 text-sm text-muted hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Hesabı kaldır
          </button>
        ) : null}
      </div>
      {saved ? (
        <p className="text-sm text-muted" role="status">
          Eklenen hesap: {saved}. Listeden bir oyun seç.
        </p>
      ) : null}
      {message ? (
        <p role="alert" className="text-sm leading-6 text-danger">
          {message}
        </p>
      ) : null}
      <GameList title="Chess.com" games={games} onOpen={onOpen} />
    </form>
  );
}

async function loadGames(
  username: string,
  setGames: (games: ListedGame[]) => void,
  setMessage: (message: string | null) => void,
  setBusy: (busy: boolean) => void,
): Promise<boolean> {
  setBusy(true);
  try {
    const response = await fetch('/api/import/chesscom', {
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
      return false;
    }
    const list = body.games ?? [];
    setGames(list);
    if (list.length === 0) setMessage('Bu hesapta gösterilecek standart oyun yok.');
    return true;
  } catch {
    setMessage('Bağlantı kurulamadı. Biraz sonra yeniden dene.');
    return false;
  } finally {
    setBusy(false);
  }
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
      <GameList title={title} games={games} onOpen={onOpen} />
    </form>
  );
}

function GameList({
  title,
  games,
  onOpen,
}: {
  title: string;
  games: ListedGame[];
  onOpen: (pgn: string) => void;
}) {
  if (games.length === 0) return null;
  return (
    <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto" aria-label={`${title} oyunları`}>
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
              {[game.outcome ? outcomeLabel[game.outcome] : game.result, game.speed, game.date]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
