import React, { useState, useEffect } from "react";
import { 
  AnimatePresence, 
  motion 
} from "motion/react";
import { 
  Building2, 
  LayoutDashboard, 
  Settings, 
  Smartphone, 
  Store, 
  ShieldAlert, 
  TrendingUp, 
  CheckCircle, 
  X, 
  AlertTriangle, 
  Clock 
} from "lucide-react";
import { 
  Category, 
  InventoryItem, 
  Customer, 
  Sale, 
  Shift, 
  CashDrawerTransaction,
  Employee,
  Supplier,
  InvoiceLog
} from "./types";
import PosTerminal from "./components/PosTerminal";
import BackOffice from "./components/BackOffice";

export default function App() {
  // Navigation active screen: 'pos' or 'backoffice'
  const [currentView, setCurrentView] = useState<'pos' | 'backoffice'>('pos');
  
  // Master Synced Datastore states
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [drawerTransactions, setDrawerTransactions] = useState<CashDrawerTransaction[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [invoiceLogs, setInvoiceLogs] = useState<InvoiceLog[]>([]);

  // Status flags
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showNotification, setShowNotification] = useState<boolean>(false);
  const [notifMessage, setNotifMessage] = useState<{ title: string, body: string, type: 'success' | 'warning' }>({
    title: "", body: "", type: "success"
  });

  // Calculate stats on inventory triggers
  const activeShift = shifts.find(s => s.status === "Open") || null;
  const criticalItemsCount = items.filter(i => i.stock <= i.minStock).length;

  // Sync / Fetch master registries
  const syncDataRegistries = async () => {
    try {
      setIsLoading(true);
      
      const [
        resCats, 
        resItems, 
        resCusts, 
        resSales, 
        resShifts, 
        resTrans,
        resEmps,
        resSups,
        resLogs
      ] = await Promise.all([
        fetch("/api/categories"),
        fetch("/api/items"),
        fetch("/api/customers"),
        fetch("/api/sales"),
        fetch("/api/shifts"),
        fetch("/api/shifts/transactions"),
        fetch("/api/employees"),
        fetch("/api/suppliers"),
        fetch("/api/invoice-logs")
      ]);

      if (!resCats.ok || !resItems.ok || !resCusts.ok || !resSales.ok || !resShifts.ok || !resTrans.ok || !resEmps.ok || !resSups.ok || !resLogs.ok) {
        throw new Error("Failed to communicate with full-stack service endpoints properly.");
      }

      const catsData = await resCats.json();
      const itemsData = await resItems.json();
      const custData = await resCusts.json();
      const salesData = await resSales.json();
      const shiftsData = await resShifts.json();
      const transData = await resTrans.json();
      const empsData = await resEmps.json();
      const supsData = await resSups.json();
      const logsData = await resLogs.json();

      setCategories(catsData);
      setItems(itemsData);
      setCustomers(custData);
      setSales(salesData);
      setShifts(shiftsData);
      setDrawerTransactions(transData);
      setEmployees(empsData);
      setSuppliers(supsData);
      setInvoiceLogs(logsData);
      setApiError(null);
    } catch (err: any) {
      console.error(err);
      setApiError("Express core service is sleeping or starting up. Re-syncing database parameters shortly...");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    syncDataRegistries();
    
    // Check key low items on launch and flash warning triggers
    const timer = setTimeout(() => {
      const lowItems = items.filter(i => i.stock <= i.minStock);
      if (lowItems.length > 0) {
        triggerGlobalAlert(
          "Critical Stock Alert", 
          `We have ${lowItems.length} products near deplete-threshold levels (e.g., ${lowItems[0].name}). Propose replenishment in AI forecast panel.`, 
          "warning"
        );
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [items.length]);

  // Alert Manager utility
  const triggerGlobalAlert = (title: string, body: string, type: 'success' | 'warning') => {
    setNotifMessage({ title, body, type });
    setShowNotification(true);
    // auto dismiss
    setTimeout(() => {
      setShowNotification(false);
    }, 6000);
  };

  // Operation executors mapped to POST endpoints
  const handleOpenShift = async (openedBy: string, startingCash: number) => {
    try {
      const response = await fetch("/api/shifts/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ openedBy, startingCash })
      });
      const updated = await response.json();
      triggerGlobalAlert("Drawer Shift Created", `Active checkout cash registers opened under: ${openedBy}`, "success");
      await syncDataRegistries();
      return updated;
    } catch (error) {
       console.error("Open shift error:", error);
    }
  };

  const handleCloseShift = async (actualEndingCash: number) => {
    if (!activeShift) return;
    try {
      const response = await fetch(`/api/shifts/close/${activeShift.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actualEndingCash })
      });
      const closed = await response.json();
      
      const auditResult = closed.difference === 0 
        ? "Exact balance reconciliation!" 
        : `Discrepancy registered: $${closed.difference.toFixed(2)}`;
        
      triggerGlobalAlert("Shift Reconciliation Audited", `POS terminals closed. ${auditResult}`, closed.difference === 0 ? "success" : "warning");
      await syncDataRegistries();
      return closed;
    } catch (error) {
      console.error("Close shift error:", error);
    }
  };

  const handleRegisterSale = async (saleData: any) => {
    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(saleData)
      });
      const result = await response.json();
      
      // Flash notifications on stock-out alerts
      const restockTriggers = result.items.filter((it: any) => {
        const matchingItem = items.find(inv => inv.id === it.itemId);
        return matchingItem ? (matchingItem.stock - it.quantity) <= matchingItem.minStock : false;
      });

      if (restockTriggers.length > 0) {
        triggerGlobalAlert(
          "Replenish Alert Issued", 
          `Stock drop detected for: ${restockTriggers[0].name}. Direct purchase requested.`, 
          "warning"
        );
      } else {
        triggerGlobalAlert("Ticket final authorization", `Sale generated successfully. Receipt ${result.receiptNumber}`, "success");
      }

      await syncDataRegistries();
      return result;
    } catch (error) {
      console.error("Register sale error:", error);
    }
  };

  const handleDrawerTransaction = async (type: 'In' | 'Out', amount: number, reason: string) => {
    try {
      const response = await fetch("/api/shifts/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, amount, reason })
      });
      const trans = await response.json();
      triggerGlobalAlert(
        type === 'In' ? "Cash safe supply added" : "Cash safe drop completed", 
        `Registered $${amount.toFixed(2)} under rationale: "${reason}"`, 
        "success"
      );
      await syncDataRegistries();
      return trans;
    } catch (error) {
      console.error("Drawer safe drop error:", error);
    }
  };

  const handleQuickCustomer = async (custData: any) => {
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(custData)
      });
      const generated = await response.json();
      triggerGlobalAlert("CRM profile generated", `Created loyalty profile for: ${generated.name}. Points tier established.`, "success");
      await syncDataRegistries();
      return generated;
    } catch (error) {
      console.error("Enroll customer error:", error);
    }
  };

  // Employee CRUD handlers
  const handleAddEmployee = async (empData: any) => {
    try {
      const response = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(empData)
      });
      const result = await response.json();
      triggerGlobalAlert("Employee Profile Created", `Registered ${result.name} as ${result.role}`, "success");
      await syncDataRegistries();
      return result;
    } catch (error) {
      console.error("Add employee error:", error);
    }
  };

  const handleUpdateEmployee = async (id: string, empData: any) => {
    try {
      const response = await fetch(`/api/employees/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(empData)
      });
      const result = await response.json();
      triggerGlobalAlert("Employee Updated", `Updated roles and settings for: ${result.name}`, "success");
      await syncDataRegistries();
      return result;
    } catch (error) {
      console.error("Update employee error:", error);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      const response = await fetch(`/api/employees/${id}`, {
        method: "DELETE"
      });
      await response.json();
      triggerGlobalAlert("Employee Deleted", `Employee credentials and profile deleted.`, "success");
      await syncDataRegistries();
    } catch (error) {
      console.error("Delete employee error:", error);
    }
  };

  // Directory CRUDs
  const handleAddCategory = async (name: string, color: string) => {
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, color })
    });
    const parsed = await res.json();
    triggerGlobalAlert("Category created", `Catalog Category: "${name}" initialized.`, "success");
    return parsed;
  };

  const handleAddItem = async (itemData: any) => {
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(itemData)
    });
    const parsed = await res.json();
    triggerGlobalAlert("Catalog item compiled", `Product ${parsed.name} saved under Price SKU: ${parsed.sku}`, "success");
    return parsed;
  };

  const handleUpdateItem = async (id: string, itemData: any) => {
    const res = await fetch(`/api/items/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(itemData)
    });
    const parsed = await res.json();
    triggerGlobalAlert("Product parameters saved", `Updated parameters for: ${parsed.name}`, "success");
    return parsed;
  };

  const handleDeleteItem = async (id: string) => {
    await fetch(`/api/items/${id}`, { method: "DELETE" });
    triggerGlobalAlert("Product catalog dropped", "Inventory item deleted from master logs.", "success");
  };

  const handleAdjustStockLevel = async (id: string, type: 'in' | 'out' | 'override', quantity: number) => {
    const res = await fetch(`/api/items/${id}/adjust`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, quantity })
    });
    const parsed = await res.json();
    triggerGlobalAlert("Inventory adjustments saved", `New stock level for ${parsed.name}: ${parsed.stock} units`, "success");
    return parsed;
  };

  const handleAddCustomer = async (custData: any) => {
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(custData)
    });
    const parsed = await res.json();
    triggerGlobalAlert("CRM Account Enrolled", `${parsed.name} tier points initialized!`, "success");
    return parsed;
  };

  const handleUpdateCustomer = async (id: string, custData: any) => {
    const res = await fetch(`/api/customers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(custData)
    });
    const parsed = await res.json();
    triggerGlobalAlert("CRM Profile updated", `Account details saved for: ${parsed.name}`, "success");
    return parsed;
  };

  const handleDeleteCustomer = async (id: string) => {
    await fetch(`/api/customers/${id}`, { method: "DELETE" });
    triggerGlobalAlert("CRM profile removed", "Customer profile deleted from active directory.", "success");
  };

  return (
    <div id="loyverse_pos_app" className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800 selection:bg-teal-200">
      
      {/* BRANDING TOP ACTION NAVIGATION BAR */}
      <header id="master_navigation_header" className="bg-[#1E293B] text-white flex items-center justify-between px-6 py-4 border-b border-slate-800 shadow-sm relative z-40 select-none">
        
        {/* BRAND IDENTITY DECORATOR */}
        <div className="flex items-center gap-3">
          <div className="bg-teal-500 text-white p-2 rounded-xl shadow font-black flex items-center justify-center transform hover:rotate-3 transition">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight leading-none uppercase select-none text-white">
              LOYVERSE POS
            </h1>
            <span className="text-[10px] font-bold text-teal-400 tracking-widest block mt-0.5 uppercase">
              Professional Edition
            </span>
          </div>
        </div>

        {/* WORKSPACE MODE PICKERS */}
        <div id="mode_selector_tabs" className="bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/40 flex gap-1">
          <button
            id="tab_switch_pos"
            onClick={() => setCurrentView('pos')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer select-none ${
              currentView === 'pos' 
                ? "bg-white text-teal-600 shadow" 
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            POS Terminal
          </button>

          <button
            id="tab_switch_backoffice"
            onClick={() => setCurrentView('backoffice')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer select-none ${
              currentView === 'backoffice' 
                ? "bg-white text-teal-600 shadow" 
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Back Office
          </button>
        </div>

        {/* SYSTEM STATUS LABELS */}
        <div className="flex items-center gap-3">
          
          {/* HIGH-VISIBILITY ALERT BADGES */}
          {criticalItemsCount > 0 && (
            <button
              id="low_stock_quick_nag"
              onClick={() => {
                setCurrentView('backoffice');
                // Auto switch tab in back office can be performed by setting tab
              }}
              className="bg-amber-500 hover:bg-amber-600 text-[10px] font-black uppercase text-zinc-950 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition animation-bounce"
            >
              <ShieldAlert className="w-3.5 h-3.5 animate-bounce" />
              {criticalItemsCount} Alerts
            </button>
          )}

          <div className="hidden md:flex text-right text-xs">
            <p className="font-semibold text-slate-300">Registers Online</p>
            <p className="text-[10px] text-teal-400 font-mono">127.0.0.1:3000</p>
          </div>
        </div>
      </header>

      {/* CORE FRAMEWORK WORKSPACE */}
      <main className="flex-1 relative">
        
        {/* SERVICE INITIALIZING SCREEN */}
        {isLoading && items.length === 0 ? (
          <div id="pos_splash_loader" className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#F8FAFC]">
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-slate-500 font-bold text-xs uppercase tracking-wider">Loading Full Stack POS Registers...</p>
            <p className="text-[10px] text-slate-400 mt-1 font-mono">Connecting with storage engine data_store.json</p>
          </div>
        ) : null}

        {/* ERROR STATUS INDICATOR */}
        {apiError && (
          <div id="service_error_billboard" className="bg-amber-500 text-zinc-950 px-5 py-3 text-xs font-bold uppercase text-center tracking-wider relative flex items-center justify-center gap-2 shadow z-50">
            <AlertTriangle className="w-4 h-4" />
            {apiError}
            <button 
              onClick={syncDataRegistries} 
              className="ml-3 bg-zinc-90 w-max px-2.5 py-1 text-[10px] font-black border border-zinc-950 rounded hover:bg-zinc-950 hover:text-white transition"
            >
              Synchronize Now
            </button>
          </div>
        )}

        {/* TRANSITION VIEW INJECTORS */}
        <div className="relative">
          {currentView === 'pos' ? (
            <PosTerminal 
              categories={categories}
              items={items}
              customers={customers}
              employees={employees}
              activeShift={activeShift}
              onOpenShift={handleOpenShift}
              onCloseShift={handleCloseShift}
              onRegisterSale={handleRegisterSale}
              onRefreshData={syncDataRegistries}
              onAddTransaction={handleDrawerTransaction}
              onQuickRegisterCustomer={handleQuickCustomer}
            />
          ) : (
            <BackOffice 
              categories={categories}
              items={items}
              customers={customers}
              sales={sales}
              shifts={shifts}
              drawerTransactions={drawerTransactions}
              employees={employees}
              suppliers={suppliers}
              invoiceLogs={invoiceLogs}
              onAddCategory={handleAddCategory}
              onAddItem={handleAddItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onAdjustStock={handleAdjustStockLevel}
              onAddCustomer={handleAddCustomer}
              onUpdateCustomer={handleUpdateCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onAddEmployee={handleAddEmployee}
              onUpdateEmployee={handleUpdateEmployee}
              onDeleteEmployee={handleDeleteEmployee}
              onRefreshData={syncDataRegistries}
            />
          )}
        </div>
      </main>

      {/* GLOBAL TOAST FLOATER NOTIFICATIONS */}
      <AnimatePresence>
        {showNotification && (
          <motion.div
            id="global_toast_alert"
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-slate-900 border border-slate-850 text-white rounded-2xl shadow-2xl p-4 flex items-start gap-3.5"
          >
            <span className={`p-2 rounded-full shrink-0 ${
              notifMessage.type === 'warning' ? 'bg-amber-500/10 text-amber-400' : 'bg-teal-500/10 text-teal-400'
            }`}>
              {notifMessage.type === 'warning' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
            </span>
            <div className="flex-1">
              <h5 className="text-xs font-black uppercase text-white tracking-wide">{notifMessage.title}</h5>
              <p className="text-xs text-slate-400 mt-1 font-semibold leading-relaxed">{notifMessage.body}</p>
            </div>
            <button 
              onClick={() => setShowNotification(false)}
              className="text-slate-500 hover:text-white transition p-1 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <footer id="master_app_footer" className="bg-slate-900 text-slate-500 text-[10px] text-center py-4 border-t border-slate-950 relative z-30 select-none font-mono tracking-widest uppercase">
         LOYVERSE PROFESSIONAL POINT OF SALE SYSTEM // DESIGNED PURSUANT TO THE PREMIUM BLUEPRINTS
      </footer>

    </div>
  );
}
