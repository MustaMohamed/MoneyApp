import { act, renderHook } from '@testing-library/react-native';

import { DurationType, RecurrencePeriod, RecurrencePreset } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { useAccountStore } from '@/modules/accounts/store/account.store';
import {
  resolveCommitmentFormStripError,
  useCommitmentFormBodyPickers,
  useCommitmentFormStripAccounts,
} from '@/modules/commitments/screens/commitments/components/commitment_form_body.hook';
import { useCommitmentFormBodyState } from '@/modules/commitments/screens/commitments/components/commitment_form_body.state';
import { makeTestAccount } from '@/test_helpers/transaction';

const entries = () => useCommitmentFormBodyState.getState().entries;

// Mounts the lower copy first, so each copy's owner is read off the key its mount added.
async function mountTwoCopies() {
  const lower = await renderHook(() => useCommitmentFormBodyPickers());
  const [lowerOwner] = Object.keys(entries());
  const upper = await renderHook(() => useCommitmentFormBodyPickers());
  return { lower, lowerOwner, upper };
}

// The four values the Ends row tap reads off the form.
const NEVER_HELD = {
  durationType: DurationType.Forever,
  endAfterCount: undefined,
  endDate: undefined,
  startDate: '2026-10-20',
};

beforeEach(() => {
  useCommitmentFormBodyState.getState().reset();
});

describe('useCommitmentFormBodyPickers', () => {
  it('a picker or the Ends sheet opened on one mounted copy stays closed on the other', async () => {
    const { lower, upper } = await mountTwoCopies();

    await act(async () => lower.result.current.setCategoryPickerVisible(true));
    await act(async () => upper.result.current.openEndsSheet(NEVER_HELD));

    expect(lower.result.current.state.categoryPickerVisible).toBe(true);
    expect(upper.result.current.state.categoryPickerVisible).toBe(false);
    expect(upper.result.current.state.choiceSheet).toBe('ends');
    expect(lower.result.current.state.choiceSheet).toBeUndefined();
  });

  it('a choice sheet opened on one mounted copy stays closed on the other', async () => {
    const { lower, upper } = await mountTwoCopies();

    await act(async () => lower.result.current.openEndsSheet(NEVER_HELD));

    expect(lower.result.current.state.choiceSheet).toBe('ends');
    expect(upper.result.current.state.choiceSheet).toBeUndefined();

    await act(async () => upper.result.current.openEndsSheet(NEVER_HELD));
    await act(async () => lower.result.current.closeChoiceSheet());

    expect(lower.result.current.state.choiceSheet).toBeUndefined();
    expect(upper.result.current.state.choiceSheet).toBe('ends');
  });

  it('openRepeatsSheet on one mounted copy seeds its draft and opens its sheet, the other copy reading neither (MA-276)', async () => {
    const { lower, lowerOwner, upper } = await mountTwoCopies();

    await act(async () => lower.result.current.openRepeatsSheet(2, RecurrencePeriod.Weeks));

    expect(lower.result.current.owner).toBe(lowerOwner);
    expect(lower.result.current.state.choiceSheet).toBe('repeats');
    expect(entries()[lowerOwner].repeatsDraft).toStrictEqual({
      preset: RecurrencePreset.Custom,
      every: 2,
      period: RecurrencePeriod.Weeks,
    });
    expect(upper.result.current.state.choiceSheet).toBeUndefined();
    expect(entries()[upper.result.current.owner].repeatsDraft).toBeUndefined();
  });

  it('openEndsSheet on one mounted copy seeds its draft and opens its sheet, the other copy reading neither (MA-277)', async () => {
    const { lower, lowerOwner, upper } = await mountTwoCopies();

    await act(async () =>
      lower.result.current.openEndsSheet({
        ...NEVER_HELD,
        durationType: DurationType.AfterCount,
        endAfterCount: 5,
      }),
    );

    expect(lower.result.current.state.choiceSheet).toBe('ends');
    expect(entries()[lowerOwner].endsDraft).toStrictEqual({
      type: DurationType.AfterCount,
      count: 5,
      date: '2026-12-31',
    });
    expect(upper.result.current.state.choiceSheet).toBeUndefined();
    expect(entries()[upper.result.current.owner].endsDraft).toBeUndefined();
  });

  it('unmounting one copy leaves the other copy open picker as it was', async () => {
    const { lower, lowerOwner, upper } = await mountTwoCopies();
    await act(async () => lower.result.current.setCategoryPickerVisible(true));
    const shown = entries()[lowerOwner];

    expect(Object.keys(entries())).toHaveLength(2);

    await upper.unmount();

    expect(Object.keys(entries())).toEqual([lowerOwner]);
    expect(entries()[lowerOwner]).toBe(shown);
    expect(lower.result.current.state.categoryPickerVisible).toBe(true);
  });

  it('unmounting both copies leaves no entry behind', async () => {
    const { lower, upper } = await mountTwoCopies();
    await act(async () => upper.result.current.openEndsSheet(NEVER_HELD));

    await upper.unmount();
    await lower.unmount();

    expect(entries()).toEqual({});
  });
});

