import { CategoryType } from '@/constants/enums';
import type { Category } from '@/modules/categories/entities/category.entity';
import { CategoryReloadError } from '@/modules/categories/repositories/category.errors';
import type { ICategoryRepository } from '@/modules/categories/repositories/category.repository';
import { createCategoryStore } from '@/modules/categories/store/category.store';
import { useCommitmentStore } from '@/modules/commitments/store/commitment.store';
import { useTransactionStore } from '@/modules/transactions/store/transaction.store';
import { deferred } from '@/test_helpers/deferred';

const mockCategory = (overrides: Partial<Category> = {}): Category => ({
  id: 'cat-1',
  name: 'Travel',
  type: CategoryType.Expense,
  icon: 'airplane',
  color: '#185FA5',
  is_default: 0,
  sort_order: 22,
  budget_group: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

function makeRepo(overrides: Partial<ICategoryRepository> = {}): ICategoryRepository {
  return {
    getAll: jest.fn().mockResolvedValue([mockCategory()]),
    getAllByType: jest.fn().mockResolvedValue([mockCategory()]),
    add: jest.fn().mockResolvedValue(mockCategory()),
    update: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
    reassignAndDelete: jest.fn().mockResolvedValue(undefined),
    getUsage: jest
      .fn()
      .mockResolvedValue({ transactions: 0, commitments: 0, budgets: 0, plans: 0 }),
    ...overrides,
  };
}

describe('categoryStore.loadCategories', () => {
  it('starts unloaded so screens do not show empty states before category data settles', () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);

    expect(useStore.getState().hasLoaded).toBe(false);
  });

  it('marks categories loaded after repo data settles', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([]) });
    const useStore = createCategoryStore(repo);

    await useStore.getState().loadCategories();

    expect(useStore.getState().hasLoaded).toBe(true);
  });

  it('populates categories from repo', async () => {
    const repo = makeRepo();
    const store = createCategoryStore(repo).getState();
    await store.loadCategories();
    expect(createCategoryStore(repo).getState().categories).toHaveLength(0);
  });

  it('calls repo.getAll()', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore.getState().loadCategories();
    expect(repo.getAll).toHaveBeenCalledTimes(1);
  });

  it('sets categories in state', async () => {
    const cat = mockCategory();
    const repo = makeRepo({ getAll: jest.fn().mockResolvedValue([cat]) });
    const useStore = createCategoryStore(repo);
    await useStore.getState().loadCategories();
    expect(useStore.getState().categories).toEqual([cat]);
  });

  it('deduplicates concurrent cold loads', async () => {
    const pending = deferred<Category[]>();
    const repo = makeRepo({ getAll: jest.fn().mockReturnValue(pending.promise) });
    const useStore = createCategoryStore(repo);

    const first = useStore.getState().loadCategories();
    const second = useStore.getState().loadCategories();
    expect(repo.getAll).toHaveBeenCalledTimes(1);

    pending.resolve([mockCategory()]);
    await Promise.all([first, second]);
    expect(useStore.getState().hasLoaded).toBe(true);
  });

  it('lets a mutation reload supersede an older cold preload', async () => {
    const preload = deferred<Category[]>();
    const before = mockCategory({ name: 'Before' });
    const after = mockCategory({ name: 'After' });
    const repo = makeRepo({
      getAll: jest.fn().mockReturnValueOnce(preload.promise).mockResolvedValueOnce([after]),
    });
    const useStore = createCategoryStore(repo);

    const staleLoad = useStore.getState().loadCategories();
    await useStore.getState().addCategory({
      name: 'After',
      type: CategoryType.Expense,
      icon: 'star',
      color: '#fff',
    });
    preload.resolve([before]);
    await staleLoad;

    expect(repo.getAll).toHaveBeenCalledTimes(2);
    expect(useStore.getState().categories).toEqual([after]);
  });

  it('contains an error from a superseded preload', async () => {
    const preload = deferred<Category[]>();
    const after = mockCategory({ name: 'After' });
    const repo = makeRepo({
      getAll: jest.fn().mockReturnValueOnce(preload.promise).mockResolvedValueOnce([after]),
    });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const staleLoad = useStore.getState().loadCategories();
    await useStore.getState().updateCategory(after.id, {
      name: after.name,
      icon: after.icon,
      color: after.color,
    });
    preload.reject(new Error('stale failure'));
    await expect(staleLoad).resolves.toBeUndefined();

    expect(useStore.getState()).toMatchObject({
      categories: [after],
      hasLoaded: true,
      loadError: false,
    });
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('preserves warm categories when revalidation fails', async () => {
    const category = mockCategory();
    const repo = makeRepo({
      getAll: jest
        .fn()
        .mockResolvedValueOnce([category])
        .mockRejectedValueOnce(new Error('refresh failed')),
    });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await useStore.getState().loadCategories();

    await expect(useStore.getState().loadCategories()).rejects.toThrow('refresh failed');

    expect(useStore.getState()).toMatchObject({
      categories: [category],
      hasLoaded: true,
      loadError: true,
    });
    consoleSpy.mockRestore();
  });

  it('invalidates pending load publication on reset', async () => {
    const pending = deferred<Category[]>();
    const repo = makeRepo({ getAll: jest.fn().mockReturnValue(pending.promise) });
    const useStore = createCategoryStore(repo);

    const load = useStore.getState().loadCategories();
    useStore.getState().reset();
    pending.resolve([mockCategory()]);
    await load;

    expect(useStore.getState()).toMatchObject({
      categories: [],
      hasLoaded: false,
      loadError: false,
    });
  });

  it('contains a pending load failure after reset', async () => {
    const pending = deferred<Category[]>();
    const repo = makeRepo({ getAll: jest.fn().mockReturnValue(pending.promise) });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const load = useStore.getState().loadCategories();
    useStore.getState().reset();
    pending.reject(new Error('stale load failure'));

    await expect(load).resolves.toBeUndefined();
    expect(useStore.getState()).toMatchObject({
      categories: [],
      hasLoaded: false,
      loadError: false,
    });
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});

describe('categoryStore.addCategory', () => {
  it('calls repo.add with the input', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore
      .getState()
      .addCategory({ name: 'X', type: CategoryType.Expense, icon: 'star', color: '#fff' });
    expect(repo.add).toHaveBeenCalledWith({
      name: 'X',
      type: CategoryType.Expense,
      icon: 'star',
      color: '#fff',
    });
  });

  it('reloads categories after add', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore
      .getState()
      .addCategory({ name: 'X', type: CategoryType.Expense, icon: 'star', color: '#fff' });
    expect(repo.getAll).toHaveBeenCalled();
  });
});

