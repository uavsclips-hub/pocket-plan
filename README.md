# Pocket Plan for the web

Free static budgeting app. No build step, packages, account, bank connection, analytics or third-party scripts. Optional catalog searches and product photos require internet access. New ledgers start empty. No Mac, Apple developer membership or App Store submission is needed.

## Get it onto an iPhone

This revision is local. A desktop file preview does not provide an iPhone installation link.

1. For later hosting, serve index.html, style.css, ledger.js, products.js, app.js, sw.js, manifest.webmanifest and all three PNGs together from a trusted, stable HTTPS address reachable on the phone. A free static host that meets these requirements is sufficient. Use a dedicated origin with no injected scripts. Never include backups in hosted files.
2. Serve index.html at the folder URL ending in / and at /index.html relative to that folder. Return JavaScript MIME types for scripts, application/manifest+json for the manifest and image/png for icons. Allow service workers, keep sw.js at the same folder level and let browsers revalidate it. Increment the cache version in sw.js when changing cached assets.
3. In a regular Safari tab on iPhone, visit that folder URL while online. Open Share (sometimes under the page menu), select Add to Home Screen, enable Open as Web App if offered and tap Add. See [Apple’s Safari instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios).
4. Launch the new icon while connected and wait for “Ready offline”. Try reopening without a connection. Use the Home Screen version consistently. Safari and the standalone app may have separate storage.

For desktop preview, open index.html. File URL storage varies by browser. For full local testing serve this directory with an existing static server on localhost. The phone’s localhost refers to the phone itself. Plain HTTP on a LAN address does not provide the secure context needed for offline setup.

## Using the ledger

Use the arrows to select a month. Set or edit one spending budget per month. Add entry records an expense or income. Tap a transaction to change it or delete it. Changing the date moves the entry to that month. Monthly balance equals income minus expenses. The spending limit counts expenses only and does not roll over.

Enter positive USD amounts with up to nine whole digits and two decimal places. Use a dot or comma for decimals and omit grouping separators. Calculations use integer cents. The limit is 20,000 entries, subject to available storage.

## Restock list

Choose **+ Product**, choose a catalog and submit a product name or barcode. Select the right variant, pick a date and select monthly or every other month. No products are preset. Custom entry is an explicit offline option. The list covers all months and shows overdue, due today, due soon (within seven days) and upcoming products. The dashboard links to due items. **Bought today** moves the saved date one or two calendar months from today and clamps to the last valid day. Record expenses separately.

The app refreshes the due state on opening, returning to the foreground and during use. It cannot wake itself on a reliable schedule. [iPhone Home Screen push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) requires permission and a sender. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) serves static files. No push sender is configured.

To request a calendar reminder, save a future date, reopen the product and export its .ics file. Import into a calendar if supported and verify the event and alert. This creates one 9 am local event with an alarm request. Edits do not update existing events. Repeated imports can duplicate them. Calendar sync can disclose the product name. Neither calendar import nor notification delivery has been verified on iPhone.

### Catalog privacy and coverage

Two more catalogs are available under **Restock list → + Product**.

