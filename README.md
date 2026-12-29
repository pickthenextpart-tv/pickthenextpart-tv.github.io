# Pick the Next Part

The website for watching pickthenextpart episodes. Plain HTML, no build step, hosted free on GitHub Pages.

## Add an episode
1. Put the video (.mp4, under about 10 MB) and poster (.jpg, 720x1280) in `media/`.
2. In `stories.json`, fill in that episode's `video`, `poster`, `length` and `choices`. An episode with an empty `video` shows as "Coming soon".
3. Commit. The site updates in about a minute.

`choiceAt` is the second when the A card appears. The A and B cards in the video become tappable then.

To let viewers jump straight to a different episode for each choice, set `next` in A and B to the `id` of that episode.
