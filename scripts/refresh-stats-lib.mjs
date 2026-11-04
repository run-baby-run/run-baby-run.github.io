/**
 * The bits of the refresh that must be importable without launching a browser:
 * the hand-verified corrections, and the function that applies them.
 * scripts/refresh-stats.mjs documents why each one exists.
 */
export const ARTEFACTS = {
  // 19:01 is a GPS artefact; 27:44 is the real best, confirmed with Mahty.
  Mahty: { replace: { '5K': '27:44' } },
  // A 3:58 mile and a 9:24 two mile, both quicker than his 5K pace of 6:20
  // a mile. Dropped rather than shown.
  Georgii: { drop: ['1 mile', '2 mile'] },
  // Strava began reporting a 40:12 10K, which would have put him top of the
  // club board. His own page disagrees: his most recent 10.02 km is 59m 04s
  // at 5:53/km, his achievements that week are segment PRs rather than a 10K
  // best effort, and 40:12 is quicker per kilometre than his 21:13 5K.
  // 56:06 is the last figure anyone verified.
  Ashot: { replace: { '10K': '56:06' } },
  // A 4:56 mile — 3:07/km — against a 1K of 5:03/km, derived from a run whose
  // average was 6:30/km. Not a mile he ran.
  Vahe: { drop: ['1 mile'] },
  // He ran the Yerevan Marathon on 18 October 2026 and cropped the activity
  // to 40.20 km by accident, so Strava has no marathon best for him. His
  // Garmin has the whole run: 42.82 km in 3:35:21. 3:32:12 is that carried
  // down to 42.195 km at his average pace, the way Strava's best efforts are
  // the fastest 42.195 km inside a longer run. Drop this once the full
  // activity is restored on Strava.
  'Har Hov': { add: { Marathon: '3:32:12' } },
  // A 1:08 400m, 2:15 half mile and 3:34 1K, all under 3:35/km, from a runner
  // whose mile is 6:53 and 5K 22:39. One GPS jump, not efforts he ran.
  Lyova: { drop: ['400m', '½ mile', '1K'] },
  // A 16:48 5K is quicker than her 20:13 two mile, and the 1:10 400m is
  // 2:55/km against a 5:32/km mile. Both dropped.
  Mahsa: { drop: ['400m', '5K'] },
  // Her short efforts run from 2:22/km (a 57s 400m) to 4:00/km (a 12:52 two
  // mile), against a 4:31/km 5K and a 3:32 marathon. GPS, not efforts she ran.
  Zuzana: { drop: ['400m', '½ mile', '1K', '1 mile', '2 mile'] },
};

export function deArtefact(member, bests) {
  const rule = ARTEFACTS[member];
  if (!rule) return bests;
  let out = bests;
  if (rule.drop) out = out.filter((b) => !rule.drop.includes(b.label));
  if (rule.replace) out = out.map((b) => (rule.replace[b.label] ? { ...b, time: rule.replace[b.label] } : b));
  for (const [label, time] of Object.entries(rule.add ?? {})) {
    if (!out.some((b) => b.label === label)) out.push({ label, time });
  }
  return out;
}
