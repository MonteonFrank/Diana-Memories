# Diana-Memories

## Adding a large album

For albums with many photos, keep the same structure used by `2023/memories-2023`:

- Put the full-size images in one album folder.
- Add a matching `thumbs` folder with the same filenames.
- Create an album page with embedded JSON that uses `basePath`, `thumbsPath`, and a filename-only `images` array.
- Add the album link to `index.html` and to the matching year menu on the album pages.

## Deployment

The [Pages workflow](.github/workflows/deploy.yml) runs on pushes to `main` and can also be started manually from GitHub Actions. It builds and validates an artifact before deploying it to GitHub Pages.

- Sparse checkout includes `assets/` and year folders from `2000` through `2099`, with exceptions for older photos and the raw 2026 album folders. Add other source locations to the workflow's checkout patterns when needed.
- For the 2023–2025 galleries, matching thumbnails are published at the full-image URLs to keep the artifact small. The four excluded raw 2026 album folders use their optimized copies under `assets/images/2026/web/`.
- The artifact must be no larger than 950 MiB. Validation checks embedded gallery JSON and local HTML and gallery file references; external URLs are not checked.

To validate an already prepared artifact or run the validator tests locally:

```sh
python3 scripts/validate-deployment.py dist
python3 -m unittest scripts.test_validate_deployment -v
```

If validation fails, check the reported file paths and the sparse-checkout patterns before deploying.

## Building Diana's self-confidence

Every day, remind Diana that she is strong, smart, and beautiful. Encourage her to treat everyone with kindness.