# TeImMo 0.7.2 local validation — 2026-12-03

Experimental supervised local build; no global install or public publication.

- Controller regression: 95/95. A real slow recheck exposes RUNNING while a check holds the execution lock and only reaches PASS after verification and reviews.
- HA development pilot: four named acceptance groups, Codex implementation, Antigravity analysis/reviews; complete/PASS with approved tests unchanged.
- Independent client deadline: healthy PostgreSQL query interrupted at about5 seconds and the client connection closed safely.
- Independent soak:8 writers, 600.33 seconds, automatic failover and full-node/DCS-majority network partitions, 148,758 acknowledged commits retained in strict synchronous mode; maximum acknowledgement gap 27.70 seconds during faults.

See [measured outcomes, excluded attempts and limits](AUTOMATIC-HA-PILOT.vi.md) and [publishable evidence](evidence/validation-v0.7.2.json). This is supervised development evidence, not an autonomous fixed-version benchmark or production HA certification. Earlier versioned reports remain historical.
