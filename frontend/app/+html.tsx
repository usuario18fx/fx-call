// @ts-nocheck
import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es" style={{ height: "100%" }}>
      <head>
        <link rel="stylesheet" href="/fx-visual.css" />
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        {/*
          Disable body scrolling on web to make ScrollView components work correctly.
          If you want to enable scrolling, remove `ScrollViewStyleReset` and
          set `overflow: auto` on the body style below.
        */}
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              :root { color-scheme: dark; }
              * { scrollbar-width: thin; scrollbar-color: #426579 #090d10; }
              *::-webkit-scrollbar { width: 5px; height: 5px; }
              *::-webkit-scrollbar-track { background: #090d10; }
              *::-webkit-scrollbar-thumb { background: #426579; border-radius: 3px; }
              *::-webkit-scrollbar-corner { background: #090d10; }
              input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus {
                -webkit-text-fill-color: #E7E6E0 !important;
                -webkit-box-shadow: 0 0 0 1000px #04131C inset !important;
                caret-color: #74BED9;
              }
              input:focus-visible, button:focus-visible, [role="button"]:focus-visible, a:focus-visible {
                outline: 2px solid #74BED9; outline-offset: 3px;
              }
              
                  [data-testid="fx-metal-switch"]:focus-within { outline: 2px solid #74BED9; outline-offset: 2px; border-radius: 6px; }
                  [role="tab"]:focus-visible { outline: 2px solid #74BED9 !important; outline-offset: -3px !important; }
                  @media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
              body > div:first-child { position: fixed !important; top: 0; left: 0; right: 0; bottom: 0; }
              [role="tablist"] [role="tab"] * { overflow: visible !important; }
              [role="heading"], [role="heading"] * { overflow: visible !important; }
            `,
          }}
        />
      
        <style>{`
          input[data-testid="profile-confirm-password"] {
            background: transparent !important;
            color: #E7E6E0 !important;
            caret-color: #74BED9 !important;
            color-scheme: dark;
          }

          input[data-testid="profile-confirm-password"]:-webkit-autofill,
          input[data-testid="profile-confirm-password"]:-webkit-autofill:hover,
          input[data-testid="profile-confirm-password"]:-webkit-autofill:focus {
            -webkit-text-fill-color: #E7E6E0 !important;
            -webkit-box-shadow: 0 0 0 1000px #081722 inset !important;
            caret-color: #74BED9 !important;
            transition: background-color 99999s ease-out;
          }
        `}</style>
      </head>
      <body
        style={{
          margin: 0,
          height: "100%",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {children}
      </body>
    </html>
  );
}
