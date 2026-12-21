# Pocket Planet

[Explore Pocket Planet](https://pocket-planet-openui.vercel.app/) · [Try Tokyo street food](https://pocket-planet-openui.vercel.app/#tokyo)

Type a topic and spin a tiny 3D planet made from web sources. Monid runs the search and plans the landmarks. OpenUI renders each stop as an interactive guide with quizzes, comparison tabs and links to the evidence. Visitors can generate planets without an account or API key.

![Japan in Bloom with five landmarks on an interactive globe](docs/planet.png)

Drag the globe or use the arrow keys, +, − and Home. Tap a landmark to explore it. Open the discovery count to revisit a place or download a 1440 × 1440 postcard.

## Run on your computer

Use Node 24 and npm. From this folder run the commands below.

```sh
npm ci
npm run build
npm start
```

Visit [Pocket Planet](http://127.0.0.1:4186). Use `npm run dev` during development. For an optional live connection, supply `MONID_API_KEY` in the Node process environment or run `node --env-file=.env.local server/main.js` after the build. Keep the key out of browser code and never use a VITE_ prefix. The local server binds to 127.0.0.1 and checks both the origin and a session token for searches. Keep this local development server private.

## Try it

- **Japan in Bloom** has a summit guess, temple market quiz, observation decks, changing tide and a blossom calendar.
- **Whale Song** includes an existing ten-second AI narration from the Internet Capsule project, created via Monid / MiniMax. It is a narrated story, not a field recording.
- **Alpine Express** follows the Swiss rail route.
- **台湾夜市小吃** replays a Chinese guide generated through Monid. The first three guides have hand-written activities based on saved Monid searches. All saved planets work without credentials.
- **Tokyo street food** features a quiz on rolled omelette skewers and a comparison of market snacks.
- **New planet** uses any short topic. Try “Northern lights in Iceland”. A new guide can branch into a related topic through Grow a related planet. Review the proposed topic and press Create planet to run it.

## What runs where

The server checks the Monid tool identity and price before each purchase. It searches via Tavily (basic, up to five results, estimated $0.008). It sends the topic, result titles and excerpts to Gemini via LiteScrape ($0.00015) for landmark names, source indexes, miniature types, block order, quizzes and comparison tabs. Estimated total $0.00815 for a new topic at the checked prices. Monid maxCost guards estimates. Consult Monid for final charges. No private data belongs in a topic.

The server validates the model response with Zod. A failed design retains the explicitly labeled source excerpts. The client compiles a bounded set of components to OpenUI Lang and uses the official @openuidev/react-lang Renderer. Inspect the program and sources in any guide. Generated facts can be wrong. The illustrative scene uses a library of original procedural 3D miniatures, not a geographic map. Three.js batches repeated meshes. A visited site adds a small pennant.

The local server coalesces identical searches during one session and limits the session to 100 distinct topics. Failed searches remain cached to avoid a second charge. Check billing before restarting to try again. Completed worlds and progress use browser local storage. Clearing site data removes custom worlds. Built-in links require the app at the same address. Custom planets can share a postcard or source list. No visitor account is required.

## Checks

`npm test` runs offline adapter, validation and scene tests. `npm run build` builds the client. The optional `node scripts/preview.js "topic"` runs a paid live check when the server key is provided. `scripts/seed.js` purchases only missing built-in search captures. No checks run at startup.

## Vercel

Deploy the repository root as a Vite project using Node 24. Set `MONID_API_KEY` as a sensitive Production environment variable and redeploy. Visitors enter only a topic. The server pays for new requests through the configured Monid account. Saved worlds, including [Tokyo street food](https://pocket-planet-openui.vercel.app/#tokyo), work without a key.

Each warm function instance combines repeated requests for the same topic and IP for one hour, including failed attempts. It allows up to six new attempts per IP per minute and 100 per instance per hour. Cold starts and parallel instances have separate counters. These limits do not set a global budget. Monitor usage in Monid.
