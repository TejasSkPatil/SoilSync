# Adding Chemical Aliases

Aliases are configured per parameter in `contracts/soil-parameters.json` under `aliases`.

## Rules

1. Keep aliases lowercase where Latin-script; Unicode NFC normalization preserves Hindi/Marathi Devanagari characters (`नत्र`, `स्फुरद`, `पालाश`, `सेंद्रिय कर्ब`, `जस्त`, `लोह`).
2. Never add `P2O5` as an alias for elemental `P` or `K2O` as an alias for elemental `K` unless `supportedBases` distinguishes them.
3. Single-character symbols (`n`, `p`, `k`, `b`) are only resolved when `measurement: true` context is active in `resolveParameterByAlias()`.
