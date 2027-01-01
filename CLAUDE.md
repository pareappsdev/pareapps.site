# CLAUDE.md

How to work on **pareapps.com**, the Pare Apps website: a home page for every app, a page per app, support, and a privacy policy per app.

## Basics

- **Plain HTML, CSS and a little JavaScript, no build step and no framework.** Every page is a finished `index.html` in its own folder, so `/myday/` is `myday/index.html`.
- **Hosting:** GitHub Pages serves the `main` branch of `github.com/pareappsdev/pareapps.site` at the domain root. **Every push to `main` goes live** within a minute or two; there is no staging.
- **Pushing:** use SSH as `bishopdnate`, a collaborator on the `pareappsdev` repo. The remote is `git@github.com:pareappsdev/pareapps.site.git`.

## Rules for the content

- **There is no company logo or icon yet.** The header shows "Pare Apps" as text, the site has no favicon, and My Day's pages use its app icon as theirs. Don't reuse an app's icon as the company's.
- **The company is always "Pare Apps"** (two words) in visible text: titles, headings, copy, the copyright line and legal pages. **Never use a personal name anywhere on the site.** The domain and URLs stay `pareapps.com`.
- Contact address: **developer@pareapps.com**.
- **Don't publish prices.** Pricing lives in the App Store.
- **Don't claim features an app doesn't ship.** Check the app's code first. For example, My Day's Watch app only went on the site once its watch target built and shipped inside the iPhone app.

## Layout

| Path | What it is |
|---|---|
| `index.html` | Home: a card for each app |
| `myday/`, `phonepare/` | One page per app |
| `<app>/privacy/` | That app's privacy policy |
| `privacy/` | Lists every app's policy (keeps the old `/privacy/` link working) |
| `support/` | Contact and FAQ |
| `home/`, `my-day/`, `privacy-policy/`, `phonepare-privacy/` | Redirect pages for old or short links (GitHub Pages ignores `_redirects` files) |
| `404.html` | Not-found page |
| `assets/css/site.css` | Every page's styles: colours, phone frames and section layouts |
| `assets/css/peary.css`, `assets/js/peary.js`, `assets/js/peary-art.js` | Peary, the pear who walks about the home page, My Day's page and the not-found page |
| `assets/css/myday.css`, `assets/js/myday.js` | My Day's page: the hours of the day, the hour bar, the weather and the reminders to tick |
| `assets/img/` | Icons and screenshots, one folder per app (`assets/img/myday/`, `assets/img/phonepare/`) |
| `sitemap.xml`, `robots.txt` | For search engines |
| `CNAME` | The custom domain. **Don't delete it**, or GitHub drops pareapps.com |
| `.nojekyll` | Tells GitHub to serve files as they are |

**The header and footer are copied into every page; there are no includes.** A change to the nav or footer has to be made in every `index.html` (find them with `grep -rl site-footer`). Footer rules:
- On an app's page and that app's policy page, the footer's Privacy Policy link goes to that app's policy.
- Everywhere else, it goes to `/privacy/`.

## Common changes

### An app reaches the App Store
On the home page card and on the app's page, replace the "Coming soon…" badge with a button:
```html
<a class="btn light" href="https://apps.apple.com/…">Download on the App Store</a>
```
- Use `btn light` on a dark hero, and `btn` on a light one.
- Current status:
  - **My Day:** on Google Play (`com.pareapps.myday`) since November 2026 and the App Store since 2026-12-30 (`https://apps.apple.com/us/app/my-day-plan-live-remember/id6851283051`). Both buttons are in the hero and the closing section.
  - **PhonePare:** on Google Play and the App Store (2026-12-30, `https://apps.apple.com/us/app/phonepare/id6851180126`). Its page has both store buttons in the hero and the closing section.
  - **WeatherPare and SavePare** were taken off the site on 2026-10-17 (they are off the App Store). Their pages are in git history if they come back.

### Adding a new app
1. Make `<app>/index.html` from `myday/`. The home page's "More coming soon" card makes way for, or sits after, the new app's card.
2. Add `<app>/privacy/index.html`, written from what that app actually collects. Check its code: frameworks such as Firebase and RevenueCat, iCloud, and the system permissions it asks for.
3. Add a card to `index.html`, a link in **every** page's header nav, and a line in `privacy/index.html`.
4. Add both new URLs to `sitemap.xml`.
5. Put its icon (512px) and screenshots (about 786px wide for phones, 1600px for iPad) in `assets/img/`.

