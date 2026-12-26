var e=`@import "tailwindcss";

@theme {
  --font-display: "Fraunces", Georgia, serif;
  --font-sans: "DM Sans", system-ui, -apple-system, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;
}

:root {
  --bg-canvas: #0E0F12;
  --bg-surface: #16181D;
  --bg-elevated: #1E2128;
  --bg-chip: #262A34;
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);
  --text-primary: #F4F4F5;
  --text-muted: #9CA3AF;
  --accent: #E05A47;
  --accent-hover: #EE6C59;
  --accent-soft: rgba(224, 90, 71, 0.16);
  --amber: #F59E0B;
  --amber-soft: rgba(245, 158, 11, 0.16);
  --emerald: #34D399;
  --fret-wood: #1B1D24;
  --fret-wire: #3B404E;
  --string-metal: #71717A;
  --shadow-float: 0 14px 36px rgba(0, 0, 0, 0.55);
  color-scheme: dark;
}

[data-theme="light"] {
  --bg-canvas: #FAF9F6;
  --bg-surface: #FFFFFF;
  --bg-elevated: #F3F1EC;
  --bg-chip: #EAE6DD;
  --border-subtle: rgba(24, 24, 27, 0.09);
  --border-strong: rgba(24, 24, 27, 0.18);
  --text-primary: #18181B;
  --text-muted: #52525B;
  --accent: #C83E2B;
  --accent-hover: #B13322;
  --accent-soft: rgba(200, 62, 43, 0.12);
  --amber: #D97706;
  --amber-soft: rgba(217, 119, 6, 0.12);
  --emerald: #059669;
  --fret-wood: #F5F2EB;
  --fret-wire: #D4CFC3;
  --string-metal: #71717A;
  --shadow-float: 0 12px 30px rgba(24, 24, 27, 0.14);
  color-scheme: light;
}

@layer base {
  html {
    font-family: var(--font-sans);
    background-color: var(--bg-canvas);
    color: var(--text-primary);
    scroll-behavior: smooth;
    overscroll-behavior-y: contain;
  }

  body {
    background-color: var(--bg-canvas);
    color: var(--text-primary);
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  h1, h2, h3, .font-display {
    font-family: var(--font-display);
    text-wrap: balance;
  }

  .tabular-nums {
    font-variant-numeric: tabular-nums;
  }
}

.no-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

/* Official Google Sign-In Material button styling */
.gsi-material-button {
  -webkit-user-select: none;
  user-select: none;
  appearance: none;
  background-color: #ffffff;
  border: 1px solid #747775;
  border-radius: 10px;
  box-sizing: border-box;
  color: #1f1f1f;
  cursor: pointer;
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  height: 44px;
  letter-spacing: 0.15px;
  outline: none;
  overflow: hidden;
  padding: 0 16px;
  position: relative;
  text-align: center;
  transition: background-color 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
  vertical-align: middle;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.gsi-material-button:hover:not(:disabled) {
  background-color: #f8fafd;
  border-color: #5f6368;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

.gsi-material-button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.gsi-material-button-content-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.gsi-material-button-icon {
  height: 20px;
  width: 20px;
  min-width: 20px;
}

/* Safe-area spacing for installed iOS/Android PWAs */
.pb-safe {
  padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
}

.pt-safe {
  padding-top: env(safe-area-inset-top);
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;export{e as default};