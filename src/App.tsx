/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { CheckoutModal } from './components/CheckoutModal';
import { CustomizeDrinkModal } from './components/CustomizeDrinkModal';
import { ManagerPinModal } from './components/ManagerPinModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { NavRail } from './components/NavRail';
import { ToastStack } from './components/ToastStack';
import { CrmScreen } from './screens/CrmScreen';
import { GoogleSheetsScreen } from './screens/GoogleSheetsScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { KdsScreen } from './screens/KdsScreen';
import { LoginScreen } from './screens/LoginScreen';
import { MenuRecipesScreen } from './screens/MenuRecipesScreen';
import { OrdersScreen } from './screens/OrdersScreen';
import { OverviewScreen } from './screens/OverviewScreen';
import { PosScreen } from './screens/PosScreen';
import { PromotionsScreen } from './screens/PromotionsScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { SecurityScreen } from './screens/SecurityScreen';
import { ShiftsScreen } from './screens/ShiftsScreen';
import { StocktakeScreen } from './screens/StocktakeScreen';
import { TablesScreen } from './screens/TablesScreen';
import { AppProvider, useApp } from './store/AppContext';
import { ScreenId } from './types';

const CORE_MOBILE_TABS: ScreenId[] = ['tables', 'pos', 'orders', 'kds', 'overview'];

const AppShell: React.FC = () => {
  const { activeScreen, currentUser } = useApp();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeScreen]);

  if (!currentUser) {
    return (
      <>
        <LoginScreen />
        <ToastStack />
      </>
    );
  }

  const renderScreen = () => {
    switch (activeScreen) {
      case 'overview':
        return <OverviewScreen />;
      case 'pos':
        return <PosScreen />;
      case 'tables':
        return <TablesScreen />;
      case 'orders':
        return <OrdersScreen />;
      case 'kds':
        return <KdsScreen />;
      case 'shifts':
        return <ShiftsScreen />;
      case 'menu':
        return <MenuRecipesScreen />;
      case 'inventory':
        return <InventoryScreen />;
      case 'stocktake':
        return <StocktakeScreen />;
      case 'crm':
        return <CrmScreen />;
      case 'promotions':
        return <PromotionsScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'security':
        return <SecurityScreen />;
      case 'sheets':
        return <GoogleSheetsScreen />;
      default:
        return <PosScreen />;
    }
  };

  const showMobileBottomNav = CORE_MOBILE_TABS.includes(activeScreen);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink">
      <NavRail />
      <main className="flex-1 min-w-0 flex flex-col">{renderScreen()}</main>
      {showMobileBottomNav && <MobileBottomNav />}
      <CustomizeDrinkModal />
      <CheckoutModal />
      <ManagerPinModal />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
