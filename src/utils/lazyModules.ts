import { lazy } from 'react';

export const loadHubScreen = () =>
  import('../screens/HubScreen').then((m) => ({ default: m.HubScreen }));
export const loadCountingBasketScreen = () =>
  import('../screens/CountingBasketScreen').then((m) => ({ default: m.CountingBasketScreen }));
export const loadFingerCountingScreen = () =>
  import('../screens/FingerCountingScreen').then((m) => ({ default: m.FingerCountingScreen }));
export const loadMathQuizScreen = () =>
  import('../screens/MathQuizScreen').then((m) => ({ default: m.MathQuizScreen }));
export const loadCompareScreen = () =>
  import('../screens/CompareScreen').then((m) => ({ default: m.CompareScreen }));
export const loadPatternsScreen = () =>
  import('../screens/PatternsScreen').then((m) => ({ default: m.PatternsScreen }));
export const loadShapesScreen = () =>
  import('../screens/ShapesScreen').then((m) => ({ default: m.ShapesScreen }));
export const loadOrderScreen = () =>
  import('../screens/OrderScreen').then((m) => ({ default: m.OrderScreen }));
export const loadNumberTraceScreen = () =>
  import('../screens/NumberTraceScreen').then((m) => ({ default: m.NumberTraceScreen }));
export const loadSunnyClockScreen = () =>
  import('../screens/SunnyClockScreen').then((m) => ({ default: m.SunnyClockScreen }));
export const loadStickerBookScreen = () =>
  import('../screens/StickerBookScreen').then((m) => ({ default: m.StickerBookScreen }));
export const loadGrownUpModal = () =>
  import('../components/GrownUpModal').then((m) => ({ default: m.GrownUpModal }));
export const loadProfileSwitcherModal = () =>
  import('../components/ProfileSwitcherModal').then((m) => ({ default: m.ProfileSwitcherModal }));
export const loadSelfieStickerModal = () =>
  import('../components/SelfieStickerModal').then((m) => ({ default: m.SelfieStickerModal }));

export const HubScreen = lazy(loadHubScreen);
export const CountingBasketScreen = lazy(loadCountingBasketScreen);
export const FingerCountingScreen = lazy(loadFingerCountingScreen);
export const MathQuizScreen = lazy(loadMathQuizScreen);
export const CompareScreen = lazy(loadCompareScreen);
export const PatternsScreen = lazy(loadPatternsScreen);
export const ShapesScreen = lazy(loadShapesScreen);
export const OrderScreen = lazy(loadOrderScreen);
export const NumberTraceScreen = lazy(loadNumberTraceScreen);
export const SunnyClockScreen = lazy(loadSunnyClockScreen);
export const StickerBookScreen = lazy(loadStickerBookScreen);
export const GrownUpModal = lazy(loadGrownUpModal);
export const ProfileSwitcherModal = lazy(loadProfileSwitcherModal);
export const SelfieStickerModal = lazy(loadSelfieStickerModal);

export async function preloadAllLazyModules(): Promise<void> {
  await Promise.allSettled([
    loadHubScreen(),
    loadCountingBasketScreen(),
    loadFingerCountingScreen(),
    loadMathQuizScreen(),
    loadCompareScreen(),
    loadPatternsScreen(),
    loadShapesScreen(),
    loadOrderScreen(),
    loadNumberTraceScreen(),
    loadSunnyClockScreen(),
    loadStickerBookScreen(),
    loadGrownUpModal(),
    loadProfileSwitcherModal(),
    loadSelfieStickerModal(),
  ]);
}
