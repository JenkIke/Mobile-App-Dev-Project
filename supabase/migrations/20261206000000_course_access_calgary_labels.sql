-- Public / semi-private / private labels for Calgary-area golf courses.
-- Researched 2026-12-07 from each course's website or a golf directory (source on each line).
-- Run once in Supabase -> SQL Editor. Only rows still 'unknown' are changed, so labels set by
-- hand are never overwritten. Courses that are not real courses (simulators, ranges, shops) or
-- that couldn't be confirmed are left as 'unknown'.

-- Blue Devil Golf Club: public. Directory lists it as a public 18-hole course in SE Calgary (Chaparral Valley) with a 9-hole par-3. Official site not checked: please confirm
--   Source: https://www.golfn.com/courses/canada/alberta/blue-devil-golf-course
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJ9xFtP_WdcVMRMwGiKTuPi58' and access = 'unknown';

-- Calgary Golf & Country Club: private. Private club founded in 1897; members and their guests only
--   Source: https://www.golfpass.com/courses/26205-calgary-golf-and-country-club/
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJr2mDYq1xcVMRofbLlJJ3Ul8' and access = 'unknown';

-- Canyon Meadows Golf and Country Club: private. Shareholder-owned private club with a membership waitlist; guests only with a member
--   Source: https://canyonmeadowsgolf.com/wp-content/uploads/2026/04/CMGCC-Guest-Information-26.pdf
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJueiqaap2cVMRwxdQIOA6-So' and access = 'unknown';

-- Carnmoney Golf & Country Club: private. Official site calls it a member-owned, private club
--   Source: https://carnmoney.squarespace.com
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJHRU91ZGecVMRQT-yZG9yaF8' and access = 'unknown';

-- Confederation Park Golf Course: public. City of Calgary course booked through the City's public tee-time system
--   Source: https://calgary.ca/rec-locations/golf/confederation-park-hours.html
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJxQiZLp1vcVMRN_ydB0OO8BQ' and access = 'unknown';

-- Cottonwood Golf & Country Club: private. Membership page says private club. One review mentions public times on GolfNow: please confirm
--   Source: https://www.cottonwoodgcc.com/membership
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJWT3ZmDCDcVMRd9uKXDWiBcI' and access = 'unknown';

-- Country Hills Golf Club: private. Both courses (Talons, Ridge) are for members; Golf Canada lists it as Private
--   Source: https://countryhills.ab.ca/pages/membership-opportunities
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJbV7B6WRmcVMRs2FwJUhD0rI' and access = 'unknown';

-- Crystal Ridge Golf Club: public. Okotoks family golf centre, tee times bookable online by anyone. Official site not checked
--   Source: https://golfscape.com/canada/alberta/calgary/crystal-ridge-golf-club
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJGRvdC8CZcVMR8qhvtSHAGv4' and access = 'unknown';

-- Eaglequest Golf @ Douglasdale - EQ Bar and Grill: public. Public 18-hole par-60 course in SE Calgary
--   Source: https://travelalberta.com/listings/eaglequest-douglasdale-golf-course-10781
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJHwAAc2x3cVMRsXe90nKAzPo' and access = 'unknown';

-- Elbow Springs Golf Club: semi_private. Members guide: a set number of daily tee times go to the public, bookable 7 days ahead
--   Source: https://www.elbowsprings.com/_files/ugd/57bae5_8333a55d1fe44de788eaab3f873c0151.pdf
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJRRfxNHptcVMRy0KU2eNV1ik' and access = 'unknown';

-- Fox Hollow Golf Course: public. Directory lists it as Fox Hollow Public Golf Course, daily fee, NE Calgary. Official site not found: please confirm
--   Source: https://golfshake.com/course/view/28563/Fox_Hollow_Public_Golf_Course.html
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJp6AjJhxlcVMRYdqLqm3ww58' and access = 'unknown';

-- Heatherglen Golf Course: public. Official site: Public Golf Course Near Calgary, public tee-time booking
--   Source: https://www.heatherglengolf.com/
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJW59phUJ5cVMRL8Qf2b1ryZg' and access = 'unknown';

-- Heritage Pointe Golf Club: semi_private. Official site calls it semi-private, with memberships and public tee times
--   Source: https://www.heritagepointe.com/
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJbZgUe82dcVMRDBqQUurdovQ' and access = 'unknown';

-- Lakes of Muirfield: semi_private. Members book first; limited public tee times 5 days ahead
--   Source: https://muirfieldlakes.com
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJFbnEyV3Qc1MRvDaUNNkyJE0' and access = 'unknown';

-- Lakeside Golf Club: semi_private. Chestermere equity club with public times on GolfNow and TeeOff
--   Source: https://www.golfpass.com/courses/26257-lakeside-golf-club/
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJ6fVoOqx9cVMRbxf182Bj2dY' and access = 'unknown';

-- Lakeview Golf Course: public. City of Calgary 9-hole public course
--   Source: https://calgary.ca/rec-locations/golf/lakeview-bookings.html
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJSUJZVaRxcVMRP2eQuej7Fpo' and access = 'unknown';

-- Lynx Ridge Golf Club: public. Golf Canada lists it as Public; online booking through Chronogolf
--   Source: https://www.golfcanada.ca/golf-facility/lynx-ridge-golf-club-en/
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJ8bEuwmFpcVMR5R7rpYG8A3Q' and access = 'unknown';

