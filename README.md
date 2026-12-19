# Giuliano Vitale · Brain portfolio

Open this folder in Codex. Open index.html in a browser or run
`python3 -m http.server 8000 --bind 127.0.0.1` here and visit http://127.0.0.1:8000/.
There is no build step or dependency installation.

- index.html contains text, links and media references.
- style.css controls layout and colors.
- atlas.js renders the brain and handles tour navigation, motion preferences and simulator playback.
- mesh.js contains the geometry. gallery.js opens photos and charts.
- photos/ contains personal images. results/ contains TRIBE and MRI figures.
- videos/neural-circuit-simulator.mp4 is the only video. Replace it in place to update the demo.
- chinese-thoughts.pdf is the puzzle.

## Private GitHub setup

From the extracted folder with Git and GitHub CLI installed, sign in using
`gh auth login` and check the active account with `gh auth status`.
If starting from the ZIP, run the following commands once.

```sh
git init -b main
git add .
git commit -m "Import brain portfolio"
gh repo create brain-portfolio --private --source=. --remote=origin --push
```

The repository contains personal media. Hosting is a separate decision.
