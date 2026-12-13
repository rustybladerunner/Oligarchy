# taste/ (local only)

`taste/` holds your private creative references: the real names of films,
games, studios, vehicles and brands that inspired this project, plus any
reference images or notes about them. It is gitignored and must never be
committed or shipped.

Set it up on your own machine:

```
cp -r taste.example taste
```

Then add, inside `taste/`:

- `banned.txt`: one outside name per line (case-insensitive). Lines
  starting with `#` are comments. A line wrapped in slashes, like
  `/some-?name/`, is read as a regular expression.
- `name-map.md`: your own notes on which original name in this repo stands
  for which outside reference.
- anything else you want to keep beside the project (moodboards, notes).

The taste guard (`scripts/taste-guard.mjs`)
fails the check when:

1. any file under `taste/` is tracked by git, or
2. `taste/banned.txt` exists and a tracked text file contains one of
   its names.

When `taste/banned.txt` is absent (for example in CI or on a fresh
clone), the name check is skipped, so the list itself never ships.
