# Performance Benchmarks

These benchmarks measure repeatable client-side hot paths with a deterministic generated dataset. They are intended to make performance work resume-friendly by reporting current median timings, p95 timings, throughput, and percent change against a saved baseline.

## Commands

```sh
npm run bench:performance
npm run bench:performance:update
```

Use `bench:performance` before and after performance work to see percent changes. Use `bench:performance:update` only after you intentionally want the current run to become the new comparison point.

Positive `vs baseline` percentages mean the current code is faster than the saved baseline. Negative values mean slower.

## What It Measures

- Search filtering across performance fields
- Sorting performances by newest date
- Grouping performances by show
- Grouping performances by artist

The default baseline was captured from the `v1.0.0` branch. The benchmark compares the current implementation against the last committed baseline snapshot in `performance-baseline.json`.