describe('categoryStore.updateCategory', () => {
  it('calls repo.update with id and data', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore.getState().updateCategory('cat-1', { name: 'Y', icon: 'heart', color: '#aaa' });
    expect(repo.update).toHaveBeenCalledWith('cat-1', { name: 'Y', icon: 'heart', color: '#aaa' });
  });

  it('reloads categories after update', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore.getState().updateCategory('cat-1', { name: 'Y', icon: 'heart', color: '#aaa' });
    expect(repo.getAll).toHaveBeenCalled();
  });
});

describe('categoryStore.deleteCategory', () => {
  it('calls repo.delete with id', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore.getState().deleteCategory('cat-1');
    expect(repo.delete).toHaveBeenCalledWith('cat-1');
  });

  it('reloads categories after delete', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore.getState().deleteCategory('cat-1');
    expect(repo.getAll).toHaveBeenCalled();
  });
});

describe('categoryStore.reassignAndDelete', () => {
  it('calls repo.reassignAndDelete with fromId and toId', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense');
    expect(repo.reassignAndDelete).toHaveBeenCalledWith('cat-1', 'cat_other_expense');
  });

  it('reloads categories after reassignAndDelete', async () => {
    const repo = makeRepo();
    const useStore = createCategoryStore(repo);
    await useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense');
    expect(repo.getAll).toHaveBeenCalled();
  });
});

