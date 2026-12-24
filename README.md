# Pocket Plan for the web

Free static budgeting app. No build step, packages, account, bank connection, analytics or external dependencies. New ledgers start empty. No Mac, Apple developer membership or App Store submission is needed.

## Get it onto an iPhone

The files are local. There is no public URL yet. A desktop file preview does not provide an iPhone installation link.

1. For later hosting, serve index.html, style.css, ledger.js, app.js, sw.js, manifest.webmanifest and all three PNGs together from a trusted, stable HTTPS address reachable on the phone. A free static host that meets these requirements is sufficient. Use a dedicated origin with no injected scripts. Never include backups in hosted files.
2. Serve index.html at the folder URL ending in / and at /index.html relative to that folder. Return JavaScript MIME types for scripts, application/manifest+json for the manifest and image/png for icons. Allow service workers, keep sw.js at the same folder level and let browsers revalidate it. Increment the cache version in sw.js when changing cached assets.
3. In a regular Safari tab on iPhone, visit that folder URL while online. Open Share (sometimes under the page menu), select Add to Home Screen, enable Open as Web App if offered and tap Add. See [Apple’s Safari instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios).
4. Launch the new icon while connected and wait for “Ready offline”. Try reopening without a connection. Use the Home Screen version consistently. Safari and the standalone app may have separate storage.

For desktop preview, open index.html. File URL storage varies by browser. For full local testing serve this directory with an existing static server on localhost. The phone’s localhost refers to the phone itself. Plain HTTP on a LAN address does not provide the secure context needed for offline setup.

## Using the ledger

Use the arrows to select a month. Set or edit one spending budget per month. Add entry records an expense or income. Tap a transaction to change it or delete it. Changing the date moves the entry to that month. Monthly balance equals income minus expenses. The spending limit counts expenses only and does not roll over.

Enter positive USD amounts with up to nine whole digits and two decimal places. Use a dot or comma for decimals and omit grouping separators. Calculations use integer cents. The limit is 20,000 entries, subject to available storage.

## Local data and backups

Records stay in localStorage on this device. The app requests static files from its host and sends no ledger data. Storage is unencrypted and scoped to the browser, origin and app path. Clearing site data, storage eviction, removing the app or losing the phone can erase records. A changed web address may appear empty. There is no server recovery or sync.

Use Backups → Export JSON regularly and before importing. Keep the plain-text file private. Choose On My iPhone in Files if you want a local copy instead of cloud storage. Backups → Import JSON checks the file and asks before replacing all months. Import does not merge records. Maximum file size is 20 MB. After restoring, navigate to a month included in the backup.

## Verification

Windows Chrome on loopback showed an empty dashboard, saved a fictional $12.34 expense, retained it through reload, reloaded with the server stopped, and updated the balance when edited to $50 income. The delete prompt and subsequent empty state were observed. Separate JavaScript checks covered decimal input, invalid amounts, leap dates, month boundaries, over-budget and remaining totals, JSON round trips and rejected malformed records. Manifest JSON and PNG dimensions were checked.

Still to test on the intended host and iPhone: Safari installation, icons, offline restart, narrow screens, VoiceOver, storage eviction and file handling. Use synthetic data. Set a $20 budget and enter $21.01 of expenses. Verify $1.01 over, export, delete, restore and verify the totals. Try an invalid JSON file and cancel a valid restore to confirm current records remain intact. The budget form, month arrows and browser file workflow were not exercised in the Windows browser.
