'use client';

import type { PgnErrorCode } from '@/lib/pgn/parsePgn';
import { errorMessage } from './copy';

type PgnFormProps = {
  draft: string;
  error: PgnErrorCode | null;
  onDraft: (value: string) => void;
  onSubmit: () => void;
  onSample: () => void;
  onFile: (text: string) => void;
  onTooLong: () => void;
};

export function PgnForm({
  draft,
  error,
  onDraft,
  onSubmit,
  onSample,
  onFile,
  onTooLong,
}: PgnFormProps) {
  return (
    <form
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="pgn" className="text-sm font-medium text-ink">
          Parti metni (PGN)
        </label>
        <p id="pgn-help" className="text-sm leading-6 text-muted">
          PGN, satranç oyununun yazılı hâlidir. Oyunu Lichess veya Chess.com’da aç, PGN’yi kopyala
          ve buraya yapıştır. Ctrl+Enter partiyi açar.
        </p>
        <textarea
          id="pgn"
          name="pgn"
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault();
              onSubmit();
            }
          }}
          rows={14}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          aria-describedby={error ? 'pgn-help pgn-error' : 'pgn-help'}
          aria-invalid={error ? true : undefined}
          placeholder={'[White "Sen"]\n[Black "Rakip"]\n\n1. e4 e5 2. Nf3 Nc6'}
          className="min-h-64 w-full resize-y rounded-md border border-line bg-sunken px-3 py-3 font-mono text-sm leading-6 text-ink placeholder:text-muted/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
      </div>

      {error ? (
        <p id="pgn-error" role="alert" className="text-sm leading-6 text-danger">
          {errorMessage(error)}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-ink hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Partiyi aç
        </button>
        <button
          type="button"
          onClick={onSample}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-raised px-4 text-sm font-medium text-ink hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Örnek partiyi aç
        </button>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-line bg-raised px-4 text-sm font-medium text-ink hover:border-accent focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
          PGN dosyası seç
          <input
            type="file"
            accept=".pgn,text/plain"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.size > 500_000) {
                onTooLong();
                event.target.value = '';
                return;
              }
              void file.text().then(onFile);
              event.target.value = '';
            }}
          />
        </label>
      </div>

      <p className="text-sm leading-6 text-muted">
        Örnek parti gerçek bir oyuncunun oyunu değil. Kısa bir mattır. Açınca motor, siyahın neden
        kaybettiğini yazar.
      </p>
    </form>
  );
}
