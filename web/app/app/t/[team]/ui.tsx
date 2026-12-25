// Shared bits of the coach portal: the fixed messages an action comes back with, and reading the page's params.
import { inApp } from "@/lib/in_app_server";

export type Search = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

const OK: Record<string, string> = {
  added: "Added.", saved: "Saved.", saved_stale14: "Saved. A strike or confidence grade was changed somewhere else after you opened this page, so that pitch kept the newer numbers: check them below.", watch_removed: "Removed. That watch won't get another game key; it has to be paired again to come back.", removed: "Removed.", hitters: "Hitters saved.", member: "Saved.", cancelled: "Invite cancelled.",
  approved: "Approved: the parent can now accept for the player.", reverted: "Put back. The player sees that a coach changed it back.",
  season: "Season marked over. Each pitcher's final recap is built, frozen and emailed to him and the coaches.", minor18: "Saved. A public recap link for him now needs that parent's approval.",
  minor18_off: "Saved: he's no longer marked under 18.", accepted: "Accepted: his scouting is updated.", dismissed: "Dismissed. It stays quiet until his at-bats show more.",
  merged: "Merged: one hitter now, with both records' at-bats.",
  projected_on: "Saved. Each player, and a parent signed in as him, now sees his own Projected card. Coaches still see every pitcher's.",
  projected_off: "Saved. Only the team's coaches see Projected now.",
};
const ERROR: Record<string, string> = {
  not_allowed: "Your role on this team can't do that.", empty: "Nothing to add: type at least one name.", missing: "That's no longer on this team.",
  locked: "This team isn't switched on yet (billing), so nothing can be saved to it.", push: "That couldn't be saved. Try again in a moment.",
  taken: "That player already has an account.", parent_email: "A player under 13 is invited through a parent's email.", invite: "That invite couldn't be made.",
  ceiling: "You can't give someone permissions you don't have.", owner_only: "Only the organization's owner decides who sees the game plan.", self: "You can't change your own permissions.",
  last_head: "A team keeps at least one head coach: make someone else head first.", member: "That couldn't be changed.",
  approve: "That invite isn't waiting for approval any more.", tz: "Pick a time zone from the list.", name: "A team needs a name.", settings: "Those settings couldn't be saved.", watch: "That watch couldn't be removed. Try again in a moment.",
  changed_again: "That grade has been changed again since, so it wasn't put back.", revert: "That change couldn't be put back.",
  season_name: "Give the season a name, like \"Spring 2026\".", season_today: "A season already ended today.", season: "The season couldn't be marked over. Try again.",
  projected: "That couldn't be saved. Try again in a moment.", parent: "Type the parent's email address.", merge_same: "Pick two different hitters to merge.", field_label: "Give the field a name.",
  field_options: "A dropdown needs at least two choices, separated by commas.", field_owner: "Only the organization's owner sets up custom fields.", field: "That field couldn't be saved.",
};

export async function Notice({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const e = ERROR[one(sp.error)], o = OK[one(sp.ok)];
  if (e) return <p className="shell-alert" role="alert">{one(sp.error) === "locked" && (await inApp()) ? e.replace(" (billing)", "") : e}</p>;
  if (o) return <p className="shell-note ok-note" role="status">{one(sp.ok) === "added" && one(sp.n) ? `Added ${one(sp.n)}.` : one(sp.ok) === "hitters" && one(sp.n) ? `${one(sp.n)} hitters saved.` : o}</p>;
  return null;
}
