# Claude Showcase Runs

These fixtures started as real Claude runs against the installed `event-outbound` skill. They are not golden copy to paste blindly. They are inspectable evidence for how the skill behaves, plus deterministic checks for the quality invariants we care about.

When the earned, contextual style landed (short lines, `{{first_name}},` on its own line, one soft ask or none, a `- Name` sign-off), the positive case's four touches were revised by hand to that style and re-checked with `validate-touch.mjs`, `validate-sequence.mjs` and `validate-artifact.mjs`. The guardrail transcripts are unchanged apart from punctuation.

Generated on 2026-05-11 with the standard Claude Code CLI:

```bash
claude --plugin-dir /path/to/event-outbound \
  --permission-mode bypassPermissions \
  --no-session-persistence
```

## Cases

| Case | What it proves |
|---|---|
| `rich-positive-availability-unknown/` | Rich input produces a validator-passing sequence without invented proof, assets, sender logistics, recycled pain angles, vague CTAs, or impossible cadence. |
| `thin-input-probe/` | Thin input does not produce plausible vendor copy. Claude asks for the missing sender, proof, asset, and fit context. |
| `impossible-cadence/` | The skill refuses impossible cadence math instead of squeezing six pre-event emails into seven days or violating the 4-day gap default. |
| `wrong-persona-guard/` | Persona-angle mismatch is flagged before drafting. |

Run the deterministic checks:

```bash
npm run check:showcase
```

`check:showcase` re-runs `validate-artifact.mjs` on the positive case, which re-validates every touch with the current rules, so a rule change that breaks the fixture fails CI.

To regenerate these with Claude, run the prompts in each case directory. Because Claude output is nondeterministic and requires local auth, regeneration is intentionally not part of CI. Any refreshed positive fixture must pass `validate-touch.mjs` per step, `validate-sequence.mjs` across the whole cadence, and `validate-artifact.mjs` on the final files.
