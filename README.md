# Pick the Next Part

The website for watching pickthenextpart episodes: https://pickthenextpart-tv.github.io

Plain HTML, no build step. Everything shown comes from `stories.json`. The site updates about a minute after a push to `main`.

## Add the first episode of a story
1. Pull first, because other stories may have been added since.
2. Put these in `media/`, named after the story id:
   - `story-id-1.mp4`: the episode, under about 10 MB (`ffmpeg -i in.mp4 -c:v libx264 -preset slow -crf 25 -tune animation -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart out.mp4`)
   - `story-id-1.jpg`: the cover, 720x1280
   - one square portrait per character, 160x160 PNG
   - `story-id-a.png` and `story-id-b.png`: the two choice pictures, about 146x72
   - optional `story-id-room.png`: a wide background, 640x400. Leave `room` out and set `wall` to a dark colour if there is none.
3. In `stories.json`, find the story by `id` (or add one) and fill in the same fields as `room-for-rent`. Change only that story.
4. Open the site locally with a server that supports range requests, play the episode, and pick A and B before pushing.

A story with no finished episode shows as "Coming soon". So does an episode with an empty `video`.

## Fields worth knowing
- `choiceAt`: the second when the A card appears. The A and B cards in the video become tappable then, so keep them where the episode kit puts them.
- `next` inside A or B: the `id` of the episode that choice leads to. Leave it empty while votes are open.

## Links
- A story: `https://pickthenextpart-tv.github.io/#room-for-rent`
- One episode: `https://pickthenextpart-tv.github.io/#room-for-rent-2`