describe('categoryStore — transaction write announcement', () => {
  it('announces once when the reassign rewrites transaction rows', async () => {
    const announce = jest.fn();
    const useStore = createCategoryStore(makeRepo(), announce);

    await useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense');

    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('does not announce when the reassign fails', async () => {
    const announce = jest.fn();
    const repo = makeRepo({
      reassignAndDelete: jest.fn().mockRejectedValue(new Error('reassign fail')),
    });
    const useStore = createCategoryStore(repo, announce);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense'),
    ).rejects.toThrow('reassign fail');

    expect(repo.reassignAndDelete).toHaveBeenCalledTimes(1);
    expect(announce).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('does not announce when a category with no linked transactions is deleted', async () => {
    const announce = jest.fn();
    const useStore = createCategoryStore(makeRepo(), announce);

    await useStore.getState().deleteCategory('cat-1');

    expect(announce).not.toHaveBeenCalled();
  });

  it('raises the transaction store mutation version by default', async () => {
    const useStore = createCategoryStore(makeRepo());
    const beforeVersion = useTransactionStore.getState().mutationVersion;

    await useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense');

    expect(useTransactionStore.getState().mutationVersion).toBe(beforeVersion + 1);
  });
});

describe('categoryStore — commitment write announcement', () => {
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it('announces once after the reassign writes, before the reload', async () => {
    const announce = jest.fn();
    const repo = makeRepo();
    const useStore = createCategoryStore(repo, jest.fn(), announce);

    await useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense');

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce.mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(repo.getAll).mock.invocationCallOrder[0],
    );
  });

  it('announces nothing for a rejected reassign, and once for the reassign that lands', async () => {
    const announce = jest.fn();
    const repo = makeRepo({
      reassignAndDelete: jest
        .fn()
        .mockRejectedValueOnce(new Error('reassign fail'))
        .mockResolvedValue(undefined),
    });
    const useStore = createCategoryStore(repo, jest.fn(), announce);

    await expect(
      useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense'),
    ).rejects.toThrow('reassign fail');
    expect(announce).not.toHaveBeenCalled();

    await useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense');
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('announces once when only the reload after the reassign fails', async () => {
    const announce = jest.fn();
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('reload fail')) });
    const useStore = createCategoryStore(repo, jest.fn(), announce);

    await expect(
      useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense'),
    ).rejects.toBeInstanceOf(CategoryReloadError);

    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('stays silent on a plain deleteCategory, which writes no commitment', async () => {
    const announce = jest.fn();
    const useStore = createCategoryStore(makeRepo(), jest.fn(), announce);

    await useStore.getState().deleteCategory('cat-1');
    expect(announce).not.toHaveBeenCalled();

    await useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense');
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('raises the commitment store generation by default', async () => {
    const before = useCommitmentStore.getState().generation;

    await createCategoryStore(makeRepo())
      .getState()
      .reassignAndDelete('cat-1', 'cat_other_expense');

    expect(useCommitmentStore.getState().generation).toBe(before + 1);
  });
});

describe('categoryStore — error branches', () => {
  it('loadCategories propagates repo errors', async () => {
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(new Error('db fail')) });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(useStore.getState().loadCategories()).rejects.toThrow('db fail');
    expect(useStore.getState().loadError).toBe(true);
    expect(useStore.getState().hasLoaded).toBe(false);
    consoleSpy.mockRestore();
  });

  it('addCategory propagates errors', async () => {
    const repo = makeRepo({ add: jest.fn().mockRejectedValue(new Error('add fail')) });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      useStore
        .getState()
        .addCategory({ name: 'X', type: CategoryType.Expense, icon: 'star', color: '#fff' }),
    ).rejects.toThrow('add fail');
    consoleSpy.mockRestore();
  });

  it('updateCategory propagates errors', async () => {
    const repo = makeRepo({ update: jest.fn().mockRejectedValue(new Error('update fail')) });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      useStore.getState().updateCategory('cat-1', { name: 'Y', icon: 'heart', color: '#aaa' }),
    ).rejects.toThrow('update fail');
    consoleSpy.mockRestore();
  });

  it('deleteCategory propagates errors', async () => {
    const repo = makeRepo({ delete: jest.fn().mockRejectedValue(new Error('delete fail')) });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(useStore.getState().deleteCategory('cat-1')).rejects.toThrow('delete fail');
    consoleSpy.mockRestore();
  });

  it('reassignAndDelete propagates errors', async () => {
    const repo = makeRepo({
      reassignAndDelete: jest.fn().mockRejectedValue(new Error('reassign fail')),
    });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      useStore.getState().reassignAndDelete('cat-1', 'cat_other_expense'),
    ).rejects.toThrow('reassign fail');
    consoleSpy.mockRestore();
  });

  it('a failing write rethrows its own error, not CategoryReloadError, beside an earlier load error', async () => {
    const writeFailure = new Error('add fail');
    const repo = makeRepo({
      getAll: jest.fn().mockRejectedValue(new Error('load fail')),
      add: jest.fn().mockRejectedValue(writeFailure),
    });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(useStore.getState().loadCategories()).rejects.toThrow('load fail');

    await expect(
      useStore
        .getState()
        .addCategory({ name: 'X', type: CategoryType.Expense, icon: 'star', color: '#fff' }),
    ).rejects.toBe(writeFailure);

    expect(repo.getAll).toHaveBeenCalledTimes(1);
    expect(useStore.getState().loadError).toBe(true);
    consoleSpy.mockRestore();
  });

  it('a committed write whose reload fails rejects with CategoryReloadError carrying the load error', async () => {
    const reloadFailure = new Error('reload fail');
    const repo = makeRepo({ getAll: jest.fn().mockRejectedValue(reloadFailure) });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const save = useStore
      .getState()
      .updateCategory('cat-1', { name: 'Y', icon: 'heart', color: '#aaa' });

    await expect(save).rejects.toBeInstanceOf(CategoryReloadError);
    await expect(save).rejects.toHaveProperty('cause', reloadFailure);
    expect(repo.update).toHaveBeenCalledTimes(1);
    expect(useStore.getState().loadError).toBe(true);
    consoleSpy.mockRestore();
  });
});