- [NIH Dietary Supplement Label Database](https://dsld.od.nih.gov/api-guide) searches US supplement labels by product name. It allows 1,000 unauthenticated requests per hour per IP. This picker shows the first response page, up to 20 labels. A DSLD ID identifies a label, which can be historical. It is separate from a barcode. The search returns no photos here, so a letter appears. No stock, endorsement or availability is implied.
- [Open Products Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/scanning-cosmetics-pet-food-and-other-products/) covers general goods including some household products. Use keywords or a barcode. Coverage is experimental and international. Photos depend on the record and image host. The [Open Facts API guidance](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/) lists 10 searches and 100 product reads per minute per IP. Pocket Plan spaces catalog requests by at least 6.5 seconds within the page. Shared networks and multiple tabs can still hit limits.

Only the chosen catalog is queried. Searches may reveal personal interests, including sensitive supplement names. Queries are sent by HTTPS GET, so providers can log them along with IP address, browser and origin. Requests omit credentials and referrer. The Open Facts requests include an app identifier with the hosting origin. Use custom entry to avoid a catalog request. Saved names and identifiers are included in plain-text backups. Updates keep the same storage key. Older builds may reject backups containing the two new sources.

[Open Beauty Facts](https://world.openbeautyfacts.org/) covers cosmetics and personal care. [Open Food Facts](https://world.openfoodfacts.org/) includes food and some supplements. Community data can be incomplete, outdated or from other countries. Check barcode, strength, quantity and variant against the package. The [public API](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/) needs no user key for reads. Name searches use the legacy keyword endpoint, request up to 20 rows and omit records lacking a usable name or barcode. Numeric queries use barcode lookup. Rate limits, blocking and outages can prevent results.

Submitting a search sends the query, app origin, IP and browser metadata to the chosen provider. Catalog photo requests also reveal the requested image to the image host. No ledger data is included. Results show local retrieval time only. Data is credited to the respective catalog contributors under ODbL and photos under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Images can be missing or inaccurate. Saved thumbnails use a separate best-effort browser cache. A letter appears when unavailable. For an older or restored catalog item, use **Look up photo by barcode** to request a new copy. Images are excluded from JSON and cache entries may outlive an import.

### Store searches

Search Amazon and Search Walmart open US store searches only when tapped, sharing the saved product name with the selected store. Neither provides a verified offer here. Compare exact variant, seller, stock, delivery destination, shipping, taxes, discounts, subscriptions and checkout time yourself. No price timestamps or cheapest rankings are available. [Amazon Creators API](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction) has eligibility and credential requirements. [Walmart catalog search](https://developer.walmart.com/advertising-partners-search/reference/catalogsearch) requires authenticated partner access. [SerpApi](https://serpapi.com/blog/using-serpapi-in-web-frontend-solve-cors-issue/) blocks direct frontend requests. No reliable anonymous cross-store feed was verified.

### Data compatibility and testing

Additional Chrome checks used a separate localhost origin with fictional finances. A live Vitamin D search returned 10 NIH records and soap returned 19 usable Open Products Facts records. All 18 additional checks passed, including selection, storage readback, editing, unchanged previous products, entries, budgets and totals, ID validation, v1 retention and v2 serialization. The original 19 checks also passed. The updated app shell reloaded with its server stopped under a 25-second timeout. Online catalog requests need a connection. New-provider barcode and image coverage, file picker restore and iPhone behavior remain unverified.

The existing storage key is unchanged. Version 1 records migrate in memory. New version 2 backups include up to 1,000 product schedules. Importing a v1 file keeps existing products. A v2 restore replaces the list after confirmation. Older app versions cannot read v2 files. Keep a backup before updating, use the same hosted path and close older tabs before reopening.

On isolated Windows Chrome localhost, 19 synthetic checks covered migration, calendar boundaries, due states, opt-in request options, filtering, selecting and saving products, stored intervals, both restore formats, rejection of four malformed product fields, calendar text, barcode parsing, edit, reschedule and deletion with ledger preservation. Live generic searches returned 17 shampoo and 19 creatine records in successful runs. Other attempts failed. A direct food barcode matched its pack. One image per provider decoded and reloaded from cache. The initial fallback and rejection of an unrelated image host passed. The updated app reloaded after the local server stopped. No retailer prices were retrieved. GitHub Pages deployment, iPhone Safari, calendar delivery, file import UI, actual store navigation and long-term cache retention remain untested.

### Why four-store prices are unavailable

I found no verified live comparison without credentials. [TikTok Shop](https://partner.tiktokshop.com/docv2/page/search-available-products-202612) requires authorized partner access for that product search. [Target Partners](https://partners.target.com/) uses an application process. No anonymous Target offer feed was verified. Walmart limits depend on the integration. No credentials or partner quotas were obtained for any store.

[UPCitemdb](https://www.upcitemdb.com/wp/docs/main/development/plan/) offers 100 combined free requests daily, but [excludes Amazon offers](https://www.upcitemdb.com/wp/docs/main/development/responses/) and the test fetch failed. [Open Prices](https://github.com/openfoodfacts/open-prices/blob/main/API.md) allows about 120 requests per minute per IP. It records historical observations and returned zero for the tested barcode. [SerpApi](https://serpapi.com/pricing) offers 250 free searches monthly with 50 per hour, but requires a key and a backend. None verified the same pack, live inventory, seller and delivered cost across all four US stores. No price lookups run when opening a saved product.

## Local data and backups

Records stay in localStorage on this device. The app requests static files from its host and sends no ledger data. Storage is unencrypted and scoped to the browser, origin and app path. Clearing site data, storage eviction, removing the app or losing the phone can erase records. A changed web address may appear empty. There is no server recovery or sync.

Use Backups → Export JSON regularly and before importing. Keep the plain-text file private. Choose On My iPhone in Files if you want a local copy instead of cloud storage. Backups → Import JSON checks the file and asks before replacing all months. Import does not merge records. Maximum file size is 20 MB. After restoring, navigate to a month included in the backup.

## Verification

Windows Chrome on loopback showed an empty dashboard, saved a fictional $12.34 expense, retained it through reload, reloaded with the server stopped, and updated the balance when edited to $50 income. The delete prompt and subsequent empty state were observed. Separate JavaScript checks covered decimal input, invalid amounts, leap dates, month boundaries, over-budget and remaining totals, JSON round trips and rejected malformed records. Manifest JSON and PNG dimensions were checked.

Still to test on the intended host and iPhone: Safari installation, icons, offline restart, narrow screens, VoiceOver, storage eviction and file handling. Use synthetic data. Set a $20 budget and enter $21.01 of expenses. Verify $1.01 over, export, delete, restore and verify the totals. Try an invalid JSON file and cancel a valid restore to confirm current records remain intact. The budget form, month arrows and browser file workflow were not exercised in the Windows browser.
