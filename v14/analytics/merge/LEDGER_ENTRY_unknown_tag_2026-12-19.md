# v14 ledger entry: a shape tag the bundle doesn't know (merge-readiness pass M7, Dec 19, 2026)

Read-only look, local TEST DATA only, by `v14/analytics/merge/m7_unknown_tags.mjs` (outputs in the pass's log folder:
`M7_plain_seed.txt`, `M7_with_a4_data.txt`). Nothing was fixed (Drew's ninth set, ruling 4).

**Entry.** On the local test data, no pitcher record from the dashboard seed holds a shape tag the frozen bundle doesn't
know (8 records, 21 pitches, 0 unknown); with A4's TEST DATA laid, exactly one does, on purpose: "A4 Record"'s cutter
"sinking", on a record the iPad has not yet migrated. The bundle's tag list per kind is the same, tag for tag, as the
V1.3 engine's (`app/engine.js` SHAPE_TAGS) and the database's (`private.pc_shape_ok`). What happens to such a tag depends
on the level. At HS and travel the iPad calls the frozen V1.4 engine through its adapter, and neither checks tags: an
unknown tag matches none of the engine's tag rules, so the pitch is treated exactly as a pitch with no tag (in the test
call, a fastball tagged "sinking" gave the same call and byte-identical engine values as a fastball with no tag; "rides"
gave a different call). At every other level the iPad uses the V1.3 engine, whose input check stops the call with
`unknown shape "sinking" for Fastball (FB)`; the app then falls back to manual entry. The iPad's one-time v1.1 migration
(`app/db.js` migratePitcherV11) blanks an unknown tag, but only on a record not yet marked migrated (kindsV 11); a record
already marked keeps whatever it holds. Neither editor can create one: the iPad sets a pitch's shape only from its type's
default tag (`PITCH_TYPES`) or a measured tag it checks against the engine's list, and the portal's arsenal editor keeps
the stored shape or takes the type's default. The way in is a pitcher record written through the sync function
`pc_push` by something other than those editors (an old app build, a hand-made call by a coach with push rights, or a
restored file), because `pc_push` stores the record without checking tags. Risk today: low at HS and travel (the call
goes on, with the tag ignored), a stopped call at college levels. A4f's sheet sentence "the engine … doesn't use it" is
true for V1.4 levels; at V1.3 levels the call would stop instead. Possible later fixes, not made: a tag check in
`pc_push` for pitcher records, or the V1.3 engine reading an unknown tag as typical, as the migration does.
