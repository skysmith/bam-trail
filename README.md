# BAM Trail

Retro single-player browser game about a brick-collection recovery road trip. Drive to Oregon, build proof, manage heat, and decide whether public pressure helps or hurts.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173/`.

## Contribute

GitHub: https://github.com/skysmith/bam-trail

## Commands

```bash
npm test
npm run build
```

## Deploy

The app is a static Vite build and can be deployed directly to Vercel.

```bash
vercel --prod
```

## Play

- `START RUN` begins the one-player trip.
- Number keys activate the four visible actions.
- `F` opens the case file.
- Keep `GAS`, `CASH`, and `NERVE` alive.
- Build `PROOF`.
- Keep `HEAT` low.

## Art

The vignette art is a 4x2 SVG atlas sliced by a clipped image in `PixelVignette`. Keep `preserveAspectRatio="none"` on the atlas SVG so each frame lines up with the wide CRT viewport.

## License

MIT. See [LICENSE](./LICENSE).
