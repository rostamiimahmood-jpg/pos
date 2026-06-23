import React, { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  motion, 
  AnimatePresence 
} from "motion/react";
import { 
  BarChart3, 
  Package, 
  Users, 
  History, 
  Bot, 
  Sparkles, 
  Plus, 
  Edit2, 
  Trash2, 
  Download, 
  Search, 
  AlertTriangle, 
  Send, 
  CheckCircle, 
  TrendingUp, 
  DollarSign, 
  Percent, 
  RefreshCw, 
  Truck, 
  ShieldAlert,
  Eye,
  EyeOff,
  Receipt,
  Upload,
  List,
  Briefcase,
  Key,
  QrCode,
  MessageCircle,
  Award,
  Mail,
  X,
  Check
} from "lucide-react";
import { 
  Category, 
  InventoryItem, 
  Customer, 
  Sale, 
  Shift, 
  CashDrawerTransaction, 
  LoyaltyTier,
  Employee,
  Supplier,
  InvoiceLog
} from "../types";

interface BackOfficeProps {
  categories: Category[];
  items: InventoryItem[];
  customers: Customer[];
  sales: Sale[];
  shifts: Shift[];
  drawerTransactions: CashDrawerTransaction[];
  employees?: Employee[];
  suppliers?: Supplier[];
  invoiceLogs?: InvoiceLog[];
  onAddCategory: (name: string, color: string) => Promise<any>;
  onAddItem: (itemData: any) => Promise<any>;
  onUpdateItem: (id: string, itemData: any) => Promise<any>;
  onDeleteItem: (id: string) => Promise<any>;
  onAdjustStock: (id: string, type: 'in' | 'out' | 'override', quantity: number) => Promise<any>;
  onAddCustomer: (custData: any) => Promise<any>;
  onUpdateCustomer: (id: string, custData: any) => Promise<any>;
  onDeleteCustomer: (id: string) => Promise<any>;
  onAddEmployee?: (empData: any) => Promise<any>;
  onUpdateEmployee?: (id: string, empData: any) => Promise<any>;
  onDeleteEmployee?: (id: string) => Promise<any>;
  onRefreshData: () => void;
}

