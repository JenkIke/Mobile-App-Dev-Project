# ARCHITECTURE.md

> Living document. It describes the app as built. Changes from the original plan are recorded in the Change Log (section 12) and explained in [SCOPE_CHANGES.md](SCOPE_CHANGES.md).

## App Overview
**TeeMetric** is an Android golf app for playing a round with GPS, measuring shot distances and keeping personal stats for improving long and short game. Swing tracking with the phone's sensors and camera is planned as future scope.

## 1. Development Framework
**React Native with Expo (TypeScript)**

| Decision | Reason |
|---|---|
| React Native | One JavaScript/TypeScript codebase, large community, strong tutorials for development outside of the classroom, studied in class |
| Expo (managed workflow) | Ready-made modules for GPS, maps and storage, fast setup, easy testing on a real phone with Expo Go, studied in class |
| TypeScript | Catches errors early and makes code easier to review in pull requests, studied in class |

**Alternatives considered:** Flutter (strong performance, but the team has no experience), Ionic/Cordova (weaker sensor support and native feel).

## 2. Project Dependencies

| Purpose | Library | Notes |
|---|---|---|
| Navigation | `expo-router` | Bottom tabs plus stack screens, see sections 4 and 11 |
| GPS / location | `expo-location` | Nearby courses, live position during a round, marking shots |
| Maps | `react-native-maps` | Satellite course and hole maps, shot positions and distances (Google Maps on Android) |
| Course search | Google Places API (New) | Called from the `nearby-courses` Supabase Edge Function, so the key never ships in the app |
| Course hole data | OpenStreetMap (bundled JSON) | Tee, pin, fairway line, green and par for each hole; see section 6 |
| Local storage | `@react-native-async-storage/async-storage` | Rounds, bag, profile cache, saved courses, theme and login session, kept on the phone |
| Cloud backend | Supabase (`@supabase/supabase-js`) | Auth, Postgres with row-level security, Edge Functions; see sections 6 and 7 |
| Styling | Theme tokens in `theme/` through `useTheme()` | Colour, type and spacing tokens with light and dark values; see section 11 |
| Icons | `@expo/vector-icons` (Ionicons) | Included with Expo |
| Charts | Custom `components/LineChart.tsx` | Single-series line chart built from Views; no chart library |
| Animation and gestures | `react-native-reanimated`, `react-native-gesture-handler` | Sliding panels, bottom sheets, list transitions |
| Sliders | `@react-native-community/slider` | Club loft in My Bag |
| State management | React Context | Session, profile, bag, saved rounds and the active round each have a provider in `services/`. Revisit Zustand only if re-render issues appear |
| Date handling | `utils/date.ts` | Local `YYYY-MM-DD` dates and labels; no date library needed |
| Code quality | ESLint + Prettier | Consistent style, enforced in PR review |
| Unit tests | `jest` with the `jest-expo` preset | Tests for the calculation helpers in `utils/` (scoring, distances and units, club averages and suggestions, dates, profile validation) in `/tests`; run with `npm test` |

**Future scope (not installed):** `expo-sensors`, `expo-camera` and `expo-file-system` for swing tracking; `@testing-library/react-native` for screen tests.

## 3. Target Devices
- **Platform:** Android (the only required target)
- **Minimum version:** Android 8.0 (API 26); confirm against the Expo SDK version installed.
- **Test devices:** Our own phones using Expo Go, Android Studio emulators
- **Notes:** GPS testing must be done on a real phone outdoors, since emulators only have a fixed, pretend location. For testing away from a golf course, development builds have a **Test round** (three short holes laid out where the phone is) and a simulate mode on Hole View that moves "you" or the flag with a tap. The web preview shows placeholders instead of maps. iOS is out of scope for now, though React Native keeps that option open later.

## 4. Navigation Strategy
**Bottom tab navigation** with stacks for the round and for stats.

