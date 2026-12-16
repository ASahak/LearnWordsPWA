# LearnWords

A PWA for building a personal vocabulary: save words with their translations, group them, and track which ones you've learned.

Built with Vue 3 (`<script setup>`), Vite, Pinia, Vue Router and Firebase (Auth + Firestore).

## Commands

```sh
npm install      # install dependencies (Node 20.19+)
npm run dev      # dev server with hot reload
npm run build    # production build into dist/
npm run preview  # serve the production build locally
npm test         # unit tests (Vitest)
npm run lint     # ESLint
```

Deploy with `firebase deploy --only hosting` (serves `dist/`).

## Data

Each user has one Firestore document at `users/{uid}`:

```js
{
  language: "en",                 // current language
  languages: ["en", "fr"],
  words:  { en: [{ en, arm, publication, isLearned, groupName, review? }], ... },
  groups: { en: ["food", "verbs"], ... },
}
```

`review` is added the first time a word is practised in the daily review:
`{ due, interval, ease, reps, lapses, introduced }` (timestamps in ms, `interval` in days). The scheduling
rules live in `src/lib/review.js`; a word becomes `isLearned` once its interval reaches 21 days.

All reads/writes go through `src/firebase/userDoc.js`. Writes run in transactions, only touch a single
field path (e.g. `words.en`), refuse to run on missing/malformed data, and may change a word list by at
most one item. `src/firebase/userDoc.test.js` covers these guarantees.
