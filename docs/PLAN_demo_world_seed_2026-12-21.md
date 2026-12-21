# Build plan: demo world seed (from SPEC_demo_world_seed_2026-12-21.md, approved Dec 21)

**Status: version 1.** Six loop jobs, riskiest unknowns first. Each ends with something that runs and passes its checks, one commit per passing task on feat/demo-world, a status line per deliverable updated with command output. Stop rule: after two failed fixes on one deliverable, stop and report. Each later job's prompt is written after the previous report, so it uses what the spikes found.

| Job | Covers | Why here | Ends with |
|---|---|---|---|
| S1 | Spikes U1, U2, U3, U7, U8; read A0 and A3 reports (U4); D1 inventory; D2 world file | The unknowns that can change the design (college games, the existing seed, backdating, jobs) | Report with go, change or hold for S2 to S5 |
| S2 | D3 generator, D4 games through the real path, D5 messiness, D5c dates | Everything else hangs on the games | A 3-program or full world of games with measured rates |
| S3 | D5b planted stories, D6 accounts and permissions, D7 uploads, versions, proposals | Needs S2's games for the stories to sit on | People and uploads with the story and permission checks passing |
| S4 | D8 jobs in date order, D9 switch states, D10 and D10b check scripts | Needs S3's data; the checks decide whether it is believable | Tier counts match; dashboard matches raw rows |
| S5 | D11 remove, D12 walkthrough, D14 report, `run_all` | Last, because it exercises everything | The end-to-end command passes on a fresh local database |
| S6 | D13 dev load, D13b preview on iPhone and iPad | Drew's gates; only after S5 | Dev holds the world; Drew opens it on both devices |

Traceability: D1, D2 in S1; D3, D4, D5, D5c in S2; D5b, D6, D7 in S3; D8, D9, D10, D10b in S4; D11, D12, D14 in S5; D13, D13b in S6. Every deliverable in the spec is covered once.