-- Maple Ridge Golf Course: public. City of Calgary course; tee times through the City's public booking system
--   Source: https://www.calgary.ca/csps/recreation/golf-courses/maple-ridge/maple-ridge-course-information-and-hours.html
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJx--FCix3cVMRtaYLhLtCAQQ' and access = 'unknown';

-- McCall Lake Golf Course: public. City of Calgary 18-hole course
--   Source: https://calgary.ca/rec-locations/golf/mccall-lake-hours.html
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJ__XIvgJlcVMRXU_UjupWW5Q' and access = 'unknown';

-- McKenzie Meadows Golf Club: public. Daily-fee course with online public booking; sells season passes, not memberships
--   Source: https://www.mckenziemeadows.com
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJ8SFM_kl2cVMRwGiOulI8Jtw' and access = 'unknown';

-- Oxbow Country Golf Course: public. 9-hole course near Strathmore, open for booking to all players
--   Source: https://oxbowcountrygc.ca
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJUyQS0UrMc1MR96NJmEKvWTw' and access = 'unknown';

-- Pinebrook Golf & Country Club: private. Alberta Golf lists it as Private; shareholder-owned, invitation only
--   Source: https://www.albertagolf.org/?p=82552
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJgf1cJ6FtcVMRHH2rk1YIBBk' and access = 'unknown';

-- Redwood Meadows Golf Club: semi_private. Sells memberships; public welcome to book up to 2 days ahead
--   Source: https://www.redwoodmeadows.com/golf/rates
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJX_tGvFUQcVMRnFKRYs7n9XA' and access = 'unknown';

-- River Spirit Golf Club: semi_private. Alberta Golf lists it as Semi-private; public rates on Chronogolf
--   Source: https://www.albertagolf.org/?p=73741
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJ9-oLihoTcVMR6fAiJ-iqX_M' and access = 'unknown';

-- Serenity Golf Club: public. Golf Canada lists it as Public; official site has Public Tee Times booking
--   Source: https://www.golfcanada.ca/courses/serenity-golf-club-en
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJcVsCMSWBcVMRD22l3O86oKM' and access = 'unknown';

-- Shaganappi Point Golf Course: public. City of Calgary course
--   Source: https://newsroom.calgary.ca/city-prepares-to-open-shaganappi-point-and-confederation-park-golf-courses/
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJe2z4FDNucVMRKig0I8xvyUQ' and access = 'unknown';

-- Silver Springs Golf & Country Club: private. Member-owned private club; members and guests only
--   Source: https://secure.gggolf.ca/silversprings/media/attachments/2025/04/17/guest-information-guide-2025.pdf
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJGyGhLShvcVMROGHDHjM4jBU' and access = 'unknown';

-- Sirocco Golf Club: semi_private. Directories: public welcome weekdays and weekend afternoons. Official site could not be read: please confirm
--   Source: https://www.where2golf.com/canada-bc-alberta/sirocco-golf-club
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJIeQUBjOecVMRWdtPQkgydSE' and access = 'unknown';

-- Strathmore Golf Club: public. Alberta Golf lists it as Public; some directories say semi-private: please confirm
--   Source: https://www.albertagolf.org/?p=83444
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJqR0WdvjMc1MRaSK_9ax_ZDI' and access = 'unknown';

-- The Canal at Delacour Golf Club: semi_private. Semi-private course that welcomes public play
--   Source: https://chronogolf.ca/club/the-canal-at-delacour-golf-club
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJpcDklqfZc1MRZSyBGnr324g' and access = 'unknown';

-- The Glencoe Golf & Country Club: private. Private club; golf members must belong to the Glencoe Club
--   Source: https://glencoegolf.org/membership
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJBY-bpjxwcVMRpB4y3WyW6dA' and access = 'unknown';

-- The Hamptons Golf Club | Calgary: private. Official site: members-only golf club
--   Source: http://www.hamptonsgolfclub.com
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJy6He0YJocVMRrep-72BkIYE' and access = 'unknown';

-- The Track Golf Course: public. Golf Canada lists it as Public; Langdon
--   Source: https://www.golfcanada.ca/golf-facility/the-track-golf-course-en/
update public.course_access set access = 'public', updated_at = now()
  where google_place_id = 'ChIJC007RMjVc1MRLNyFJ-Df4CU' and access = 'unknown';

-- Valley Ridge Golf Club: semi_private. Alberta Golf lists it as Semi-private with public online booking
--   Source: https://www.albertagolf.org/?p=72213
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJl9nW0wFwcVMR_78ySxpxAS4' and access = 'unknown';

-- Willow Park Golf & Country Club: private. Official site: a private club; guests only with a member
--   Source: https://willowparkgolf.com
update public.course_access set access = 'private', updated_at = now()
  where google_place_id = 'ChIJmeWQ0CpxcVMR_S2zkvkWbbY' and access = 'unknown';

-- Wintergreen Golf & Country Club: semi_private. Sells memberships and takes online tee-time bookings
--   Source: https://wintergreengolf.com
update public.course_access set access = 'semi_private', updated_at = now()
  where google_place_id = 'ChIJm3ZB-iobcVMRHV1grZjy8XU' and access = 'unknown';

-- Left as unknown:
--   Golf Park: not_a_course (indoor simulator chain)
--   Golf Park - Signal Hill: not_a_course (indoor simulator)
