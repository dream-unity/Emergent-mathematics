# Emergent Mathematics

The dedicated source repository for the Emergent Mathematics game associated with [Philosophy of Intelligence](https://www.philosophyofintelligence.life/).

- **Repository:** [dream-unity/Emergent-mathematics](https://github.com/dream-unity/Emergent-mathematics)
- **Website page:** [Emergent Mathematics](https://www.philosophyofintelligence.life/emergentmathematics/)

The game page is unlisted: absent from the website's homepage, main navigation and games directory. Its display name is **Emergent Mathematics**.

## Publication

Edit the game here on `main`. After the build and mathematical tests pass, the release workflow publishes the contents of `emergent-mathematics/` at the root of the `web-release` branch. Older, content-addressed assets from the original website are also available there for previously loaded pages.

The website mounts that release at both [the current address](https://www.philosophyofintelligence.life/emergentmathematics/) and [the original hyphenated address](https://www.philosophyofintelligence.life/emergent-mathematics/) using Git submodules. Its scheduled workflow checks for new release commits about every 15 minutes and can also be run manually. GitHub Pages fetches the pinned release when it builds the website. Both routes run on the same origin and use the same browser progress key, `poi.emergent-mathematics.v1`.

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
| `.github/workflows/check.yml` | Builds and tests the game and publishes successful main-branch releases. |
| `index.html` | Relative entry point for local serving or an optional standalone static preview. |

The source directory is retained so mathematical tests and authoring paths remain stable. Run the release builder after editing maintained CSS or JavaScript, then commit the changed source, generated assets and HTML together.

See [the game's documentation](emergent-mathematics/README.md) for the learning method, curriculum, implementation and coverage evidence.

## Original website material

The maintained game was initially extracted from `dream-unity/Philosophy-of-intelligence` at commit `e78c704d42e70b591069d75cde5ae6882eef28a3`. The remaining website-specific material was collected from `e6c1fcce0157fc0bb7622d7dd21c69133d5517c6`. The [design document](docs/DESIGN_AND_LEARNING_PURPOSE.md) describes the original learning method. The [website archive](archive/website/) preserves earlier assets, site-specific file variants and the retired copy-based publishing setup.

## Boundaries

The game is an original learning resource, not an official examination, qualification or grade predictor. Further Mathematics is a separate optional course. An unlisted URL and `noindex, nofollow` are discoverability settings, not access control.