| Tab | Screens |
|---|---|
| **Home** | Greeting and handicap, nearest tracked course (when location is already allowed), Start Round, quick stats (average score, fairways, putts per round), recent rounds |
| **Play** | Select Course: nearby courses on a map and in a list, Favourites, Recent, filters, directions, Start round |
| **Bag** | My Bag: clubs with carry distance, loft and GPS average from marked shots; add, edit and remove clubs |
| **Stats** | Score, putts and club-distance trends, caddie insight, latest rounds; pushes Round History, Round Details and Add / Edit Round |
| **Profile** | Name, handicap, distance units, theme, data storage status, sign out or exit guest mode |

**Round stack** (shown over the tabs, tab bar hidden): Round Setup (course, layout, and 18 / Front 9 / Back 9 on 18-hole courses) → Hole View (one screen per hole) → Round Summary (with Share Round).

**Before sign-in:** Splash → Sign In or Create Account, or continue as a guest.

Rationale: golfers need quick access to the main areas, and during a round everything happens on one hole screen with the tab bar out of the way.

## 5. Hardware Integrations

| Hardware | Use | Library |
|---|---|---|
| **GPS** | Finds nearby courses. During a round, follows the golfer's position about once a second at the highest accuracy, shows distances to the pin and the green, and marks where each shot was played from. Distances use the Haversine formula (`utils/distance.ts`). | `expo-location` |
| **Camera** (future scope) | Record swing video for review | `expo-camera`, `expo-file-system` |
| **Accelerometer / gyroscope** (future scope) | Detect swing motion, tempo and consistency | `expo-sensors` |
| **Speaker / haptics** (stretch goal) | Audio or vibration cue when a swing is detected | `expo-haptics`, `expo-audio` |
| **Fingerprint / biometrics** (stretch goal) | Optional quick unlock of the app | `expo-local-authentication` |

**Known limits:** Phone GPS is typically accurate to a few metres, so very short shots have a larger percentage error. Hole View shows the current accuracy (for example "GPS ±4 m") and turns it orange when the signal is weak (worse than ±15 m). Distances are estimates, not rangefinder readings.

## 6. Database

**Approach: offline-first.** Golf courses often have poor signal, so data is written to the phone first. For signed-in users, each saved round is then uploaded to Supabase. When the app opens, rounds that didn't upload are sent and rounds saved on another phone are downloaded. The phone copy is the source of truth while playing; the cloud is a backup.

- **On the phone:** AsyncStorage, one list per account (rounds, bag, profile cache, favourite and recent courses, theme)
- **Cloud:** Supabase Postgres. Every user table has row-level security, so users can only read and write their own rows. Schema in `supabase/migrations/`.

**Cloud tables:**

| Table | Key fields | Used by the app |
|---|---|---|
| `profiles` | id (auth user), display_name, handicap, preferred_units, avatar_url | ✅ Profile |
| `rounds` | id, user_id, course_id, course_name, played_on, holes_played, tees, total_score, total_par, created_at, updated_at | ✅ Saved rounds |
| `hole_scores` | round_id, hole_number, par, yards, strokes, putts, fairway_hit, gir, picked_up, track (marked shots with the club used, and the pin, JSON) | ✅ Saved rounds |
| `course_access` | google_place_id, name, access (public, semi_private, private, unknown) | ✅ Play tab labels (read by the Edge Function) |
| `user_clubs` | user_id, club_id, carry_yds, loft | Created, not used yet: the bag is stored on the phone only |
| `saved_courses` | user_id, google_place_id, kind (favourite or recent), name, address, latitude, longitude | Created, not used yet: favourites are stored on the phone only |

**Relationships:** a user has one profile and many rounds; a round has many hole scores; each tracked hole keeps its marked shots in `track`. Clubs and saved courses belong to a user.

**Club averages from real shots:** each marked shot in `track` stores the club used (`clubId`), so no extra column is needed. A club's GPS average is the distance from each shot to the next one (or to the pin if it went in), over the last 10 tracked rounds, leaving out putts (`utils/clubStats.ts`). It is a total distance including roll, not carry.

**Future scope:** `swings` and `practice_sessions` tables for swing tracking.

**Distance units:** every golf distance (hole length, shot distance, club carry) is stored in yards. The app converts to the golfer's `preferred_units` (yards or metres, set on Profile) only where a distance is shown or typed in (`utils/distance.ts`, `useUnits()` in `services/profile.tsx`).

