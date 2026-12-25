import type { Metadata } from 'next';
import { Newsreader, Source_Sans_3 } from 'next/font/google';
import './globals.css';

const sans = Source_Sans_3({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-source-sans',
  display: 'swap',
});

const display = Newsreader({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-newsreader',
  display: 'swap',
});

const themeBoot = `(function(){try{var t=localStorage.getItem('nk-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}})();`;

export const metadata: Metadata = {
  title: 'Neden Kaybettim?',
  description: 'Bir satranç partisini yapıştır ve hamle hamle gez.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="tr"
      data-theme="dark"
      className={`${sans.variable} ${display.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        {children}
      </body>
    </html>
  );
}
