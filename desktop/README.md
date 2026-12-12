# AR Shift desktop

A small desktop program that opens AR Shift (https://arcorporateshifts.com) in its own
window with its own icon and splash screen. Sign-in, schedules, attendance and payroll
are the same as on the website and use the same data; nothing is stored in this program
and it holds no keys. It needs an internet connection and does not need AR Corporate or
AR Inventory.

## Build the installers

Installers are built on GitHub (Windows and Mac machines), not on a personal computer.

1. Connect this project to GitHub.
2. On GitHub: Actions > Desktop installers > Run workflow. When it finishes, download
   `AR-Shift-Setup.exe` and `AR-Shift.dmg` from the run. This releases nothing.

## Release an update

1. Raise `version` in `desktop/package.json`.
2. Push a tag named `desktop-v<version>` (for example `desktop-v3.1.1`).
3. GitHub builds both installers into a draft release. Review it and press Publish.
   Installed copies then download the update, verify it, and offer to restart.

For update downloads to work the GitHub repository must be public, or the releases
must be hosted somewhere the installed program can reach.

## Signing

Without certificates the installers are unsigned: Windows shows an "unknown publisher"
warning, and Mac blocks the app until it is allowed in Privacy & Security; Mac also
cannot update itself. Add the secrets listed at the top of
`.github/workflows/desktop-build.yml` to sign and notarize.
