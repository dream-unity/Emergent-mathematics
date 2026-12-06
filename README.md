# Emergent Mathematics

The dedicated source repository for the Emergent Mathematics game associated with [Philosophy of Intelligence](https://www.philosophyofintelligence.life/).

- **Repository:** [dream-unity/Emergent-mathematics](https://github.com/dream-unity/Emergent-mathematics)
- **Website page:** [Emergent Mathematics](https://www.philosophyofintelligence.life/emergentmathematics/)

The game page is unlisted: absent from the website's homepage, main navigation and games directory. Its display name is **Emergent Mathematics**.

## Publication

The check workflow builds and tests each change to `main`, then publishes the checked flat artifact to `web-release`. Its `release.json` records the source commit and every payload file’s SHA-256. Both public spellings of the game URL mount that same release.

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

The website’s [Update site modules workflow](https://github.com/dream-unity/Philosophy-of-intelligence/actions/workflows/update-site-modules.yml) advances both gitlinks together and requests a Pages build. Configure the optional Actions secret `SITE_MODULES_TOKEN` in this source repository with Actions write access to the website repository for immediate workflow dispatch. With the secret absent, the website polls four times per hour and also accepts manual runs.

Serving the game on the same website origin preserves access to existing browser-local progress, whose storage key remains `poi.emergent-mathematics.v1`. A different page path does not itself change that key. The existing hyphenated route remains available.

Do not copy the website's `CNAME` into this repository or reassign its root custom domain. Standalone GitHub Pages hosting is optional and is not required for same-origin synchronization.

## Boundaries

The game is an original learning resource, not an official examination, qualification or grade predictor. Further Mathematics is a separate optional course. An unlisted URL and `noindex, nofollow` are discoverability settings, not access control.
