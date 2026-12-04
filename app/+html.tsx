import type { PropsWithChildren } from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';
import { getThemeColors } from '../src/theme/theme';

const initialBackground = `
  body { background-color: ${getThemeColors('light').background}; }
  @media (prefers-color-scheme: dark) {
    body { background-color: ${getThemeColors('dark').background}; }
  }
`;

// Strip the key before Expo Router reads a link created by an older build.
const cleanLegacyRouterUrl = `
  (() => {
    function clean() {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('__EXPO_ROUTER_key')) return;
      url.searchParams.delete('__EXPO_ROUTER_key');
      window.history.replaceState(window.history.state, '', url);
    }

    clean();
    window.addEventListener('popstate', clean);
  })();
`;

export default function RootHtml({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <script dangerouslySetInnerHTML={{ __html: cleanLegacyRouterUrl }} />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <meta name="theme-color" content="#F6C445" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Lavish Gamers" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/icon-512.png" />
        <ScrollViewStyleReset />
        <style>{initialBackground}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
