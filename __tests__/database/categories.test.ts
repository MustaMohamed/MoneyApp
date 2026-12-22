import { migration009 } from '@/database/migrations/009_add_other_income_category';

describe('migration009', () => {
  it('exports version 9', () => {
    expect(migration009.version).toBe(9);
  });

  it('INSERT OR IGNORE sql targets cat_other_income', () => {
    expect(migration009.up).toContain("'cat_other_income'");
    expect(migration009.up).toContain('INSERT OR IGNORE');
    expect(migration009.up).toContain("'income'");
  });
});
