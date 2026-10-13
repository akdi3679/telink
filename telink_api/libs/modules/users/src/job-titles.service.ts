import { Injectable } from '@nestjs/common';
import { PrismaService } from '@telink/core';

export interface JobTitleHit {
  id: string;
  code: string | null;
  preferred: string;
  altLabels: string[];
  iscoGroup: string | null;
}

@Injectable()
export class JobTitlesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Search job titles by substring on searchText (lowercased preferred + alt).
   * Prioritizes exact prefix matches, then contains.
   */
  async search(q: string, limit = 20): Promise<JobTitleHit[]> {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2) return [];
    const safeLimit = Math.max(1, Math.min(limit, 50));

    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT id, code, preferred, alt_labels, isco_group
      FROM job_titles
      WHERE search_text LIKE ${'%' + needle + '%'}
      ORDER BY
        CASE WHEN LOWER(preferred) LIKE ${needle + '%'} THEN 0 ELSE 1 END,
        LENGTH(preferred) ASC,
        preferred ASC
      LIMIT ${safeLimit}
    `;

    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      preferred: r.preferred,
      altLabels: r.alt_labels ?? [],
      iscoGroup: r.isco_group,
    }));
  }

  /** Fetch one by id (for edit-profile prefill). */
  async getById(id: string): Promise<JobTitleHit | null> {
    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT id, code, preferred, alt_labels, isco_group
      FROM job_titles WHERE id = ${id}::uuid LIMIT 1
    `;
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: r.id,
      code: r.code,
      preferred: r.preferred,
      altLabels: r.alt_labels ?? [],
      iscoGroup: r.isco_group,
    };
  }

  /** Total count (for admin/debug). */
  async count(): Promise<number> {
    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT COUNT(*)::int AS c FROM job_titles
    `;
    return rows[0]?.c ?? 0;
  }
}