**Course hole data:** there is no course API with hole-by-hole layouts. Hole data (tee, pin, fairway line, green, par) comes from OpenStreetMap and is bundled with the app in `assets/courses/course-holes.json` (built by `scripts/fetch-course-holes.mjs`), so it works with no signal. A round can only be tracked on courses in that file (currently 6 in the Calgary area). The Play tab marks them with a yellow pin and a "Tracking" badge; every other course can still be found, saved and opened in Google Maps, and rounds played there can be added by hand.

## 7. Authentication
- **Provider:** Supabase Auth
- **Methods:** Email and password. **Future scope:** password reset, Google sign-in and Outlook sign-in. Their buttons stay on the Sign In screen as a placeholder for the planned feature and show "This isn't available yet" when tapped.
- **Session handling:** `supabase-js` keeps the session in AsyncStorage, so users stay signed in between launches. Tokens refresh only while the app is open. Protected route groups in `app/_layout.tsx` show the sign-in screens to signed-out users and the tabs to signed-in users and guests.
- **Guest mode:** Users can try the app without an account. A guest's profile preferences are saved on the phone, but their rounds and bag are kept in memory only and are lost when the app closes (Profile → Data storage says so). Creating an account saves rounds and clubs on the phone, and rounds are also backed up to the cloud. Guest data is not carried over when signing in.
- **Security:** No secrets in the repo. The app only holds the Supabase URL and **publishable** key, in `.env.local` (listed in `.gitignore`). Row-level security policies make sure users can only read and write their own data. The Google Places key is a Supabase secret used by the Edge Function, never shipped in the app.

## 8. AI Features

**Built (rule-based, no LLM):**

1. **Club suggestion** (Hole View): picks the shortest club in the golfer's bag that reaches the distance to the pin (or to the corner on a dogleg). For each club it uses the carry typed in My Bag first, then the club's GPS average once it has 3 or more measured shots, then a typical distance. The suggested club is preselected when the golfer marks a shot, and they can tap another. "Why this club?" explains the choice (`utils/clubSuggestion.ts`).
2. **Caddie insights** (Stats and Round Summary): one tip from the golfer's own rounds, such as frequent three-putts, the par type that costs the most strokes, or a low fairway rate (`utils/scoring.ts`).

These work with no signal and need no API key.

**Future scope: LLM feedback and round summaries**
- Calls would go through a Supabase Edge Function so the API key is never shipped inside the app.
- Only aggregated stats would be sent, never personal details such as email or exact location.
- Output would be labelled as an AI suggestion, and the app must work fully without it.
- Provider: Anthropic Claude API

## 9. Repository Structure

```
/app            Screens and navigation (expo-router); see section 11
/components     Reusable UI components (*.web.tsx versions show placeholders for maps in the browser)
/hooks          useLiveLocation, useNearbyCourses, useSavedCourses
/services       Session, profile, bag, rounds, active round, course search and course hole data
/utils          Distance and units, scoring and insights, club suggestion, dates, confirm dialogs
/types          TypeScript types (round, profile)
/theme          Colour, typography and spacing tokens; ThemeProvider and useTheme()
/assets         Images, icons and bundled course hole data (assets/courses)
/scripts        fetch-course-holes.mjs: builds the course hole data from OpenStreetMap
/supabase       Database migrations and the nearby-courses Edge Function
/design         Mockups, user flows and design exports (reference only, never imported)
/tests          Unit tests for the helpers in /utils (Jest)
ARCHITECTURE.md
README.md
SCOPE_CHANGES.md
```

## 10. Risks and Open Questions

| Risk | Mitigation |
|---|---|
| GPS accuracy on short shots | Show distances as estimates, show the current GPS accuracy, flag weak signal |
| Poor course connectivity | Offline-first storage; course hole data bundled with the app; uploads retried on the next launch |
| Only some courses have hole data in OpenStreetMap | Bundle the courses that do and mark them on the Play tab; rounds elsewhere can be added by hand; more courses can be added with `scripts/fetch-course-holes.mjs` |
| Google Places costs money per search | Budget alert on the Google Cloud project; the key is restricted to Places API (New) and kept in the Edge Function |
| The Edge Function is deployed without JWT checks (so guests can search) | Anyone with the publishable key can call it, so the budget alert matters; it only returns public course data |
| Supabase free-tier limits (pausing after inactivity, built-in email sending limits) | Fine for the course project; keep the project active before demos; custom SMTP if email features are added |
| Two-way phone/cloud sync is complex | The phone is the source of truth; the cloud is a one-way backup plus download on a new phone |
| Swing detection from phone sensors may be unreliable | Swing tracking moved to future scope; spike before building it |
| AI feature costs and key security | Rule-based insights today; any LLM call goes through an Edge Function with aggregated data and rate limiting |
| Scope too large for the timeline | Core scoring and distance first; swing tracking and AI staged after (see SCOPE_CHANGES.md) |

## 11. UI Design and Front-End Structure

**Design source:** Screens, components and tokens are designed in Figma. Reference exports are kept in `/design`. The rules for changing a design are in the team charter under "Design workflow".

**Theme and tokens:**
- **Colour tokens** (`bg`, `surface`, `primary`, `accent`, `danger` and so on) are defined once in `theme/colors.ts` and read in components through `useTheme()`. Raw hex values are not used in components. Two changes from Figma for contrast (WCAG AA, 4.5:1 for small text): the light `warning` is `#BF360C` instead of `#E65100`, and the weak-GPS label on the dark map pill uses a lighter `onMapWarning` (`#FFB74D`) in both themes.
- **Touch targets:** every button is at least 48 × 48 dp; controls drawn smaller (chips, text links, map buttons) get the rest from `hitSlop`.
- **Light and dark:** Each token has a light and a dark value. The app follows the phone's colour scheme by default, and Profile → Appearance can force light or dark (saved on the phone). Switching theme changes token values, never token names.
- **Type scale:** Named text styles in `theme/typography.ts`, from the Figma scale: `display` (34 Bold), `title` (28 Bold), `heading` (18 Semi Bold), `body` and `caption`, plus `score`, `sectionTitle`, `subtitle`, `label`, `small`, `micro`, `badge` and `overline` added during the build.
- **Spacing and radii:** Spacing follows an 8 pt grid (`space(n)`), screens use 24 pt padding, and corner radii use the 12 / 14 / 16 / 24 scale (`theme/spacing.ts`).

**Components:** Shared UI components live in `/components`, named after their Figma component where there is one:

| Figma component | Code |
|---|---|
| `Button`, `Chip`, `Input`, `RoundRow`, `CourseCard`, `Stat`, `Avatar` | Same name |
| `BackButton` + `NavTitle` | `BackHeader` |
| `TabBar` | `NavBar` |
| `Toggle` | `ThemeToggle` (System / Light / Dark) |
| `ClubOption`, `ClubRow` | `ClubSheet` (choose and edit clubs) and the rows in My Bag |
| `Conditions` | Not built (needs a weather source; future scope with Caddie Advice) |

Components added during the build: `ClubPicker`, `ConfirmDialog`, `CourseFilterSheet`, `CourseLegend`, `CourseMap`, `CourseOverviewMap`, `GreenDistances`, `HoleComplete`, `HoleMap`, `ShotMap`, `InsightCard`, `LineChart`, `Logo`, `ProfileSection`, `ScoreGrid`. `ClubPicker`, `GreenDistances` and `HoleComplete` are parts of Hole View, moved out of the screen file so each part can be read on its own.

Figma variants become props, for example `<Button variant="primary | secondary | accent">`. Screens are built from these components rather than new styled views.

**Navigation:** Expo Router, with file-based routes in three groups:

```
app/
  _layout.tsx  protected groups: signed-out users see (auth), everyone else the tabs
  (auth)/      splash, sign-in, create-account
               -> stack, no tab bar
  (tabs)/      index (Home), play (Select Course), bag (My Bag), stats/, profile
               -> bottom tabs
               stats/ has its own stack: index, history (Round History),
               round/[id] (Round Details), edit (Add / Edit Round)
  round/       setup, hole/[number], summary
               -> stack shown over the tabs, tab bar hidden
```

- The in-round screens are outside the `(tabs)` group, so the tab bar is hidden for the whole round.
- Finishing a round goes to Round Summary, and Done returns to the Play tab with `router.dismissTo`, so Back does not reopen a finished round.

**Icons:** Ionicons from `@expo/vector-icons`.

| Rule | Value |
|---|---|
| Inline icons | 20 |
| Navigation and tabs | 24 |
| State | Outline when inactive, filled when active |
| Accessibility | Every icon-only button has an `accessibilityLabel` and a touch target of at least 48 × 48 dp |

**Assets:**
- `/assets` holds the images bundled with the app (logo, app icon, splash) and the course hole data, and is referenced from code and `app.json`.
- `/design` holds reference material only (mockups, flows, standards, source files) and is never imported by code.

**Decisions log entries:**
> **2026-11:** Adopted the Figma design system. Tokens with light and dark values; in-round screens are a separate stack with the tab bar hidden; one shared component per Figma component.
>
> **2026-12:** Tokens are implemented as typed theme objects through `useTheme()` instead of NativeWind. Round History and Round Details moved into the Stats tab stack. Mark Shot and Caddie Advice are part of Hole View.

## 12. Change Log

| Date | Change | Decided by |
|---|---|---|
| 2026-10-13 | Initial architecture draft | Team |
| 2026-10-15 | Reconciled with team charter. Decided: expo-router, NativeWind, React Context, react-native-gifted-charts. Swing tracking uses sensors and camera (both core; videos stay on the phone). Added `practice_sessions` table and putts per hole. Min Android version set. Added technical risks. | Isaac Jenkins consulting the team |
| 2026-11-10 | Reconciled with team charter. Design updates now included. | Isaac Jenkins |
| 2026-12-08 | Phase 3 scope changes. **Units:** the yards / metres setting now applies to every golf distance (stored in yards, converted for display and input). **Guests:** rounds and bag are memory-only and lost when the app closes, rather than saved locally as planned in §7; Profile now says so. **Course data:** round tracking is limited to the courses bundled from OpenStreetMap (6 in Calgary), marked on the Play tab. **Auth:** password reset and Google / Outlook sign-in moved to future scope; their buttons remain as placeholders. | Isaac Jenkins |
| 2026-12-08 | Rewrote the document to describe the app as built. **Backend:** Firebase replaced by Supabase (Auth, Postgres with row-level security, Edge Functions) in §2, §6, §7, §8, §10. **Storage:** `expo-sqlite` replaced by AsyncStorage on the phone with upload to Supabase (§6); session kept by `supabase-js` instead of `expo-secure-store` (§7). **Styling:** NativeWind replaced by theme tokens through `useTheme()`; components in `/components` (§11). **Charts:** custom `LineChart` instead of `react-native-gifted-charts`; `date-fns` not used (§2). **Navigation:** tabs are Home, Play, Bag, Stats, Profile; History and Details in the Stats stack; Mark Shot and Caddie Advice part of Hole View; no separate Scorecard screen during a round (§4, §11). **AI:** rule-based club suggestions and insights built; LLM moved to future scope (§8). **Swing tracking:** moved to future scope (§2, §5, §6). Reasons in SCOPE_CHANGES.md. | Isaac Jenkins |
| 2026-12-08 | Phase 3 features. **Clubs:** each marked shot stores the club used in `track`; GPS club averages shown in My Bag and Stats and used by the club suggestion (§4, §6, §8). **Rounds:** Round Setup offers 18 / Front 9 / Back 9; fairway hit asked on par 4s and 5s during a tracked round; Round Summary has Share Round. **Home:** shows the nearest tracked course (§4). | Isaac Jenkins |
| 2026-12-08 | Code quality and design pass. **Tests:** Jest with `jest-expo`, unit tests for the `utils/` helpers in `/tests` (§2, §9). **Theme:** darker light-mode `warning` and a new `onMapWarning` token for contrast; 48 dp touch targets (§11). **Components:** `ClubPicker`, `GreenDistances` and `HoleComplete` moved out of Hole View (§11). | Isaac Jenkins |
