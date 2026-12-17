import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { CustomerQrPage } from './pages/CustomerQrPage';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { KitchenPage } from './pages/KitchenPage';
import { LandingPage } from './pages/LandingPage';
import { MenuPage } from './pages/MenuPage';
import { PosPage } from './pages/PosPage';
import { PublicInvoicePage } from './pages/PublicInvoicePage';
import { SettingsPage } from './pages/SettingsPage';
import { TablesPage } from './pages/TablesPage';
import { WaiterPage } from './pages/WaiterPage';
import { DineFlowProvider } from './store/DineFlowContext';

export const App: React.FC = () => {
  return (
    <DineFlowProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/q/:tableId" element={<CustomerQrPage />} />
          <Route path="/invoice/:invoiceNumber" element={<PublicInvoicePage />} />

          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/pos" element={<PosPage />} />
            <Route path="/kitchen" element={<KitchenPage />} />
            <Route path="/waiter" element={<WaiterPage />} />
            <Route path="/tables" element={<TablesPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </DineFlowProvider>
  );
};

export default App;
