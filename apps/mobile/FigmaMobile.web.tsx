import { figmaWebHtml } from './figmaWebBundle';

const appHtml = figmaWebHtml.replace('<script defer>', '<script type="module">');

/**
 * Browser preview for the Figma Make UI. The native screen uses a WebView,
 * which has no web implementation, so render the same bundled UI in an iframe.
 */
export default function FigmaMobileWeb() {
  return (
    <main
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: '#090D17',
      }}
    >
      <iframe
        title="AstraMap"
        srcDoc={appHtml}
        allow="camera; geolocation; accelerometer; gyroscope"
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          border: 0,
          background: '#090D17',
        }}
      />
    </main>
  );
}
