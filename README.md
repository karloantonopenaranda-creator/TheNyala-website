# TheNyala website

**One active site: http://localhost:8080/**

The approved Paper Theatre animations and longer-reflection Reviews pages now live in the main website. Edit `index.html`, `book.html`, `contact.html`, `css/`, `js/` and `assets/` directly. The root `index.html` is the only file with that name. Duplicate mockup, archived and parked index files have been removed. Remaining non-index mockup links redirect to the main site.

## Run locally

From this folder:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/serve.ps1
```

If localhost:8080 already opens, use the existing server. This static site has no required install or build step.

- Working preview, including animations and labeled sample reviews: http://localhost:8080/
- Test public defaults locally (system motion preference and no sample reviews): http://localhost:8080/?full-motion=0&preview=0

On loopback hosts only, opening the main page adds `full-motion=1&preview=1` automatically. Explicit query values are preserved. These are preview options on the same website; public hosts do not receive these defaults.

## Current design

The original Nyala video, Anaktoria, cream paper, walnut book boards, original art, transparent flourish buttons and star pointer remain. Paper Theatre unfolds the hero, its text morphs with scrolling, the readings perform their metamorphosis, and butterflies emerge as the Reviews book opens. Each reflection has one page, with longer text scrolling above a fixed attribution. The first page no longer has the coming-soon paragraph or reading button.

The hero video moves independently of the mouse. Public visits respect reduced motion for added choreography; the hero video keeps playing as requested. Public visits show blank reflection leaves until real, approved reviews are supplied. Localhost shows clearly labeled sample pages so the selected layout can be reviewed. Intake and contact forms still need a delivery backend.

## Files and checks

See [the consolidation notes](docs/local-consolidation.md) for file ownership, current behavior and the archive; [DESIGN.md](DESIGN.md) and [PRODUCT.md](PRODUCT.md) describe the design and product constraints.

Run `node tools/check-main-site.cjs --redirects` while the local server is running. It checks the main site across desktop, tablet and phone sizes, its motion preferences, review leaves, forms and old links. Evidence is saved in `.impeccable/review/main/`.

Supporting historical files are retained in `_archive/local-consolidation-2026-12-01/`; duplicate `index.html` files were removed at the user?s request. The archive and mockups are excluded from Git. Historical mockup builders are retired. No public deployment is performed by local editing or checking.

## Search readiness

[SEO, AEO and GEO audit](docs/search-readiness.md) records the worldwide audience, local search-content improvements, current crawler evidence and remaining business/account work. The search changes are prepared locally and have not been published.
