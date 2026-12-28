// Icon and artwork files, by name (beta v1).
//
// Trez's redesigned icons drop in WITHOUT code changes: replace the file of
// the same name in assets/icons/… and rebuild. The files here today are exact
// copies of the current icons, so nothing changes until a new file lands.
//
//   assets/icons/moods/<mood>.png      energised, happy, calm, tired, anxious,
//                                      irritable, confident, withdrawn
//   assets/icons/nav/<tab>.png         home, cycle, pillars, log, profile,
//                                      community
//   assets/icons/community/artwork.png Community page artwork
//   assets/icons/pillars/<pillar>.png  original moonii pillar drawings — these
//                                      stay as they are (not part of Trez's set)
//
// File format: PNG, transparent background, square (512 × 512 recommended),
// single-colour line art. Mood and nav icons are tinted to the phase colour
// in the app. If an icon must keep its own colours instead, set its name in
// KEEP_OWN_COLOURS below (the only edit that case needs).

export const MOOD_ICONS: Record<string, number> = {
  energised: require("../assets/icons/moods/energised.png"),
  happy: require("../assets/icons/moods/happy.png"),
  calm: require("../assets/icons/moods/calm.png"),
  tired: require("../assets/icons/moods/tired.png"),
  anxious: require("../assets/icons/moods/anxious.png"),
  irritable: require("../assets/icons/moods/irritable.png"),
  confident: require("../assets/icons/moods/confident.png"),
  withdrawn: require("../assets/icons/moods/withdrawn.png"),
};

export const NAV_ICONS: Record<string, number> = {
  index: require("../assets/icons/nav/home.png"),
  cycle: require("../assets/icons/nav/cycle.png"),
  pillars: require("../assets/icons/nav/pillars.png"),
  log: require("../assets/icons/nav/log.png"),
  profile: require("../assets/icons/nav/profile.png"),
  community: require("../assets/icons/nav/community.png"),
};

export const COMMUNITY_ARTWORK: number = require("../assets/icons/community/artwork.png");

/** Icon names (e.g. "mood:happy", "nav:home") that are shown in their own colours. */
export const KEEP_OWN_COLOURS: string[] = [];
