# Emergent Mathematics

The dedicated source repository for the Emergent Mathematics game associated with [Philosophy of Intelligence](https://www.philosophyofintelligence.life/).

- **Repository:** [dream-unity/Emergent-mathematics](https://github.com/dream-unity/Emergent-mathematics)
- **Website page:** [Emergent Mathematics](https://www.philosophyofintelligence.life/emergentmathematics/)

The game page is unlisted: absent from the website's homepage, main navigation and games directory. Its display name is **Emergent Mathematics**.

## Publication

This repository supplies the game at the website page above. Edit the maintained files here and push to `main`. The website's [Sync Emergent Mathematics workflow](https://github.com/dream-unity/Philosophy-of-intelligence/actions/workflows/sync-emergent-mathematics.yml) checks for new revisions approximately every 15 minutes, builds and tests the game, and publishes a successful release. To publish sooner, select **Run workflow** on that workflow's Actions page. A failed check leaves the previous live release in place.

GitHub can delay scheduled runs and can disable public-repository schedules after 60 days without repository activity. If synchronization has been disabled, re-enable the workflow in the website repository's Actions tab and run it. The website's `.github/emergent-mathematics-source.json` records the exact imported source commit and per-file hashes.

The source was extracted from `dream-unity/Philosophy-of-intelligence` at commit `e78c704d42e70b591069d75cde5ae6882eef28a3`, game tree `11393387b4e0610df48781b435ebf63e00c7fad6`. The original game remains at `/emergent-mathematics/`. This repository preserves its mathematical code, source layout, curriculum and tests. The parent-site link uses the full website URL so it also works in an optional standalone preview.

## Run and verify

Use Node.js 20 or later. No package installation, API key or application-server dependency is needed.

```bash
npm run build
npm test
python3 -m http.server 8000
```

Open `http://localhost:8000/`. The root page redirects to the game in `emergent-mathematics/`, retaining query parameters and the URL fragment. A visible link remains available if automatic navigation does not run.

## Source layout

| Location | Purpose |
| --- | --- |
| `emergent-mathematics/` | Maintained game source, HTML, documentation and generated release assets. |
| `scripts/build-emergent-mathematics.mjs` | Validates JavaScript and builds content-addressed CSS and JavaScript assets. |
| `tests/emergent-*.test.cjs` | Mathematical, curriculum, interface-logic and release checks. |
| `.github/workflows/check.yml` | Runs the build and tests on pushes and pull requests. |
| `index.html` | Relative entry point for local serving or an optional standalone static preview. |

The source directory is retained so mathematical tests and authoring paths remain stable. Run the release builder after editing maintained CSS or JavaScript, then commit the changed source, generated assets and HTML together.

See [the game's documentation](emergent-mathematics/README.md) for the learning method, curriculum, implementation and coverage evidence.

## Website synchronization

The integration runs from the website repository and copies the **contents** of this repository's `emergent-mathematics/` into the main website's `emergentmathematics/` directory after verification. This serves the game directly at the website path above. Both this route and the existing hyphenated route are excluded from the website's service-worker cache.

The synchronization uses the public source repository and the website workflow's own scoped token, without adding a cross-repository personal access token. Scheduled checks run at minutes 8, 23, 38 and 53 of each hour; manual dispatch can also trigger an update. A source commit here does not by itself trigger a workflow in the other repository, so publication follows the synchronization run and a successful Pages build. Refer to the website workflow for release status. Make future game changes here: edits directly to the generated `emergentmathematics/` folder in the website repository are replaced by the next synchronization.

Serving the game on the same website origin preserves access to existing browser-local progress, whose storage key remains `poi.emergent-mathematics.v1`. A different page path does not itself change that key. The existing hyphenated route remains available.

Do not copy the website's `CNAME` into this repository or reassign its root custom domain. Standalone GitHub Pages hosting is optional and is not required for same-origin synchronization.

## Boundaries

The game is an original learning resource, not an official examination, qualification or grade predictor. Further Mathematics is a separate optional course. An unlisted URL and `noindex, nofollow` are discoverability settings, not access control.
