import { renderHook } from '@testing-library/react-native';

import { useFabMenuBack } from '@/components/ui/fab_menu_back.hook';
import {
  type BackHandlerMock,
  installBackHandlerSpy,
  pressBack,
} from '@/test_helpers/back_handler';

let backHandler: BackHandlerMock;

beforeEach(() => {
  backHandler = installBackHandlerSpy();
});

afterEach(() => {
  backHandler.spy.mockRestore();
});

function mountMenu(menuOpen: boolean, onClose: () => void) {
  return renderHook((props: { menuOpen: boolean }) => useFabMenuBack(props.menuOpen, onClose), {
    initialProps: { menuOpen },
  });
}

describe('useFabMenuBack', () => {
  it('adds no Back listener while the menu is closed', async () => {
    await mountMenu(false, jest.fn());

    expect(backHandler.spy).not.toHaveBeenCalled();
  });

  it('closes the open menu on Back and consumes the press', async () => {
    const onClose = jest.fn();
    await mountMenu(true, onClose);

    expect(pressBack(backHandler.spy)).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('removes the listener when the menu closes', async () => {
    const view = await mountMenu(true, jest.fn());
    expect(backHandler.removeMocks).toHaveLength(1);

    await view.rerender({ menuOpen: false });

    expect(backHandler.removeMocks[0]).toHaveBeenCalledTimes(1);
  });

  it('removes the listener on unmount', async () => {
    const view = await mountMenu(true, jest.fn());
    expect(backHandler.removeMocks).toHaveLength(1);

    await view.unmount();

    expect(backHandler.removeMocks[0]).toHaveBeenCalledTimes(1);
  });
});
