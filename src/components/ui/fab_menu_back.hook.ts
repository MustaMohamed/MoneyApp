import { useEffect } from 'react';
import { BackHandler } from 'react-native';

export function useFabMenuBack(menuOpen: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!menuOpen) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [menuOpen, onClose]);
}
