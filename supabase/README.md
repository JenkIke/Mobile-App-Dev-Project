# supabase

Server-side code that runs on Supabase, not in the app.

| Path                        | What it is                                                                                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `migrations/`               | SQL that creates our tables. Run each file once in the SQL Editor (or `supabase db push`).                                                                                         |
| `functions/nearby-courses/` | Edge Function behind the Play tab: finds up to 60 golf courses near the phone with Google Places and returns them verified first (public, semi-private, private), then unverified. |

## How the course search works

1. The app sends the phone's position and the search distance the golfer picked in Filters (5, 10, 25 or 50 km).
2. The function calls Google Places (New) **Text Search** for `golf_course` places. Nearby Search was used at first, but it never returns more than 20 results; Text Search pages up to 60 (3 requests of 20). Google returns the closest courses first, so when there are more than 60 only the farthest are left out.
3. It drops closed courses and anything outside the chosen distance.
4. It looks up each course's public/private label in the `course_access` table and adds new courses there as `unknown`.
5. It returns the list sorted verified first. The app sorts again by distance within each group.

The Google key stays on Supabase as a secret, so it is never in the app.

## One-time setup (project admin)

Needs admin access to the Supabase project. Teammates who only have `.env.local` can't do these steps.

1. **Google Cloud:** create a project with billing turned on, enable **Places API (New)**, and create an API key. Restrict the key to _Places API (New)_ only. Set a budget alert; each search is up to 3 Text Search requests.
2. **Table:** in Supabase open **SQL Editor**, paste `migrations/20261202000000_course_access.sql` and run it. Without it, courses still load but all show as Unverified.
3. **Deploy the function** from the latest `main` (needs the [Supabase CLI](https://supabase.com/docs/guides/cli); `npx supabase` works without installing it):

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>      # the id in your Supabase URL
   npx supabase secrets set GOOGLE_PLACES_KEY=<your-google-key>
   npx supabase functions deploy nearby-courses --no-verify-jwt
   ```

   `--no-verify-jwt` is needed because guests are not signed in to Supabase. It also means anyone with the publishable key can call the function, which is why the budget alert matters.

   **No CLI?** The same can be done in the dashboard: **Edge Functions → Deploy a new function → Via editor** (name it `nearby-courses`, paste `functions/nearby-courses/index.ts`, then turn off **Enforce JWT verification** in its settings), and add the key under **Edge Functions → Secrets**.

## After it is deployed

- Everyone deletes `EXPO_PUBLIC_GOOGLE_PLACES_KEY` from their `.env.local` and restarts with `npx expo start --clear`. The app switches to the function automatically; no code change.
- `.env.local` still needs `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY`.

## Testing before it is deployed (temporary)

With `EXPO_PUBLIC_GOOGLE_PLACES_KEY` in `.env.local`, development builds call Google directly from the phone with the same search (`services/courses.ts`). In this mode the public/private labels come from a short test list of Calgary courses in that file, not from Supabase; check them before copying any into the table. The key is bundled into the app, so use it only on your own machine and remove it once the function is live.

## Marking courses public or private

Google does not say whether a course is public or private. Every course the function finds is added to the `course_access` table as `unknown`. In **Table Editor → course_access**, change `access` to `public`, `semi_private` or `private`. The function never overwrites a value you set.