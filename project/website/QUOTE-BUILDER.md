# Quote Builder (internal)

`quote-builder.html` — a private page for Mike to build customer quotes in the approved
Penn Radiant quotation layout and download them as PDFs. Not linked from the site, tagged
`noindex`, blocked in `robots.txt`, and behind the Netlify site password.

## How Mike uses it
1. Fill in the quote, the customer and the ship-to (or delivery) box.
2. Add heaters and parts. Typing a saved model (e.g. `LTU75-30'-N7`) fills in its specs,
   photo and Made in USA tag. Part numbers look up the site's Space-Ray, Heat Wagon and
   Sure Flame parts, plus the install accessories. **+ Install kit** adds the standard kit.
3. Sales tax figures itself from the delivery ZIP (see below), or set Exempt / Leave off.
4. **Download PDF** → choose *Save as PDF* in the print window (turn off "Headers and footers").
5. **Email to customer** opens his own email, addressed and written — attach the PDF.

Work in progress stays in that browser automatically. **Save** / **Open** move a quote in
and out as a `.quote.json` file. Nothing typed into the builder is sent anywhere or saved
in this repository.

## Files
| File | What it is |
|---|---|
| `quote-builder.html` / `.css` / `.js` | The builder page (form + live preview) |
| `quote-render.js` | Builds one quote's HTML; all math (amounts, totals, tax, dates) |
| `quote.css` | The quotation layout itself (letter size, print) |
| `quote-library.js` | Sales reps, saved heater models + specs, install accessories, kit, demo quote |
| `../assets/quote/` | Quotation banner art + trimmed heater photos (`photos/<family>.jpg`) |

To add a heater model with its specs, or a new install accessory, add it to `MODELS` or
`ACCESSORIES` in `quote-library.js`.

## Part photos
188 parts show a photo on their quote line (`../assets/quote/parts/<part #>.jpg`), made from
the site's Space-Ray and Heat Wagon part galleries — parts-diagram pages and on-site photos
were left out. Photos show on priced parts by default; "Included" lines (install kits) stay
text-only unless "Show photo on quote" is ticked. The install-kit section can show one group
photo of the whole kit: add `assets/quote/kits/install-kit.jpg` and set `KIT.photo` in
`quote-library.js`. To add one: drop a
`<part #>.jpg` in `assets/quote/parts/` and add the part # to `PART_PHOTOS` in
`quote-library.js`. The install accessories (chain kits, gas connectors, valves, vent caps,
thermostats) have no photos on the site yet.

## Sales tax
Penn Radiant collects Pennsylvania sales tax. Since Oct 1, 2026 (Act 21 of 2026) the local
part follows where the customer receives the goods:
Allegheny County 7% · Philadelphia 8% · rest of PA 6% · delivered out of state: not charged.
Pickup at the Perry Highway warehouse (15237) is taxed at 7%. Delivery charges on taxable
goods are taxed too (61 Pa. Code § 54.1). The ZIP → county list is in `quote-render.js`;
some border ZIPs cross two counties, so the builder lets Mike change the tax area. For other
states, "Other state — enter rate" takes a rate looked up for that address.
Confirm rates and out-of-state collection with Penn Radiant's accountant.

## Keep out of this repository
The repository is public on GitHub — don't commit real customer quotes, names or prices.