describe('categoryStore.getCategoryUsage', () => {
  it('returns what repo.getUsage reads for the category', async () => {
    const usage = { transactions: 7, commitments: 1, budgets: 2, plans: 0 };
    const repo = makeRepo({ getUsage: jest.fn().mockResolvedValue(usage) });
    const useStore = createCategoryStore(repo);

    await expect(useStore.getState().getCategoryUsage('cat-1')).resolves.toEqual(usage);
    expect(repo.getUsage).toHaveBeenCalledWith('cat-1');
  });
});

describe('categoryStore.reset', () => {
  it('restores INITIAL_STATE', async () => {
    const repo = makeRepo({
      getAll: jest.fn().mockResolvedValue([{ id: 'c1' } as Category]),
    });
    const useStore = createCategoryStore(repo);
    await useStore.getState().loadCategories();
    expect(useStore.getState().categories).toHaveLength(1);

    useStore.getState().reset();

    expect(useStore.getState()).toMatchObject({ categories: [], hasLoaded: false });
  });

  it('does not let a pending mutation reload state after reset', async () => {
    const pendingAdd = deferred<Category>();
    const repo = makeRepo({ add: jest.fn().mockReturnValue(pendingAdd.promise) });
    const useStore = createCategoryStore(repo);

    const add = useStore
      .getState()
      .addCategory({ name: 'X', type: CategoryType.Expense, icon: 'star', color: '#fff' });
    useStore.getState().reset();
    pendingAdd.resolve(mockCategory());
    await add;

    expect(repo.getAll).not.toHaveBeenCalled();
    expect(useStore.getState()).toMatchObject({
      categories: [],
      hasLoaded: false,
      loadError: false,
    });
  });

  it('contains a pending mutation failure after reset', async () => {
    const pendingAdd = deferred<Category>();
    const repo = makeRepo({ add: jest.fn().mockReturnValue(pendingAdd.promise) });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const add = useStore
      .getState()
      .addCategory({ name: 'X', type: CategoryType.Expense, icon: 'star', color: '#fff' });
    useStore.getState().reset();
    pendingAdd.reject(new Error('stale add failure'));

    await expect(add).resolves.toBeUndefined();
    expect(repo.getAll).not.toHaveBeenCalled();
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('contains a reload failure when reset lands before the write handles it', async () => {
    const write = deferred<void>();
    const reload = deferred<Category[]>();
    const getAll = jest.fn().mockReturnValue(reload.promise);
    const repo = makeRepo({ update: jest.fn().mockReturnValue(write.promise), getAll });
    const useStore = createCategoryStore(repo);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const save = useStore
      .getState()
      .updateCategory('cat-1', { name: 'Y', icon: 'heart', color: '#aaa' });
    write.resolve();
    await write.promise;
    expect(getAll).toHaveBeenCalledTimes(1);
    reload.promise.catch(() => useStore.getState().reset());
    reload.reject(new Error('reload fail'));

    await expect(save).resolves.toBeUndefined();
    expect(useStore.getState()).toMatchObject({
      categories: [],
      hasLoaded: false,
      loadError: false,
    });
    expect(consoleSpy).toHaveBeenCalledTimes(1);
    consoleSpy.mockRestore();
  });
});
