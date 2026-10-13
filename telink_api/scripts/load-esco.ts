/**
 * ESCO loader — reads data/esco_occupations_en.csv, upserts into job_titles.
 * Idempotent: wipes existing ESCO rows and reinserts.
 *
 * Usage: pnpm ts-node scripts/load-esco.ts
 */
import { PrismaClient } from '@prisma/client';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { join } from 'path';

const prisma = new PrismaClient();

interface Row {
  conceptUri?: string;
  preferredLabel?: string;
  altLabels?: string;
  description?: string;
  code?: string;
  [key: string]: unknown;
}

async function main() {
  const csvPath = join(process.cwd(), 'data', 'esco_occupations_en.csv');
  console.log(`Reading: ${csvPath}`);
  const raw = readFileSync(csvPath, 'utf-8');

  const rows: Row[] = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
    bom: true,
  });

  console.log(`Parsed ${rows.length} rows`);

  // Filter to real occupations (preferredLabel present)
  const valid = rows.filter((r) => r.preferredLabel && r.preferredLabel.trim() !== '');
  console.log(`Valid occupations: ${valid.length}`);

  console.log('Wiping existing ESCO rows...');
  await prisma.$executeRaw`DELETE FROM job_titles WHERE source = 'esco'`;

  console.log('Inserting...');
  let inserted = 0;
  // Insert in batches of 200 for speed
  const batchSize = 200;
  for (let i = 0; i < valid.length; i += batchSize) {
    const batch = valid.slice(i, i + batchSize);
    for (const r of batch) {
      const preferred = String(r.preferredLabel).trim();
      const altRaw = r.altLabels ? String(r.altLabels) : '';
      const altLabels = altRaw
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const description = r.description ? String(r.description).trim() : null;
      const code = r.code ? String(r.code).trim() : null;

      // Derive ISCO 1-digit group from code (e.g. "8322" -> "8")
      const iscoGroup = code && code.length >= 1 ? code[0] : null;

      const searchText = [preferred, ...altLabels]
        .join(' ')
        .toLowerCase()
        .trim();

      await prisma.$executeRaw`
        INSERT INTO job_titles
          (source, code, preferred, alt_labels, description, isco_group, search_text)
        VALUES
          ('esco', ${code}, ${preferred},
           ${altLabels}::text[], ${description}, ${iscoGroup}, ${searchText})
      `;
      inserted++;
    }
    if (i % 1000 === 0) console.log(`  ... ${i}/${valid.length}`);
  }

  console.log(`Done. Inserted ${inserted} job titles.`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });