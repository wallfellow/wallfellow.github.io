# Wallfellow site

Minimal static brand presence for **Wallfellow** (“Let it hang”).

## Open locally

```bash
cd ~/Desktop/Hustle/wallfellow-site
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8765/](http://127.0.0.1:8765/).

## Layout

- `index.html` — homepage
- `about/` — About Us page
- `playlists/` — Spotify playlists page, one tile per playlist (covers in `assets/playlists/`)
- `pieces/` — catalog index, five listed pieces and one hidden piece
- `styles.css` — shared styles + brand CSS variables
- `assets/brand/christmas/` — Christmas brand variants (Holly and Festive); see its README

## Listed

| Name | Slug | SKU | Type |
|------|------|-----|------|
| Figure Drawing | `figure` | WF-04 | Framed original |
| Coffee | `coffee` | WF-02 | Framed original |
| Untitled Cafe & Bistro | `untitled` | WF-03 | Framed original |
| Konica Autoreflex TC with Soligor 28-80mm Zoom | `konica` | WF-S02 | shelf bits |
| Midcentury Kenmar Alligator Ashtray | `ashtray` | WF-S01 | shelf bits |

## Hidden (not linked, noindex)

Pages kept in `pieces/` but removed from the catalog until they have real photos, a checked price and an Etsy listing. To show one again, add its card back to `pieces/index.html` and remove its `robots` noindex tag.

| Name | Slug | SKU | Type |
|------|------|-----|------|
| 2x3 | `2x3` | WF-01 | Framed original pair |

No fake checkout — Etsy shop link stubs to **WallfellowShop**.

## Cache busting

Every page links `styles.css?v=YYYYMMDD`. When you change `styles.css`, bump that version in all HTML files, or browsers can show new pages with old styles:

```bash
sed -i -E 's#styles\.css\?v=[0-9]+#styles.css?v=NEWDATE#' index.html pieces/*.html
```

## Playlists

Newest first. To add one, copy a `<li>` in `playlists/index.html`, set the Spotify link, the name, the month and year it was made, and a square cover (~800px JPG) in `assets/playlists/`.

| Name | Month | Spotify |
|------|-------|---------|
| A Very Wallfellow Christmas | December 2026 | `1DldGM8uFLqYeq2XAoo9i0` |
| Wallfellow Thanksgiving | November 2026 | `7llLSOZeUAIC7IgCAZxfHd` |
