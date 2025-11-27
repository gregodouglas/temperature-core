# Contributing

Thanks for your interest in contributing to temperature-core!

## Getting started
- Install deps: `npm install`
- Useful scripts: `npm run build`, `npm run dev`, `npm run test`, `npm run lint`, `npm run format`, `npm run typecheck`, `npm run playground`

## Code style & quality
- TypeScript-first, no runtime deps.
- Keep internal Kelvin exact; round only at outputs via precision options.
- Error handling: default throws; use `onError: "null"` where tolerant behavior is intended.
- Use JSDoc on public API; keep inline comments minimal and only for non-obvious logic.
- Follow existing lint/format settings (ESLint + Prettier).

## Tests
- Add vitest coverage for new behavior, edge cases, and error paths.
- Prefer table-driven tests for conversions/precision.

## Docs
- Update README when APIs or behaviors change.
- Add example snippets where helpful; keep experimental examples in ignored paths until ready.

## Commits/PRs
- Keep changes focused and small where possible.
- Include what changed and what tests you ran.
