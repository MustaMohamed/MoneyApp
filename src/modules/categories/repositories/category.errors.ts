export class CategoryNameTakenError extends Error {
  constructor() {
    super('A category of this type already holds this name');
    this.name = 'CategoryNameTakenError';
  }
}

export class CategoryPlanOverlapError extends Error {
  constructor(
    readonly sourcePlanName: string,
    readonly targetPlanName: string,
  ) {
    super('The two categories belong to overlapping spending plans');
    this.name = 'CategoryPlanOverlapError';
  }
}

export class CategoryBudgetTakenError extends Error {
  constructor(
    readonly budgetName: string,
    readonly yearMonth: string,
  ) {
    super('The target category already holds a budget with this name in this month');
    this.name = 'CategoryBudgetTakenError';
  }
}

export class CategoryReloadError extends Error {
  constructor(cause: unknown) {
    super('The category list could not reload after a committed save');
    this.name = 'CategoryReloadError';
    this.cause = cause;
  }
}
