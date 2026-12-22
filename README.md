# Wormie & Friends Adventures

**An illustrated storybook library for families reading aloud with children ages 3–7.**

[Explore the bookshelf](https://wormiebooks.wynnsolutionsmyanmar.com/) · [Open a sample story](https://wormiebooks.wynnsolutionsmyanmar.com/#read/01/cover)

![Desktop view of Wormie’s illustrated bookshelf](https://raw.githubusercontent.com/HeinThuraWynnn/wormiebooks/main/docs/bookshelf.png)

## Product scope

Wormie brings seven books and 140 illustrated scenes into a single reading experience. Families can browse a visual bookshelf or use the list view, share a link to a scene, and resume reading in the same browser. The interface supports English and Burmese. The stories are written in English.

| Book | Edition |
| --- | --- |
| [Wormie and the Moon That Lost Its Light](https://wormiebooks.wynnsolutionsmyanmar.com/#read/01/cover) | Full |
| [Wormie and the Secret City of Nuts](https://wormiebooks.wynnsolutionsmyanmar.com/#read/02/cover) | Full |
| [Wormie and the Littlest Bell](https://wormiebooks.wynnsolutionsmyanmar.com/#read/03/cover) | Preview |
| [Wormie and the Christmas Squeeze](https://wormiebooks.wynnsolutionsmyanmar.com/#read/04/cover) | Full edition (20 story pages) |
| [Wormie and the Wheels in the Wheat](https://wormiebooks.wynnsolutionsmyanmar.com/#read/05/cover) | Full edition (20 story pages) |
| [Wormie and the Little Blue Globe](https://wormiebooks.wynnsolutionsmyanmar.com/#read/06/cover) | Full edition (20 story pages) |
| [Wormie and the Garden That Buzzed](https://wormiebooks.wynnsolutionsmyanmar.com/#read/07/cover) | Full edition (20 story pages) |

## Architecture

### From manuscript to static site

The publishing challenge is keeping three editions of each story in sync. `website.py` reads the shelf selection and uses `wormie.py` to render each book. Changing a line in the manuscript updates the browser and both ebook editions on the next site build.

```mermaid
flowchart TD
    Sources["Manuscripts, illustrations and templates"] --> Render["wormie.py · validate and render"]
    Config["shelf.json · selection and introductions"] --> Build["website.py · assemble library"]
    Render --> Build
    Build --> Data["library.js · stories and navigation"]
    Build --> Art["Pillow · WebP pages and thumbnails"]
    Build --> EPUB["EPUB"]
    EPUB --> Convert["convert.py · Calibre"]
    Convert --> Kindle["AZW3"]
    UI["web/ · HTML, CSS and JavaScript"] --> Site["dist/web/"]
    Data --> Site
    Art --> Site
    EPUB --> Site
    Kindle --> Site
    Site --> Zip["Wormie-web.zip"]
    Site -->|Manual release| Pages["GitHub Pages"]
```

The builder prepares the entire collection in a temporary directory. If a book fails validation or conversion, the previous site stays in place. Publishing is a separate step.

### Inside the browser

```mermaid
flowchart LR
    Data["library.js"] --> App["app.js · catalog and preferences"]
    App --> Shelf["shelf.js · pull and open a book"]
    Shelf -->|Select book| Route["reader.js · URL routing"]
    Link["Shared link"] --> Route
    Route --> Reader["Page viewer"]
    Art["WebP illustrations"] --> Reader
    Reader -->|Read aloud| Voice["Pre-generated WebM / Opus"]
    Reader <-->|Reading position and text size| Store["localStorage"]
    App <-->|Favorites, language and theme| Store
```

- **Share a scene.** A link such as [Book 01, scene 5](https://wormiebooks.wynnsolutionsmyanmar.com/#read/01/5) opens through the same HTML entry point as the shelf. The browser resolves the URL fragment, so the host needs no per-page routes.
- **Read at your own pace.** Touch gestures, page corners and arrow keys control page turns. Reduced motion settings let readers skip animations. Read-aloud plays a pre-generated English WebM / Opus clip for the current page.
- **Resume without an account.** Progress and preferences stay in the current browser. Clearing site data removes them, and they do not sync across devices.

## Engineering decisions

| Decision | Operational consequence |
| --- | --- |
| Build the website and ebook editions from the same manuscripts | Editorial changes enter through one source. Every content release requires a rebuild and verification of the formats being published. |
| Serve static HTML, CSS, JavaScript and WebP on GitHub Pages | Production has no application server or database to operate. The release consists of a reviewed set of generated files. |
| Store reader state in `localStorage` | Progress, favorites and preferences require no account. State is scoped to the current browser and origin and can be lost when site data is cleared. |
| Generate narration with Kokoro before publishing | The reader requests only the current page’s WebM / Opus file when the speaker button is pressed. |
| Use URL fragments for scene links | The browser resolves links through the shared HTML entry point. The static host needs no per-scene routing. |

## Source workspace and deployment

The authoring workspace contains the sources and build tooling. The GitHub Pages repository contains the generated website and this project overview.

| Workspace path | Responsibility |
| --- | --- |
| `books/NN/` | Manuscript JSON, artwork, metadata, artwork manifest and book-specific XHTML |
| `templates/` | Shared publication layouts |
| `shelf.json` | Catalog order, featured artwork, preview flags and introductions |
| `web/` | Browser interface source |
| `wormie.py`, `website.py`, `convert.py` | Validation, publication rendering, website assembly and Kindle conversion |
| `dist/web/` | Generated website, catalog payload, WebP artwork and ebook downloads |

## Build and preview

Run these commands from the authoring workspace with Python 3.9+, Google Chrome and Calibre installed. The Python dependencies are listed in `requirements.txt`. Calibre’s `ebook-convert` must be discoverable or supplied through `EBOOK_CONVERT`. Narration generation needs Node.js 20+ and downloads the Kokoro model on its first run. Generated clips are reused from `dist/narration/` when their source text is unchanged.

```sh
python3 -m pip install -r requirements.txt
python3 -m unittest
python3 wormie.py check
python3 wormie.py build
python3 wormie.py verify
npm ci --prefix narration
python3 narration.py
python3 website.py
python3 check_web.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist/web
```

Open [the local preview](http://127.0.0.1:8765/). For publication layout and Kindle conversion checks, use `check_layout.py` and `check_azw3.py` in the authoring workspace. Verify the download on a target reader before distribution.

## Release ownership

| Responsibility | Completion criteria |
| --- | --- |
| Editorial review | Confirm the manuscript, illustration order, alternative text, metadata and preview label. |
| Engineering verification | Validate the collection and exercise the shelf and reader on mobile and desktop viewport sizes. Check any ebook formats included in the release. |
| Publishing | Review the generated file diff, preserve the hosting configuration, and publish the intended files to the Pages branch. |
| Post-release verification | Open the live shelf, a scene link and the published downloads. If a release needs to be withdrawn, revert its deployment commit and verify the restored site. |

For a new volume, follow `NEW_BOOK.md` in the authoring workspace, add its catalog entry in `shelf.json`, and rebuild. `WEBSITE.md` documents the deployment procedure.