### Changing a privacy policy
- Edit `<app>/privacy/index.html` and change its "Last updated" date.
- My Day's policy must match the iOS app. If the app adds a framework that collects data, or a new permission, update the policy in the same change.
- The app links to `https://pareapps.com/myday/privacy/` from its paywall (`ProPaywallViewController.privacyURL`) and from Settings → About. **Don't move that URL**, or those links break.

### PhonePare
- Its pages use the browns of its app icon: `.app-hero.phonepare` and `.app-card.featured.phonepare` in `site.css`.
- **Its privacy policy must match the apps.** PhonePare for iPhone and Android link to `https://pareapps.com/phonepare/privacy/` from Settings (`SettingsView.privacyPolicyUrl` on iOS, `PRIVACY_POLICY_URL` in `SettingsScreen.kt` on Android). **Don't move that URL.** It covers Firestore and Storage, App Check, Firebase Analytics (including search terms), YouTube thumbnails, and store and affiliate links. If the apps add an SDK or a permission, update the policy in the same change.
- **Its terms are at `phonepare/terms/`**, linked from Settings in both apps. YouTube's API rules require the YouTube Terms of Service line there, and the "YouTube API Services" wording and Google Privacy Policy link in the privacy policy. Keep them while the apps show review videos.
- Its page notes that some store links are affiliate links. Keep that while the apps use affiliate links.
- Screenshots are from the iPhone 18 Pro simulator against the production data, with the status bar set to 9:41 (`xcrun simctl status_bar … override`). Don't use shots that show YouTube thumbnails: they're other creators' images.

### Peary
- Peary is My Day's character. He isn't the company's logo, and he stays off PhonePare's page.
- **He stands on any element with `data-perch`**, or the bottom of the window. `data-perch="home"` is where he goes back to, `data-perch="stage"` is one he only goes to when sent, and `data-inset` keeps him off rounded corners. Everything he does is in `peary.js`; pages call `window.Peary` (`say`, `go`, `wear`, `perform`, `dance`).
- `peary-art.js` is exported from the iOS app's own drawing (`PearView.swift`, `PearChores.swift`). Change him there, not here.
- Pages have to read the same without him: he can be hidden from the footer, and with Reduce Motion on he stands still.

### Light and dark
- Every page has both, from `prefers-color-scheme`, with the colours as variables at the top of `site.css`. **New pages need `<meta name="color-scheme" content="light dark">`**: without it Safari makes its own dark version and inverts Peary.

### Screenshots
- **My Day's** screenshots are real, taken from the iOS Simulator in demo mode, the same ones as its App Store page (`Marketing/pareapps-myday/appstore/raw` in the iOS repo). iPhone shots are in `assets/img/myday/iphone/` (786px wide), with `ipad/`, `duo/` and `watch/` beside it, all JPEG at quality 82 but the watch.
- How to retake them is in the iOS repo: `Marketing/pareapps-myday/sim/README.md` (a showcase day for demo mode, photos dated to that day, and favourites seeded into the app group).

## Checking before a push
- **Preview:** run `python3 -m http.server 8787` in this folder and open http://localhost:8787. Links like `/myday/` only work from the site root, so don't open the files directly.
- **Check desktop and phone widths.** Use the browser pane's mobile size (375pt); headless Chrome won't go narrower than about 500px. Make sure nothing runs off the side.
- After pushing, confirm it's live, e.g. `curl -s https://pareapps.com/<page>/ | grep "<new text>"`.

## Domain and DNS (registered at Wix)
- Wix won't let you change the nameservers on a domain bought through Wix, so the DNS stays at Wix.
  - `pareapps.com`: A records to `185.199.108.153`, `.109.153`, `.110.153` and `.111.153`
  - `www`: CNAME to `pareappsdev.github.io`
- **Never touch the MX or TXT records.** They carry Google Workspace email for developer@pareapps.com.
- HTTPS is GitHub's automatic certificate; "Enforce HTTPS" is set in the repo's Settings → Pages.
- To move to Cloudflare Pages one day, the domain would first have to be transferred from Wix to Cloudflare.