describe('useCommitmentFormStripAccounts', () => {
  const originalLoadAccountLookup = useAccountStore.getState().loadAccountLookup;
  const active = makeTestAccount({ id: 'acc-active', name: 'Cash' });
  const archived = makeTestAccount({ id: 'acc-archived', name: 'Old savings', is_archived: 1 });
  const deleted = makeTestAccount({ id: 'acc-deleted', name: 'Closed card', is_deleted: 1 });
  let loadAccountLookup: jest.Mock;

  beforeEach(() => {
    useAccountStore.getState().reset();
    loadAccountLookup = jest.fn().mockResolvedValue(undefined);
    useAccountStore.setState({
      accounts: [active],
      archivedAccounts: [archived],
      accountLookupById: { [deleted.id]: deleted },
      loadAccountLookup,
    });
  });

  afterEach(async () => {
    await act(async () => {
      useAccountStore.setState({ loadAccountLookup: originalLoadAccountLookup });
      useAccountStore.getState().reset();
    });
  });

  it('resolves the active, the archived and the lookup-held deleted account by id', async () => {
    const { result } = await renderHook(() => useCommitmentFormStripAccounts(deleted.id));

    expect(result.current.accountsById.get(active.id)).toBe(active);
    expect(result.current.accountsById.get(archived.id)).toBe(archived);
    expect(result.current.accountsById.get(deleted.id)).toBe(deleted);
  });

  it("looks up the commitment's account when it has one", async () => {
    await renderHook(() => useCommitmentFormStripAccounts(deleted.id));

    expect(loadAccountLookup).toHaveBeenCalledWith([deleted.id]);
  });

  it('looks up nothing for a commitment with no account', async () => {
    await renderHook(() => useCommitmentFormStripAccounts(undefined));

    expect(loadAccountLookup).not.toHaveBeenCalled();
  });
});

// The strip's own read feeds the resolver, as the body composes them.
const useStripError = (accountId: string | undefined) =>
  resolveCommitmentFormStripError(useCommitmentFormStripAccounts(accountId), accountId);

describe('resolveCommitmentFormStripError', () => {
  const originalLoadAccountLookup = useAccountStore.getState().loadAccountLookup;
  const active = makeTestAccount({ id: 'acc-active', name: 'Cash' });
  const archived = makeTestAccount({ id: 'acc-archived', name: 'Old savings', is_archived: 1 });
  const deleted = makeTestAccount({ id: 'acc-deleted', name: 'Closed card', is_deleted: 1 });
  const missingId = 'acc-missing';

  beforeEach(() => {
    useAccountStore.getState().reset();
    useAccountStore.setState({
      accounts: [active],
      archivedAccounts: [archived],
      accountLookupById: { [deleted.id]: deleted },
      accountLookupFailedIds: { [missingId]: true },
      loadAccountLookup: jest.fn().mockResolvedValue(undefined),
    });
  });

  afterEach(async () => {
    await act(async () => {
      useAccountStore.setState({ loadAccountLookup: originalLoadAccountLookup });
      useAccountStore.getState().reset();
    });
  });

  it('names the lookup error while the lookup failed and the id is unresolved', async () => {
    const { result } = await renderHook(() => useStripError(missingId));

    expect(result.current).toBe(Strings.transactionsAccountLookupError);
  });

  it('reads undefined for an id the shared read resolves, the cache-only one included', async () => {
    const { result } = await renderHook(() => useStripError(deleted.id));

    expect(result.current).toBeUndefined();
  });

  it('reads undefined once the lookup no longer fails', async () => {
    const { result } = await renderHook(() => useStripError(missingId));
    expect(result.current).toBe(Strings.transactionsAccountLookupError);

    await act(async () => useAccountStore.setState({ accountLookupFailedIds: {} }));

    expect(result.current).toBeUndefined();
  });

  it('MA-340: reads undefined for an unresolved id while the only marked failure is on another id', async () => {
    // The app-wide flag a failure elsewhere raised before MA-340; the read must not consult it.
    const legacyFlag = { accountLookupError: true };
    await act(async () =>
      useAccountStore.setState({
        ...legacyFlag,
        accountLookupFailedIds: { 'acc-elsewhere': true },
      }),
    );

    const { result } = await renderHook(() => useStripError(missingId));

    expect(result.current).toBeUndefined();
  });

  it('reads undefined for an undefined id', async () => {
    const hook = await renderHook(
      (props: { accountId: string | undefined }) => useStripError(props.accountId),
      { initialProps: { accountId: missingId } },
    );
    expect(hook.result.current).toBe(Strings.transactionsAccountLookupError);

    await hook.rerender({ accountId: undefined });

    expect(hook.result.current).toBeUndefined();
  });
});
