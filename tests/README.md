# tests

Unit tests run with Jest and the `jest-expo` preset. Run them with:

```bash
npm test
```

| File                       | What it checks                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| `distance.test.ts`         | GPS distances (Haversine), yards / metres conversion and round trips, distance labels, on-green check   |
| `scoring.test.ts`          | Round totals, score to par, fairways and greens, best hole, stats across rounds, share text, round tips |
| `clubs.test.ts`            | Club averages from marked shots, and the caddie's club choice and explanation                           |
| `date-and-profile.test.ts` | Calendar date helpers and Edit Profile validation                                                       |
| `helpers.ts`               | Builders for test rounds, holes and shots (not a test)                                                  |

Name new test files `<thing>.test.ts`. Import `describe`, `it` and `expect` from `@jest/globals` (TypeScript 6 doesn't load global test types by itself). The `@/` import alias works the same as in the app.
