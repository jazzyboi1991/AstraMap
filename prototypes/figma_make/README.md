# AstraMap Figma Make source

This directory contains the code export downloaded from the AstraMap Figma Make project.

- `astramap-figma-make-source.zip`: original export archive
- `source/`: extracted project files for browsing and future implementation work

The export is an interactive **React + TypeScript + Vite web prototype**, not a Flutter application. `source/FLUTTER_HANDOFF.md` documents the screens, design tokens, prototype flows, and notes for a later Flutter implementation. Keep this prototype separate from the native app source when Flutter development begins.

The prototype's astronomy calculations, weather, camera imagery, and sensor behavior are demo implementations. Review them before relying on them as live data or production behavior.

The TypeScript configuration removes the obsolete `baseUrl` option; the existing `@/*` path alias still resolves from this `tsconfig.json`. Type checking passes with the project's TypeScript version and TypeScript 7, and the Vite production build succeeds.
