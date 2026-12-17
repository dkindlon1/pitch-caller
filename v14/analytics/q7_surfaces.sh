#!/usr/bin/env bash
# A0 question 7: where Projected must never appear. Lists every file that builds the public recap, PDFs, signed-out links,
# and every place a player (or a parent signed in as the player) sees a stat; prints each file's key line so the list is
# checked against the code, not remembered. Read-only. Run from the repo root: bash v14/analytics/q7_surfaces.sh
set -u
n=0; miss=0
show() {   # show <file> <pattern> <what>
  local f="$1" pat="$2" what="$3"
  n=$((n+1))
  if [ ! -f "$f" ]; then echo "MISSING  $f  ($what)"; miss=$((miss+1)); return; fi
  local hit; hit=$(grep -n -E "$pat" "$f" | head -2 | tr '\n' ' ' | cut -c1-170)
  printf '%-72s %s\n    %s\n' "$f" "$what" "${hit:-(pattern not found)}"
  [ -z "$hit" ] && miss=$((miss+1))
}
echo "== 1. Public recap (signed out, /r/<token>)"
show web/proxy.ts 'r/|matcher' 'the only public route check (/r/<token>, /r/<token>/pdf)'
show web/lib/public_recap.ts 'pc_public_recap' 'reads the public recap with the service key'
show 'web/app/r/[token]/page.tsx' 'buildRecap|"public"' 'public recap page'
show 'web/app/r/[token]/pdf/route.ts' 'pdf|Pdf' 'public recap PDF'
show web/app/app/_reports/recap.tsx 'export function RecapView|outcome' 'RecapView: shared by public, player and coach pages'
show web/lib/report_jobs.ts '"public"' 'FROZEN RECAPS ARE BUILT WITH THE PUBLIC VIEW and stored in recap_versions'
show web/lib/report_fetch.ts 'PublicRecap|publicRecap' 'public recap type, used by scripts'
show supabase/migrations/20261118010000_reports.sql 'pc_public_recap' 'SQL: returns frozen recap keys meta, line, comparison, completeness, pitchMix, trends, heat, outings, pitchByPitch'
echo; echo "== 2. PDFs"
show web/lib/report_pdf.ts 'outingPdf|recapPdf' 'outing and recap PDFs'
show 'web/app/app/me/[team]/[pitcher]/outings/[game]/pdf/route.ts' 'loadMyOuting|pdf' 'player outing PDF'
show 'web/app/app/me/[team]/[pitcher]/recap/[season]/pdf/route.ts' 'loadFinal|pdf' 'player final recap PDF'
show 'web/app/app/t/[team]/reports/[game]/[pitcher]/pdf/route.ts' 'pdf' 'coach outing PDF'
show 'web/app/app/t/[team]/roster/[pitcher]/recap/[season]/pdf/route.ts' 'pdf' 'coach recap PDF'
show web/app/app/_reports/load.ts 'loadMyOuting|loadFinal|player' 'loaders: player view vs staff view'
show web/lib/export_files.ts 'summaryPdf' 'player summary.pdf inside the lapse export zip'
show web/lib/exports.ts 'runLapse|signedUrl' 'lapse export: zip emailed as a 30-day signed link (opens signed out)'
echo; echo "== 3. Signed-out and token links"
show web/app/app/_reports/share_actions.ts 'createShare|saveSections' 'makes /r/<token> links and their section switches'
show web/app/app/_reports/share.tsx 'section|Section' 'the share panel'
show web/app/app/approve/page.tsx '/r/' 'parent approval page (under 18), links to /r/<token>'
show web/lib/email.ts 'outingMail|lineText|lapseMail' 'emails: outingMail carries IP, pitches, K, BB, H'
echo; echo "== 4. Player (and parent signed in as the player) pages"
show web/lib/team.ts 'player' 'roles: head, pitching, caller, viewer, player (no parent role)'
show web/lib/player.ts 'role [!=]== "player"' 'playerTeam(): player role'
show web/lib/nav.ts 'player' 'player navigation'
show 'web/app/app/me/[team]/[pitcher]/page.tsx' 'peakLabel|"player"' 'player home'
show 'web/app/app/me/[team]/[pitcher]/stats/page.tsx' 'stats|Stats' 'player stats (shares stats-panel with the coach page)'
show web/app/app/_uploads/stats-panel.tsx 'export|stats' 'the stats panel (player and coach)'
show 'web/app/app/me/[team]/[pitcher]/recap/page.tsx' 'buildRecap|"pitcher"' 'player season recap'
show 'web/app/app/me/[team]/[pitcher]/recap/[season]/page.tsx' 'loadFinal|outcome|Recap' 'player final recap'
show 'web/app/app/me/[team]/[pitcher]/outings/[game]/page.tsx' 'pitcher|Outing' 'player outing report'
show 'web/app/app/me/[team]/[pitcher]/arsenal/page.tsx' 'grade|Grade' 'player arsenal and grades'
show 'web/app/app/me/[team]/[pitcher]/uploads/page.tsx' 'upload|Upload' 'player uploads'
show web/lib/report_data.ts 'View = ' 'report views: staff | pitcher | public'
show web/lib/outcome.ts 'player' 'outcome audience switch'
echo; echo "== Database grants a player can read"
show supabase/migrations/20261109000000_players_admin.sql 'pc_my_outings|pc_my_learned|grade_history' 'player outings, learned, grade history'
show supabase/migrations/20261110000000_uploads.sql 'pc_my_links|upload_pitches' 'uploads readable by the linked player'
show supabase/migrations/20261118010000_reports.sql 'pc_my_report|recap_versions' 'player report, recap versions'
echo; echo "listed: $n files; missing or pattern not found: $miss"
