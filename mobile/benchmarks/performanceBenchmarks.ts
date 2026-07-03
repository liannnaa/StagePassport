import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { performance as timer } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import { Performance } from '../src/features/performances/types/performance';
import { groupPerformancesByArtist, groupPerformancesByShowId } from '../src/features/performances/utils/grouping';
import { matchesPerformanceSearch } from '../src/features/performances/utils/performanceSearch';
import { sortPerformances } from '../src/features/performances/utils/performanceSort';

type BenchmarkCase = {
  name: string;
  description: string;
  unit: string;
  run: () => number;
};

type BenchmarkResult = {
  name: string;
  description: string;
  unit: string;
  medianMs: number;
  p95Ms: number;
  throughputPerSecond: number;
};

type BaselineFile = {
  updatedAt: string;
  node: string;
  platform: string;
  source?: string;
  results: BenchmarkResult[];
};

const SAMPLE_COUNT = 25;
const WARMUP_COUNT = 8;
const DATASET_SIZE = 12_000;
const baselinePath = join(dirname(fileURLToPath(import.meta.url)), 'performance-baseline.json');
const updateBaseline = process.argv.includes('--update-baseline');
const asJson = process.argv.includes('--json');

function createSeededRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

function formatStoredDate(index: number): string {
  const month = String((index % 12) + 1).padStart(2, '0');
  const day = String((index % 27) + 1).padStart(2, '0');
  const year = String(20 + (index % 7)).padStart(2, '0');

  return `${month}-${day}-${year}`;
}

function buildPerformances(size: number): Performance[] {
  const random = createSeededRandom(20260703);
  const cities = ['Chicago', 'Nashville', 'Austin', 'Seattle', 'Denver', 'Atlanta', 'Portland', 'Boston'];
  const venues = ['Civic Hall', 'Neon Room', 'Signal Yard', 'Orchid Theater', 'Copper Stage', 'Lakefront Arena'];
  const genres = ['Rock', 'Pop', 'Indie', 'Jazz', 'Country', 'Electronic'];
  const subGenres = ['Alternative', 'Folk', 'Dance', 'Soul', 'Bluegrass', 'Synth'];
  const billings = ['Headliner', 'Support', 'Opener', 'Festival'];

  return Array.from({ length: size }, (_, index) => {
    const showNumber = Math.floor(index / 4);
    const artistNumber = Math.floor(random() * 3200);

    return {
      id: `performance-${index}`,
      artist: `Artist ${artistNumber.toString().padStart(4, '0')}`,
      venue: pick(venues, random),
      city: pick(cities, random),
      date: formatStoredDate(showNumber),
      billing: pick(billings, random),
      tags: [`tag-${index % 9}`, `tag-${(index + 3) % 9}`],
      genre: pick(genres, random),
      subGenre: pick(subGenres, random),
      showId: `show-${showNumber.toString().padStart(5, '0')}`,
      showName: `Showcase ${showNumber.toString().padStart(5, '0')}`,
    };
  });
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function percentile(values: number[], percentileRank: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((percentileRank / 100) * sorted.length) - 1);
  return sorted[index];
}

function round(value: number): number {
  return Number(value.toFixed(3));
}

function benchmark(testCase: BenchmarkCase): BenchmarkResult {
  for (let index = 0; index < WARMUP_COUNT; index += 1) {
    testCase.run();
  }

  const samples: number[] = [];
  let unitsProcessed = 0;

  for (let index = 0; index < SAMPLE_COUNT; index += 1) {
    const startedAt = timer.now();
    unitsProcessed = testCase.run();
    samples.push(timer.now() - startedAt);
  }

  const medianMs = median(samples);

  return {
    name: testCase.name,
    description: testCase.description,
    unit: testCase.unit,
    medianMs: round(medianMs),
    p95Ms: round(percentile(samples, 95)),
    throughputPerSecond: Math.round((unitsProcessed / medianMs) * 1000),
  };
}

function loadBaseline(): BaselineFile | undefined {
  if (!existsSync(baselinePath)) return undefined;

  return JSON.parse(readFileSync(baselinePath, 'utf8')) as BaselineFile;
}

function improvementPercent(currentMs: number, baselineMs: number): number {
  return round(((baselineMs - currentMs) / baselineMs) * 100);
}

function printResults(results: BenchmarkResult[], baseline?: BaselineFile): void {
  console.log(`Performance benchmarks (${DATASET_SIZE.toLocaleString()} generated performances)`);
  if (baseline?.source) {
    console.log(`Baseline: ${baseline.source}`);
  }
  console.log('');
  console.log('| Benchmark | Median | p95 | Throughput | vs baseline |');
  console.log('| --- | ---: | ---: | ---: | ---: |');

  for (const result of results) {
    const baselineResult = baseline?.results.find((candidate) => candidate.name === result.name);
    const comparison = baselineResult
      ? `${improvementPercent(result.medianMs, baselineResult.medianMs)}%`
      : 'n/a';

    console.log(
      `| ${result.description} | ${result.medianMs} ms | ${result.p95Ms} ms | ${result.throughputPerSecond.toLocaleString()} ${result.unit}/s | ${comparison} |`
    );
  }

  console.log('');
  console.log('Positive baseline percentages mean the current run is faster; negative values mean slower.');
  console.log(`Refresh the saved baseline after an intentional improvement with: npm run bench:performance:update`);
}

const performances = buildPerformances(DATASET_SIZE);
const cases: BenchmarkCase[] = [
  {
    name: 'search-city-query',
    description: 'Search filter across performance fields',
    unit: 'performances',
    run: () => performances.filter((item) => matchesPerformanceSearch(item, 'chicago')).length,
  },
  {
    name: 'sort-newest',
    description: 'Sort performances by newest date',
    unit: 'performances',
    run: () => sortPerformances(performances, 'newest').length,
  },
  {
    name: 'group-by-show',
    description: 'Group performances by show',
    unit: 'performances',
    run: () => groupPerformancesByShowId(performances).length,
  },
  {
    name: 'group-by-artist',
    description: 'Group performances by artist',
    unit: 'performances',
    run: () => groupPerformancesByArtist(performances).length,
  },
];

const results = cases.map(benchmark);
const baseline = loadBaseline();

if (updateBaseline) {
  const nextBaseline: BaselineFile = {
    updatedAt: new Date().toISOString(),
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    results,
  };

  writeFileSync(baselinePath, `${JSON.stringify(nextBaseline, null, 2)}\n`);
  console.log(`Updated performance baseline: ${baselinePath}`);
}

if (asJson) {
  console.log(JSON.stringify({ results, baseline }, null, 2));
} else {
  printResults(results, updateBaseline ? undefined : baseline);
}
