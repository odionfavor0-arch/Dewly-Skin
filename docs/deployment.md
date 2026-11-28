# Deployment

## GitHub Pages (automatic)

1. Create a repository and push this folder to `main`.
2. In the repository: Settings → Pages → Source → **GitHub Actions**.
3. Each push runs `.github/workflows/ci.yml`. It rebuilds the dataset, runs the 35 checks, regenerates the flow spec, builds the site and publishes it.
4. The site appears at `https://<your-username>.github.io/<repository-name>/`.

The Vite config uses `base: './'`, so the site works under any repository name.

## Local

```bash
npm install
npm run dev
```

Python 3.11+ with `pandas` and `numpy` is needed only to rebuild the data (`npm run data`).

## Size note

`data/events.csv` (about 13 MB) and `data/dewly_skin.sqlite` (about 20 MB) are under GitHub's 100 MB file limit. Because the generator is deterministic, you can also leave them out of the repository (add them to `.gitignore`); CI rebuilds them on every run.