export default function BackOffice({
  categories,
  items,
  customers,
  sales,
  shifts,
  drawerTransactions,
  employees = [],
  suppliers = [],
  invoiceLogs = [],
  onAddCategory,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAdjustStock,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onRefreshData
}: BackOfficeProps) {
  
  // Back Office Navigation Tabs
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inventory' | 'items' | 'crm' | 'shifts' | 'receipts' | 'ai' | 'employees'>('dashboard');

  // Bring Your Own Gemini API Key States
  const [customApiKey, setCustomApiKey] = useState<string>(() => localStorage.getItem("BYO_GEMINI_API_KEY") || "");
  const [showApiKeyInput, setShowApiKeyInput] = useState<boolean>(false);
  const [apiKeyFormVal, setApiKeyFormVal] = useState<string>(() => localStorage.getItem("BYO_GEMINI_API_KEY") || "");

  const handleSaveApiKey = (key: string) => {
    const trimmed = key.trim();
    setCustomApiKey(trimmed);
    setApiKeyFormVal(trimmed);
    if (trimmed) {
      localStorage.setItem("BYO_GEMINI_API_KEY", trimmed);
    } else {
      localStorage.removeItem("BYO_GEMINI_API_KEY");
    }
    setShowApiKeyInput(false);
  };

  // Items List Section Custom filters
  const [itemsSearchQuery, setItemsSearchQuery] = useState<string>("");
  const [itemsCategoryFilter, setItemsCategoryFilter] = useState<string>("all");
  const [itemsSortBy, setItemsSortBy] = useState<'name' | 'price' | 'stock' | 'margin'>("name");
  const [itemsViewMode, setItemsViewMode] = useState<'grid' | 'table'>("grid");
  const [selectedInspectItem, setSelectedInspectItem] = useState<InventoryItem | null>(null);

  // Core Management Filters
  const [stockSearchQuery, setStockSearchQuery] = useState<string>("");
  const [stockCategoryFilter, setStockCategoryFilter] = useState<string>("all");
  const [onlyLowStock, setOnlyLowStock] = useState<boolean>(false);
  const [crmSearchQuery, setCrmSearchQuery] = useState<string>("");
  const [crmCategoryFilter, setCrmCategoryFilter] = useState<string>("all");
  const [showWhatsAppModal, setShowWhatsAppModal] = useState<boolean>(false);
  const [selectedCrmCust, setSelectedCrmCust] = useState<Customer | null>(null);
  const [promoTemplate, setPromoTemplate] = useState<string>("general");
  const [customPromoMessage, setCustomPromoMessage] = useState<string>("");
  
  // Custom Promo QR Builder States
  const [promoQrItems, setPromoQrItems] = useState<string[]>([]);
  const [promoQrAction, setPromoQrAction] = useState<'remove' | 'mark_as_paid'>('mark_as_paid');
  const [promoQrItemSearch, setPromoQrItemSearch] = useState<string>("");
  
  // Receipts Management Filters & State
  const [receiptSearchQuery, setReceiptSearchQuery] = useState<string>("");
  const [receiptPaymentFilter, setReceiptPaymentFilter] = useState<string>("all");
  const [receiptDateFilter, setReceiptDateFilter] = useState<string>("");
  const [selectedReceipt, setSelectedReceipt] = useState<Sale | null>(null);

  // Bill Custom Logo State (Base64 encoded JPEG/PNG stored in localStorage)
  const [customLogo, setCustomLogo] = useState<string | null>(() => {
    return localStorage.getItem("loyverse_bill_logo");
  });
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Bill Custom Google Maps QR Code State
  const [mapsQrCode, setMapsQrCode] = useState<string | null>(() => {
    return localStorage.getItem("loyverse_maps_qr_code");
  });
  const mapsQrInputRef = useRef<HTMLInputElement>(null);

  // AI Assistant Chat state
  const [aiInput, setAiInput] = useState<string>("");
  const [aiDialog, setAiDialog] = useState<Array<{ sender: 'user' | 'assistant', text: string }>>([
    { 
      sender: 'assistant', 
      text: "Welcome to Loyverse Premium Business Insights! I am your AI Inventory & Sales Forecaster. Ask me to perform stock replenishment checks, forecast upcoming demand, or propose promotional bundles based on high-margin velocities."
    }
  ]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);

  // Forms / Dialog Popups
  // 1. Item popup states
  const [showItemModal, setShowItemModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [itemFormState, setItemFormState] = useState<{
    name: string;
    sku: string;
    barcode: string;
    categoryId: string;
    price: number;
    cost: number;
    stock: number;
    minStock: number;
    supplier: string;
    unit: string;
  }>({
    name: "",
    sku: "",
    barcode: "",
    categoryId: "",
    price: 0,
    cost: 0,
    stock: 0,
    minStock: 0,
    supplier: "",
    unit: "pcs"
  });

  // 2. Refill stock level adjuster states
  const [showRefillModal, setShowRefillModal] = useState<boolean>(false);
  const [refillItem, setRefillItem] = useState<InventoryItem | null>(null);
  const [refillQty, setRefillQty] = useState<string>("10");
  const [refillType, setRefillType] = useState<'in' | 'out' | 'override'>('in');

  // 3. Category Creator state
  const [showCatModal, setShowCatModal] = useState<boolean>(false);
  const [newCatName, setNewCatName] = useState<string>("");
  const [newCatColor, setNewCatColor] = useState<string>("#10b981");

  // 5. Automated Invoice OCR tracker states
  const [showOcrPanel, setShowOcrPanel] = useState<boolean>(false);
  const [ocrLoadingStep, setOcrLoadingStep] = useState<string>("");
  const [ocrLoading, setOcrLoading] = useState<boolean>(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [selectedOcrPreset, setSelectedOcrPreset] = useState<"acme" | "equator" | "cascadia" | null>(null);
  
  // Supplier pre-selection / mapping states
  const [ocrSelectedSupplierId, setOcrSelectedSupplierId] = useState<string>("auto");

  // Supplier Management tab filters
  const [supplierSearchQuery, setSupplierSearchQuery] = useState<string>("");
  const [supplierStatusFilter, setSupplierStatusFilter] = useState<string>("all");
  const [showSupplierModal, setShowSupplierModal] = useState<boolean>(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierFormState, setSupplierFormState] = useState<{
    name: string;
    is_active: boolean;
  }>({
    name: "",
    is_active: true
  });

  // Pending stage buffer (Stage table for user audit/verify review before committing)
  const [scannedInvoiceData, setScannedInvoiceData] = useState<{
    supplier: string;
    invoiceDate?: string;
    invoiceNumber?: string;
    items: Array<{
      name: string;
      sku: string;
      quantity: number;
      cost: number;
      totalCost: number;
    }>;
    totalInvoiceCost: number;
  } | null>(null);

  const [ocrCommitSuccess, setOcrCommitSuccess] = useState<boolean>(false);

  // Trigger server-side OCR processing with Gemini
  const runInvoiceOcr = async (presetKey?: "acme" | "equator" | "cascadia", fileBase64?: string, fileMimeType?: string) => {
    setOcrLoading(true);
    setOcrError(null);
    setOcrCommitSuccess(false);
    setSelectedOcrPreset(presetKey || null);

    try {
      setOcrLoadingStep("Initiating Cloud Run container context...");
      await new Promise(r => setTimeout(r, 600));

      setOcrLoadingStep("Executing Gemini-3.5 Multimodal OCR scan...");
      await new Promise(r => setTimeout(r, 700));

      setOcrLoadingStep("Parsing layout & extracting bought products...");
      
      const payload: any = {
        selectedSupplierId: ocrSelectedSupplierId
      };
      if (fileBase64) {
        payload.image = fileBase64;
        payload.mimeType = fileMimeType;
      } else if (presetKey) {
        payload.presetName = presetKey;
      } else {
        throw new Error("No invoice file or preset was selected.");
      }

      const res = await fetch("/api/gemini/ocr-invoice", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-gemini-key": customApiKey || ""
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (errData.status === "ERROR" || res.status === 422) {
          throw new Error("The system could not read this specific invoice format.");
        }
        throw new Error(errData.error || "Failed to scan and extract invoice.");
      }

      const parsedData = await res.json();
      
      // Safety check: is the AI output actually structured with items?
      if (parsedData.status === "ERROR") {
        throw new Error("The system could not read this specific invoice format.");
      }

      if (!parsedData.items || !Array.isArray(parsedData.items)) {
        throw new Error("Parsing error. The invoice layout was not recognized.");
      }

      parsedData.items = parsedData.items.map((it: any) => ({
        ...it,
        sku: it.sku || `SKU-${Math.floor(1000 + Math.random() * 9000)}`
      }));

      // Automatically precheck or map the recognized supplier
      if (parsedData.mappedSupplierId) {
        setOcrSelectedSupplierId(parsedData.mappedSupplierId);
      }

      setScannedInvoiceData(parsedData);
      setOcrLoadingStep("");
    } catch (err: any) {
      console.error("Pipeline failed to parse JSON:", err);
      setOcrError(err.message || "Parsing error. The invoice layout was not recognized.");
    } finally {
      setOcrLoading(false);
    }
  };

  // Commit verified staging table to physical memory / POS registers
  const commitVerifiedOcrInventory = async () => {
    if (!scannedInvoiceData || !scannedInvoiceData.items) return;
    setOcrLoading(true);
    setOcrLoadingStep("Committing verified quantities to live database...");
    
    try {
      for (const line of scannedInvoiceData.items) {
        const existing = items.find(
          i => i.name.toLowerCase().trim() === line.name.toLowerCase().trim()
        );

        if (existing) {
          // Standard stock refill (+Qty), update cost price, and register supplier
          const updatedItemPayload = {
            name: existing.name,
            sku: existing.sku,
            barcode: existing.barcode,
            categoryId: existing.categoryId,
            price: existing.price, // Preserve selling price
            cost: line.cost, // Refreshes cost to new invoice purchase rate
            stock: existing.stock + line.quantity,
            minStock: existing.minStock,
            supplier: scannedInvoiceData.supplier,
            unit: existing.unit || "pcs"
          };
          await onUpdateItem(existing.id, updatedItemPayload);
        } else {
          // Create new catalog entry
          const newItemPayload = {
            name: line.name,
            sku: line.sku || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
            barcode: `${Math.floor(100000000000 + Math.random() * 900000000000)}`,
            categoryId: "", // starts uncategorized
            price: line.cost * 1.3, // default markup for register use
            cost: line.cost,
            stock: line.quantity,
            minStock: 2,
            supplier: scannedInvoiceData.supplier,
            unit: "pcs"
          };
          await onAddItem(newItemPayload);
        }
      }

      // Refresh registries and persistent invoice log status
      if (scannedInvoiceData.invoiceNumber) {
        try {
          await fetch(`/api/invoice-logs/${scannedInvoiceData.invoiceNumber}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "PROCESSED" })
          });
        } catch (statusErr) {
          console.error("Failed to update persistent log status:", statusErr);
        }
      }

      onRefreshData();
      setScannedInvoiceData(null);
      setSelectedOcrPreset(null);
      setOcrCommitSuccess(true);
      setTimeout(() => setOcrCommitSuccess(false), 5000);
    } catch (err: any) {
      console.error(err);
      setOcrError("Error committing staging table: " + err.message);
    } finally {
      setOcrLoading(false);
      setOcrLoadingStep("");
    }
  };

  // 4. CRM Edit state
  const [showCrmModal, setShowCrmModal] = useState<boolean>(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [crmFormState, setCrmFormState] = useState<{
    name: string;
    email: string;
    phone: string;
    tier: LoyaltyTier;
    points: number;
    notes: string;
    category: string;
    totalSpent: number;
    createdAt: string;
  }>({
    name: "",
    email: "",
    phone: "",
    tier: "Bronze" as LoyaltyTier,
    points: 0,
    notes: "",
    category: "Airbnb managers",
    totalSpent: 0,
    createdAt: new Date().toISOString().split('T')[0]
  });

  // 5. Employee component state
  const [showEmpModal, setShowEmpModal] = useState<boolean>(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [empFormState, setEmpFormState] = useState({
    name: "", role: "Barista", email: "", phone: "", passcode: "", status: "Active" as 'Active' | 'Inactive', hourlyRate: 15.00
  });
  const [empSearchQuery, setEmpSearchQuery] = useState<string>("");
  const [empStatusFilter, setEmpStatusFilter] = useState<string>("all");
  const [visiblePasscodes, setVisiblePasscodes] = useState<Record<string, boolean>>({});
  
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [selectedQrEmp, setSelectedQrEmp] = useState<Employee | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const customerQrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const openQrBadge = (emp: Employee) => {
    setSelectedQrEmp(emp);
    setShowQrModal(true);
  };

  useEffect(() => {
    if (showWhatsAppModal && selectedCrmCust && customerQrCanvasRef.current) {
      const payloadString = promoQrItems.length > 0
        ? `PROMO_QR:${JSON.stringify({
            customerId: selectedCrmCust.id,
            action: promoQrAction,
            itemIds: promoQrItems
          })}`
        : selectedCrmCust.id;

      QRCode.toCanvas(
        customerQrCanvasRef.current,
        payloadString,
        {
          width: 160,
          margin: 1,
          color: {
            dark: "#0F172A",
            light: "#FFFFFF"
          }
        },
        (error) => {
          if (error) console.error("Error generating customer QR:", error);
        }
      );
    }
  }, [showWhatsAppModal, selectedCrmCust, promoQrItems, promoQrAction]);

  useEffect(() => {
    if (showQrModal && selectedQrEmp && qrCanvasRef.current) {
      QRCode.toCanvas(
        qrCanvasRef.current,
        selectedQrEmp.passcode,
        {
          width: 140,
          margin: 1,
          color: {
            dark: "#0f172a", // slate-900
            light: "#ffffff"
          }
        },
        (error) => {
          if (error) console.error("Error generating QR code:", error);
        }
      );
    }
  }, [showQrModal, selectedQrEmp]);

  const handleDownloadBadge = () => {
    if (!selectedQrEmp || !qrCanvasRef.current) return;
    const canvas = qrCanvasRef.current;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `QR_Badge_${selectedQrEmp.name.replace(/\s+/g, "_")}.png`;
    link.click();
  };

  const openNewEmployee = () => {
    setEditingEmp(null);
    setEmpFormState({
      name: "", role: "Barista", email: "", phone: "", passcode: "", status: "Active", hourlyRate: 15.00
    });
    setShowEmpModal(true);
  };

  const openEditEmployee = (emp: Employee) => {
    setEditingEmp(emp);
    setEmpFormState({
      name: emp.name,
      role: emp.role,
      email: emp.email,
      phone: emp.phone,
      passcode: emp.passcode,
      status: emp.status,
      hourlyRate: emp.hourlyRate
    });
    setShowEmpModal(true);
  };

  const handleEmpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empFormState.name.trim()) return;
    
    // Ensure passcode is valid numeric 4 digits or generate 4 digits if empty
    let code = empFormState.passcode.trim();
    if (!code || !/^\d{4}$/.test(code)) {
      code = Math.floor(1000 + Math.random() * 9000).toString();
    }

    const payload = {
      ...empFormState,
      passcode: code,
      hourlyRate: parseFloat(empFormState.hourlyRate as any) || 15.00
    };

    if (editingEmp) {
      if (onUpdateEmployee) {
        await onUpdateEmployee(editingEmp.id, payload);
      }
    } else {
      if (onAddEmployee) {
        await onAddEmployee(payload);
      }
    }
    setShowEmpModal(false);
    if (onRefreshData) onRefreshData();
  };

  const deleteEmpClick = async (id: string) => {
    if (confirm("Are you sure you want to remove this employee manually?")) {
      if (onDeleteEmployee) {
        await onDeleteEmployee(id);
      }
      if (onRefreshData) onRefreshData();
    }
  };

  const togglePasscodeVisibility = (id: string) => {
    setVisiblePasscodes(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Analytics Date & Interval Selection States
  const [chartDatePreset, setChartDatePreset] = useState<'7days' | '30days' | 'custom'>('7days');
  const [chartStartDate, setChartStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6); // default to 7 days including today
    return d.toISOString().split('T')[0];
  });
  const [chartEndDate, setChartEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [chartInterval, setChartInterval] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Sync date range inputs when a quick preset changes
  useEffect(() => {
    if (chartDatePreset === '7days') {
      const d = new Date();
      d.setDate(d.getDate() - 6);
      setChartStartDate(d.toISOString().split('T')[0]);
      setChartEndDate(new Date().toISOString().split('T')[0]);
    } else if (chartDatePreset === '30days') {
      const d = new Date();
      d.setDate(d.getDate() - 29);
      setChartStartDate(d.toISOString().split('T')[0]);
      setChartEndDate(new Date().toISOString().split('T')[0]);
    }
  }, [chartDatePreset]);

  // Sync custom logo when active tab changes
  useEffect(() => {
    setCustomLogo(localStorage.getItem("loyverse_bill_logo"));
    setMapsQrCode(localStorage.getItem("loyverse_maps_qr_code"));
  }, [activeTab]);

  // KPI Calculations
  const grossSalesVolume = sales.reduce((sum, s) => sum + s.total, 0);
  const totalCompletedCost = sales.reduce((sum, s) => {
    return sum + s.items.reduce((costSum, item) => costSum + (item.cost * item.quantity), 0);
  }, 0);
  const grossMarginProfit = grossSalesVolume - totalCompletedCost;
  const averageTicketSize = sales.length > 0 ? (grossSalesVolume / sales.length) : 0;
  const lowStockItemsCount = items.filter(i => i.stock <= i.minStock).length;

  const handleChangePaymentMethod = async (saleId: string, newMethod: 'Cash' | 'Card' | 'LoyaltyQR' | 'Points') => {
    try {
      const response = await fetch(`/api/sales/${saleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: newMethod })
      });
      if (response.ok) {
        const updatedSale = await response.json();
        setSelectedReceipt(updatedSale);
        onRefreshData();
      } else {
        alert("Failed to update payment method.");
      }
    } catch (e) {
      console.error(e);
      alert("Error occurred updating payment method.");
    }
  };

  // Sophisticated Date-to-Date Filtered & Period Grouped Ledger Balance Data
  const getFilteredChartData = () => {
    const start = new Date(chartStartDate + "T00:00:00");
    const end = new Date(chartEndDate + "T23:59:59");
    
    const dataPoints: Record<string, { date: string; dateKey: string; revenue: number; profit: number }> = {};
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    if (chartInterval === 'daily') {
      // Create all days from start to end (safe max cap to prevent infinite loops)
      let curr = new Date(start);
      let limitCount = 0;
      while (curr <= end && limitCount < 366) {
        const key = curr.toISOString().split('T')[0];
        dataPoints[key] = {
          date: `${monthNames[curr.getMonth()]} ${curr.getDate()}`, // XAxis label format
          dateKey: key,
          revenue: 0,
          profit: 0
        };
        curr.setDate(curr.getDate() + 1);
        limitCount++;
      }
      
      // Accumulate transactions
      sales.forEach(s => {
        const dayKey = s.timestamp.split('T')[0];
        if (dataPoints[dayKey]) {
          dataPoints[dayKey].revenue = parseFloat((dataPoints[dayKey].revenue + s.total).toFixed(2));
          const saleCost = s.items.reduce((sum, item) => sum + (item.cost * item.quantity), 0);
          dataPoints[dayKey].profit = parseFloat((dataPoints[dayKey].profit + (s.total - saleCost)).toFixed(2));
        }
      });
      
    } else if (chartInterval === 'weekly') {
      // Key is the week-commencing (Monday) date of each week in range
      const getMonday = (date: Date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(d.setDate(diff));
      };
      
      let curr = new Date(start);
      let limitCount = 0;
      while (curr <= end && limitCount < 53) {
        const monday = getMonday(curr);
        const key = monday.toISOString().split('T')[0];
        if (!dataPoints[key]) {
          dataPoints[key] = {
            date: `W/C ${monthNames[monday.getMonth()]} ${monday.getDate()}`,
            dateKey: key,
            revenue: 0,
            profit: 0
          };
        }
        curr.setDate(curr.getDate() + 7);
        limitCount++;
      }
      
      // Ensure the week of the end date is also initialized
      const lastMonday = getMonday(end);
      const lastKey = lastMonday.toISOString().split('T')[0];
      if (!dataPoints[lastKey]) {
        dataPoints[lastKey] = {
          date: `W/C ${monthNames[lastMonday.getMonth()]} ${lastMonday.getDate()}`,
          dateKey: lastKey,
          revenue: 0,
          profit: 0
        };
      }
      
      // Accumulate transactions
      sales.forEach(s => {
        const saleDate = new Date(s.timestamp);
        const monStr = getMonday(saleDate).toISOString().split('T')[0];
        if (dataPoints[monStr]) {
          dataPoints[monStr].revenue = parseFloat((dataPoints[monStr].revenue + s.total).toFixed(2));
          const saleCost = s.items.reduce((sum, item) => sum + (item.cost * item.quantity), 0);
          dataPoints[monStr].profit = parseFloat((dataPoints[monStr].profit + (s.total - saleCost)).toFixed(2));
        }
      });
      
    } else if (chartInterval === 'monthly') {
      let curr = new Date(start);
      let limitCount = 0;
      while (curr <= end && limitCount < 36) {
        const yr = curr.getFullYear();
        const moStr = String(curr.getMonth() + 1).padStart(2, '0');
        const key = `${yr}-${moStr}`;
        if (!dataPoints[key]) {
          dataPoints[key] = {
            date: `${monthNames[curr.getMonth()]} '${String(yr).substring(2)}`,
            dateKey: key,
            revenue: 0,
            profit: 0
          };
        }
        curr.setMonth(curr.getMonth() + 1);
        limitCount++;
      }
      
      // Ensure the month of the end date is initialized
      const lastYr = end.getFullYear();
      const lastMoStr = String(end.getMonth() + 1).padStart(2, '0');
      const lastKey = `${lastYr}-${lastMoStr}`;
      if (!dataPoints[lastKey]) {
        dataPoints[lastKey] = {
          date: `${monthNames[end.getMonth()]} '${String(lastYr).substring(2)}`,
          dateKey: lastKey,
          revenue: 0,
          profit: 0
        };
      }
      
      // Accumulate transactions
      sales.forEach(s => {
        const monthKey = s.timestamp.substring(0, 7); // YYYY-MM
        if (dataPoints[monthKey]) {
          dataPoints[monthKey].revenue = parseFloat((dataPoints[monthKey].revenue + s.total).toFixed(2));
          const saleCost = s.items.reduce((sum, item) => sum + (item.cost * item.quantity), 0);
          dataPoints[monthKey].profit = parseFloat((dataPoints[monthKey].profit + (s.total - saleCost)).toFixed(2));
        }
      });
    }
    
    // Sort keys chronologically
    return Object.values(dataPoints).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  };

  const [hiddenCategoryIds, setHiddenCategoryIds] = useState<string[]>([]);

  const getFullCategoryMixData = () => {
    const dict: Record<string, { id: string, name: string, value: number, color: string }> = {};
    categories.forEach(c => {
      dict[c.id] = { id: c.id, name: c.name, value: 0, color: c.color };
    });
    // Fallback for uncategorized
    dict[""] = { id: "uncategorized", name: "Uncategorized", value: 0, color: "#94a3b8" };

    sales.forEach(sale => {
      sale.items.forEach(it => {
        const itemInfo = items.find(inv => inv.id === it.itemId);
        const catId = itemInfo?.categoryId || "";
         if (catId === "" && dict[""]) {
           dict[""].value += it.subtotal;
         } else if (dict[catId]) {
           dict[catId].value += it.subtotal;
         }
      });
    });

    return Object.values(dict).filter(d => d.value > 0);
  };

  const chartCategoryPie = () => {
    return getFullCategoryMixData().filter(d => !hiddenCategoryIds.includes(d.id));
  };

  // Best Selling Items Custom Comparisons
  const [chosenBestsellerItemIds, setChosenBestsellerItemIds] = useState<string[] | null>(null);
  const [bestsellerSearch, setBestsellerSearch] = useState("");

  const getFullBestSellersData = () => {
    const dict: Record<string, { id: string, name: string, sold: number, revenue: number }> = {};
    sales.forEach(sale => {
      sale.items.forEach(it => {
        if (!dict[it.itemId]) {
          dict[it.itemId] = { id: it.itemId, name: it.name, sold: 0, revenue: 0 };
        }
        dict[it.itemId].sold += it.quantity;
        dict[it.itemId].revenue += it.subtotal;
      });
    });
    return Object.values(dict).sort((a, b) => b.sold - a.sold);
  };

  const chartBestSellers = () => {
    const allSellers = getFullBestSellersData();
    if (chosenBestsellerItemIds === null) {
      // Default to showing top 5
      return allSellers.slice(0, 5);
    }
    return allSellers.filter(item => chosenBestsellerItemIds.includes(item.id));
  };

  // --- EMPLOYEE SALES ANALYTICS ---
  const [chosenEmployeeNames, setChosenEmployeeNames] = useState<string[] | null>(null);
  const [employeeSearch, setEmployeeSearch] = useState("");

  const getShiftUser = (shiftId: string): string => {
    const sh = shifts.find(s => s.id === shiftId);
    return sh && sh.openedBy ? sh.openedBy : "System Admin";
  };

  const getFullEmployeeSalesData = () => {
    const map: Record<string, { name: string; sales: number; count: number; avgTicket: number }> = {};
    sales.forEach(s => {
      const empName = getShiftUser(s.shiftId);
      if (!map[empName]) {
        map[empName] = { name: empName, sales: 0, count: 0, avgTicket: 0 };
      }
      map[empName].sales += s.total;
      map[empName].count += 1;
    });

    return Object.values(map).map(emp => ({
      ...emp,
      sales: parseFloat(emp.sales.toFixed(2)),
      avgTicket: emp.count > 0 ? parseFloat((emp.sales / emp.count).toFixed(2)) : 0
    })).sort((a, b) => b.sales - a.sales);
  };

  const chartEmployeeSales = () => {
    const allEmps = getFullEmployeeSalesData();
    if (chosenEmployeeNames === null) {
      return allEmps; // default to show all
    }
    return allEmps.filter(emp => chosenEmployeeNames.includes(emp.name));
  };


  // --- PAYMENT TYPE REPORT ANALYTICS ---
  const [hiddenPaymentMethods, setHiddenPaymentMethods] = useState<string[]>([]);

  const getFullPaymentMethodsData = () => {
    const map: Record<string, { name: string; key: 'Cash' | 'Card' | 'LoyaltyQR' | 'Points'; value: number; count: number; color: string }> = {
      'Cash': { name: 'Cash Register', key: 'Cash', value: 0, count: 0, color: '#0ea5e9' },    // blue
      'Card': { name: 'Card Terminal', key: 'Card', value: 0, count: 0, color: '#14b8a6' },    // teal / emerald-like
      'LoyaltyQR': { name: 'Loyalty QR Code', key: 'LoyaltyQR', value: 0, count: 0, color: '#8b5cf6' }, // purple
      'Points': { name: 'Loyalty Points Redeem', key: 'Points', value: 0, count: 0, color: '#f59e0b' } // amber
    };

    sales.forEach(s => {
      // safe fallback, map 'Mobile' -> 'LoyaltyQR' for backward compatibility
      let pm = s.paymentMethod as any || 'Cash';
      if (pm === 'Mobile') {
        pm = 'LoyaltyQR';
      }
      if (map[pm]) {
        map[pm].value += s.total;
        map[pm].count += 1;
      }
    });

    return Object.values(map).map(m => ({
      ...m,
      value: parseFloat(m.value.toFixed(2))
    }));
  };

  const chartPaymentMethods = () => {
    return getFullPaymentMethodsData().filter(m => !hiddenPaymentMethods.includes(m.key));
  };

  // AI Prompt Send Execution
  const handleSendAiPrompt = async (presetPrompt?: string) => {
    const promptToSend = presetPrompt || aiInput;
    if (!promptToSend.trim()) return;

    const updatedDialog = [...aiDialog, { sender: 'user' as const, text: promptToSend }];
    setAiDialog(updatedDialog);
    setAiInput("");
    setIsAiLoading(true);

    try {
      const response = await fetch("/api/gemini/forecast", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-gemini-key": customApiKey || ""
        },
        body: JSON.stringify({ message: promptToSend })
      });
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);

      setAiDialog(prev => [...prev, { sender: 'assistant', text: data.result }]);
    } catch (err: any) {
      setAiDialog(prev => [...prev, { 
        sender: 'assistant', 
        text: `⚠️ API Error: ${err.message}. Ensure your GEMINI_API_KEY secret is defined.` 
      }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // CRUD Item submit
  const handleItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...itemFormState,
        price: itemFormState.price || itemFormState.cost * 1.3
      };
      if (editingItem) {
        await onUpdateItem(editingItem.id, payload);
      } else {
        await onAddItem(payload);
      }
      setShowItemModal(false);
      setEditingItem(null);
      onRefreshData();
    } catch (error) {
      alert("Error saving item credentials.");
    }
  };

  // CRM submit
  const handleCrmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const spent = crmFormState.totalSpent || 0;
      let computedTier: LoyaltyTier = "Bronze";
      if (spent >= 3000) computedTier = "VIP";
      else if (spent >= 1000) computedTier = "Gold";
      else if (spent >= 350) computedTier = "Silver";

      const payload = {
        ...crmFormState,
        tier: computedTier,
        createdAt: crmFormState.createdAt ? new Date(crmFormState.createdAt).toISOString() : new Date().toISOString()
      };
      if (editingCustomer) {
        await onUpdateCustomer(editingCustomer.id, payload);
      } else {
        await onAddCustomer(payload);
      }
      setShowCrmModal(false);
      setEditingCustomer(null);
      onRefreshData();
    } catch (error) {
      alert("Error saving CRM profile.");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName) return;
    await onAddCategory(newCatName, newCatColor);
    setNewCatName("");
    setShowCatModal(false);
    onRefreshData();
  };

  const triggerReplenishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refillItem) return;
    const qtyNum = parseInt(refillQty);
    if (isNaN(qtyNum)) return;

    await onAdjustStock(refillItem.id, refillType, qtyNum);
    setShowRefillModal(false);
    setRefillItem(null);
    onRefreshData();
  };

  // Open edit workflows
  const openEditItem = (it: InventoryItem) => {
    setEditingItem(it);
    setItemFormState({
      name: it.name,
      sku: it.sku,
      barcode: it.barcode,
      categoryId: it.categoryId,
      price: it.price,
      cost: it.cost,
      stock: it.stock,
      minStock: it.minStock,
      supplier: it.supplier,
      unit: it.unit || "pcs"
    });
    setShowItemModal(true);
  };

  const openNewItem = () => {
    setEditingItem(null);
    setItemFormState({
      name: "",
      sku: `SKU-${Math.floor(Math.random() * 900000 + 100000)}`,
      barcode: `${Math.floor(Math.random() * 900000000 + 100000000)}`,
      categoryId: categories[0]?.id || "",
      price: 4.50,
      cost: 1.20,
      stock: 50,
      minStock: 10,
      supplier: "Global Coffee Distribs",
      unit: "pcs"
    });
    setShowItemModal(true);
  };

  const openEditCrm = (cust: Customer) => {
    setEditingCustomer(cust);
    setCrmFormState({
      name: cust.name,
      email: cust.email,
      phone: cust.phone,
      tier: cust.tier,
      points: cust.points,
      notes: cust.notes,
      category: cust.category || "Airbnb managers",
      totalSpent: cust.totalSpent || 0,
      createdAt: cust.createdAt ? cust.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]
    });
    setShowCrmModal(true);
  };

  return (
    <div id="loyverse_back_office_root" className="flex flex-col md:flex-row min-h-[calc(100vh-80px)] bg-[#F8FAFC] font-sans text-slate-800">
      
      {/* SIDEBAR TABS SELECTOR */}
      <div id="bo_side_navigation" className="w-full md:w-64 bg-[#1E293B] text-slate-350 flex flex-row md:flex-col md:border-r border-slate-800 shrink-0 select-none overflow-x-auto md:overflow-x-visible">
        
        {/* BRAND TITLE DECORATOR */}
        <div className="hidden md:flex p-5 items-center gap-2 border-b border-slate-800">
          <div className="bg-teal-500 text-white rounded p-1.5 font-black text-sm">BO</div>
          <div>
            <h4 className="text-sm font-black text-white hover:text-teal-400">MANAGEMENT</h4>
            <span className="text-[10px] text-slate-400 block uppercase font-medium">Loyverse Back Office</span>
          </div>
        </div>

        <nav className="flex md:flex-col gap-1 p-3 flex-1">
          <button
            id="tab_nav_dashboard"
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'dashboard' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-850 text-slate-400 hover:text-slate-200"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Live Analytics
          </button>

          <button
            id="tab_nav_inventory"
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'inventory' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-855 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Package className="w-4 h-4" />
            Stock & Catalogs
          </button>

          <button
            id="tab_nav_items_list"
            onClick={() => setActiveTab('items')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'items' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-855 text-slate-400 hover:text-slate-200"
            }`}
          >
            <List className="w-4 h-4" />
            Items List
          </button>

          <button
            id="tab_nav_crm"
            onClick={() => setActiveTab('crm')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'crm' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-855 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Users className="w-4 h-4" />
            Loyalty CRM
          </button>

          <button
            id="tab_nav_shifts"
            onClick={() => setActiveTab('shifts')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'shifts' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-855 text-slate-400 hover:text-slate-200"
            }`}
          >
            <History className="w-4 h-4" />
            Shift Ledgers
          </button>

          <button
            id="tab_nav_receipts"
            onClick={() => setActiveTab('receipts')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'receipts' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-855 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Receipt className="w-4 h-4" />
            Receipts Log
          </button>

          <button
            id="tab_nav_employees"
            onClick={() => setActiveTab('employees')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'employees' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-855 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Employees
          </button>

          <button
            id="tab_nav_suppliers"
            onClick={() => setActiveTab('suppliers')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'suppliers' ? "bg-teal-500 text-white shadow-sm" : "hover:bg-slate-855 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Truck className="w-4 h-4" />
            Suppliers
          </button>

          {/* PREMIUM GEMINI CONSOLE */}
          <button
            id="tab_nav_ai"
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer w-full text-left whitespace-nowrap ${
              activeTab === 'ai' ? "bg-violet-600 text-white shadow" : "hover:bg-violet-950/20 text-violet-300 hover:text-violet-150 font-bold"
            }`}
          >
            <Bot className="w-4 h-4" />
            AI Forecaster
          </button>
        </nav>
      </div>

      {/* RIGHT CORE CONTAINER Workspace */}
      <div id="bo_workspace_panel" className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
        
        {/* VIEW TAB 1: DASHBOARD ANALYTICS */}
        {activeTab === 'dashboard' && (
          <div id="bo_tab_dashboard" className="space-y-6">
            
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Real-Time Business Analytics</h2>
                <p className="text-xs text-slate-500">Live operational intelligence compiled from Front Office terminal registers.</p>
              </div>

              <button 
                id="btn_bo_refresh"
                onClick={onRefreshData}
                className="flex items-center gap-1.5 bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition shadow-xs"
              >
                <RefreshCw className="w-4 h-4 text-teal-600 animate-hover" />
                Sync Registers
              </button>
            </div>

            {/* BIG KPI WIDGET SHIELDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mb-1">Total Revenue</p>
                <h3 className="text-2xl font-extrabold text-slate-950 font-mono flex items-center gap-1">
                  <span className="text-teal-600">$</span>
                  {grossSalesVolume.toFixed(2)}
                </h3>
                <span className="text-[10px] text-teal-600 flex items-center gap-0.5 mt-1 font-semibold">
                  <TrendingUp className="w-3 h-3" /> Live Sales volume
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mb-1">Gross Profit</p>
                <h3 className="text-2xl font-extrabold text-slate-950 font-mono flex items-center gap-1">
                  <span className="text-teal-600">$</span>
                  {grossMarginProfit.toFixed(2)}
                </h3>
                <span className="text-[10px] text-slate-500 block mt-1">
                  Markup margin: {grossSalesVolume > 0 ? ((grossMarginProfit / grossSalesVolume) * 100).toFixed(0) : 0}%
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mb-1">Average Ticket</p>
                <h3 className="text-2xl font-extrabold text-slate-900 font-mono">
                  ${averageTicketSize.toFixed(2)}
                </h3>
                <span className="text-[10px] text-slate-500 block mt-1">
                  Across {sales.length} transactions
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mb-1">Stock Alerts</p>
                <h3 className={`text-2xl font-extrabold font-mono ${lowStockItemsCount > 0 ? "text-amber-600" : "text-slate-900"}`}>
                  {lowStockItemsCount} items
                </h3>
                <span className={`text-[10px] font-semibold flex items-center gap-0.5 mt-1 ${lowStockItemsCount > 0 ? "text-amber-600" : "text-slate-500"}`}>
                  {lowStockItemsCount > 0 ? <AlertTriangle className="w-3.5 h-3.5" /> : null}
                  Depleting min threshold
                </span>
              </div>
            </div>

            {/* GRAPHS AND VISUAL CHARTS MODULES */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* COMPLEX SALES Area Chart */}
              <div id="analytics_ledger_card" className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                {/* ADVANCED CHART SELECTORS & CONTROLS */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5 pb-4 border-b border-slate-100">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Ledger Balance</h4>
                    <span className="text-[10px] text-teal-600 font-mono font-bold uppercase tracking-wide">
                      {chartInterval === 'daily' ? 'Day-by-Day View' : chartInterval === 'weekly' ? 'Weekly Aggregate' : 'Monthly Aggregate'}
                    </span>
                  </div>

                  {/* CONTROLS wrapper */}
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    {/* Interval selects: Daily, Weekly, Monthly */}
                    <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs shadow-inner">
                      <button
                        type="button"
                        id="btn_interval_daily"
                        onClick={() => setChartInterval('daily')}
                        className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer ${
                          chartInterval === 'daily' 
                            ? "bg-white text-teal-600 shadow-xs" 
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Daily
                      </button>
                      <button
                        type="button"
                        id="btn_interval_weekly"
                        onClick={() => setChartInterval('weekly')}
                        className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer ${
                          chartInterval === 'weekly' 
                            ? "bg-white text-teal-600 shadow-xs" 
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Weekly
                      </button>
                      <button
                        type="button"
                        id="btn_interval_monthly"
                        onClick={() => setChartInterval('monthly')}
                        className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition cursor-pointer ${
                          chartInterval === 'monthly' 
                            ? "bg-white text-teal-600 shadow-xs" 
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Monthly
                      </button>
                    </div>

                    {/* Presets and manual ranges */}
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        id="select_date_preset"
                        value={chartDatePreset}
                        onChange={(e) => setChartDatePreset(e.target.value as any)}
                        className="px-2.5 py-1 bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer"
                      >
                        <option value="7days">7 Days</option>
                        <option value="30days">30 Days</option>
                        <option value="custom">Custom Range</option>
                      </select>

                      <div className="flex items-center gap-1">
                        <input
                          type="date"
                          id="input_chart_start_date"
                          value={chartStartDate}
                          onChange={(e) => {
                            setChartStartDate(e.target.value);
                            setChartDatePreset('custom');
                          }}
                          className="px-2 py-0.5 bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer"
                        />
                        <span className="text-slate-400 text-[10px] font-bold uppercase">to</span>
                        <input
                          type="date"
                          id="input_chart_end_date"
                          value={chartEndDate}
                          onChange={(e) => {
                            setChartEndDate(e.target.value);
                            setChartDatePreset('custom');
                          }}
                          className="px-2 py-0.5 bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={getFilteredChartData()}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="revenue" name="Sales ($)" stroke="#14b8a6" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* CATEGORY REVENUE PIE */}
              <div id="analytics_category_mix_card" className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-100">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Category Mix</h4>
                    <span className="text-[10px] text-teal-600 font-mono font-bold uppercase tracking-wide">Interactive Volume</span>
                  </div>
                  
                  {/* Select All / Hide All Actions */}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      id="btn_cat_show_all"
                      onClick={() => setHiddenCategoryIds([])}
                      className="text-[9px] bg-slate-50 hover:bg-slate-100 border border-slate-200 text-teal-600 font-extrabold px-1.5 py-0.5 rounded cursor-pointer transition uppercase"
                      title="Show All"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      id="btn_cat_hide_all"
                      onClick={() => {
                        const allActiveIds = getFullCategoryMixData().map(c => c.id);
                        setHiddenCategoryIds(allActiveIds);
                      }}
                      className="text-[9px] bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 font-extrabold px-1.5 py-0.5 rounded cursor-pointer transition uppercase"
                      title="Hide All"
                    >
                      None
                    </button>
                  </div>
                </div>

                <div className="h-56 relative flex items-center justify-center">
                  {chartCategoryPie().length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={chartCategoryPie()} 
                          cx="50%" 
                          cy="50%" 
                          innerRadius={50}
                          outerRadius={75}
                          dataKey="value"
                        >
                          {chartCategoryPie().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `$${parseFloat(value as string).toFixed(2)}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center p-4">
                      <p className="text-xs text-slate-400 font-bold italic">All categories hidden.</p>
                      <button 
                        type="button"
                        onClick={() => setHiddenCategoryIds([])}
                        className="mt-2 text-[10px] uppercase font-black tracking-wide text-teal-600 hover:text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md transition cursor-pointer"
                      >
                        Reset Views
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-xs text-slate-600 pt-2 border-t mt-2 max-h-48 overflow-y-auto">
                  {getFullCategoryMixData().map((cat, idx) => {
                    const isHidden = hiddenCategoryIds.includes(cat.id);
                    return (
                      <div 
                        key={idx} 
                        onClick={() => {
                          if (isHidden) {
                            setHiddenCategoryIds(hiddenCategoryIds.filter(id => id !== cat.id));
                          } else {
                            setHiddenCategoryIds([...hiddenCategoryIds, cat.id]);
                          }
                        }}
                        className={`flex justify-between items-center text-[10px] p-1.5 rounded-lg select-none cursor-pointer hover:bg-slate-50 transition border ${
                          isHidden ? "bg-slate-50/50 border-dashed border-slate-200 opacity-60" : "bg-white border-transparent"
                        }`}
                        title={isHidden ? "Click to show category" : "Click to hide category"}
                      >
                        <span className="flex items-center gap-1.5 font-medium min-w-0 truncate">
                          <span className="text-slate-400">
                            {isHidden ? (
                              <EyeOff className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            ) : (
                              <Eye className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                            )}
                          </span>
                          <span 
                            className="w-2.5 h-2.5 rounded-full inline-block shrink-0 shadow-xs" 
                            style={{ backgroundColor: isHidden ? "#cbd5e1" : cat.color }} 
                          />
                          <span className={`truncate ${isHidden ? "line-through text-slate-400" : "text-slate-800 font-bold"}`}>
                            {cat.name}
                          </span>
                        </span>
                        
                        <div className="flex items-center gap-2">
                          <strong className={`font-mono ${isHidden ? "text-slate-300" : "text-teal-700"}`}>
                            ${cat.value.toFixed(2)}
                          </strong>
                        </div>
                      </div>
                    );
                  })}
                  {getFullCategoryMixData().length === 0 && (
                    <p className="text-center text-[10px] text-slate-400 py-4 italic">No categorical sales recorded in current scope.</p>
                  )}
                </div>
              </div>

            </div>

            {/* BEST SELLERS LEADERBOARD */}
            <div id="analytics_best_sellers_card" className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              {/* HEADER WITH PRESET CONTROLS */}
              <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4 mb-4 pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Top Selling Inventory Items</h4>
                  <span className="text-[10px] text-teal-600 font-mono font-bold uppercase tracking-wide">Dynamic Stock Comparison Engine</span>
                </div>
                
                {/* Quick Action presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    id="btn_compare_top5"
                    type="button"
                    onClick={() => {
                      const top5 = getFullBestSellersData().slice(0, 5).map(x => x.id);
                      setChosenBestsellerItemIds(top5);
                    }}
                    className="text-[9px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold px-2.5 py-1.5 rounded-lg cursor-pointer transition uppercase tracking-wider"
                  >
                    Top 5 Items
                  </button>
                  <button
                    id="btn_compare_all"
                    type="button"
                    onClick={() => {
                      const allIds = getFullBestSellersData().map(x => x.id);
                      setChosenBestsellerItemIds(allIds);
                    }}
                    className="text-[9px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold px-2.5 py-1.5 rounded-lg cursor-pointer transition uppercase tracking-wider"
                  >
                    All Items
                  </button>
                  <button
                    id="btn_compare_clear"
                    type="button"
                    onClick={() => {
                      setChosenBestsellerItemIds([]);
                    }}
                    className="text-[9px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold px-2.5 py-1.5 rounded-lg cursor-pointer transition uppercase tracking-wider"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* VELOCITY BAR CHART */}
                <div className="lg:col-span-5 h-64 flex flex-col justify-center">
                  {chartBestSellers().length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartBestSellers()} layout="vertical">
                        <CartesianGrid strokeDasharray="1 3" stroke="#e2e8f0" horizontal={false} />
                        <XAxis type="number" stroke="#64748b" fontSize={9} tickLine={false} />
                        <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={9} tickLine={false} width={100} />
                        <Tooltip formatter={(value) => [`${value} units`, "Sold"]} />
                        <Bar dataKey="sold" name="Units Sold" fill="#0f766e" radius={[0, 4, 4, 0]} barSize={12} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center p-6 border border-dashed border-slate-200 rounded-xl bg-slate-50">
                      <p className="text-xs text-slate-400 font-bold italic">No items selected for comparison.</p>
                      <button
                        type="button"
                        onClick={() => {
                          const top5 = getFullBestSellersData().slice(0, 5).map(x => x.id);
                          setChosenBestsellerItemIds(top5);
                        }}
                        className="mt-2 text-[9px] uppercase font-black tracking-wide text-teal-600 hover:text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md cursor-pointer transition"
                      >
                        Reset default compare
                      </button>
                    </div>
                  )}
                </div>

                {/* TABULAR STANDINGS */}
                <div className="lg:col-span-4 flex flex-col justify-start space-y-2 max-h-64 overflow-y-auto pr-1">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Standings Metrics</p>
                  {chartBestSellers().length > 0 ? (
                    chartBestSellers().map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="bg-teal-50 text-teal-700 text-[10px] font-extrabold rounded-full w-4.5 h-4.5 flex items-center justify-center border border-teal-100 shrink-0">
                            {idx + 1}
                          </span>
                          <div className="text-xs font-bold text-slate-800 truncate" title={item.name}>{item.name}</div>
                        </div>
                        <div className="text-right shrink-0 pl-2">
                           <p className="text-xs font-bold font-mono text-slate-900">{item.sold} sold</p>
                           <p className="text-[10px] font-mono text-teal-600 font-bold">${item.revenue.toFixed(2)}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] text-slate-400 italic">Select individual products from the picker list to inspect performance dynamics here.</p>
                  )}
                </div>

                {/* MANUAL COMPARISON PICKER / CHECKLIST */}
                <div className="lg:col-span-3 bg-slate-50 rounded-xl p-3 border border-slate-200 flex flex-col justify-between max-h-64">
                  <div className="space-y-1.5">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Item Filter & Comparison List</p>
                    <input 
                      id="input_bestseller_search"
                      type="text"
                      placeholder="Filter catalog units..."
                      value={bestsellerSearch}
                      onChange={(e) => setBestsellerSearch(e.target.value)}
                      className="w-full px-2.5 py-1 text-[11px] border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                    />
                  </div>
                  
                  <div className="mt-2 text-xs divide-y divide-slate-150 max-h-44 overflow-y-auto space-y-0.5 pr-1">
                    {(() => {
                      const allSellers = getFullBestSellersData();
                      const currentSelected = chosenBestsellerItemIds === null 
                        ? allSellers.slice(0, 5).map(x => x.id) 
                        : chosenBestsellerItemIds;

                      const filteredSellers = allSellers.filter(s => 
                        s.name.toLowerCase().includes(bestsellerSearch.toLowerCase())
                      );

                      if (filteredSellers.length === 0) {
                        return <p className="text-[10px] text-slate-400 italic py-4 text-center">No catalog matches found.</p>;
                      }

                      return filteredSellers.map((item) => {
                        const isChecked = currentSelected.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            onClick={() => {
                              if (isChecked) {
                                setChosenBestsellerItemIds(currentSelected.filter(id => id !== item.id));
                              } else {
                                setChosenBestsellerItemIds([...currentSelected, item.id]);
                              }
                            }}
                            className={`flex items-center justify-between p-1 rounded-md select-none cursor-pointer hover:bg-white transition border text-[10px] ${
                              isChecked ? "bg-white border-teal-200 shadow-3xs font-bold" : "border-transparent opacity-70"
                            }`}
                          >
                            <span className="flex items-center gap-1.5 min-w-0 pr-1">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}} // Swallowed: Handled by wrapping div
                                className="accent-teal-600 cursor-pointer pointer-events-none w-3.5 h-3.5"
                              />
                              <span className="truncate text-slate-700">{item.name}</span>
                            </span>
                            <span className="font-mono text-slate-500 shrink-0 text-[10px]">{item.sold} sold</span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

              </div>
            </div>

            {/* NEW ADDITIONS: EMPLOYEE SALES & PAYMENT TYPE BREAKDOWN ROW */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
              
              {/* EMPLOYEE SALES VELOCITY CHART */}
              <div id="analytics_employee_sales_card" className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4 pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Employee Sales Velocity</h4>
                    <span className="text-[10px] text-teal-600 font-mono font-bold uppercase tracking-wide">Staff Volume Breakdown</span>
                  </div>
                  
                  {/* Select Quick Presets */}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      id="btn_emp_show_all"
                      onClick={() => setChosenEmployeeNames(null)}
                      className="text-[9px] bg-slate-50 hover:bg-slate-100 border border-slate-200 text-teal-600 font-extrabold px-2 py-1 rounded cursor-pointer transition uppercase"
                    >
                      Show All
                    </button>
                    <button
                      type="button"
                      id="btn_emp_clear"
                      onClick={() => setChosenEmployeeNames([])}
                      className="text-[9px] bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 font-extrabold px-2 py-1 rounded cursor-pointer transition uppercase"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* CHART STAGE */}
                  <div className="md:col-span-8 h-56 flex items-center justify-center">
                    {chartEmployeeSales().length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartEmployeeSales()}>
                          <CartesianGrid strokeDasharray="1 3" stroke="#e2e8f0" vertical={false} />
                          <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} />
                          <YAxis stroke="#64748b" fontSize={9} tickLine={false} />
                          <Tooltip formatter={(value) => [`$${parseFloat(value as string).toFixed(2)}`, "Sales"]} />
                          <Bar dataKey="sales" fill="#14b8a6" radius={[4, 4, 0, 0]} barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center p-4">
                        <p className="text-xs text-slate-400 font-bold italic">No employees selected.</p>
                        <button 
                          type="button"
                          onClick={() => setChosenEmployeeNames(null)}
                          className="mt-2 text-[9px] uppercase font-black text-teal-600 bg-teal-50 px-2 py-1 rounded transition cursor-pointer"
                        >
                          Show All Staff
                        </button>
                      </div>
                    )}
                  </div>

                  {/* SELECTION PICKER */}
                  <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between max-h-56">
                    <div>
                      <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Staff Comparisons</p>
                      <input 
                        type="text"
                        placeholder="Search cashier..."
                        value={employeeSearch}
                        onChange={(e) => setEmployeeSearch(e.target.value)}
                        className="w-full px-2 py-1 text-[11px] border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                      />
                    </div>

                    <div className="mt-1.5 divide-y divide-slate-150 overflow-y-auto pr-1 text-xs space-y-0.5 max-h-36">
                      {(() => {
                        const allEmps = getFullEmployeeSalesData();
                        const currentChosen = chosenEmployeeNames === null 
                          ? allEmps.map(x => x.name) 
                          : chosenEmployeeNames;

                        const filtered = allEmps.filter(e => 
                          e.name.toLowerCase().includes(employeeSearch.toLowerCase())
                        );

                        if (filtered.length === 0) {
                          return <p className="text-[9px] text-slate-400 italic py-3 text-center">No cashiers found.</p>;
                        }

                        return filtered.map(emp => {
                          const isChecked = currentChosen.includes(emp.name);
                          return (
                            <div
                              key={emp.name}
                              onClick={() => {
                                if (isChecked) {
                                  setChosenEmployeeNames(currentChosen.filter(n => n !== emp.name));
                                } else {
                                  setChosenEmployeeNames([...currentChosen, emp.name]);
                                }
                              }}
                              className={`flex items-center justify-between p-1 rounded-md select-none cursor-pointer hover:bg-white transition border text-[10px] ${
                                isChecked ? "bg-white border-teal-200 shadow-3xs font-bold" : "border-transparent opacity-70"
                              }`}
                            >
                              <span className="flex items-center gap-1.5 min-w-0 pr-1">
                                <input 
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {}} // Swallowed
                                  className="accent-teal-600 cursor-pointer pointer-events-none w-3.5 h-3.5"
                                />
                                <span className="truncate text-slate-700">{emp.name}</span>
                              </span>
                              <span className="font-mono text-teal-600 font-bold shrink-0">${emp.sales.toFixed(0)}</span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              {/* PAYMENT TYPE BREAKDOWN CARD */}
              <div id="analytics_payment_types_card" className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-100">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Payment Method Report</h4>
                    <span className="text-[10px] text-teal-600 font-mono font-bold uppercase tracking-wide">Cash vs Card Ledger split</span>
                  </div>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      id="btn_pay_show_all"
                      onClick={() => setHiddenPaymentMethods([])}
                      className="text-[9px] bg-slate-50 hover:bg-slate-100 border border-slate-200 text-teal-600 font-black px-1.5 py-0.5 rounded cursor-pointer transition uppercase"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      id="btn_pay_hide_all"
                      onClick={() => setHiddenPaymentMethods(['Cash', 'Card', 'LoyaltyQR', 'Points'])}
                      className="text-[9px] bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 font-black px-1.5 py-0.5 rounded cursor-pointer transition uppercase"
                    >
                      Hide
                    </button>
                  </div>
                </div>

                <div className="h-44 relative flex items-center justify-center">
                  {chartPaymentMethods().length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartPaymentMethods()}
                          cx="50%"
                          cy="50%"
                          innerRadius={41}
                          outerRadius={65}
                          dataKey="value"
                        >
                          {chartPaymentMethods().map((entry, index) => (
                            <Cell key={`pay-cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `$${parseFloat(value as string).toFixed(2)}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center p-3">
                      <p className="text-xs text-slate-400 font-bold italic">All payment types hidden.</p>
                      <button
                        type="button"
                        onClick={() => setHiddenPaymentMethods([])}
                        className="mt-1 text-[9px] uppercase font-black text-teal-600 bg-teal-50 px-2 py-0.5 rounded transition cursor-pointer"
                      >
                        Reset Methods
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-xs text-slate-600 pt-2 border-t mt-2">
                  {getFullPaymentMethodsData().map((pm, idx) => {
                    const isHidden = hiddenPaymentMethods.includes(pm.key);
                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          if (isHidden) {
                            setHiddenPaymentMethods(hiddenPaymentMethods.filter(k => k !== pm.key));
                          } else {
                            setHiddenPaymentMethods([...hiddenPaymentMethods, pm.key]);
                          }
                        }}
                        className={`flex justify-between items-center text-[10px] p-1.5 rounded-lg select-none cursor-pointer hover:bg-slate-50 transition border ${
                          isHidden ? "bg-slate-50/50 border-dashed border-slate-200 opacity-60" : "bg-white border-transparent"
                        }`}
                        title={pm.name}
                      >
                        <span className="flex items-center gap-1.5 min-w-0 pr-1 truncate">
                          <span 
                            className="w-2.5 h-2.5 rounded-full inline-block shrink-0 shadow-xs" 
                            style={{ backgroundColor: isHidden ? "#cbd5e1" : pm.color }} 
                          />
                          <span className={`truncate ${isHidden ? "line-through text-slate-400" : "text-slate-800 font-bold"}`}>
                            {pm.name} ({pm.count} bills)
                          </span>
                        </span>
                        <strong className={`font-mono shrink-0 pl-1 ${isHidden ? "text-slate-300" : "text-teal-700"}`}>
                          ${pm.value.toFixed(2)}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* VIEW TAB 2: STOCK & INVENTORY MANAGER */}
        {activeTab === 'inventory' && (
          <div id="bo_tab_inventory" className="space-y-6">
            
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Active Catalogs & Stocks Audit</h2>
                <p className="text-xs text-slate-500">Add products, track unit purchase costs, set low stock thresholds, and register suppliers.</p>
              </div>

              <div className="flex gap-2">
                <button 
                  id="btn_toggle_ocr"
                  onClick={() => setShowOcrPanel(!showOcrPanel)}
                  className={`py-2 px-3.5 sm:py-2.5 sm:px-4 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow-xs border ${
                    showOcrPanel 
                      ? "bg-teal-50 text-teal-850 border-teal-200" 
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-teal-600 animate-pulse" />
                  AI Invoice Processing (OCR)
                </button>
                <button 
                  id="btn_new_product"
                  onClick={openNewItem}
                  className="bg-teal-600 hover:bg-teal-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>
            </div>

            {/* AUTOMATED INVOICE OCR PROCESSING MODULE */}
            {showOcrPanel && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl space-y-6"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="bg-teal-500/10 text-teal-400 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-teal-500/20">AI Subsystem</span>
                      <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-1.5 align-middle">
                        <Sparkles className="w-5 h-5 text-teal-400" />
                        Automated Invoice OCR Restocks
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                      Upload physical delivery invoices/receipts or choose one of our interactive Coffee & Bakery supplier samples to trigger a full server-side multimodal scan via Gemini. Perfect for automatic stock updates and price adjustments.
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setShowOcrPanel(false);
                      setScannedInvoiceData(null);
                      setOcrError(null);
                    }}
                    className="text-slate-400 hover:text-white transition cursor-pointer text-xs font-bold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700"
                  >
                    Hide Workshop
                  </button>
                </div>

                {/* SELECT SUPPLIER DROPDOWN MENU */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Truck className="w-5 h-5 text-teal-400" />
                    <div>
                      <h4 className="text-xs font-black text-slate-300 uppercase tracking-wider">Select Pre-Authenticated Supplier</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Forces the system to associate invoice data directly with this supplier</p>
                    </div>
                  </div>
                  
                  <div id="dropdown_ocr_supplier_selection" className="w-full sm:w-72">
                    <select
                      id="select_ocr_supplier"
                      value={ocrSelectedSupplierId}
                      onChange={(e) => setOcrSelectedSupplierId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-705 border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none focus:ring-1 focus:ring-teal-500 text-slate-200 font-bold"
                    >
                      <option value="auto">✨ Auto-Detect & Map (Automated OCR)</option>
                      {suppliers.map(s => (
                        <option key={s.supplier_id} value={s.supplier_id}>
                          🏭 {s.name} {s.is_active ? '' : ' (Inactive)'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* FILE ATTACHMENT DRAG & DROP + PRESET SELECTORS */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 border border-dashed border-slate-700 rounded-xl p-5 flex flex-col items-center justify-center text-center bg-slate-950 hover:bg-slate-900/50 transition relative group min-h-[180px]">
                    <Upload className="w-8 h-8 text-slate-500 group-hover:text-teal-400 transition mb-3" />
                    <p className="text-xs font-bold text-slate-300">Drag & Drop Invoice Image</p>
                    <p className="text-[10px] text-slate-500 mt-1">Accepts JPEG/PNG up to 10MB</p>
                    <input 
                      type="file" 
                      accept="image/jpeg,image/png"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            const base64 = (reader.result as string).split(',')[1];
                            runInvoiceOcr(undefined, base64, file.type);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>

                  <div className="lg:col-span-7 space-y-3.5 bg-slate-950 p-5 rounded-xl border border-slate-800">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Interactive Sample Bills (Click to extract details)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button 
                        onClick={() => runInvoiceOcr("acme")}
                        className={`p-3 rounded-lg border text-left transition text-xs flex flex-col justify-between h-[105px] hover:border-teal-500 cursor-pointer ${
                          selectedOcrPreset === 'acme' ? 'border-teal-500 bg-teal-950/25' : 'border-slate-850 bg-slate-900/50'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-white truncate text-[11px]">Acme Bakery Supplies</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 font-mono">ACME-2026-9921</p>
                        </div>
                        <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-teal-450 font-bold w-fit mt-1">Flour, Butter, Yeast</span>
                      </button>

                      <button 
                        onClick={() => runInvoiceOcr("equator")}
                        className={`p-3 rounded-lg border text-left transition text-xs flex flex-col justify-between h-[105px] hover:border-teal-500 cursor-pointer ${
                          selectedOcrPreset === 'equator' ? 'border-teal-500 bg-teal-950/25' : 'border-slate-850 bg-slate-900/50'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-white truncate text-[11px]">Equator Coffee Co.</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 font-mono">ERC-78216</p>
                        </div>
                        <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-teal-450 font-bold w-fit mt-1">Beans, Cups, Milk</span>
                      </button>

                      <button 
                        onClick={() => runInvoiceOcr("cascadia")}
                        className={`p-3 rounded-lg border text-left transition text-xs flex flex-col justify-between h-[105px] hover:border-teal-500 cursor-pointer ${
                          selectedOcrPreset === 'cascadia' ? 'border-teal-500 bg-teal-950/25' : 'border-slate-850 bg-slate-900/50'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-white truncate text-[11px]">Cascadia Dairy Wholesalers</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 font-mono">CDBW-44312</p>
                        </div>
                        <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-teal-450 font-bold w-fit mt-1">Whole Milk, Soy, Cream</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* ERROR FEED */}
                {ocrError && (
                  <div className="bg-rose-950/30 border border-rose-800 text-rose-200 p-4 rounded-xl text-xs flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-rose-450 shrink-0 mt-0.5 animate-bounce" />
                    <div>
                      <p className="font-bold text-sm">OCR Integration pipeline failed</p>
                      <p className="text-rose-300 mt-1">{ocrError}</p>
                    </div>
                  </div>
                )}

                {/* LOADING TICKER FEED */}
                {ocrLoading && (
                  <div className="bg-slate-950 border border-slate-850 rounded-xl p-6 flex flex-col items-center justify-center text-center gap-3.5">
                    <RefreshCw className="w-7 h-7 text-teal-400 animate-spin" />
                    <div>
                      <p className="text-xs font-bold text-white">{ocrLoadingStep}</p>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono">Multimodal Gemini models analyze layout schemas automatically</p>
                    </div>
                    <div className="w-full max-w-xs bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-teal-500 h-full animate-pulse" style={{ width: "80%" }}></div>
                    </div>
                  </div>
                )}

                {/* SCAN CONFIRMATION / WORKFLOW VERIFICATION STAGE BUFFER */}
                {scannedInvoiceData && !ocrLoading && (
                  <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    className="space-y-4 border-t border-slate-850 pt-5"
                  >
                    {scannedInvoiceData.is_local_fallback && (
                      <div className="bg-amber-950/40 border border-amber-800 text-amber-200 p-4 rounded-xl text-xs flex items-start gap-2.5">
                        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                        <div>
                          <p className="font-bold text-sm text-amber-300">⚠️ Intelligent Offline Fallback Active</p>
                          <p className="text-amber-400 mt-1">
                            Your Gemini API prepayment credits are currently depleted or quota has been exhausted (<span className="font-mono text-[10px] bg-black/30 px-1 py-0.5 rounded text-amber-200">{scannedInvoiceData.fallback_reason || "RESOURCE_EXHAUSTED"}</span>).
                            We have automatically engaged our offline heuristic parsing pipeline to allow uninterrupted testing. 
                            You can edit and commit your invoice data safely!
                          </p>
                          <button
                            onClick={() => {
                              setActiveTab('ai');
                              setShowApiKeyInput(true);
                            }}
                            className="mt-2.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold px-3 py-1 rounded-lg text-[10px] uppercase tracking-wider flex items-center gap-1 transition cursor-pointer"
                          >
                            <Key className="w-3.5 h-3.5" /> Bring Your Own Key Instead
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
                      <div>
                        <span className="bg-amber-500/10 text-amber-400 border border-amber-550/20 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">Pending User Verification</span>
                        <h4 className="text-sm font-black text-white mt-1.5">Verification Staging Ledger</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">Please review the extracted properties. Edit fields in the interactive ledger before committing them into persistent stocks.</p>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs font-bold bg-slate-900 border border-slate-800 p-2 rounded-lg text-slate-300">
                        <span>Invoice No:</span>
                        <input 
                          type="text"
                          value={scannedInvoiceData.invoiceNumber || ""}
                          onChange={(e) => setScannedInvoiceData({ ...scannedInvoiceData, invoiceNumber: e.target.value })}
                          className="bg-slate-950 border border-slate-700 px-2.5 py-1 rounded text-xs font-bold text-teal-400 font-mono w-[120px] focus:outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Supplier Metadata */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                        <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Detected Supplier</label>
                        <input 
                          type="text" 
                          value={scannedInvoiceData.supplier || ""}
                          onChange={(e) => {
                            setScannedInvoiceData({ ...scannedInvoiceData, supplier: e.target.value });
                          }}
                          className="w-full bg-slate-900 border border-slate-750 rounded-lg px-3 py-1.5 text-xs text-white font-bold focus:outline-none focus:ring-1 focus:ring-teal-500"
                        />
                      </div>

                      {/* Invoice Issuance Date */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                        <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Invoice Date</label>
                        <input 
                          type="text" 
                          value={scannedInvoiceData.invoiceDate || ""}
                          onChange={(e) => {
                            setScannedInvoiceData({ ...scannedInvoiceData, invoiceDate: e.target.value });
                          }}
                          className="w-full bg-slate-900 border border-slate-750 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-mono focus:outline-none focus:ring-1 focus:ring-teal-500"
                        />
                      </div>

                      {/* Invoice Sum Totals */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                        <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Total Invoice Cost ($)</label>
                        <input 
                          type="number" 
                          step="0.01"
                          value={scannedInvoiceData.totalInvoiceCost || 0}
                          onChange={(e) => {
                            setScannedInvoiceData({ ...scannedInvoiceData, totalInvoiceCost: parseFloat(e.target.value) || 0 });
                          }}
                          className="w-full bg-slate-900 border border-slate-750 rounded-lg px-3 py-1.5 text-xs text-teal-400 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-teal-500"
                        />
                      </div>
                    </div>

                    {/* LIVE AUDIT ITEMS LIST EDIT GRID */}
                    <div className="overflow-x-auto bg-slate-950 border border-slate-850 rounded-xl">
                      <table className="w-full text-left text-xs border-collapse font-sans">
                        <thead>
                          <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 text-[9px] font-black uppercase tracking-wider">
                            <th className="py-3 px-4">Scanned Product Name (Editable)</th>
                            <th className="py-3 px-3 w-[100px]">UPC SKU</th>
                            <th className="py-3 px-3 w-[80px] text-center">Qty Restocked</th>
                            <th className="py-3 px-3 w-[120px] text-right">Unit Purchased Cost</th>
                            <th className="py-3 px-3 w-[100px] text-right">Subtotal</th>
                            <th className="py-3 px-4 text-center">Status Badge & Ledger Verification Alerts</th>
                            <th className="py-3 px-3 text-center">Delete</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900 text-slate-300">
                          {scannedInvoiceData.items.map((line, idx) => {
                            const existing = items.find(
                              i => i.name.toLowerCase().trim() === line.name.toLowerCase().trim()
                            );
                            
                            const hasPriceAlert = existing && (line.cost !== existing.cost);
                            const priceRatio = existing ? (line.cost - existing.cost) / existing.cost : 0;
                            const isNew = !existing;
                            const totalCost = line.quantity * line.cost;

                            return (
                              <tr key={idx} className="hover:bg-slate-900/30 transition text-slate-350">
                                <td className="py-3 px-4">
                                  <input 
                                    type="text"
                                    value={line.name}
                                    onChange={(e) => {
                                      const updatedItems = [...scannedInvoiceData.items];
                                      updatedItems[idx].name = e.target.value;
                                      setScannedInvoiceData({ ...scannedInvoiceData, items: updatedItems });
                                    }}
                                    className="bg-slate-900 border border-slate-750 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white w-full focus:outline-none focus:border-teal-500"
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  <input 
                                    type="text"
                                    value={line.sku || ""}
                                    onChange={(e) => {
                                      const updatedItems = [...scannedInvoiceData.items];
                                      updatedItems[idx].sku = e.target.value;
                                      setScannedInvoiceData({ ...scannedInvoiceData, items: updatedItems });
                                    }}
                                    className="bg-slate-900 border border-slate-750 px-1.5 py-1.5 rounded-lg text-xxs font-mono text-slate-400 w-full focus:outline-none"
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  <input 
                                    type="number"
                                    value={line.quantity}
                                    onChange={(e) => {
                                      const updatedItems = [...scannedInvoiceData.items];
                                      updatedItems[idx].quantity = parseInt(e.target.value) || 0;
                                      setScannedInvoiceData({ ...scannedInvoiceData, items: updatedItems });
                                    }}
                                    className="bg-slate-900 border border-slate-750 px-1.5 py-1.5 rounded-lg text-xs font-mono text-center text-white w-full focus:outline-none"
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  <div className="relative">
                                    <span className="absolute left-2.5 top-2 text-slate-500 text-[10px] font-bold font-mono">$</span>
                                    <input 
                                      type="number"
                                      step="0.01"
                                      value={line.cost}
                                      onChange={(e) => {
                                        const updatedItems = [...scannedInvoiceData.items];
                                        updatedItems[idx].cost = parseFloat(e.target.value) || 0;
                                        setScannedInvoiceData({ ...scannedInvoiceData, items: updatedItems });
                                      }}
                                      className="bg-slate-900 border border-slate-750 pl-5 pr-1 py-1.5 rounded-lg text-xs font-mono text-right text-white w-full focus:outline-none focus:border-teal-500"
                                    />
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-right font-mono font-bold text-slate-200">
                                  ${totalCost.toFixed(2)}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex flex-col items-center justify-center gap-1.5">
                                    {isNew ? (
                                      <span className="bg-cyan-950/50 text-cyan-400 border border-cyan-800/20 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                                        <Plus className="w-3 h-3 shrink-0" />
                                        Create New Catalog Product
                                      </span>
                                    ) : (
                                      <span className="bg-emerald-950/50 text-emerald-400 border border-emerald-800/20 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                                        <CheckCircle className="w-3 h-3 shrink-0" />
                                        Refill {existing.name} (+{line.quantity})
                                      </span>
                                    )}

                                    {hasPriceAlert && (
                                      <div className={`text-[8.5px] font-mono p-1 rounded border min-w-[150px] shadow-3xs flex items-center gap-1 ${
                                        priceRatio > 0 
                                          ? "bg-amber-950/40 border-amber-800 text-amber-300" 
                                          : "bg-emerald-950/40 border-emerald-800 text-emerald-300"
                                      }`}>
                                        <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                                        <span>
                                          Cost Changed: ${existing.cost.toFixed(2)} → ${line.cost.toFixed(2)} ({priceRatio > 0 ? "+" : ""}{(priceRatio * 100).toFixed(0)}%)
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <button 
                                    onClick={() => {
                                      const filteredLines = scannedInvoiceData.items.filter((_, lIdx) => lIdx !== idx);
                                      setScannedInvoiceData({ ...scannedInvoiceData, items: filteredLines });
                                    }}
                                    className="text-slate-500 hover:text-rose-500 transition cursor-pointer p-1"
                                    title="Exclude line"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* CONFIRM / SUBMIT ACTIONS BAR */}
                    <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-800">
                      <button 
                        onClick={() => {
                          setScannedInvoiceData(null);
                          setSelectedOcrPreset(null);
                        }}
                        className="text-slate-400 hover:text-white text-xs font-bold transition cursor-pointer px-4 py-2 hover:bg-slate-900 rounded-lg"
                      >
                        Clear Staging
                      </button>

                      <button 
                        onClick={commitVerifiedOcrInventory}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-5 rounded-lg shadow-md cursor-pointer transition flex items-center gap-1.5"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Commit {scannedInvoiceData.items.length} Verified Items to Active Stock
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* SYSTEM ARCHITECT SHEETS & FLOW SPECIFICATIONS OUTLINE */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 mt-2">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-teal-400" />
                    SYSTEM ARCHITECT SHEETS & FLOW SPECIFICATIONS
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 text-xxs font-mono text-slate-400">
                    <div className="bg-slate-900 p-3 rounded border border-slate-800 space-y-1">
                      <p className="text-[10px] text-teal-400 font-bold">1. Updated Durable Database Schema Design</p>
                      <pre className="text-slate-550 text-[9px] leading-relaxed overflow-x-auto">
{`CREATE TABLE items (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  sku VARCHAR(64) UNIQUE,
  barcode VARCHAR(64),
  categoryId VARCHAR(64),
  purchased_price DECIMAL(10,2) NOT NULL, -- (Retained Cost Price)
  stock INT DEFAULT 0,
  min_stock INT DEFAULT 2,
  supplier VARCHAR(255), -- (Added Supplier metadata)
  unit VARCHAR(32) DEFAULT 'pcs'
);`}
                      </pre>
                    </div>

                    <div className="bg-slate-900 p-3 rounded border border-slate-800/80 space-y-1">
                      <p className="text-[10px] text-teal-400 font-bold">2. OCR Verification Staging Workflow</p>
                      <ul className="list-decimal list-inside space-y-1 leading-normal text-slate-350">
                        <li>User loads invoice paper/PDF via drag & drop upload or preset demo selections.</li>
                        <li>Multimodal Gemini-3.5 resolves text structures & extracts purchased line-items.</li>
                        <li>Staging Ledger verifies rows against active POS registries dynamically.</li>
                        <li>Price Check alerts user if newly extracted unit cost deviates from historical indexes.</li>
                        <li>User refines fields (Quantity, Supplier, Name) directly on the staging table.</li>
                        <li>User commits verified ledger, instantly modifying persistent stores.</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* DURABLE PERSISTENT INVOICE AUDIT LOGS (database_schema alignment) */}
                <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 shadow-lg space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <Truck className="w-4.5 h-4.5 text-amber-500" />
                      <h4 className="text-[11px] font-black text-slate-300 uppercase tracking-widest">
                        Durable Persistent Invoice Audit Logs
                      </h4>
                    </div>
                    <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-400 font-mono px-2.5 py-0.5 rounded-md">
                      Table: invoice_logs ({invoiceLogs.length} records)
                    </span>
                  </div>

                  {invoiceLogs.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-slate-850 rounded-xl text-slate-500 text-xs font-medium">
                      No invoices uploaded or simulated yet in this database session. Upload an invoice above to trigger automatic persistence log entries.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/25">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-bold text-[10px] uppercase tracking-wider">
                            <th className="py-3 px-4">Invoice UUID</th>
                            <th className="py-3 px-4">Supplier Name & ID</th>
                            <th className="py-3 px-4">Total Cost</th>
                            <th className="py-3 px-4">Upload Date</th>
                            <th className="py-3 px-4 text-center">Data Integrity Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900">
                          {invoiceLogs.map((log) => {
                            const matchedSupplier = suppliers.find(s => s.supplier_id === log.supplier_id);
                            return (
                              <tr key={log.invoice_id} className="hover:bg-slate-900/30 text-slate-300 font-mono text-[11px]">
                                <td className="py-3 px-4 text-slate-400 truncate max-w-[125px]">{log.invoice_id}</td>
                                <td className="py-3 px-4">
                                  <div className="font-sans font-semibold text-white">{matchedSupplier ? matchedSupplier.name : 'Unknown'}</div>
                                  <div className="text-[9px] text-slate-500">{log.supplier_id}</div>
                                </td>
                                <td className="py-3 px-4 text-white font-bold">${(log.total_cost || 0).toFixed(2)}</td>
                                <td className="py-3 px-4 text-slate-400">
                                  {log.invoice_date ? new Date(log.invoice_date).toLocaleString() : 'N/A'}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  {log.status === 'PENDING_REVIEW' ? (
                                    <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                                      PENDING_REVIEW
                                    </span>
                                  ) : log.status === 'PROCESSED' ? (
                                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                                      PROCESSED
                                    </span>
                                  ) : (
                                    <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                                      ERROR
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </motion.div>
            )}

            {/* SUCCESFUL NOTIFIER ON OCR SAVES */}
            {ocrCommitSuccess && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-4 rounded-xl text-xs flex items-center gap-2"
              >
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="font-bold">Verified Stocks Committed Successfully! Active inventory and costing registries have been updated in real-time.</span>
              </motion.div>
            )}

            {/* CONTROL AND SECTIONS FILTERING */}
            <div className="bg-white p-4 rounded-xl border border-slate-250 flex flex-wrap gap-3 items-center justify-between shadow-xs">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
                
                {/* MINI SEARCH BAR */}
                <div className="relative flex-1 max-w-sm">
                  <span className="absolute left-3 top-2.5 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input 
                    id="stock_item_search"
                    type="text"
                    placeholder="Search titles, SKU code..."
                    value={stockSearchQuery}
                    onChange={(e) => setStockSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                {/* CATEGORY PICKER */}
                <select 
                  id="stock_cat_select"
                  value={stockCategoryFilter}
                  onChange={(e) => setStockCategoryFilter(e.target.value)}
                  className="bg-zinc-50 border border-zinc-300 rounded-lg text-xs py-1.5 px-3 min-w-[124px] focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* CRITICAL ALERTS TOGGLE */}
              <label className="flex items-center gap-2 cursor-pointer select-none border border-amber-200 bg-amber-50/50 p-2 rounded-lg text-xs text-amber-900 font-bold">
                <input 
                  id="stock_alerts_filter_chk"
                  type="checkbox"
                  checked={onlyLowStock}
                  onChange={(e) => setOnlyLowStock(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500"
                />
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Focus Low Stocks ({lowStockItemsCount})
              </label>
            </div>

            {/* PRODUCT CATALOG INVENTORY TABLE */}
            <div className="bg-white rounded-2xl border overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 text-[10px] font-black uppercase tracking-wider">
                      <th className="py-4 px-5">UPC / SKU</th>
                      <th className="py-4 px-4">Product Title</th>
                      <th className="py-4 px-4">Category</th>
                      <th className="py-4 px-4 text-right">Purchased Price ($)</th>
                      <th className="py-4 px-4 text-center">In Stock</th>
                      <th className="py-4 px-4">Supplier</th>
                      <th className="py-4 px-5 text-right font-black">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700">
                    {items
                      .filter(item => {
                        const matchesCat = stockCategoryFilter === "all" || item.categoryId === stockCategoryFilter;
                        const matchesQuery = item.name.toLowerCase().includes(stockSearchQuery.toLowerCase()) || item.sku.toLowerCase().includes(stockSearchQuery.toLowerCase());
                        const matchesAlert = !onlyLowStock || item.stock <= item.minStock;
                        return matchesCat && matchesQuery && matchesAlert;
                      })
                      .map(item => {
                        const cat = categories.find(c => c.id === item.categoryId);
                        const isLow = item.stock <= item.minStock;
                        const isOut = item.stock <= 0;

                        return (
                          <tr key={item.id} className="hover:bg-zinc-50 transition">
                            <td className="py-3.5 px-5 font-mono text-zinc-500 text-[10px]">
                              <div>{item.barcode}</div>
                              <div className="font-semibold text-zinc-400">{item.sku}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-zinc-900 block">{item.name}</span>
                            </td>
                            <td className="py-3.5 px-4">
                              {cat ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white" style={{ backgroundColor: cat.color }}>
                                  {cat.name}
                                </span>
                              ) : (
                                <span className="text-zinc-400 font-semibold italic text-[10px]">Uncategorized</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono text-zinc-505 font-bold">${item.cost.toFixed(2)}</td>
                            <td className="py-3.5 px-4 text-center">
                              {isOut ? (
                                <span className="inline-block bg-red-100 text-red-700 px-2 py-0.5 rounded font-black text-[10px] uppercase">OUT OF STOCK</span>
                              ) : isLow ? (
                                <div className="inline-block">
                                  <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-black text-[10px] uppercase">LOW STOCK ({item.stock} {item.unit || "pcs"})</span>
                                  <span className="block text-[9px] text-zinc-400 font-medium font-bold block mt-1">Alert limit: {item.minStock} {item.unit || "pcs"}</span>
                                </div>
                              ) : (
                                <span className="text-zinc-900 font-black font-mono">{item.stock} <span className="text-[10px] text-slate-400 bg-slate-100/60 px-1 py-0.5 rounded uppercase font-bold">{item.unit || "pcs"}</span></span>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-zinc-500 font-medium truncate max-w-[120px]">{item.supplier}</td>
                            <td className="py-3.5 px-5 text-right space-x-1.5">
                                                         <button
                                id={`stock_refill_trigger_${item.id}`}
                                onClick={() => {
                                  setRefillItem(item);
                                  setShowRefillModal(true);
                                }}
                                className="px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-700 font-bold rounded-lg text-[11px] transition border border-slate-200 shadow-xs"
                              >
                                Adjust Stock
                              </button>

                              <button
                                id={`stock_edit_trigger_${item.id}`}
                                onClick={() => openEditItem(item)}
                                className="p-1 px-1.5 bg-slate-100 hover:bg-sky-50 text-slate-500 hover:text-sky-700 rounded transition inline-block border border-slate-200 shadow-xs"
                                title="Edit Product details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                id={`stock_delete_trigger_${item.id}`}
                                onClick={() => {
                                  if (confirm(`Remove product from directory: ${item.name}?`)) {
                                    onDeleteItem(item.id);
                                    onRefreshData();
                                  }
                                }}
                                className="p-1 px-1.5 bg-red-50 hover:bg-red-150 text-red-500 rounded transition inline-block text-xs border border-red-200 shadow-xs"
                                title="Remove item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* VIEW TAB: ITEMS LIST SECTION */}
        {activeTab === 'items' && (
          <div id="bo_tab_items_list" className="space-y-6">
            
            {/* Header section with smart subtitle and Quick Action button */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Master Items Directory</h2>
                <p className="text-xs text-slate-500">Exhaustive view of store items, categories, cost ratios, profits margins, and quick status audits.</p>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  id="btn_items_tab_add_product"
                  onClick={openNewItem}
                  className="bg-teal-600 hover:bg-teal-700 text-white py-2.5 px-4.5 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>
            </div>

            {/* KPI metrics row specifically customized for Items */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
                <div className="p-3 rounded-xl bg-teal-55 text-teal-650">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-black text-slate-400">Total Products</span>
                  <p className="text-xl font-black text-slate-800 leading-tight">{items.length}</p>
                </div>
              </div>

              <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
                <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-black text-slate-400">Low Stock Alert</span>
                  <p className="text-xl font-black text-slate-800 leading-tight">{items.filter(i => i.stock <= i.minStock).length}</p>
                </div>
              </div>

              <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
                <div className="p-3 rounded-xl bg-slate-50 text-slate-600">
                  <List className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-black text-slate-400">Active Categories</span>
                  <p className="text-xl font-black text-slate-800 leading-tight">{categories.length}</p>
                </div>
              </div>

              <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-black text-slate-400">Retail Val. Vol</span>
                  <p className="text-xl font-black text-slate-800 leading-tight">
                    ${items.reduce((sum, i) => sum + (i.stock * i.price), 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                  </p>
                </div>
              </div>
            </div>

            {/* Smart Filters bar and layout toggle */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between shadow-xs">
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
                
                {/* Search Text field */}
                <div className="relative flex-1 max-w-xs">
                  <input 
                    id="items_search_input"
                    type="text"
                    placeholder="Search by product name, SKU..."
                    value={itemsSearchQuery}
                    onChange={(e) => setItemsSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-4 py-1.5 bg-slate-50 border border-slate-250 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                  <span className="absolute left-2.5 top-2.5 text-slate-400">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Categories filtering */}
                <div className="flex items-center gap-1.5">
                  <select 
                    id="items_category_select"
                    value={itemsCategoryFilter}
                    onChange={(e) => setItemsCategoryFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-250 rounded-lg text-xs py-1.5 px-2.5 focus:outline-none text-slate-655 font-bold"
                  >
                    <option value="all">All Categories</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Items sorting */}
                <select 
                  id="items_sort_select"
                  value={itemsSortBy}
                  onChange={(e) => setItemsSortBy(e.target.value as any)}
                  className="bg-slate-50 border border-slate-250 rounded-lg text-xs py-1.5 px-2.5 focus:outline-none text-slate-650 font-bold"
                >
                  <option value="name">Sort by Name</option>
                  <option value="price">Sort by Price</option>
                  <option value="stock">Sort by Low Stock</option>
                  <option value="margin">Sort by High Profit Margin</option>
                </select>
              </div>

              {/* View Mode buttons (Grid vs Table) */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setItemsViewMode('grid')}
                  className={`px-3 py-1 rounded text-xs font-black transition ${itemsViewMode === 'grid' ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                >
                  Grid Bento
                </button>
                <button
                  onClick={() => setItemsViewMode('table')}
                  className={`px-3 py-1 rounded text-xs font-black transition ${itemsViewMode === 'table' ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                >
                  Compact Table
                </button>
              </div>
            </div>

            {/* Split layout: left contains products, right contains real-time profit margins and detail inspect panel */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              
              {/* Product render container (col-span-2) */}
              <div className="lg:col-span-2 space-y-4">
                
                {/* 1. Grid Mode render */}
                {itemsViewMode === 'grid' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {items
                      .filter(item => {
                        const matchesCat = itemsCategoryFilter === "all" || item.categoryId === itemsCategoryFilter;
                        const matchesSearch = item.name.toLowerCase().includes(itemsSearchQuery.toLowerCase()) || item.sku.toLowerCase().includes(itemsSearchQuery.toLowerCase());
                        return matchesCat && matchesSearch;
                      })
                      .sort((a, b) => {
                        if (itemsSortBy === "price") return b.price - a.price;
                        if (itemsSortBy === "stock") return a.stock - b.stock;
                        if (itemsSortBy === "margin") {
                          const marginA = ((a.price - a.cost) / a.price);
                          const marginB = ((b.price - b.cost) / b.price);
                          return marginB - marginA;
                        }
                        return a.name.localeCompare(b.name);
                      })
                      .map(item => {
                        const cat = categories.find(c => c.id === item.categoryId);
                        const isLow = item.stock <= item.minStock;
                        const isOut = item.stock <= 0;
                        const profitPerUnit = item.price - item.cost;
                        const profitMarginPercent = ((profitPerUnit / item.price) * 100).toFixed(0);

                        return (
                          <div 
                            key={item.id}
                            className={`bg-white border rounded-2xl p-4.5 transition hover:shadow-md flex flex-col justify-between ${
                              selectedInspectItem?.id === item.id ? "border-teal-500 ring-1 ring-teal-500" : "border-slate-200"
                            }`}
                          >
                            <div className="space-y-3">
                              {/* Thumbnail and Title with SKU */}
                              <div className="flex items-start gap-3">
                                <div 
                                  className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white shrink-0 uppercase tracking-widest text-xs"
                                  style={{ backgroundColor: cat?.color || "#64748b" }}
                                >
                                  {item.name.substring(0, 2)}
                                </div>
                                <div className="space-y-0.5 min-w-0">
                                  <h4 className="font-extrabold text-slate-800 truncate text-xs sm:text-sm">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono tracking-tight font-semibold flex items-center gap-1">
                                    <span>Code/SKU:</span> 
                                    <span className="text-slate-600 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">{item.sku}</span>
                                  </p>
                                </div>
                              </div>

                              {/* Badges row */}
                              <div className="flex flex-wrap items-center gap-1.5">
                                {cat ? (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white" style={{ backgroundColor: cat.color }}>
                                    {cat.name}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded bg-slate-100 border text-slate-400 text-[9px] font-bold italic">Uncategorized</span>
                                )}

                                {isOut ? (
                                  <span className="bg-rose-50 text-rose-700 px-2 py-0.5 border border-rose-100 rounded text-[9px] font-black">OUT OF STOCK</span>
                                ) : isLow ? (
                                  <span className="bg-amber-50 text-amber-800 px-2 py-0.5 border border-amber-100 rounded text-[9px] font-black">LOW STOCK</span>
                                ) : (
                                  <span className="bg-teal-50 text-teal-700 px-2 py-0.5 border border-teal-100 rounded text-[9px] font-black">STOCK OK ({item.stock})</span>
                                )}
                              </div>

                              {/* Mini Bento stats breakdown */}
                              <div className="grid grid-cols-3 gap-2 bg-slate-50/75 rounded-xl p-2.5 border border-slate-100">
                                <div className="text-center">
                                  <span className="text-[8px] uppercase text-slate-400 block font-bold">Cost</span>
                                  <span className="text-xs font-mono font-bold text-slate-600">${item.cost.toFixed(2)}</span>
                                </div>
                                <div className="text-center border-x border-slate-200">
                                  <span className="text-[8px] uppercase text-slate-400 block font-bold">Sell</span>
                                  <span className="text-xs font-mono font-black text-slate-800">${item.price.toFixed(2)}</span>
                                </div>
                                <div className="text-center">
                                  <span className="text-[8px] uppercase text-slate-400 block font-bold">Profit %</span>
                                  <span className="text-xs font-mono font-black text-emerald-600">+{profitMarginPercent}%</span>
                                </div>
                              </div>
                            </div>

                            {/* Actions block footer */}
                            <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2.5">
                              <button
                                onClick={() => setSelectedInspectItem(item)}
                                className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-500 hover:text-teal-600 cursor-pointer text-left"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Inspect
                              </button>

                              <div className="flex gap-1.5 items-center">
                                <button
                                  onClick={() => {
                                    setRefillItem(item);
                                    setShowRefillModal(true);
                                  }}
                                  className="px-2 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded font-bold text-[10px] transition cursor-pointer border border-slate-200 shadow-xs"
                                >
                                  Refill
                                </button>
                                <button
                                  onClick={() => openEditItem(item)}
                                  className="p-1 px-1.5 bg-slate-100 hover:bg-sky-50 text-slate-500 hover:text-sky-700 rounded transition border border-slate-200 shadow-xs cursor-pointer"
                                  title="Edit particulars"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (confirm(`Are you absolutely sure you want to completely delete "${item.name}" from catalogs?`)) {
                                      await onDeleteItem(item.id);
                                      if (selectedInspectItem?.id === item.id) setSelectedInspectItem(null);
                                      onRefreshData();
                                    }
                                  }}
                                  className="p-1 px-1.5 bg-rose-50 hover:bg-rose-100 text-rose-550 rounded transition border border-rose-100 shadow-xs cursor-pointer"
                                  title="Delete item"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* 2. Compact Table render */}
                {itemsViewMode === 'table' && (
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 text-[9px] font-black uppercase tracking-wider">
                            <th className="py-3 px-4">Title / SKU</th>
                            <th className="py-3 px-3">Category</th>
                            <th className="py-3 px-3 text-right">Purchased Price</th>
                            <th className="py-3 px-3 text-center">In Stock</th>
                            <th className="py-3 px-4 text-right">Controls</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                          {items
                            .filter(item => {
                              const matchesCat = itemsCategoryFilter === "all" || item.categoryId === itemsCategoryFilter;
                              const matchesSearch = item.name.toLowerCase().includes(itemsSearchQuery.toLowerCase()) || item.sku.toLowerCase().includes(itemsSearchQuery.toLowerCase());
                              return matchesCat && matchesSearch;
                            })
                            .sort((a, b) => {
                              if (itemsSortBy === "price") return b.price - a.price;
                              if (itemsSortBy === "stock") return a.stock - b.stock;
                              if (itemsSortBy === "margin") {
                                const marginA = ((a.price - a.cost) / a.price);
                                const marginB = ((b.price - b.cost) / b.price);
                                return marginB - marginA;
                              }
                              return a.name.localeCompare(b.name);
                            })
                            .map(item => {
                              const cat = categories.find(c => c.id === item.categoryId);
                              const isLow = item.stock <= item.minStock;
                              const isOut = item.stock <= 0;

                              return (
                                <tr key={item.id} className="hover:bg-slate-50 transition font-sans">
                                  <td className="py-3.5 px-4 font-sans">
                                    <span className="font-extrabold text-slate-800 block leading-tight">{item.name}</span>
                                    <span className="text-[10px] text-zinc-400 font-mono tracking-tight font-semibold">{item.sku}</span>
                                  </td>
                                  <td className="py-3.5 px-3">
                                    {cat ? (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider text-white" style={{ backgroundColor: cat.color }}>
                                        {cat.name}
                                      </span>
                                    ) : (
                                      <span className="text-slate-400 italic font-semibold text-[10px]">Uncategorized</span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-3 text-right font-mono text-slate-505 font-bold">${item.cost.toFixed(2)}</td>
                                  <td className="py-3.5 px-3 text-center">
                                    {isOut ? (
                                      <span className="bg-rose-50 text-rose-700 px-2 py-0.5 rounded px-2 text-[10px] font-black uppercase">Out</span>
                                    ) : isLow ? (
                                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-black uppercase inline-block">Low ({item.stock} {item.unit || "pcs"})</span>
                                    ) : (
                                      <span className="text-slate-900 font-bold font-mono">{item.stock} <span className="text-[9px] text-slate-400 font-bold uppercase">{item.unit || "pcs"}</span></span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 text-right space-x-1">
                                    <button
                                      onClick={() => setSelectedInspectItem(item)}
                                      className="p-1 px-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded cursor-pointer transition border border-slate-200 shadow-xs inline-block"
                                      title="Inspect intelligence details"
                                    >
                                      <Eye className="w-3 h-3" />
                                    </button>
                                    <button
                                      onClick={() => {
                                        setRefillItem(item);
                                        setShowRefillModal(true);
                                      }}
                                      className="px-2 py-0.5 bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 hover:border-teal-300 font-bold rounded text-[10px] transition cursor-pointer"
                                    >
                                      Adjust
                                    </button>
                                    <button
                                      onClick={() => openEditItem(item)}
                                      className="p-1 bg-slate-50 hover:bg-sky-50 text-slate-550 hover:text-sky-700 rounded transition border border-slate-200 shadow-xs inline-block cursor-pointer"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Inspect Details panel (col-span-1) */}
              <div className="lg:col-span-1">
                {selectedInspectItem ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-teal-500" />
                    
                    <div className="flex justify-between items-start pt-1.5">
                      <div>
                        {selectedInspectItem.categoryId ? (
                          <span 
                            className="px-1.5 py-0.5 rounded-sm text-[8px] font-bold text-white uppercase tracking-wider" 
                            style={{ backgroundColor: categories.find(c => c.id === selectedInspectItem.categoryId)?.color || "#10b981" }}
                          >
                            {categories.find(c => c.id === selectedInspectItem.categoryId)?.name || "Category"}
                          </span>
                        ) : (
                          <span className="text-[9px] text-slate-400 font-bold uppercase italic">Uncategorized</span>
                        )}
                        <h3 className="text-sm font-black text-slate-900 mt-2 uppercase">{selectedInspectItem.name}</h3>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">{selectedInspectItem.sku}</p>
                      </div>

                      <button
                        onClick={() => setSelectedInspectItem(null)}
                        className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-50 font-bold text-xs cursor-pointer"
                      >
                        ✕ Close
                      </button>
                    </div>

                    <div className="border-t border-slate-100 pt-3 space-y-3">
                      
                      {/* Financial Metrics */}
                      <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Gross Margin Intelligence</span>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          <span className="text-[8px] uppercase text-slate-400 block font-bold leading-normal">Profit Margin $</span>
                          <p className="text-sm font-mono font-black text-slate-800">
                            ${(selectedInspectItem.price - selectedInspectItem.cost).toFixed(2)}
                          </p>
                          <span className="text-[8px] text-emerald-600 font-bold block mt-0.5">
                            +{(((selectedInspectItem.price - selectedInspectItem.cost) / selectedInspectItem.price) * 100).toFixed(1)}% Unit Profit
                          </span>
                        </div>

                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          <span className="text-[8px] uppercase text-slate-400 block font-bold leading-normal">Markup Ratio (ROI)</span>
                          <p className="text-sm font-mono font-black text-slate-800">
                            {((selectedInspectItem.price / selectedInspectItem.cost)).toFixed(2)}x
                          </p>
                          <span className="text-[8px] text-indigo-600 font-bold block mt-0.5">
                            +{(((selectedInspectItem.price - selectedInspectItem.cost) / selectedInspectItem.cost) * 100).toFixed(1)}% Markup
                          </span>
                        </div>
                      </div>

                      {/* Invested Capital vs Potential Return */}
                      <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                        <div className="flex justify-between items-center text-slate-500 font-semibold">
                          <span>In Stock Inventory:</span>
                          <span className="font-mono font-extrabold text-slate-800">{selectedInspectItem.stock} {selectedInspectItem.unit || "pcs"}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-500 font-semibold">
                          <span>Total Invested Cost:</span>
                          <span className="font-mono font-extrabold text-slate-800">
                            ${(selectedInspectItem.stock * selectedInspectItem.cost).toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400 font-semibold">
                          <span>Potential Return (Retail):</span>
                          <span className="font-mono font-extrabold text-slate-800">
                            ${(selectedInspectItem.stock * selectedInspectItem.price).toFixed(2)}
                          </span>
                        </div>
                        <div className="border-t border-slate-150 pt-1.5 flex justify-between items-center font-bold text-slate-800">
                          <span className="text-[10px] uppercase font-black tracking-tight text-slate-400">Potential Gross Profit:</span>
                          <span className="font-mono font-black text-emerald-600 text-right">
                            ${(selectedInspectItem.stock * (selectedInspectItem.price - selectedInspectItem.cost)).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Supplier and Barcode particulars */}
                      <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-extrabold">SUPPLIER:</span>
                          <span className="text-slate-700 font-bold text-right truncate max-w-[150px]">{selectedInspectItem.supplier}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-extrabold">BARCODE:</span>
                          <span className="text-slate-700 font-mono tracking-wider font-semibold text-right">{selectedInspectItem.barcode}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-extrabold">LOW THRESHOLD:</span>
                          <span className="text-slate-700 font-semibold text-right">{selectedInspectItem.minStock} {selectedInspectItem.unit || "pcs"}</span>
                        </div>
                      </div>

                      {/* Stock Adjustment quick form */}
                      <div className="border-t border-slate-100 pt-3 space-y-1.5">
                        <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Instant Stock Refill</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setRefillItem(selectedInspectItem);
                              setRefillType('in');
                              setShowRefillModal(true);
                            }}
                            className="flex-1 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-700 py-1.5 rounded-lg text-xs font-black cursor-pointer text-center"
                          >
                            + Refill
                          </button>
                          <button
                            onClick={() => {
                              setRefillItem(selectedInspectItem);
                              setRefillType('out');
                              setShowRefillModal(true);
                            }}
                            className="flex-1 bg-rose-50 hover:bg-rose-100 border border-rose-150 text-rose-700 py-1.5 rounded-lg text-xs font-black cursor-pointer text-center"
                          >
                            - Deduct
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-slate-400 space-y-2">
                    <Eye className="w-8 h-8 text-slate-300 mx-auto animate-pulse" />
                    <p className="text-xs font-bold uppercase tracking-wide">Interactive Product Inspector</p>
                    <p className="text-[10px] leading-relaxed max-w-[200px] mx-auto text-slate-400/80 font-sans">Click the **Inspect** button next to any product in clean Grid or Table list layout to analyze ROI, ROI Markup ratios, Invested capital and unit margin details in real-time.</p>
                  </div>
                )}
              </div>

            </div>

          </div>
        )}

        {/* VIEW TAB 3: CUSTOMER CRM PORTAL */}
        {activeTab === 'crm' && (
          <div id="bo_tab_crm" className="space-y-6">
            
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Loyalty Matrix & CRM Central</h2>
                <p className="text-xs text-slate-500">Track user tier multipliers, total expenditures, notes list and loyal award transactions.</p>
              </div>

              <button 
                id="btn_bo_add_customer"
                onClick={() => {
                  setEditingCustomer(null);
                  setCrmFormState({ name: "", email: "", phone: "", tier: "Bronze", points: 0, notes: "", category: "Airbnb managers", totalSpent: 0, createdAt: new Date().toISOString().split('T')[0] });
                  setShowCrmModal(true);
                }}
                className="bg-teal-600 hover:bg-teal-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow"
              >
                <Plus className="w-4 h-4" />
                Enroll Customer
              </button>
            </div>

            {/* FILTERS & SEARCH ROW */}
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="bg-white p-3 rounded-xl border border-slate-200 w-full sm:max-w-xs shadow-xs">
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input 
                    id="crm_search_field"
                    type="text"
                    placeholder="Filter by name, email, dialer..."
                    value={crmSearchQuery}
                    onChange={(e) => setCrmSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-slate-200 w-full sm:max-w-xs shadow-xs flex items-center gap-2">
                <span className="text-[10px] text-zinc-500 font-extrabold uppercase shrink-0">Segment:</span>
                <select
                  id="crm_category_filter"
                  value={crmCategoryFilter}
                  onChange={(e) => setCrmCategoryFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-1.5 px-2.5 font-bold focus:outline-none focus:ring-1 focus:ring-teal-500 text-slate-700 w-full cursor-pointer"
                >
                  <option value="all">🔄 All Categories</option>
                  <option value="Airbnb managers">💼 Airbnb Managers</option>
                  <option value="Tour leaders">🚩 Tour Leaders</option>
                  <option value="Tour driver">🚌 Tour Drivers</option>
                  <option value="Companies employee">👔 Companies Employee</option>
                  <option value="Companies">🏢 Companies</option>
                  <option value="others">✨ Custom/Others</option>
                </select>
              </div>
            </div>

            {/* CRM CLIENT DIRECTORY GRID */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                      <th className="py-4 px-5">Loyalty Profile</th>
                      <th className="py-4 px-4">Segment / Category</th>
                      <th className="py-4 px-4">Contact Credentials</th>
                      <th className="py-4 px-4 text-center">Loyalty Tier</th>
                      <th className="py-4 px-4 text-right">Cashback Balance (3%)</th>
                      <th className="py-4 px-4 text-right">Total Spend ($)</th>
                      <th className="py-4 px-4">Internal Staff Notes</th>
                      <th className="py-4 px-5 text-right font-black">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {customers
                      .filter(c => {
                        const matchesSearch = c.name.toLowerCase().includes(crmSearchQuery.toLowerCase()) || 
                                              c.email.toLowerCase().includes(crmSearchQuery.toLowerCase()) ||
                                              (c.phone && c.phone.includes(crmSearchQuery));
                        
                        let matchesCategory = true;
                        if (crmCategoryFilter !== 'all') {
                          if (crmCategoryFilter === 'others') {
                            matchesCategory = !["Airbnb managers", "Tour leaders", "Tour driver", "Companies employee", "Companies"].includes(c.category || "");
                          } else {
                            matchesCategory = c.category === crmCategoryFilter;
                          }
                        }
                        return matchesSearch && matchesCategory;
                      })
                      .map(cust => (
                        <tr key={cust.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-3.5 px-5">
                            <span className="font-bold text-slate-900 block">{cust.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">Enrolled: {new Date(cust.createdAt).toLocaleDateString()}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-block px-2 py-0.5 rounded font-bold text-[10px] uppercase border ${
                              cust.category === "Airbnb managers" ? "bg-indigo-50 text-indigo-700 border-indigo-200" :
                              cust.category === "Tour leaders" ? "bg-orange-50 text-orange-700 border-orange-200" :
                              cust.category === "Tour driver" ? "bg-cyan-50 text-cyan-700 border-cyan-200" :
                              cust.category === "Companies employee" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                              cust.category === "Companies" ? "bg-rose-50 text-rose-700 border-rose-200" :
                              "bg-slate-50 text-slate-600 border-slate-300"
                            }`}>
                              {cust.category || "General Client"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            <div>{cust.email || "No email profile"}</div>
                            <div className="text-zinc-650 font-bold">{cust.phone || "No phone link"}</div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                              cust.tier === 'VIP' ? "bg-purple-100 text-purple-700 border border-purple-300 animate-pulse" :
                              cust.tier === 'Gold' ? "bg-amber-100 text-amber-700 border border-amber-300" :
                              cust.tier === 'Silver' ? "bg-slate-200 text-slate-700 border border-slate-300" : "bg-orange-50 text-orange-850 border border-orange-200"
                            }`}>
                              {cust.tier}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-teal-700 bg-teal-50/25">
                            ${cust.points.toFixed(2)}
                            <span className="block text-[8px] font-bold text-teal-600 uppercase tracking-widest mt-0.5">Cashback Limit</span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-zinc-900 font-bold">${cust.totalSpent.toFixed(2)}</td>
                          <td className="py-3.5 px-4 text-zinc-500 max-w-[160px] truncate italic">{cust.notes || "No descriptive notes logged."}</td>
                          <td className="py-3.5 px-5 text-right space-x-1 whitespace-nowrap">
                            <button
                              id={`crm_whatsapp_trigger_${cust.id}`}
                              onClick={() => {
                                setSelectedCrmCust(cust);
                                setPromoTemplate("general");
                                // Prepopulate custom message based on category
                                const cat = cust.category || "";
                                let defaultMsg = `Hello ${cust.name}! Hope you are having a wonderful day. As one of our valued customers, we would love to share our latest rewards with you!`;
                                if (cat === "Airbnb managers") {
                                  defaultMsg = `Dear ${cust.name}, we love your Airbnb guests! Recommend us and track your 3% cashback reward. Present your loyalty QR at check-out! See you soon.`;
                                } else if (cat === "Tour leaders") {
                                  defaultMsg = `Hi ${cust.name}! Tour season is in full swing. Stop by with your tour group to scan your leadership loyalty QR and earn your 3% cashback instantly.`;
                                } else if (cat === "Tour driver") {
                                  defaultMsg = `Hello Driver ${cust.name}! Grab your break beverage on us. Remember to redeem your cashback balance: current amount is $${cust.points.toFixed(2)}!`;
                                } else if (cat === "Companies employee" || cat === "Companies") {
                                  defaultMsg = `Corporate team discount ready! Hello ${cust.name}, present this QR code to claim your 3% corporate cashback multiplier on all caterings this week.`;
                                }
                                setCustomPromoMessage(defaultMsg);
                                setPromoQrItems([]);
                                setPromoQrAction("mark_as_paid");
                                setPromoQrItemSearch("");
                                setShowWhatsAppModal(true);
                              }}
                              className="p-1 px-1.5 bg-emerald-50 hover:bg-emerald-150 text-emerald-600 hover:text-emerald-800 rounded transition inline-block font-bold border border-emerald-200 shadow-xs"
                              title="Send Loyalty QR & Promos via WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5 inline mr-0.5" />
                              <span className="text-[10px] font-black uppercase">Share</span>
                            </button>

                            <button
                              id={`crm_edit_trigger_${cust.id}`}
                              onClick={() => openEditCrm(cust)}
                              className="p-1 px-1.5 bg-zinc-100 hover:bg-sky-50 text-zinc-500 hover:text-sky-700 rounded transition inline-block"
                              title="Edit loyalty parameters"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              id={`crm_delete_trigger_${cust.id}`}
                              onClick={() => {
                                if (confirm(`Remove CRM profile: ${cust.name}? points records will clear.`)) {
                                  onDeleteCustomer(cust.id);
                                  onRefreshData();
                                }
                              }}
                              className="p-1 px-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded transition inline-block text-xs"
                              title="Delete profile"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* VIEW TAB 4: SHIFT HISTORICAL LEDGER */}
        {activeTab === 'shifts' && (
          <div id="bo_tab_shifts" className="space-y-6">
            
            <div>
              <h2 className="text-2xl font-black text-zinc-900 tracking-tight">Shift Reconciliation Ledgers</h2>
              <p className="text-xs text-zinc-500">Compare physical starting safe holdings vs actual closing entries to monitor discrepancies.</p>
            </div>

            {/* HISTORICAL SHIFTS TABLE */}
            <div className="bg-white rounded-2xl border overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse border-b bg-white">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 text-[10px] font-black uppercase tracking-wider">
                      <th className="py-4 px-5">Shift Reference</th>
                      <th className="py-4 px-4 text-center">Status</th>
                      <th className="py-4 px-4 text-right">Starting Safe ($)</th>
                      <th className="py-4 px-4 text-right">Expected cash ($)</th>
                      <th className="py-4 px-4 text-right">Physical Cash closed ($)</th>
                      <th className="py-4 px-4 text-right font-black">Discrepancy / Diff</th>
                      <th className="py-4 px-4 text-center">Tickets Vol / Sales Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700">
                    {shifts.map((sh, idx) => {
                      const isDiff = sh.difference && Math.abs(sh.difference) > 0.05;
                      
                      return (
                        <tr key={sh.id || idx} className="hover:bg-zinc-50 transition">
                          <td className="py-3.5 px-5">
                            <span className="font-bold text-zinc-900 block">{sh.openedBy}</span>
                            <span className="text-[10px] text-zinc-400 font-mono block">Opened: {new Date(sh.openedAt).toLocaleString()}</span>
                            {sh.closedAt && (
                              <span className="text-[10px] text-zinc-400 font-mono block">Closed: {new Date(sh.closedAt).toLocaleString()}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`inline-block px-2.5 py-0.5 rounded font-black text-[10px] uppercase ${
                              sh.status === 'Open' ? "bg-teal-50 text-teal-700 border border-teal-200" : "bg-slate-100 text-slate-500 border border-slate-200"
                            }`}>
                              {sh.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-zinc-500">${sh.startingCash.toFixed(2)}</td>
                          <td className="py-3.5 px-4 text-right font-mono text-zinc-500">
                            {sh.expectedEndingCash ? `$${sh.expectedEndingCash.toFixed(2)}` : "Ongoing..."}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-zinc-900 font-semibold">
                            {sh.actualEndingCash ? `$${sh.actualEndingCash.toFixed(2)}` : "Ongoing..."}
                          </td>
                          <td className={`py-3.5 px-4 text-right font-mono font-extrabold ${
                            sh.status === 'Open' ? "text-zinc-400" :
                            isDiff ? "text-red-600 bg-red-50" : "text-teal-700"
                          }`}>
                            {sh.status === 'Open' ? "—" : 
                             sh.difference && sh.difference > 0 ? `+$${sh.difference.toFixed(2)}` :
                             sh.difference && sh.difference < 0 ? `-$${Math.abs(sh.difference).toFixed(2)}` : "$0.00"
                            }
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="font-bold text-zinc-900">{sh.salesCount} tickets</div>
                            <span className="text-[10px] font-mono text-teal-600 font-bold">${sh.salesVolume.toFixed(2)}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* CASH DRAWER IO LOGS */}
            <div>
              <h3 className="text-sm font-black text-zinc-900 uppercase tracking-widest mb-3">Cash Drawer Transit Ledgers ({drawerTransactions.length})</h3>
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                {drawerTransactions.length === 0 ? (
                  <p className="text-xs text-zinc-400 italic">No custom transit cash drop/additions logged in current active shift.</p>
                ) : (
                  <div className="divide-y text-xs text-zinc-700">
                    {drawerTransactions.map((tr) => (
                      <div key={tr.id} className="py-2.5 flex justify-between items-center gap-2">
                        <div>
                          <span className={`inline-block px-2 text-[9px] font-black uppercase rounded mr-2 ${
                            tr.type === 'In' ? "bg-teal-50 text-teal-700 border border-teal-150" : "bg-red-50 text-red-700 border border-red-150"
                          }`}>
                            {tr.type === 'In' ? 'Cash In' : 'Cash Out'}
                          </span>
                          <span className="font-medium text-zinc-800">{tr.reason}</span>
                          <span className="block text-[9px] text-zinc-400 mt-0.5">{new Date(tr.timestamp).toLocaleString()}</span>
                        </div>
                        <strong className="font-mono text-zinc-900 text-sm">${tr.amount.toFixed(2)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* VIEW TAB: RECEIPTS LOG */}
        {activeTab === 'receipts' && (
          <div id="bo_tab_receipts" className="space-y-6">
            
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white p-5 border border-slate-200 rounded-2xl shadow-sm">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Receipt className="w-5.5 h-5.5 text-teal-600" />
                  Fiscal Receipts Ledger
                </h2>
                <p className="text-xs text-slate-500">
                  Search, review, and reprint digital thermal receipts from all historical POS transactions.
                </p>
              </div>
              <div className="bg-teal-50 border border-teal-100 text-teal-800 text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-2 font-bold font-mono">
                <span>TOTAL REGISTERED RECEIPTS:</span>
                <span className="bg-teal-600 text-white rounded-full px-2 py-0.5 text-xs font-bold">{sales.length}</span>
              </div>
            </div>

            {/* Main receipts workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: List & Filters */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                
                {/* Search & Filters Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                  <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Search & Filter Receipts</p>
                  
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      id="receipt_search_input"
                      type="text"
                      placeholder="Receipt # or customer name..."
                      value={receiptSearchQuery}
                      onChange={(e) => setReceiptSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Payment Method</label>
                      <select
                        id="receipt_payment_filter"
                        value={receiptPaymentFilter}
                        onChange={(e) => setReceiptPaymentFilter(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                      >
                        <option value="all">All Methods</option>
                        <option value="Cash">Cash Register</option>
                        <option value="Card">Card Terminal</option>
                        <option value="LoyaltyQR">Loyalty QR</option>
                        <option value="Points">Loyalty Points</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Choose Date</label>
                      <input
                        id="receipt_date_filter"
                        type="date"
                        value={receiptDateFilter}
                        onChange={(e) => setReceiptDateFilter(e.target.value)}
                        className="w-full px-1.5 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        id="btn_reset_receipt_filters"
                        onClick={() => {
                          setReceiptSearchQuery("");
                          setReceiptPaymentFilter("all");
                          setReceiptDateFilter("");
                        }}
                        className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-black uppercase py-2 rounded-lg cursor-pointer transition"
                      >
                        Reset Filter
                      </button>
                    </div>
                  </div>
                </div>

                {/* Receipts Log List */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col max-h-[500px]">
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Transaction Records</span>
                    <span className="text-[10px] font-mono font-bold text-slate-400">Chronological</span>
                  </div>

                  <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
                    {(() => {
                      const filteredReceipts = sales.filter(s => {
                        const receiptNumber = s.receiptNumber || "";
                        const customerName = s.customerName || "";
                        
                        const receiptMatch = receiptNumber.toLowerCase().includes(receiptSearchQuery.toLowerCase());
                        const customerMatch = customerName.toLowerCase().includes(receiptSearchQuery.toLowerCase());
                        const matchText = receiptMatch || customerMatch || s.total.toFixed(2).includes(receiptSearchQuery);
                        
                        let currentPMObj = s.paymentMethod as string;
                        if (currentPMObj === "Mobile") {
                          currentPMObj = "LoyaltyQR";
                        }
                        
                        const matchPayment = receiptPaymentFilter === "all" || currentPMObj === receiptPaymentFilter;
                        
                        let matchDate = true;
                        if (receiptDateFilter) {
                          const saleDateStr = new Date(s.timestamp).toISOString().split('T')[0];
                          matchDate = saleDateStr === receiptDateFilter;
                        }
                        return matchText && matchPayment && matchDate;
                      });

                      if (filteredReceipts.length === 0) {
                        return (
                          <div className="p-8 text-center">
                            <p className="text-xs text-slate-400 font-bold italic">No matching receipts found in register catalog.</p>
                          </div>
                        );
                      }

                      return filteredReceipts.map((sale) => {
                        const isChosen = selectedReceipt && selectedReceipt.id === sale.id;
                        const dateObj = new Date(sale.timestamp);
                        const formattedTime = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        const formattedDate = dateObj.toLocaleDateString([], { month: 'short', day: 'numeric' });
                        const cashierName = getShiftUser(sale.shiftId);

                        // Icon mapping
                        let payBadgeBg = "bg-sky-50 text-sky-700 border-sky-200";
                        if (sale.paymentMethod === 'Card') {
                          payBadgeBg = "bg-teal-50 text-teal-700 border-teal-200";
                        } else if (sale.paymentMethod === 'LoyaltyQR' || (sale.paymentMethod as string) === 'Mobile') {
                          payBadgeBg = "bg-purple-50 text-purple-700 border-purple-200";
                        } else if (sale.paymentMethod === 'Points') {
                          payBadgeBg = "bg-amber-50 text-amber-700 border-amber-200";
                        }

                        return (
                          <div
                            key={sale.id}
                            id={`receipt_row_${sale.id}`}
                            onClick={() => setSelectedReceipt(sale)}
                            className={`p-3.5 flex justify-between items-center select-none cursor-pointer hover:bg-slate-50 transition border-l-4 ${
                              isChosen ? "bg-teal-50/40 border-teal-500 font-bold" : "border-transparent"
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-black text-slate-900 font-mono">{sale.receiptNumber}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 border rounded-full uppercase shrink-0 font-extrabold ${payBadgeBg}`}>
                                  {sale.paymentMethod === 'LoyaltyQR' || (sale.paymentMethod as string) === 'Mobile' ? "QR" : sale.paymentMethod}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                                <span>{formattedDate} {formattedTime}</span>
                                <span>•</span>
                                <span className="truncate">Cashier: {cashierName}</span>
                              </div>
                              {sale.customerName && (
                                <div className="text-[9px] text-teal-600 font-bold mt-0.5">
                                  Customer: {sale.customerName}
                                </div>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-sm font-black font-mono text-slate-900">${sale.total.toFixed(2)}</span>
                              <p className="text-[9px] text-slate-400 font-medium">{sale.items.length} items</p>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

              </div>

              {/* Right Column: Detailed Thermal Receipt Render */}
              <div className="lg:col-span-7 flex flex-col">
                {selectedReceipt ? (
                  <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col h-full space-y-6">
                    <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest block">Detailed View</span>
                        <h4 className="text-xs font-black text-slate-900 uppercase">Receipt audit control</h4>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          id="btn_mock_print"
                          onClick={() => {
                            alert(`Thermal copy of receipt ${selectedReceipt.receiptNumber} printed successfully.`);
                          }}
                          className="bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-black px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer border border-slate-200 transition uppercase tracking-wider"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Reprint Receipt
                        </button>
                      </div>
                    </div>

                    {/* Receipt Canvas Wrapper looks like paper */}
                    <div className="bg-slate-100 border border-slate-200 p-6 rounded-xl flex justify-center shadow-inner">
                      <div className="bg-white border border-slate-300 w-full max-w-sm rounded p-5 shadow-md flex flex-col space-y-4 text-zinc-850 relative font-mono text-xs">
                        
                        {/* Perforation visual decorator */}
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-zinc-300/10 border-t-2 border-dashed border-zinc-450" />

                        {/* Thermal Header */}
                        <div className="text-center space-y-1.5 pt-2">
                          <input 
                            type="file"
                            ref={logoInputRef}
                            className="hidden"
                            accept="image/png, image/jpeg, image/jpg"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (event) => {
                                  const base64 = event.target?.result as string;
                                  localStorage.setItem("loyverse_bill_logo", base64);
                                  setCustomLogo(base64);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                          {customLogo ? (
                            <div className="group relative inline-block mx-auto">
                              <img 
                                src={customLogo} 
                                alt="Store Logo" 
                                className="max-h-14 max-w-[150px] object-contain mx-auto rounded border border-zinc-250 p-1 bg-zinc-50" 
                              />
                              <div className="mt-1 flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => logoInputRef.current?.click()}
                                  className="text-[9px] text-teal-600 hover:underline font-extrabold uppercase font-mono cursor-pointer"
                                >
                                  Change Logo
                                </button>
                                <span className="text-zinc-300">|</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    localStorage.removeItem("loyverse_bill_logo");
                                    setCustomLogo(null);
                                  }}
                                  className="text-[9px] text-red-500 hover:underline font-extrabold uppercase font-mono cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div 
                              onClick={() => logoInputRef.current?.click()}
                              className="border border-dashed border-zinc-350 p-3 rounded-xl cursor-pointer bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-400 group transition flex flex-col items-center gap-1 max-w-[180px] mx-auto select-none"
                            >
                              <Upload className="w-4 h-4 text-zinc-400 group-hover:text-zinc-650 animate-pulse" />
                              <span className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Upload PNG/JPG Logo</span>
                            </div>
                          )}
                          <h3 className="font-black text-xs tracking-tight text-slate-900 uppercase mt-2">Premium Retail Store</h3>
                          <p className="text-[9px] text-slate-400">100 Innovation District, High Road</p>
                          <p className="text-[9px] text-slate-400">Phone: +1 800 555-0199</p>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-dashed border-zinc-300" />

                        {/* Receipt Ledger Meta */}
                        <div className="space-y-1 text-[10px]">
                          <div className="flex justify-between">
                            <span>RECEIPT:</span>
                            <span className="font-bold text-slate-955">{selectedReceipt.receiptNumber}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>TIMESTAMP:</span>
                            <span>{new Date(selectedReceipt.timestamp).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>CASHIER STAFF:</span>
                            <span className="font-bold uppercase text-slate-800">{getShiftUser(selectedReceipt.shiftId)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>SHIFT ID:</span>
                            <span className="truncate max-w-[150px] text-slate-600 font-bold">{selectedReceipt.shiftId}</span>
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-dashed border-zinc-300" />

                        {/* Items detailed lines list */}
                        <div className="space-y-2">
                          <div className="flex justify-between font-black text-[9px] text-zinc-500 border-b border-zinc-100 pb-1 uppercase">
                            <span>Item description</span>
                            <span>Subtotal</span>
                          </div>
                          <div className="divide-y divide-zinc-100 space-y-1.5">
                            {selectedReceipt.items.map((lineItem, idx) => (
                              <div key={idx} className="flex justify-between items-start text-[11px] pt-1.5">
                                <div className="space-y-0.5 max-w-[200px]">
                                  <div className="font-black text-slate-800">{lineItem.name}</div>
                                  <div className="text-[9px] text-slate-400">
                                    {lineItem.quantity} qty x ${lineItem.price.toFixed(2)}
                                  </div>
                                </div>
                                <span className="font-bold text-slate-900">${lineItem.subtotal.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-dashed border-zinc-300" />

                        {/* Calculations */}
                        <div className="space-y-1 text-[10px] text-zinc-650">
                          <div className="flex justify-between">
                            <span>SUBTOTAL:</span>
                            <span>${selectedReceipt.subtotal.toFixed(2)}</span>
                          </div>

                          <div className="flex justify-between">
                            <span>TAX (VAT-15%):</span>
                            <span>${selectedReceipt.tax.toFixed(2)}</span>
                          </div>

                          <div className="border-t border-dashed border-zinc-100 my-1" />

                          <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
                            <span>GRAND TOTAL:</span>
                            <span>${selectedReceipt.total.toFixed(2)}</span>
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-dashed border-zinc-300" />

                        {/* Payment Split info */}
                        <div className="text-[10px] space-y-1 bg-zinc-50 p-2.5 rounded border border-zinc-100">
                          <div className="flex justify-between items-center">
                            <span>METHOD OF PAYMENT:</span>
                            <span className="font-black text-slate-900 uppercase">
                              {selectedReceipt.paymentMethod === 'LoyaltyQR' || (selectedReceipt.paymentMethod as string) === 'Mobile' ? "LOYALTY QR CODE" : selectedReceipt.paymentMethod}
                            </span>
                          </div>
                        </div>

                        {/* Google Maps Review QR Code Section */}
                        <div className="pt-2 border-t border-dashed border-zinc-200 text-center">
                          <input 
                            type="file"
                            ref={mapsQrInputRef}
                            className="hidden"
                            accept="image/png, image/jpeg, image/jpg"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (event) => {
                                  const base64 = event.target?.result as string;
                                  localStorage.setItem("loyverse_maps_qr_code", base64);
                                  setMapsQrCode(base64);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                          <div className="bg-slate-50 border border-slate-200/65 p-2 rounded-lg flex flex-col items-center justify-center space-y-1 max-w-[200px] mx-auto select-none">
                            <span className="text-[9px] font-black text-slate-800 uppercase tracking-wider">⭐ Google Review QR ⭐</span>
                            {mapsQrCode ? (
                              <div className="group relative">
                                <img 
                                  src={mapsQrCode} 
                                  alt="Google Maps QR Code" 
                                  className="w-16 h-16 object-contain mx-auto rounded border p-1 bg-white" 
                                />
                                <div className="mt-1 flex gap-2 justify-center text-[8px]">
                                  <button
                                    type="button"
                                    onClick={() => mapsQrInputRef.current?.click()}
                                    className="text-teal-600 hover:underline uppercase font-bold cursor-pointer"
                                  >
                                    Change
                                  </button>
                                  <span className="text-zinc-300">|</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      localStorage.removeItem("loyverse_maps_qr_code");
                                      setMapsQrCode(null);
                                    }}
                                    className="text-red-500 hover:underline uppercase font-bold cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div 
                                onClick={() => mapsQrInputRef.current?.click()}
                                className="border border-dashed border-zinc-350 p-2.5 rounded-lg cursor-pointer bg-white hover:bg-zinc-100 hover:border-zinc-400 group transition flex flex-col items-center gap-1 w-16 h-16 justify-center"
                              >
                                <Upload className="w-4 h-4 text-zinc-400 group-hover:text-zinc-650 animate-pulse" />
                                <span className="text-[7.5px] font-black text-zinc-500 uppercase tracking-tight text-center leading-tight">Upload QR</span>
                              </div>
                            )}
                            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-wide">Scan to view on Google Maps</span>
                          </div>
                        </div>

                        {/* Receipt Footer Message */}
                        <div className="text-center space-y-1 pt-3 border-t border-dashed border-zinc-200">
                          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">THANK YOU FOR YOUR PATRONAGE!</p>
                          <p className="text-[8px] text-slate-400">Secure digital audit copy - Loyverse POS systems.</p>
                          <div className="text-[9px] text-zinc-400 select-none py-1 border border-zinc-100 rounded tracking-widest bg-zinc-50 mt-1 uppercase">
                            *{selectedReceipt.id.slice(0, 12).toUpperCase()}*
                          </div>
                        </div>

                      </div>
                    </div>

                    {/* Pay by different method - update capability */}
                    <div className="mt-2 border-t border-slate-100 pt-3">
                      <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-2 flex items-center gap-1">
                        <span>🔄 Override payment method / pay via:</span>
                      </p>
                      <div className="grid grid-cols-4 gap-2">
                        {(['Cash', 'Card', 'LoyaltyQR', 'Points'] as const).map((method) => {
                          const isCurrent = selectedReceipt.paymentMethod === method || 
                            (method === 'LoyaltyQR' && selectedReceipt.paymentMethod as string === 'Mobile');
                          
                          let btnClass = "";
                          let btnLabel = "";

                          if (method === 'Cash') {
                            btnClass = isCurrent 
                              ? "bg-sky-500 text-white border-sky-600 shadow-sm ring-2 ring-sky-300" 
                              : "bg-white hover:bg-sky-50 text-sky-700 border-sky-200";
                            btnLabel = "Cash Register";
                          } else if (method === 'Card') {
                            btnClass = isCurrent 
                              ? "bg-teal-500 text-white border-teal-600 shadow-sm ring-2 ring-teal-300" 
                              : "bg-white hover:bg-teal-50 text-teal-700 border-teal-200";
                            btnLabel = "Card Terminal";
                          } else if (method === 'LoyaltyQR') {
                            btnClass = isCurrent 
                              ? "bg-purple-500 text-white border-purple-600 shadow-sm ring-2 ring-purple-300" 
                              : "bg-white hover:bg-purple-50 text-purple-700 border-purple-200";
                            btnLabel = "Loyalty QR";
                          } else if (method === 'Points') {
                            btnClass = isCurrent 
                              ? "bg-amber-500 text-white border-amber-600 shadow-sm ring-2 ring-amber-300" 
                              : "bg-white hover:bg-amber-50 text-amber-700 border-amber-200";
                            btnLabel = "Redeem Points";
                          }

                          return (
                            <button
                              key={method}
                              type="button"
                              id={`btn_repay_${method}`}
                              onClick={() => handleChangePaymentMethod(selectedReceipt.id, method)}
                              className={`py-1.5 px-2 rounded-xl border flex flex-col items-center gap-1 justify-center transition text-[10px] font-black uppercase cursor-pointer ${btnClass}`}
                            >
                              <span>{btnLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1.5 italic text-center">
                        Changing the payment method updates cashier shift ledgers & sales figures instantly.
                      </p>
                    </div>

                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-12 text-center flex flex-col items-center justify-center h-full min-h-[350px]">
                    <div className="bg-slate-50 text-slate-400 p-4 rounded-full border border-slate-200 mb-3 shrink-0">
                      <Receipt className="w-8 h-8" />
                    </div>
                    <h4 className="text-zinc-800 font-extrabold text-xs uppercase">Audit workspace active</h4>
                    <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                      Choose a receipt from the left transaction list to audit performance details, reprint, or check payment line split.
                    </p>
                  </div>
                )}
              </div>

            </div>

          </div>
        )}

        {/* VIEW TAB 5: AI DEMAND PREDICTION / STOCK FORECASTER */}
        {activeTab === 'ai' && (
          <div id="bo_tab_ai" className="space-y-6">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-zinc-900 p-4 rounded-2xl text-white shadow-lg border border-purple-950 gap-4">
              <div className="flex items-center gap-3">
                <span className="p-3 bg-purple-600 rounded-xl">
                  <Bot className="w-6 h-6 animate-pulse" />
                </span>
                <div>
                  <h2 className="text-base font-black flex items-center gap-2">Gemini AI Sales & Stock Forecaster <Sparkles className="w-4 h-4 text-purple-400" /></h2>
                  <p className="text-[10px] text-purple-300">Model: gemini-3.5-flash | Fully tuned for POS catalog metrics.</p>
                </div>
              </div>

              {/* Bring Your Own API Key Widget */}
              <div className="relative shrink-0 w-full sm:w-auto">
                {customApiKey ? (
                  <div className="flex items-center justify-between sm:justify-start gap-2 bg-purple-950/40 border border-purple-800/60 px-3 py-1.5 rounded-xl text-xs">
                    <div className="flex items-center gap-1.5 text-purple-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <Key className="w-3.5 h-3.5 text-purple-400" />
                      <span className="font-semibold">Custom Key Active</span>
                    </div>
                    <button
                      onClick={() => handleSaveApiKey("")}
                      className="text-[10px] bg-purple-900/60 hover:bg-rose-900/60 border border-purple-700 hover:border-rose-700 px-2 py-0.5 rounded text-purple-200 hover:text-white transition cursor-pointer"
                    >
                      Disable
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setShowApiKeyInput(!showApiKeyInput);
                      setApiKeyFormVal(customApiKey);
                    }}
                    className="w-full sm:w-auto flex items-center justify-center gap-1.5 bg-purple-700/80 hover:bg-purple-600 border border-purple-600 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shadow-xs text-white"
                  >
                    <Key className="w-3.5 h-3.5 text-purple-200" />
                    Bring Your Own Key
                  </button>
                )}

                {showApiKeyInput && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-zinc-950 border border-purple-800 p-4 rounded-xl shadow-2xl z-50 space-y-3">
                    <div className="flex justify-between items-center pb-2 border-b border-purple-900/40">
                      <span className="text-[10px] font-black uppercase text-purple-300 tracking-wider">Configure Gemini Key</span>
                      <button 
                        onClick={() => setShowApiKeyInput(false)}
                        className="text-zinc-500 hover:text-white transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[10px] text-purple-200 leading-relaxed">
                      Enter your own Google Gemini API Key. It will be stored safely in your browser's local storage and used directly to proxy calls.
                    </p>
                    <div className="space-y-1.5">
                      <input
                        type="password"
                        placeholder="AIzaSy..."
                        value={apiKeyFormVal}
                        onChange={(e) => setApiKeyFormVal(e.target.value)}
                        className="w-full bg-zinc-900 border border-purple-900/60 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-purple-600 font-mono"
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setShowApiKeyInput(false)}
                        className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-[10px] font-bold text-zinc-400 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveApiKey(apiKeyFormVal)}
                        className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-[10px] font-bold text-white transition cursor-pointer flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Save Key
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* PRESET INTEGRATED QUESTIONS */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Instant Operations Audits (Preset Prompt Buttons)</label>
              <div className="flex flex-wrap gap-2">
                <button
                  id="preset_ai_replenish"
                  disabled={isAiLoading}
                  onClick={() => handleSendAiPrompt("Generate a stock replenishment report identifying critical empty products, low limits, and draft immediate purchase counts.")}
                  className="bg-white hover:bg-zinc-50 border text-xs px-3 py-2 rounded-xl text-zinc-700 font-semibold cursor-pointer transition shadow-xs disabled:opacity-50"
                >
                  📝 Refill Inventory Forecast
                </button>

                <button
                  id="preset_ai_velocity"
                  disabled={isAiLoading}
                  onClick={() => handleSendAiPrompt("Identify sales trends by scanning velocity rates of products. Tell us which items are slow vs high performing coffee bags or food items.")}
                  className="bg-white hover:bg-zinc-50 border text-xs px-3 py-2 rounded-xl text-zinc-700 font-semibold cursor-pointer transition shadow-xs disabled:opacity-50"
                >
                  ☕ Menu High-Profit Velocity Audit
                </button>

                <button
                  id="preset_ai_retention"
                  disabled={isAiLoading}
                  onClick={() => handleSendAiPrompt("Suggest localized CRM retention policies for Bronze vs VIP tiers to boost points engagement.")}
                  className="bg-white hover:bg-zinc-50 border text-xs px-3 py-2 rounded-xl text-zinc-700 font-semibold cursor-pointer transition shadow-xs disabled:opacity-50"
                >
                  💎 VIP Retention Campaign
                </button>
              </div>
            </div>

            {/* CHAT INTERACTIVE SCREEN */}
            <div className="bg-white border rounded-2xl flex flex-col h-96 shadow-md overflow-hidden">
              <div className="flex-1 p-4 overflow-y-auto space-y-4">
                {aiDialog.map((msg, i) => (
                  <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xl rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm ${
                      msg.sender === 'user' 
                        ? 'bg-purple-700 text-white rounded-tr-none' 
                        : 'bg-zinc-100 text-zinc-800 rounded-tl-none border'
                    }`}>
                      <p className="font-bold mb-1 opacity-70 uppercase tracking-widest text-[9px]">
                        {msg.sender === 'user' ? 'POS Business Manager' : 'Gemini AI Advisor'}
                      </p>
                      <div className="whitespace-pre-line prose prose-sm">{msg.text}</div>
                    </div>
                  </div>
                ))}
                
                {isAiLoading && (
                  <div className="flex justify-start">
                    <div className="bg-purple-50 text-purple-950 rounded-2xl rounded-tl-none border border-purple-200 p-4 text-xs font-semibold animate-pulse flex items-center gap-2">
                      <Bot className="w-5 h-5 animate-spin text-purple-600" />
                      Gemini is compiling store metadata for operational predictions...
                    </div>
                  </div>
                )}
              </div>

              {/* CHAT INPUT FORM FOOTER */}
              <div className="p-3.5 bg-zinc-50 border-t flex items-center gap-2">
                <input 
                  id="ai_advisory_chat_field"
                  type="text"
                  placeholder="Ask advisor: What was our total profit? Which products are out of stock?"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendAiPrompt(); }}
                  disabled={isAiLoading}
                  className="flex-1 px-4 py-3 border rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-600 disabled:opacity-50"
                />

                <button
                  id="btn_send_ai_prompt"
                  onClick={() => handleSendAiPrompt()}
                  disabled={isAiLoading || !aiInput.trim()}
                  className="p-3 bg-purple-700 hover:bg-purple-800 text-white rounded-xl shadow transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        )}

        {/* VIEW TAB 6: EMPLOYEES DIRECTORY */}
        {activeTab === 'employees' && (
          <div id="bo_tab_employees" className="space-y-6">
            
            {/* Header section with Action Button */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-150 shadow-sm">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight font-sans">Store Employees Directory</h2>
                <p className="text-xs text-slate-500">Manage cashier passcodes, assign operational roles, control wages, and configure register checkout clearances.</p>
              </div>

              <button 
                id="btn_employees_tab_add_employee"
                onClick={openNewEmployee}
                className="bg-teal-600 hover:bg-teal-700 text-white py-2.5 px-4.5 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add Employee Manually
              </button>
            </div>

            {/* KPI metric row for Employees */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Headcount</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{employees.length} Staff</p>
                <span className="text-[9px] text-[#22C55E] font-medium block mt-1">✓ Logged on data_store.json</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Staff</p>
                <p className="text-2xl font-black text-emerald-650 mt-1">
                  {employees.filter(e => e.status === "Active").length} On Duty
                </p>
                <span className="text-[9px] text-slate-400 block mt-1">Ready for POS Terminal access</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Passcode Security</p>
                <p className="text-2xl font-black text-zinc-800 mt-1">4-Digit Pin</p>
                <span className="text-[9px] text-teal-650 font-medium block mt-1">🔒 Fully encrypted state</span>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-150 shadow-3xs flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input 
                  id="employees_filter_search"
                  type="text"
                  placeholder="Search employees by name, role, email or phone..."
                  value={empSearchQuery}
                  onChange={(e) => setEmpSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:bg-white rounded-xl pl-10 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-teal-500 transition"
                />
              </div>

              <div className="flex items-center gap-2">
                <select 
                  id="employees_status_select"
                  value={empStatusFilter}
                  onChange={(e) => setEmpStatusFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-1.5 px-2.5 focus:outline-none text-slate-700 font-bold"
                >
                  <option value="all">All States</option>
                  <option value="Active">Active Only</option>
                  <option value="Inactive">Inactive Only</option>
                </select>
              </div>
            </div>

            {/* Employees list table */}
            {(() => {
              const filteredList = employees.filter(emp => {
                const matchesSearch = emp.name.toLowerCase().includes(empSearchQuery.toLowerCase()) || 
                                     emp.role.toLowerCase().includes(empSearchQuery.toLowerCase()) || 
                                     emp.email.toLowerCase().includes(empSearchQuery.toLowerCase()) || 
                                     ((emp.phone || "").includes(empSearchQuery));
                const matchesStatus = empStatusFilter === "all" || emp.status === empStatusFilter;
                return matchesSearch && matchesStatus;
              });

              if (filteredList.length === 0) {
                return (
                  <div className="bg-white border rounded-2xl p-12 text-center shadow-xs">
                    <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="text-slate-800 font-bold text-sm">No employees match criteria</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">Adjust your filter options, or register a new store employee profile above.</p>
                  </div>
                );
              }

              return (
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <th className="py-4 px-5">Staff Identity</th>
                          <th className="py-4 px-5">Role Assigned</th>
                          <th className="py-4 px-5">Access Pin</th>
                          <th className="py-4 px-5">Hourly Wage</th>
                          <th className="py-4 px-5">Created Date</th>
                          <th className="py-4 px-5">Status</th>
                          <th className="py-4 px-5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                        {filteredList.map((emp) => {
                          // colored background for role tag
                          let roleBg = "bg-slate-50 text-slate-600 border border-slate-200";
                          if (emp.role.toLowerCase() === "manager") {
                            roleBg = "bg-purple-50 text-purple-700 border border-purple-150";
                          } else if (emp.role.toLowerCase() === "barista") {
                            roleBg = "bg-teal-50 text-teal-700 border border-teal-150";
                          } else if (emp.role.toLowerCase() === "cashier") {
                            roleBg = "bg-amber-50 text-amber-700 border border-amber-150";
                          } else if (emp.role.toLowerCase() === "admin" || emp.role.toLowerCase() === "sysadmin") {
                            roleBg = "bg-red-50 text-red-700 border border-red-150";
                          }

                          const initials = emp.name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);

                          return (
                            <tr key={emp.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-4 px-5">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-bold flex items-center justify-center text-xs shrink-0 shadow-3xs uppercase">
                                    {initials || "EM"}
                                  </div>
                                  <div>
                                    <h4 className="font-extrabold text-[#1E293B] text-xs sm:text-sm">{emp.name}</h4>
                                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">{emp.email || "No contact email provided"}</p>
                                    {emp.phone && <p className="text-[10px] text-slate-400 font-mono mt-0.5">{emp.phone}</p>}
                                  </div>
                                </div>
                              </td>

                              <td className="py-4 px-5">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${roleBg}`}>
                                  {emp.role}
                                </span>
                              </td>

                              <td className="py-4 px-5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono bg-zinc-50 border border-zinc-150 px-2 py-1 rounded text-xs font-bold text-zinc-700 min-w-[50px] text-center">
                                    {visiblePasscodes[emp.id] ? emp.passcode : "••••"}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => togglePasscodeVisibility(emp.id)}
                                    className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded transition cursor-pointer"
                                    title="Peek passcode"
                                  >
                                    {visiblePasscodes[emp.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              </td>

                              <td className="py-4 px-5 font-bold font-mono text-slate-800">
                                ${emp.hourlyRate.toFixed(2)}/hr
                              </td>

                              <td className="py-4 px-5 text-slate-400 text-[10px]">
                                {new Date(emp.createdAt).toLocaleDateString()}
                              </td>

                              <td className="py-4 px-5">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  emp.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-150" : "bg-zinc-100 text-zinc-400 border border-zinc-200"
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${emp.status === "Active" ? "bg-[#22C55E]" : "bg-neutral-400"}`} />
                                  {emp.status}
                                </span>
                              </td>

                              <td className="py-4 px-5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button 
                                    type="button"
                                    onClick={() => openQrBadge(emp)}
                                    className="p-1.5 bg-teal-50 hover:bg-teal-100 border border-teal-100 hover:border-teal-300 text-teal-650 hover:text-teal-800 rounded-lg transition text-xs font-bold cursor-pointer flex items-center justify-center h-8 w-8"
                                    title="View QR Code Badge"
                                  >
                                    <QrCode className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={() => openEditEmployee(emp)}
                                    className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-350 text-slate-600 hover:text-slate-900 rounded-lg transition text-xs font-bold cursor-pointer flex items-center justify-center h-8 w-8"
                                    title="Modify Staff Profile"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={() => deleteEmpClick(emp.id)}
                                    className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-100 hover:border-red-300 text-red-650 hover:text-red-800 rounded-lg transition text-xs font-bold cursor-pointer flex items-center justify-center h-8 w-8"
                                    title="Dismiss Staff Profile"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

          </div>
        )}

        {/* VIEW TAB 7: SUPPLIER MANAGEMENT */}
        {activeTab === 'suppliers' && (
          <div id="bo_tab_suppliers" className="space-y-6">
            
            {/* Header section with Action Button */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-150 shadow-sm">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight font-sans">Supplier Management Dashboard</h2>
                <p className="text-xs text-slate-500">Manage authenticated merchant suppliers, wholesale distributors, configure active statuses, and verify invoice associations.</p>
              </div>

              <button 
                id="btn_suppliers_tab_add_supplier"
                onClick={() => {
                  setEditingSupplier(null);
                  setSupplierFormState({ name: "", is_active: true });
                  setShowSupplierModal(true);
                }}
                className="bg-teal-600 hover:bg-teal-700 text-white py-2.5 px-4.5 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add New Supplier
              </button>
            </div>

            {/* KPI metric row for Suppliers */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Registers</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{suppliers.length} Registered</p>
                <span className="text-[9px] text-[#22C55E] font-medium block mt-1">✓ Live database synced</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Wholesalers</p>
                <p className="text-2xl font-black text-emerald-650 mt-1">
                  {suppliers.filter(s => s.is_active).length} Active
                </p>
                <span className="text-[9px] text-slate-400 block mt-1">Available for OCR pre-selection</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Audited Records</p>
                <p className="text-2xl font-black text-zinc-800 mt-1">{invoiceLogs.length} Invoices</p>
                <span className="text-[9px] text-teal-650 font-medium block mt-1">📦 Table: invoice_logs</span>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-150 shadow-3xs flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input 
                  id="suppliers_filter_search"
                  type="text"
                  placeholder="Search suppliers by name or ID reference..."
                  value={supplierSearchQuery}
                  onChange={(e) => setSupplierSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:bg-white rounded-xl pl-10 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-teal-500 transition"
                />
              </div>

              <div className="flex items-center gap-2">
                <select 
                  id="suppliers_status_select"
                  value={supplierStatusFilter}
                  onChange={(e) => setSupplierStatusFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-1.5 px-2.5 focus:outline-none text-slate-700 font-bold"
                >
                  <option value="all">All States</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>
            </div>

            {/* Suppliers table list */}
            {(() => {
              const filteredList = suppliers.filter(sup => {
                const matchesSearch = sup.name.toLowerCase().includes(supplierSearchQuery.toLowerCase()) || 
                                     sup.supplier_id.toLowerCase().includes(supplierSearchQuery.toLowerCase());
                const matchesStatus = supplierStatusFilter === "all" || 
                                     (supplierStatusFilter === "active" && sup.is_active) || 
                                     (supplierStatusFilter === "inactive" && !sup.is_active);
                return matchesSearch && matchesStatus;
              });

              if (filteredList.length === 0) {
                return (
                  <div className="bg-white border rounded-2xl p-12 text-center shadow-xs">
                    <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="text-slate-800 font-bold text-sm">No suppliers found</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">Create a new supplier profile to associate physical invoices and manage catalogs.</p>
                  </div>
                );
              }

              return (
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                          <th className="py-4 px-5">Supplier Profile</th>
                          <th className="py-4 px-5">Supplier Unique ID</th>
                          <th className="py-4 px-5">Associated Invoices</th>
                          <th className="py-4 px-5">Operational Status</th>
                          <th className="py-4 px-5 text-right font-sans">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                        {filteredList.map((sup) => {
                          const matchingInvCount = invoiceLogs.filter(l => l.supplier_id === sup.supplier_id).length;
                          return (
                            <tr key={sup.supplier_id} className="hover:bg-slate-50/50 transition">
                              <td className="py-4 px-5">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 border border-teal-100 font-black flex items-center justify-center text-xs shrink-0 uppercase">
                                    {sup.name.slice(0, 2).toUpperCase() || "SUP"}
                                  </div>
                                  <div>
                                    <h4 className="font-extrabold text-[#1E293B] text-sm">{sup.name}</h4>
                                    <p className="text-[10px] text-slate-400 mt-0.5">Wholesale distributor</p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-4 px-5 font-mono text-slate-650 text-[10.5px]">
                                {sup.supplier_id}
                              </td>

                              <td className="py-4 px-5">
                                <span className="bg-amber-50 text-amber-700 border border-amber-150 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                                  {matchingInvCount} Invoice{matchingInvCount === 1 ? '' : 's'} Logged
                                </span>
                              </td>

                              <td className="py-4 px-5">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  sup.is_active ? "bg-emerald-50 text-emerald-700 border border-emerald-150" : "bg-zinc-100 text-zinc-400 border border-zinc-200"
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${sup.is_active ? "bg-[#22C55E]" : "bg-neutral-400"}`} />
                                  {sup.is_active ? "Active" : "Archived"}
                                </span>
                              </td>

                              <td className="py-4 px-5 text-right font-sans">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button 
                                    type="button"
                                    onClick={() => {
                                      setEditingSupplier(sup);
                                      setSupplierFormState({ name: sup.name, is_active: sup.is_active });
                                      setShowSupplierModal(true);
                                    }}
                                    className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-350 text-slate-600 hover:text-slate-900 rounded-lg transition text-xs font-bold cursor-pointer flex items-center justify-center h-8 w-8"
                                    title="Edit Supplier Profile"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={async () => {
                                      if (confirm(`Are you sure you want to delete supplier "${sup.name}"? This operation cannot be undone.`)) {
                                        try {
                                          const dRes = await fetch(`/api/suppliers/${sup.supplier_id}`, { method: "DELETE" });
                                          if (dRes.ok) {
                                            onRefreshData();
                                          }
                                        } catch (err) {
                                          console.error("Failed to delete supplier:", err);
                                        }
                                      }
                                    }}
                                    className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-100 hover:border-red-300 text-red-650 hover:text-red-800 rounded-lg transition text-xs font-bold cursor-pointer flex items-center justify-center h-8 w-8"
                                    title="Delete Supplier Profile"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

          </div>
        )}

      </div>

      {/* MODAL WINDOW 1: ADD / EDIT DIRECTORY PRODUCT */}
      <AnimatePresence>
        {showItemModal && (
          <div id="bo_item_form_modal" className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex justify-between items-center pb-3 border-b border-zinc-100 mb-4">
                <h4 className="text-base font-bold text-zinc-900">{editingItem ? "Amend Product Parameters" : "Catalog New Product"}</h4>
                <button onClick={() => setShowItemModal(false)} className="text-zinc-400 hover:text-zinc-600">✕</button>
              </div>

              <form onSubmit={handleItemSubmit} className="space-y-3">
                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">PRODUCT NAME *</label>
                  <input 
                    id="itm_form_name"
                    type="text"
                    required
                    value={itemFormState.name}
                    onChange={(e) => setItemFormState({ ...itemFormState, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs text-zinc-800 font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">BARCODE / UPC</label>
                  <input 
                    id="itm_form_barcode"
                    type="text"
                    value={itemFormState.barcode}
                    onChange={(e) => setItemFormState({ ...itemFormState, barcode: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs font-mono text-zinc-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">PURCHASED PRICE (COST VALUE) ($)</label>
                    <input 
                      id="itm_form_cost"
                      type="number"
                      step="0.01"
                      required
                      value={itemFormState.cost || ""}
                      onChange={(e) => {
                        const costVal = parseFloat(e.target.value) || 0;
                        setItemFormState({ 
                          ...itemFormState, 
                          cost: costVal,
                          price: parseFloat((costVal * 1.3).toFixed(2)) // Auto calculation as per specifications
                        });
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs font-mono font-bold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">SUPPLIER</label>
                    <input 
                      id="itm_form_supplier"
                      type="text"
                      placeholder="e.g. Acme Bakery Supplies"
                      value={itemFormState.supplier || ""}
                      onChange={(e) => setItemFormState({ ...itemFormState, supplier: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs text-zinc-600 font-bold"
                    />
                  </div>
                </div>

                {/* Backwards-compatible raw numeric holder */}
                <input 
                  type="hidden" 
                  id="itm_form_price" 
                  value={itemFormState.price || 0} 
                />

                 <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">INITIAL STOCK</label>
                    <input 
                      id="itm_form_stock"
                      type="number"
                      step="any"
                      required
                      value={itemFormState.stock !== undefined ? itemFormState.stock : ""}
                      onChange={(e) => setItemFormState({ ...itemFormState, stock: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs font-mono font-bold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">MIN STOCK LIMIT (ALERT)</label>
                    <input 
                      id="itm_form_minstock"
                      type="number"
                      step="any"
                      value={itemFormState.minStock !== undefined ? itemFormState.minStock : ""}
                      onChange={(e) => setItemFormState({ ...itemFormState, minStock: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs font-mono font-bold text-slate-800"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">STOCK UNIT OF MEASURE</label>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      id="itm_form_unit_preset"
                      value={["pcs", "kg", "Liter", "g", "ml"].includes(itemFormState.unit) ? itemFormState.unit : "custom"}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val !== "custom") {
                          setItemFormState({ ...itemFormState, unit: val });
                        } else {
                          setItemFormState({ ...itemFormState, unit: "" });
                        }
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs bg-white text-zinc-700 font-semibold"
                    >
                      <option value="pcs">Items / Number (pcs)</option>
                      <option value="kg">Kilogram (kg)</option>
                      <option value="Liter">Liter (L)</option>
                      <option value="g">Gram (g)</option>
                      <option value="ml">Milliliter (ml)</option>
                      <option value="custom">Custom Unit...</option>
                    </select>

                    {!["pcs", "kg", "Liter", "g", "ml"].includes(itemFormState.unit) ? (
                      <input 
                        id="itm_form_unit_custom"
                        type="text"
                        placeholder="Type unit (e.g., box, ounce)"
                        value={itemFormState.unit}
                        onChange={(e) => setItemFormState({ ...itemFormState, unit: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs text-zinc-900 font-bold"
                      />
                    ) : (
                      <div className="flex items-center text-[10px] text-slate-400 font-mono pl-1">
                        Active Unit: <span className="text-teal-650 bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-md ml-1.5 font-bold uppercase">{itemFormState.unit}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">CATEGORY</label>
                  <select
                    id="itm_form_category"
                    value={itemFormState.categoryId}
                    onChange={(e) => setItemFormState({ ...itemFormState, categoryId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs bg-white text-zinc-700 font-medium"
                  >
                    <option value="">None (Uncategorized)</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <button 
                  id="btn_itm_form_submit"
                  type="submit"
                  className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg uppercase shadow mt-4 transition cursor-pointer"
                >
                  {editingItem ? "Apply Amendments" : "Add to POS Directory"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW 2: QUICK INVENTORY REPLENISH LEVEL */}
      <AnimatePresence>
        {showRefillModal && (
          <div id="bo_refill_modal" className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full"
            >
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-bold text-zinc-900">Adjust / Replenish Stock</h4>
                <button onClick={() => setShowRefillModal(false)} className="text-zinc-300 hover:text-zinc-600">✕</button>
              </div>

              {refillItem && (
                <form onSubmit={triggerReplenishSubmit} className="space-y-4">
                  <div className="bg-zinc-50 p-2.5 rounded text-[11px] text-zinc-500 font-mono">
                    Product: <strong className="text-zinc-900 font-bold">{refillItem.name}</strong><br />
                    Active balance: <strong className="text-teal-650">{refillItem.stock} {refillItem.unit || "pcs"}</strong>
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">ADJUST ACTION</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button 
                        id="refill_mode_add"
                        type="button" 
                        onClick={() => setRefillType('in')}
                        className={`py-1.5 text-xs font-bold rounded border uppercase ${
                          refillType === 'in' ? "bg-teal-50 border-teal-500 text-teal-800" : "bg-white text-zinc-600"
                        }`}
                      >
                        Refill (+)
                      </button>
                      <button 
                        id="refill_mode_deduct"
                        type="button" 
                        onClick={() => setRefillType('out')}
                        className={`py-1.5 text-xs font-bold rounded border uppercase ${
                          refillType === 'out' ? "bg-red-50 border-red-500 text-red-700" : "bg-white text-zinc-600"
                        }`}
                      >
                        Reduce (-)
                      </button>
                      <button 
                        id="refill_mode_override"
                        type="button" 
                        onClick={() => setRefillType('override')}
                        className={`py-1.5 text-xs font-bold rounded border uppercase ${
                          refillType === 'override' ? "bg-sky-50 border-sky-500 text-sky-800" : "bg-white text-zinc-600"
                        }`}
                      >
                        Override (=)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">
                      ADJUST COUNT ({refillItem.unit || "PCS"})
                    </label>
                    <input 
                      id="refill_qty_field"
                      type="number"
                      step="any"
                      required
                      min="0"
                      value={refillQty}
                      onChange={(e) => setRefillQty(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 font-mono font-bold text-slate-800 focus:outline-[#14b8a6] rounded-lg text-sm"
                    />
                  </div>

                  <button 
                    id="btn_refill_save"
                    type="submit"
                    className="w-full py-3 bg-[#1E293B] hover:bg-slate-800 text-white font-bold text-xs rounded-lg uppercase shadow transition cursor-pointer"
                  >
                    Adjust Ledger Stock
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW 2.5: ADD / EDIT SUPPLIER */}
      <AnimatePresence>
        {showSupplierModal && (
          <div id="bo_supplier_form_modal" className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex justify-between items-center pb-3 border-b border-zinc-100 mb-4">
                <h4 className="text-base font-bold text-zinc-900">{editingSupplier ? "Edit Distributor parameters" : "Register wholesale Supplier"}</h4>
                <button onClick={() => setShowSupplierModal(false)} className="text-zinc-400 hover:text-zinc-600">✕</button>
              </div>

              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const method = editingSupplier ? "PUT" : "POST";
                    const url = editingSupplier ? `/api/suppliers/${editingSupplier.supplier_id}` : "/api/suppliers";
                    const res = await fetch(url, {
                      method,
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(supplierFormState)
                    });
                    if (res.ok) {
                      setShowSupplierModal(false);
                      onRefreshData();
                    }
                  } catch (err) {
                    console.error("Failed to commit supplier:", err);
                  }
                }} 
                className="space-y-4"
              >
                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">SUPPLIER / DISTRIBUTOR NAME *</label>
                  <input 
                    id="supplier_form_name"
                    type="text"
                    required
                    placeholder="e.g. Acme Grain & Feed Wholesalers"
                    value={supplierFormState.name}
                    onChange={(e) => setSupplierFormState({ ...supplierFormState, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs text-zinc-800 font-bold"
                  />
                </div>

                <div className="flex items-center gap-2 py-1">
                  <input 
                    type="checkbox" 
                    id="supplier_form_is_active"
                    checked={supplierFormState.is_active}
                    onChange={(e) => setSupplierFormState({ ...supplierFormState, is_active: e.checked || e.target.checked })}
                    className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                  />
                  <label htmlFor="supplier_form_is_active" className="text-xs text-slate-700 font-extrabold cursor-pointer">
                    Operational active partner (Available for OCR matching dropdowns)
                  </label>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-100 font-sans">
                  <button 
                    type="button" 
                    onClick={() => setShowSupplierModal(false)}
                    className="px-4 py-2 border border-slate-200 hover:border-slate-350 text-slate-500 rounded-xl text-xs font-bold cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-md"
                  >
                    {editingSupplier ? "Confirm Amendments" : "Create Supplier"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW 3: CREATE CATEGORY */}
      <AnimatePresence>
        {showCatModal && (
          <div id="bo_category_modal" className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full"
            >
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-bold text-zinc-900">Catalog New Category Category</h4>
                <button onClick={() => setShowCatModal(false)} className="text-zinc-300 hover:text-zinc-600">✕</button>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-4">
                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">CATEGORY DISPLAY TITLE *</label>
                  <input 
                    id="cat_create_name"
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Specialty Pastries"
                    className="w-full px-3 py-2 border rounded-lg text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">COLOR DECORATOR TAG</label>
                  <div className="grid grid-cols-6 gap-2">
                    {["#0ea5e9", "#f59e0b", "#854d0e", "#a855f7", "#ec4899", "#10b981"].map((col, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setNewCatColor(col)}
                        className={`w-10 h-10 rounded-full border-2 transition ${
                          newCatColor === col ? "border-zinc-900 scale-105 shadow-inner" : "border-transparent"
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>

                <button 
                  id="btn_category_save"
                  type="submit"
                  className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg uppercase transition shadow cursor-pointer"
                >
                  Create Category Directory
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW 4: ENROLL / EDIT CUSTOMER CRM */}
      <AnimatePresence>
        {showCrmModal && (
          <div id="bo_crm_modal" className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full"
            >
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-bold text-zinc-900">{editingCustomer ? "Amend CRM Parameters" : "Enroll Loyalty Customer"}</h4>
                <button onClick={() => setShowCrmModal(false)} className="text-zinc-300 hover:text-zinc-600">✕</button>
              </div>

              <form onSubmit={handleCrmSubmit} className="space-y-3.5">
                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">CLIENT NAME *</label>
                  <input 
                    id="crm_form_name"
                    type="text"
                    required
                    value={crmFormState.name}
                    onChange={(e) => setCrmFormState({ ...crmFormState, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs text-zinc-800 font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">EMAIL ADDRESS</label>
                  <input 
                    id="crm_form_email"
                    type="email"
                    value={crmFormState.email}
                    onChange={(e) => setCrmFormState({ ...crmFormState, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">PHONE NUMBER</label>
                  <input 
                    id="crm_form_phone"
                    type="text"
                    value={crmFormState.phone}
                    onChange={(e) => setCrmFormState({ ...crmFormState, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">JOINING / ENROLLMENT DATE</label>
                  <input 
                    id="crm_form_created_at"
                    type="date"
                    value={crmFormState.createdAt}
                    onChange={(e) => setCrmFormState({ ...crmFormState, createdAt: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs font-semibold text-slate-705 bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">TOTAL SPENT ($)</label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-slate-400 text-xs">$</span>
                    </div>
                    <input 
                      id="crm_form_total_spent"
                      type="text"
                      readOnly
                      disabled
                      value={(crmFormState.totalSpent || 0).toFixed(2)}
                      className="w-full pl-7 pr-3 py-2 border rounded-lg text-xs font-mono font-bold text-slate-500 bg-slate-100 border-slate-200 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1">
                    ⚡ Automatically determined by paid bills settled over time. Manually non-editable.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">
                      LOYALTY TIER
                    </label>
                    <div className="w-full px-3 py-2 border rounded-lg text-xs font-bold text-slate-650 bg-slate-100 border-slate-200 cursor-not-allowed flex items-center gap-1.5 uppercase">
                      {(() => {
                        const spent = crmFormState.totalSpent || 0;
                        let tierName = "Bronze";
                        let colorClass = "bg-orange-500";
                        if (spent >= 3000) {
                          tierName = "VIP";
                          colorClass = "bg-purple-600";
                        } else if (spent >= 1000) {
                          tierName = "Gold";
                          colorClass = "bg-amber-500";
                        } else if (spent >= 350) {
                          tierName = "Silver";
                          colorClass = "bg-slate-400";
                        }
                        return (
                          <>
                            <span className={`inline-block w-2.5 h-2.5 rounded-full ${colorClass}`} />
                            {tierName}
                          </>
                        );
                      })()}
                    </div>
                    <p className="text-[8px] text-slate-400 mt-1 leading-normal">
                      Tier based on milestones.
                    </p>
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">
                      CASHBACK BALANCE ($)
                    </label>
                    <input 
                      id="crm_form_points"
                      type="text"
                      readOnly
                      disabled
                      value={`$ ${(crmFormState.points || 0).toFixed(2)}`}
                      className="w-full px-3 py-2 border rounded-lg text-xs font-mono font-bold bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed"
                    />
                    <p className="text-[8px] text-slate-400 mt-1 leading-normal">
                      Fixed 3% cashback on total spend.
                    </p>
                  </div>
                </div>

                 <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">CUSTOMER CATEGORY</label>
                  <div className="grid grid-cols-2 gap-3 mb-1">
                    <select
                      id="crm_form_category_preset"
                      value={["Airbnb managers", "Tour leaders", "Tour driver", "Companies employee", "Companies"].includes(crmFormState.category) ? crmFormState.category : "custom"}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val !== "custom") {
                          setCrmFormState({ ...crmFormState, category: val });
                        } else {
                          setCrmFormState({ ...crmFormState, category: "Airbnb managers" });
                        }
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs bg-white text-zinc-700 font-bold"
                    >
                      <option value="Airbnb managers">Airbnb Managers</option>
                      <option value="Tour leaders">Tour Leaders</option>
                      <option value="Tour driver">Tour Driver</option>
                      <option value="Companies employee">Companies Employee</option>
                      <option value="Companies">Companies</option>
                      <option value="custom">Custom...</option>
                    </select>

                    {!["Airbnb managers", "Tour leaders", "Tour driver", "Companies employee", "Companies"].includes(crmFormState.category) ? (
                      <input 
                        id="crm_form_category_custom"
                        type="text"
                        placeholder="Type category..."
                        value={crmFormState.category}
                        onChange={(e) => setCrmFormState({ ...crmFormState, category: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs text-zinc-950 font-bold"
                      />
                    ) : (
                      <div className="flex items-center text-[10px] text-slate-400 font-mono pl-1">
                        Active Seg: <span className="text-teal-650 bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-md ml-1.5 font-bold uppercase">{crmFormState.category}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">PROFILE NOTES</label>
                  <textarea 
                    id="crm_form_notes"
                    value={crmFormState.notes}
                    onChange={(e) => setCrmFormState({ ...crmFormState, notes: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs h-16 resize-none"
                  />
                </div>

                <button 
                  id="btn_crm_submit"
                  type="submit"
                  className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg uppercase shadow mt-3 transition cursor-pointer"
                >
                  Save Loyalty Ledger Profile
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW 5: CREATE / EDIT EMPLOYEE PROFILE */}
      <AnimatePresence>
        {showEmpModal && (
          <div id="bo_employee_modal" className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-bold text-zinc-900">
                  {editingEmp ? "Amend Staff Parameters" : "Enlist New Store Staff"}
                </h4>
                <button type="button" onClick={() => setShowEmpModal(false)} className="text-zinc-300 hover:text-zinc-650 font-black cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleEmpSubmit} className="space-y-3.5">
                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">EMPLOYEE NAME *</label>
                  <input 
                    id="emp_form_name"
                    type="text"
                    required
                    placeholder="e.g. Rachel Green"
                    value={empFormState.name}
                    onChange={(e) => setEmpFormState({ ...empFormState, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs text-zinc-800 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">ROLE CLEARANCE *</label>
                    <select
                      id="emp_form_role"
                      value={empFormState.role}
                      onChange={(e) => setEmpFormState({ ...empFormState, role: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs bg-white text-zinc-700 font-semibold"
                    >
                      <option value="Barista">Barista</option>
                      <option value="Cashier">Cashier</option>
                      <option value="Manager">Manager</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">4-DIGIT PIN CODE *</label>
                    <input 
                      id="emp_form_passcode"
                      type="text"
                      maxLength={4}
                      pattern="\d{4}"
                      placeholder="e.g. 1954"
                      value={empFormState.passcode}
                      onChange={(e) => setEmpFormState({ ...empFormState, passcode: e.target.value.replace(/\D/g, '') })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">EMAIL ADDRESS</label>
                  <input 
                    id="emp_form_email"
                    type="email"
                    placeholder="e.g. rachel@centralperk.com"
                    value={empFormState.email}
                    onChange={(e) => setEmpFormState({ ...empFormState, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 font-bold block mb-1">PHONE CONTACT</label>
                  <input 
                    id="emp_form_phone"
                    type="text"
                    placeholder="e.g. +1 555-0199"
                    value={empFormState.phone}
                    onChange={(e) => setEmpFormState({ ...empFormState, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">HOURLY WAGE ($) *</label>
                    <input 
                      id="emp_form_hourly"
                      type="number"
                      step="0.01"
                      required
                      min="0"
                      value={empFormState.hourlyRate || ""}
                      onChange={(e) => setEmpFormState({ ...empFormState, hourlyRate: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1">TERMINAL STATUS *</label>
                    <select
                      id="emp_form_status"
                      value={empFormState.status}
                      onChange={(e) => setEmpFormState({ ...empFormState, status: e.target.value as 'Active' | 'Inactive' })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs bg-white text-zinc-700 font-semibold"
                    >
                      <option value="Active">Active Clearance</option>
                      <option value="Inactive">Suspended</option>
                    </select>
                  </div>
                </div>

                <button 
                  id="btn_emp_submit"
                  type="submit"
                  className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg uppercase shadow mt-3 transition cursor-pointer"
                >
                  Save Store Staff Register
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW 6: EMPLOYEE REGISTERED QR BADGE */}
      <AnimatePresence>
        {showQrModal && selectedQrEmp && (
          <div id="bo_employee_qr_modal" className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl relative text-white"
            >
              <button 
                type="button" 
                onClick={() => setShowQrModal(false)} 
                className="absolute top-4 right-4 text-zinc-400 hover:text-white font-black cursor-pointer bg-zinc-800 hover:bg-zinc-700 w-8 h-8 rounded-full flex items-center justify-center transition"
              >
                ✕
              </button>

              <div className="text-center mt-2 mb-6">
                <span className="bg-teal-500/10 text-teal-400 border border-teal-500/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                  Store Badge System
                </span>
                <h3 className="text-sm font-black text-white mt-1.5 uppercase tracking-wider">Employee QR Login Tool</h3>
                <p className="text-zinc-400 text-[10px] mt-0.5">Scan this badge at POS Terminal to instantly Log In or Log Off.</p>
              </div>

              {/* CARD PREVIEW DESIGN CONTAINER */}
              <div className="bg-white rounded-2xl p-5 text-zinc-900 border border-slate-200 shadow-xl max-w-[270px] mx-auto flex flex-col items-center">
                <div className="w-full flex justify-between items-center border-b border-slate-100 pb-2 mb-4">
                  <span className="text-[9px] font-black tracking-widest text-[#64748B] uppercase">OFFICIAL ID</span>
                  <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full uppercase">
                    {selectedQrEmp.role}
                  </span>
                </div>

                <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 text-slate-800 font-extrabold flex items-center justify-center text-xs uppercase mb-2">
                  {selectedQrEmp.name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2)}
                </div>

                <h4 className="font-extrabold text-[#0F172A] text-sm text-center tracking-tight">{selectedQrEmp.name}</h4>
                <p className="text-[9px] text-[#64748B] font-mono tracking-wide">{selectedQrEmp.email || "staff_access_panel"}</p>

                {/* QR CODE CANVAS CONTAINER */}
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 my-4 flex items-center justify-center">
                  <canvas ref={qrCanvasRef} style={{ width: "140px", height: "140px" }} />
                </div>

                <div className="text-center font-mono">
                  <p className="text-[9px] text-[#94A3B8] font-bold uppercase tracking-wider">PIN Code Passcode</p>
                  <p className="text-xs font-black text-[#1E293B] tracking-widest mt-0.5">🔑 {selectedQrEmp.passcode}</p>
                </div>
              </div>

              {/* ACTION TOOLS */}
              <div className="grid grid-cols-1 gap-2.5 mt-5">
                <button 
                  id="btn_download_badge_qr"
                  onClick={handleDownloadBadge}
                  className="w-full py-3 bg-teal-500 hover:bg-teal-600 active:bg-teal-700 text-neutral-900 font-bold text-xs rounded-xl uppercase shadow transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-neutral-900" />
                  Save Badge & QR to Device
                </button>

                <p className="text-center text-[9px] text-zinc-500 font-mono max-w-[240px] mx-auto">
                  Staff can hold up this badge picture to the scanner camera to automatically Authenticate!
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW 7: WHATSAPP LOYALTY CAMPAIGN & QR PORTAL */}
      <AnimatePresence>
        {showWhatsAppModal && selectedCrmCust && (
          <div id="bo_whatsapp_promo_modal" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto"
            >
              <button 
                type="button" 
                onClick={() => setShowWhatsAppModal(false)} 
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 font-black cursor-pointer bg-slate-100 hover:bg-slate-200 w-8 h-8 rounded-full flex items-center justify-center transition"
              >
                ✕
              </button>

              <div className="flex items-center gap-2 mb-4">
                <div className="bg-emerald-100 text-emerald-800 rounded px-2 py-1 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">WhatsApp CRM campaign</h3>
                  <p className="text-xs text-slate-500">Send custom 3% Cashback Loyalty promotions & Digital QR badges instantly.</p>
                </div>
              </div>

              {/* CRM REWARDS PREVIEW AND CUSTOM BADGE RENDER */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-5 border-t border-b border-slate-100 py-4 my-4">
                
                {/* CAMPAIGN TEMPLATE TUNER */}
                <div className="md:col-span-3 space-y-4">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block mb-1 uppercase tracking-wider">Campaign Target Segment:</span>
                    <div className="text-xs text-slate-800 font-extrabold bg-slate-50 p-2 border rounded-lg border-slate-200 inline-flex items-center gap-1.5 uppercase">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
                      {selectedCrmCust.category || "General Loyalty Customer"}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1 uppercase">Quick Campaign Templates</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPromoTemplate("general");
                          setCustomPromoMessage(`Hello ${selectedCrmCust.name}! Hope you are having a wonderful day. As one of our valued customers, we would love to share our latest rewards with you!`);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase transition text-left border ${
                          promoTemplate === "general" 
                            ? "bg-indigo-50 border-indigo-300 text-indigo-700" 
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        👋 General Greeting
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPromoTemplate("airbnb");
                          setCustomPromoMessage(`Dear ${selectedCrmCust.name}, we love your Airbnb guests! Recommend us and track your 3% cashback reward. Present your loyalty QR at check-out! See you soon.`);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase transition text-left border ${
                          promoTemplate === "airbnb" 
                            ? "bg-indigo-50 border-indigo-300 text-indigo-700" 
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        🏡 Airbnb Managers
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPromoTemplate("tour");
                          setCustomPromoMessage(`Hi ${selectedCrmCust.name}! Tour season is in full swing. Stop by with your tour group to scan your leadership loyalty QR and earn your 3% cashback instantly.`);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase transition text-left border ${
                          promoTemplate === "tour" 
                            ? "bg-indigo-50 border-indigo-300 text-indigo-700" 
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        🚩 Tour Leaders
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPromoTemplate("cashback_alert");
                          setCustomPromoMessage(`Value Alert! Hello ${selectedCrmCust.name}, you have accumulated $${selectedCrmCust.points.toFixed(2)} in cashback points (3% cashback from total spent!). Present this message to redeem at checkout!`);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase transition text-left border ${
                          promoTemplate === "cashback_alert" 
                            ? "bg-indigo-50 border-indigo-300 text-indigo-700" 
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        🎁 3% Cashback Balance
                      </button>
                    </div>
                  </div>

                  {/* CUSTOM TEXT AREA */}
                  <div>
                    <label className="text-[10px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">Campaign message content:</label>
                    <textarea
                      value={customPromoMessage}
                      onChange={(e) => setCustomPromoMessage(e.target.value)}
                      rows={4}
                      className="w-full text-xs p-3 font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white text-slate-800"
                      placeholder="Type Campaign promo message..."
                    />
                  </div>

                  {/* PHONE NUMBER & EMAIL TUNER */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">Send To Phone (WhatsApp):</label>
                      <input
                        type="text"
                        value={selectedCrmCust.phone || ""}
                        onChange={(e) => {
                          setSelectedCrmCust({ ...selectedCrmCust, phone: e.target.value });
                        }}
                        className="w-full text-xs font-mono font-bold p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                        placeholder="No phone registered."
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">Send To Email:</label>
                      <input
                        type="email"
                        value={selectedCrmCust.email || ""}
                        onChange={(e) => {
                          setSelectedCrmCust({ ...selectedCrmCust, email: e.target.value });
                        }}
                        className="w-full text-xs font-mono font-bold p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                        placeholder="No email registered."
                      />
                    </div>
                  </div>

                  {/* SPECIAL ITEM PROMO QR CODE BUILDER */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mt-4 space-y-3">
                    <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
                       <span className="text-xs">🎁</span>
                       <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-tight">Active Item-Specific Promo Code</h4>
                    </div>

                    <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
                      Select specific menu items to tie to this member's generated QR code. These items will be automatically marked as paid ($0.00) upon scan.
                    </p>

                    {/* SELECT WHOLE CATEGORIES */}
                    <div>
                      <span className="text-[9px] text-zinc-400 font-bold block mb-1.5 uppercase tracking-wider">
                        Bulk Category Select:
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto p-1 bg-white border border-slate-200 rounded-xl">
                        {categories?.map((cat) => {
                          const catItems = items.filter(item => item.categoryId === cat.id);
                          if (catItems.length === 0) return null;
                          const selectedInCat = catItems.filter(item => promoQrItems.includes(item.id));
                          const isAllSelected = selectedInCat.length === catItems.length;
                          const isSomeSelected = selectedInCat.length > 0 && selectedInCat.length < catItems.length;
                          
                          let btnClass = "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100";
                          if (isAllSelected) {
                            btnClass = "bg-emerald-600 text-white border-emerald-700 font-extrabold";
                          } else if (isSomeSelected) {
                            btnClass = "bg-emerald-50 text-emerald-900 border-emerald-300 font-bold";
                          }
                          
                          return (
                            <button
                              type="button"
                              key={cat.id}
                              onClick={() => {
                                const catItemIds = catItems.map(item => item.id);
                                if (isAllSelected) {
                                  // Remove all item IDs of this category
                                  setPromoQrItems(promoQrItems.filter(id => !catItemIds.includes(id)));
                                } else {
                                  // Add any missing item IDs of this category
                                  const newIdSet = new Set([...promoQrItems, ...catItemIds]);
                                  setPromoQrItems(Array.from(newIdSet));
                                }
                              }}
                              className={`py-1 px-2.5 rounded-full text-[9px] uppercase border transition cursor-pointer flex items-center gap-1 ${btnClass}`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cat.color }} />
                              <span className="truncate max-w-[100px]">{cat.name}</span>
                              <span className="text-[8px] opacity-85 font-mono">
                                ({selectedInCat.length}/{catItems.length})
                              </span>
                            </button>
                          );
                        })}
                        {(!categories || categories.length === 0) && (
                          <span className="text-[9px] text-slate-400 p-1">No categories found.</span>
                        )}
                      </div>
                    </div>

                    {/* SELECT INDIVIDUAL ITEMS */}
                    <div>
                      <span className="text-[9px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">
                        Select Individual Items:
                        {promoQrItems.length > 0 && (
                          <span className="text-emerald-700 ml-1 font-black">({promoQrItems.length} selected)</span>
                        )}
                      </span>

                      {/* SEARCH BAR */}
                      <div className="relative mb-2">
                        <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-[10px]">
                          🔍
                        </span>
                        <input
                          type="text"
                          value={promoQrItemSearch}
                          onChange={(e) => setPromoQrItemSearch(e.target.value)}
                          placeholder="Search items by name..."
                          className="w-full pl-7 pr-7 py-1 bg-white border border-slate-200 rounded-lg text-[10px] focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 placeholder-zinc-400 transition"
                        />
                        {promoQrItemSearch && (
                          <button
                            type="button"
                            onClick={() => setPromoQrItemSearch("")}
                            className="absolute inset-y-0 right-0 pr-2.5 flex items-center font-bold text-[10px] text-zinc-400 hover:text-zinc-600 transition"
                          >
                            ×
                          </button>
                        )}
                      </div>

                      <div className="max-h-[160px] overflow-y-auto border rounded-xl p-2 bg-white border-slate-200 space-y-1">
                        {(() => {
                          const query = (promoQrItemSearch || "").toLowerCase().trim();
                          const filteredItems = items?.filter(item => 
                            item.name.toLowerCase().includes(query)
                          );

                          if (!filteredItems || filteredItems.length === 0) {
                            return (
                              <p className="text-[10px] text-slate-400 text-center py-3 font-semibold">
                                {promoQrItemSearch ? `No matches for "${promoQrItemSearch}"` : "No menu items registered yet."}
                              </p>
                            );
                          }

                          return filteredItems.map(item => {
                            const isSelected = promoQrItems.includes(item.id);
                            return (
                              <button
                                type="button"
                                key={item.id}
                                onClick={() => {
                                  if (isSelected) {
                                    setPromoQrItems(promoQrItems.filter(id => id !== item.id));
                                  } else {
                                    setPromoQrItems([...promoQrItems, item.id]);
                                  }
                                }}
                                className={`w-full text-left py-1.5 px-2.5 rounded-lg text-[10px] flex items-center justify-between border cursor-pointer transition ${
                                  isSelected
                                    ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-extrabold"
                                    : "bg-slate-50/50 border-transparent text-slate-700 font-semibold hover:bg-slate-50"
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-emerald-600 animate-pulse" : "bg-slate-300"}`} />
                                  <span className="truncate max-w-[150px]">{item.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[8px] text-zinc-400 uppercase font-bold">
                                    {categories.find(c => c.id === item.categoryId)?.name || ""}
                                  </span>
                                  <span className="font-mono text-slate-600">${item.price.toFixed(2)}</span>
                                </div>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    {promoQrItems.length > 0 && (
                      <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-lg flex items-center justify-between">
                        <span className="text-[9px] text-emerald-850 font-extrabold uppercase">
                          ⚡ Custom Promotion Active
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPromoQrItems([]);
                          }}
                          className="text-[8px] bg-emerald-200 hover:bg-emerald-300 text-emerald-900 px-1.5 py-0.5 rounded font-black uppercase transition"
                        >
                          Clear Promotion
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* DIGITAL QR BADGE PREVIEW */}
                <div className="md:col-span-2 flex flex-col items-center justify-center bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Card Preview</span>
                  
                  <div className="bg-slate-900 rounded-xl p-3 w-full text-center text-white relative shadow border border-slate-800 flex flex-col items-center select-none">
                    <div className="w-full bg-[#10B981] h-1 absolute top-0 left-0 rounded-t-xl" />
                    <span className="text-[8px] font-black tracking-widest text-[#94A3B8] uppercase block mt-1">LOYALTY MEMBER</span>

                    <h4 className="font-extrabold text-white text-xs mt-1 truncate max-w-full leading-tight">{selectedCrmCust.name}</h4>
                    <span className="text-[7.5px] text-emerald-400 font-bold uppercase tracking-widest block bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 mt-1">3% Cashback</span>

                    {promoQrItems.length > 0 && (
                      <div className="mt-1.5 px-2 py-1 rounded border bg-purple-950/80 border-purple-500/40 text-center w-full animate-fade-in">
                        <span className="text-[7.5px] text-fuchsia-400 font-black uppercase tracking-wider block">
                          ⚡ SPECIAL PROMO ACTIVE
                        </span>
                        <span className="text-[7px] text-slate-300 font-mono tracking-tight block truncate max-w-full">
                          {promoQrAction === 'remove' ? 'Remove ' : 'Paid '}({promoQrItems.length}) items
                        </span>
                      </div>
                    )}

                    {/* QR Code Canvas */}
                    <div className="bg-white p-1.5 rounded-lg border border-slate-200 my-2 shadow">
                      <canvas ref={customerQrCanvasRef} className="w-28 h-28" style={{ width: "112px", height: "112px" }} />
                    </div>

                    <span className="text-[8px] text-slate-400 font-mono tracking-wider">{selectedCrmCust.id}</span>
                    <span className="text-[8px] text-emerald-400 font-extrabold block mt-0.5 bg-emerald-950/40 p-1 w-full rounded border border-emerald-900">
                      Balance: ${selectedCrmCust.points.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      // Create high quality badge PDF context
                      if (!selectedCrmCust || !customerQrCanvasRef.current) return;
                      const canvas = customerQrCanvasRef.current;
                      
                      const badgeCanvas = document.createElement("canvas");
                      badgeCanvas.width = 400;
                      badgeCanvas.height = 550;
                      const ctx = badgeCanvas.getContext("2d");
                      if (!ctx) return;

                      const grad = ctx.createLinearGradient(0, 0, 0, badgeCanvas.height);
                      grad.addColorStop(0, "#0F172A");
                      grad.addColorStop(1, "#1E293B");
                      ctx.fillStyle = grad;
                      ctx.fillRect(0, 0, badgeCanvas.width, badgeCanvas.height);

                      ctx.fillStyle = "#10B981";
                      ctx.fillRect(0, 0, badgeCanvas.width, 15);

                      ctx.fillStyle = "#FFFFFF";
                      ctx.font = "bold 24px sans-serif";
                      ctx.textAlign = "center";
                      ctx.fillText("LOYALTY MEMBER", badgeCanvas.width / 2, 60);

                      ctx.fillStyle = "#94A3B8";
                      ctx.font = "bold 12px monospace";
                      ctx.fillText("COFFEE CRM SYSTEM", badgeCanvas.width / 2, 85);

                      ctx.fillStyle = "#FFFFFF";
                      ctx.beginPath();
                      ctx.roundRect(40, 110, 320, 350, 20);
                      ctx.fill();

                      ctx.fillStyle = "#0F172A";
                      ctx.font = "bold 20px sans-serif";
                      ctx.fillText(selectedCrmCust.name, badgeCanvas.width / 2, 150);

                      ctx.fillStyle = "#64748B";
                      ctx.font = "bold 11px sans-serif";
                      ctx.fillText(`CATEGORY: ${(selectedCrmCust.category || "General").toUpperCase()}`, badgeCanvas.width / 2, 175);

                      ctx.drawImage(canvas, badgeCanvas.width / 2 - 85, 200, 170, 170);

                      ctx.font = "bold 13px monospace";
                      ctx.fillStyle = "#0F172A";
                      ctx.fillText(selectedCrmCust.id, badgeCanvas.width / 2, 395);

                      ctx.font = "bold 10px sans-serif";
                      ctx.fillStyle = "#64748B";
                      ctx.fillText("SCAN AT POS TERMINAL TO REGISTER ORDER", badgeCanvas.width / 2, 425);

                      ctx.fillStyle = "#10B981";
                      ctx.font = "bold 16px sans-serif";
                      ctx.fillText(`3% CASHBACK ACTIVE`, badgeCanvas.width / 2, 490);

                      ctx.fillStyle = "#475569";
                      ctx.font = "bold 11px monospace";
                      ctx.fillText(`Balance: $${selectedCrmCust.points.toFixed(2)}`, badgeCanvas.width / 2, 515);

                      const link = document.createElement("a");
                      link.download = `CRM_Badge_${selectedCrmCust.name.replace(/\s+/g, "_")}.png`;
                      link.href = badgeCanvas.toDataURL("image/png");
                      link.click();
                    }}
                    className="w-full mt-2.5 py-1.5 bg-slate-800 hover:bg-slate-950 active:bg-black text-white rounded-lg text-[9px] font-black uppercase tracking-wider shadow whitespace-nowrap transition cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3 text-emerald-400" /> Save Badge Image
                  </button>
                </div>
              </div>

              {/* ACTION BUTTON CONTROLS */}
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedCrmCust.phone) {
                      alert("Please enter a valid phone number for WhatsApp sharing!");
                      return;
                    }
                    const clean = selectedCrmCust.phone.replace(/[^0-9+]/g, "");
                    const url = `https://wa.me/${clean}?text=${encodeURIComponent(customPromoMessage)}`;
                    window.open(url, "_blank");
                  }}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold text-[11px] uppercase tracking-wider rounded-xl shadow-md transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  Share via WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!selectedCrmCust.email) {
                      alert("Please enter a valid email address for email sharing!");
                      return;
                    }
                    const subject = "Coffee Club Rewards Promotion & QR Code Badge";
                    const body = `${customPromoMessage}\n\nScan the Loyalty QR Code attached or listed in your CRM Profile to earn/redeem details instantly.\n\nThank you for choosing us!`;
                    const url = `mailto:${selectedCrmCust.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                    window.open(url, "_self");
                  }}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-extrabold text-[11px] uppercase tracking-wider rounded-xl shadow-md transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-4 h-4 text-white" />
                  Share via Email
                </button>
              </div>
              <p className="text-center text-[9px] text-slate-400 font-semibold max-w-sm mx-auto leading-relaxed mt-2.5">
                * Attach the downloaded <strong>Loyalty QR Credit Badge image</strong> in your recipient's message to finalize their digital profile link!
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
