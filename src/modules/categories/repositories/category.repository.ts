import uuid from 'react-native-uuid';

import { getDb, withWriteTransactionAsync } from '@/database/client';
import { copyMonthGroupsToCategory } from '@/modules/budget/database/budget_month_profiles';
import { getBudgetRowsForCategory, updateBudgetsCategory } from '@/modules/budget/database/budgets';
import {
  deleteSoleCategorySpendingPlans,
  getSpendingPlanCategoryReassignmentConflict,
  reassignSpendingPlanCategoryRows,
} from '@/modules/budget/database/spending_plan_categories';
import { sameBudgetName } from '@/modules/budget/utils/budget_name';
import {
  addCategory,
  deleteCategory,
  getCategories,
  getCategoriesByType,
  getCategoryById,
  getCategoryUsage,
  updateCategory,
} from '@/modules/categories/database/categories';
import type { Category, CategoryUsage } from '@/modules/categories/entities/category.entity';
import { isCategoryNameTaken } from '@/modules/categories/utils/category_name_taken';
import { stripNameEdges } from '@/utils/strip_name_edges';

import {
  CategoryBudgetTakenError,
  CategoryNameTakenError,
  CategoryPlanOverlapError,
} from './category.errors';

export type NewCategoryInput = Pick<Category, 'name' | 'type' | 'icon' | 'color'>;
export type UpdateCategoryInput = Pick<Category, 'name' | 'icon' | 'color'>;

export interface ICategoryRepository {
  getAll(): Promise<Category[]>;
  getAllByType(type: 'expense' | 'income'): Promise<Category[]>;
  add(data: NewCategoryInput): Promise<Category>;
  update(id: string, data: UpdateCategoryInput): Promise<void>;
  delete(id: string): Promise<void>;
  reassignAndDelete(fromId: string, toId: string): Promise<void>;
  getUsage(id: string): Promise<CategoryUsage>;
}

export class CategoryRepository implements ICategoryRepository {
  async getAll(): Promise<Category[]> {
    const db = await getDb();
    return getCategories(db);
  }

  async getAllByType(type: 'expense' | 'income'): Promise<Category[]> {
    const db = await getDb();
    return getCategoriesByType(db, type);
  }

  async add(data: NewCategoryInput): Promise<Category> {
    const db = await getDb();
    const id = String(uuid.v4());
    const now = new Date().toISOString();

    const existing = await getCategoriesByType(db, data.type);
    const maxOrder = existing.reduce((max, c) => Math.max(max, c.sort_order), -1);

    // Backstop for the UI's Zod check: uniqueness is scoped to (name, type).
    const name = stripNameEdges(data.name);
    if (isCategoryNameTaken(existing, name)) throw new CategoryNameTakenError();

    const category: Category = {
      id,
      name,
      type: data.type,
      icon: data.icon,
      color: data.color,
      is_default: 0,
      sort_order: maxOrder + 1,
      budget_group: null,
      created_at: now,
      updated_at: now,
    };
    await addCategory(db, category);
    return category;
  }

  async update(id: string, data: UpdateCategoryInput): Promise<void> {
    const db = await getDb();
    const row = await getCategoryById(db, id);
    if (!row) return;

    const name = stripNameEdges(data.name);
    const sameType = await getCategoriesByType(db, row.type);
    if (isCategoryNameTaken(sameType, name, id)) throw new CategoryNameTakenError();

    await updateCategory(db, id, { ...data, name, updated_at: new Date().toISOString() });
  }

  async delete(id: string): Promise<void> {
    const db = await getDb();
    await withWriteTransactionAsync(db, async () => {
      await deleteSoleCategorySpendingPlans(db, id);
      await deleteCategory(db, id);
    });
  }

  /** Month groups cascade with the category, so they are copied before the delete. */
  async reassignAndDelete(fromId: string, toId: string): Promise<void> {
    const db = await getDb();
    await withWriteTransactionAsync(db, async () => {
      const conflict = await getSpendingPlanCategoryReassignmentConflict(db, fromId, toId);
      if (conflict) {
        throw new CategoryPlanOverlapError(conflict.sourcePlanName, conflict.targetPlanName);
      }
      const moving = await getBudgetRowsForCategory(db, fromId);
      const held = await getBudgetRowsForCategory(db, toId);
      const taken = held.find((row) =>
        moving.some(
          (other) =>
            other.effective_from === row.effective_from && sameBudgetName(other.name, row.name),
        ),
      );
      if (taken) throw new CategoryBudgetTakenError(taken.name, taken.effective_from);
      await db.runAsync('UPDATE transactions SET category_id = ? WHERE category_id = ?', [
        toId,
        fromId,
      ]);
      await db.runAsync('UPDATE commitments SET category_id = ? WHERE category_id = ?', [
        toId,
        fromId,
      ]);
      await updateBudgetsCategory(db, fromId, toId, new Date().toISOString());
      await copyMonthGroupsToCategory(db, fromId, toId);
      await reassignSpendingPlanCategoryRows(db, fromId, toId);
      await db.runAsync('DELETE FROM categories WHERE id = ?', [fromId]);
    });
  }

  async getUsage(id: string): Promise<CategoryUsage> {
    const db = await getDb();
    return getCategoryUsage(db, id);
  }
}
