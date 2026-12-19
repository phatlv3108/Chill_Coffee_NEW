/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckoutModal } from './components/CheckoutModal';
import { CustomizeDrinkModal } from './components/CustomizeDrinkModal';
import { NavRail } from './components/NavRail';
import { ToastStack } from './components/ToastStack';
import { CrmScreen } from './screens/CrmScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { KdsScreen } from './screens/KdsScreen';
import { MenuRecipesScreen } from './screens/MenuRecipesScreen';
import { PosScreen } from './screens/PosScreen';
import { PromotionsScreen } from './screens/PromotionsScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { SecurityScreen } from './screens/SecurityScreen';
import { ShiftsScreen } from './screens/ShiftsScreen';
import { TablesScreen } from './screens/TablesScreen';
import { AppProvider, useApp } from './store/AppContext';

const AppShell: React.FC = () => {
  const { activeScreen } = useApp();

  const renderScreen = () => {
    switch (activeScreen) {
      case 'pos':
        return <PosScreen />;
      case 'tables':
        return <TablesScreen />;
      case 'kds':
        return <KdsScreen />;
      case 'shifts':
        return <ShiftsScreen />;
      case 'menu':
        return <MenuRecipesScreen />;
      case 'inventory':
        return <InventoryScreen />;
      case 'crm':
        return <CrmScreen />;
      case 'promotions':
        return <PromotionsScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'security':
        return <SecurityScreen />;
      default:
        return <PosScreen />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink">
      <NavRail />
      <main className="flex-1 min-w-0 flex flex-col">{renderScreen()}</main>
      <CustomizeDrinkModal />
      <CheckoutModal />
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
