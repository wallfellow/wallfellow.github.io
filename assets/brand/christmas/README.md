# Wallfellow — Christmas brand

Two Christmas variants of the brand. Every file comes as SVG (text outlined, no font needed) and PNG at the same size as the year-round asset it replaces.

| Variant | Folder | Idea | Colors |
|---|---|---|---|
| **Holly** (A) | `holly/` | Straight color swap: mustard → holly red, cobalt → pine | holly `#B3242B` · pine `#1F4A33` · cream `#FAF7F2` · gold `#E9B949` (ornament cap only) |
| **Festive** (A+B) | `festive/` | Year-round mustard + cobalt kept, with red and green holly sprigs, snowflakes, stars and ornaments | mustard `#FBB323` · cobalt `#213293` · holly `#B3242B` · leaf `#2F8A4E` (on light) / `#4FB06C` (on cobalt) |

## What's in each folder

| Asset | Size | Holly | Festive |
|---|---|---|---|
| Wf rounded mark | 478×478 | `-wf-rounded-filled-holly`, `-pine` | `-wf-rounded-filled-mustard`, `-cobalt` |
| GitHub avatar | 1024 circle | `-github-circle-holly`, `-pine` | `-github-circle-mustard`, `-cobalt` |
| Wordmark lockups | 1024, square + circle | cream-on-holly, cream-on-pine, holly-on-cream, pine-on-cream | mustard-on-cobalt, cobalt-on-mustard, cobalt-on-cream, cream-on-cobalt |
| Etsy banner | 3360×840 and 1200×300, normal + quiet | ✓ | ✓ |
| Business card | 1050×600 front + back | ✓ | ✓ |
| Patterns | same tiles as `assets/brand/` | Memphis, graph, dots in pine and cream | Festive Memphis, graph, dots |
| Christmas playlist cover | 1024×1024 | `-playlist-cover` | `-playlist-cover` |

The Christmas playlist logo is a Wf ornament hanging from a string ("Let it hang"). The site uses the Holly cover.

## Regenerating

`tools/christmas-brand/` holds the generator. Needs Node and `rsvg-convert`.

```bash
cd tools/christmas-brand
npm install
npm run build   # writes to tools/christmas-brand/out/
```

## Playlist covers

`cover.js` makes a cover for any playlist in the same style. `classic` is the year-round mustard and cobalt look (Thanksgiving); `holly` and `festive` are the Christmas ornament.

```bash
node cover.js --style classic --kicker "Wallfellow" --title "January" --out ../../assets/playlists/wallfellow-january
```

Writes `.svg`, `.png` and a `.jpg` that fits Spotify's 256 KB cover limit. Long titles shrink to fit.
