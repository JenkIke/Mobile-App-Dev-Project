# TeeMetric

TeeMetric is an Android golf app for playing a round with GPS and keeping personal stats to improve both the long and short game. Golfers pick a nearby course, play it hole by hole on a satellite map, and mark each shot to see how far it went and how far is left to the pin. A caddie suggests a club from the golfer's own bag. Saved rounds feed a home dashboard, round history and score, putt and club-distance trends. Rounds are saved on the phone first, so the app works on courses with poor signal, and signed-in golfers get a cloud backup.

It is built with React Native, Expo (managed workflow) and TypeScript as a SAIT team course project (CPRG 303). See [ARCHITECTURE.md](ARCHITECTURE.md) for the stack, data model and navigation, and [SCOPE_CHANGES.md](SCOPE_CHANGES.md) for how the delivered app differs from the original plan.

## Team

**Stax Overflowers** (Group 6)

- Harderick Dhillon
- Evgeny Kutepov
- Isaac Jenkins
- Jedidiah Belayneh

Project board (Kanban): <https://github.com/users/JenkIke/projects/1/views/1>

## Prerequisites

- [Node.js](https://nodejs.org/) LTS
- The **Expo Go** app on an Android phone (from the Google Play Store)
- Optional: [Android Studio](https://developer.android.com/studio) with an Android emulator

## Getting started

1. Clone the repository and install the packages:

   ```bash
   git clone https://github.com/JenkIke/Mobile-App-Dev-Project.git
   cd Mobile-App-Dev-Project
   npm install
   ```

2. Copy `.env.example` to a new file named `.env.local` in the project root and fill in the two values:

   ```
   EXPO_PUBLIC_SUPABASE_URL=...
   EXPO_PUBLIC_SUPABASE_KEY=...
   ```

   For marking, the values are in our Brightspace submission. Team members can find them in the Supabase dashboard under **Project Settings → API Keys**. Use the **publishable** key (`sb_publishable_...`), never the secret or `service_role` key. Never commit `.env.local`.

3. Start the app:

   ```bash
   npx expo start
   ```

   Open Expo Go on your Android phone and scan the QR code shown in the terminal. Your phone and computer need to be on the same Wi-Fi network (if that doesn't work, try `npx expo start --tunnel`). To use an emulator instead, start it from Android Studio and press `a` in the terminal.

Expo only reads `.env.local` when the dev server starts. If you add or change it while the server is running, restart with `npx expo start --clear`. If the keys are missing, the app stops with a message saying so.

GPS features (course search, live distances, marking shots) work best on a real phone outdoors. An emulator can only use a fixed, pretend location.

## Backend setup (project admin only)

The shared Supabase project is already set up, so you don't need to do this to run the app. These steps are for setting up a new Supabase project.

1. In the Supabase **SQL Editor**, run each file in `supabase/migrations/` once, in date order:
   1. `20261202000000_course_access.sql`: which courses are public or private
   2. `20261206000000_course_access_calgary_labels.sql`: labels for Calgary courses
   3. `20261207000000_user_data.sql`: profiles, rounds, holes, clubs and saved courses, each protected so users can only see their own data
2. Deploy the `nearby-courses` Edge Function, which searches Google Places for the Play tab and keeps the Google key off the phone. The steps are in [supabase/README.md](supabase/README.md).

The shared project already has the `nearby-courses` function deployed, so `.env.local` only needs the two Supabase values above. `EXPO_PUBLIC_GOOGLE_PLACES_KEY` in `.env.example` is only for testing before the function is deployed.

## Using the app

- **Accounts:** create an account with email and password, or tap **Continue as guest**. Signed-in golfers stay signed in between launches.
- **Round tracking works at a limited set of courses.** Hole layouts come from OpenStreetMap and are bundled with the app (`assets/courses/course-holes.json`). There are currently 6, all in the Calgary area: Maple Ridge, Lynx Ridge, McKenzie Meadows, Confederation Park, Lakeview and McCall Lake. On the Play tab they have a yellow pin and a **Tracking** badge, and only they show **Start round**. Every other course can still be found, saved as a favourite and opened in Google Maps. To add courses, see `scripts/fetch-course-holes.mjs`.
- **Trying a round away from those courses:** in a development build (including Expo Go), tap **Test round** on the Play tab to play three short holes laid out where you are standing.
- **Playing a round:** on Round Setup, choose 18, Front 9 or Back 9 (18-hole courses). On Hole View, pick the club before tapping **Mark Shot** (the suggested club is already selected). After the ball is in, par 4s and 5s ask whether you hit the fairway. Round Summary has **Share Round**.
- **Club distances:** after a few tracked rounds, My Bag and Stats → Club distance show each club's GPS average from the shots you marked.
- **Adding a round by hand:** Stats → **Add a round** records a round played anywhere, hole by hole.
- **Distance units:** choose yards or metres on Profile → Edit Profile. Every golf distance in the app follows that setting.
- **Guest mode:** guests can try everything, but their rounds and clubs are lost when the app closes. Create an account to save them on the phone and back rounds up to the cloud.
- **Not available yet (future scope):** "Forgot password?", "Continue with Google" and "Continue with Outlook" on the Sign In screen are placeholders for planned features and show "This isn't available yet" when tapped. Swing recording and practice sessions are also future scope (see [SCOPE_CHANGES.md](SCOPE_CHANGES.md)).

## npm scripts

| Script              | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `npm start`         | Start the Expo dev server                       |
| `npm run android`   | Start the dev server and open it on Android     |
| `npm run lint`      | Check code with ESLint (Expo config)            |
| `npm run format`    | Format all files with Prettier                  |
| `npm run typecheck` | Check TypeScript types without building the app |
| `npm test`          | Run the unit tests in `/tests` (Jest)           |

Run `npm run lint`, `npm run typecheck` and `npm test` before opening a pull request.

## Project structure

```
/app          Screens and navigation (expo-router)
/components   Reusable UI components
/hooks        Custom hooks (location, nearby and saved courses)
/services     Auth, profile, rounds, bag and course data (Supabase and on-phone storage)
/utils        Distance, scoring, club suggestion and date helpers
/types        TypeScript types
/theme        Colour, type and spacing tokens (light and dark)
/assets       Images, icons and bundled course hole data
/scripts      Tool that builds the course hole data from OpenStreetMap
/supabase     Database migrations and the nearby-courses Edge Function
/design       Mockups, user flows and design exports (reference only)
/tests        Unit tests for the scoring, distance and club helpers
```

## Attributions

- **Course hole data:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). Fetched with the [Overpass API](https://overpass-api.de/) and checked on [Overpass Turbo](https://overpass-turbo.eu/). The credit is also shown in the app on the Round Setup, Hole View and Round Details maps.
- **Course search and maps:** [Google Places API (New)](https://developers.google.com/maps/documentation/places/web-service) and Google Maps, through [`react-native-maps`](https://github.com/react-native-maps/react-native-maps) (MIT). Directions open in the Google Maps app.
- **Icons:** [Ionicons](https://ionic.io/ionicons) (MIT), through [`@expo/vector-icons`](https://github.com/expo/vector-icons).
- **Backend:** [Supabase](https://supabase.com/) (Auth, Postgres and Edge Functions).
- **Framework and libraries:** [Expo](https://expo.dev/) and [React Native](https://reactnative.dev/) (MIT). Other packages are listed in `package.json`, each under its own licence.
- **Design:** mockups, user flows and the logo were made by the team in Figma (see `/design`). The app icon and splash image in `assets/images/` are rendered from the team logo (`design/assets/logo/logo-mark.svg`).

## AI disclosure

AI (Claude) was used to help combine golf course data from [Overpass Turbo](https://overpass-turbo.eu/) (OpenStreetMap) with the Google Maps API, and to help build the hole mapping functions.

AI was also used during Phase 3 for code review, debugging and development support, with our instructor's permission. A full log of that use is submitted separately with the project.

## Branching and pull requests

`main` stays stable: never commit to it directly. Create one branch per issue (e.g. `feature/<issue-number>-short-name`) and merge it through a pull request reviewed by a teammate. Put `Closes #<issue-number>` in the pull request description so the issue closes when it is merged.
