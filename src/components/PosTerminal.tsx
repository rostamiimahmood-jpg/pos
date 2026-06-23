import React, { useState, useEffect, useRef } from "react";
import jsQR from "jsqr";
import QRCode from "qrcode";
import { 
  motion, 
  AnimatePresence 
} from "motion/react";
import { 
  Search, 
  UserPlus, 
  Trash2, 
  CreditCard, 
  DollarSign, 
  Smartphone, 
  Award, 
  Barcode, 
  QrCode,
  User, 
  Plus, 
  Minus, 
  Receipt, 
  Calculator, 
  Clock, 
  ChevronRight, 
  CheckCircle2, 
  AlertTriangle,
  Upload,
  Download,
  Mail,
  MessageCircle,
  Send
} from "lucide-react";
import { 
  InventoryItem, 
  Category, 
  Customer, 
  Shift, 
  Sale,
  Employee
} from "../types";

interface PosTerminalProps {
  items: InventoryItem[];
  categories: Category[];
  customers: Customer[];
  employees?: Employee[];
  activeShift: Shift | null;
  onOpenShift: (createdBy: string, startingCash: number) => Promise<any>;
  onCloseShift: (actualEndingCash: number) => Promise<any>;
  onRegisterSale: (saleData: any) => Promise<any>;
  onRefreshData: () => void;
  onAddTransaction: (type: 'In' | 'Out', amount: number, reason: string) => Promise<any>;
  onQuickRegisterCustomer: (custData: any) => Promise<any>;
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  cost: number;
  quantity: number;
}

export default function PosTerminal({
  items,
  categories,
  customers,
  employees = [],
  activeShift,
  onOpenShift,
  onCloseShift,
  onRegisterSale,
  onRefreshData,
  onAddTransaction,
  onQuickRegisterCustomer
}: PosTerminalProps) {
  // POS States
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [barcodeQuery, setBarcodeQuery] = useState<string>("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  
  // Manual discount inputs removed by request
  const discountPercent = 0;
  const discountCode = "";

  // UI Flow toggles
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | 'LoyaltyQR' | 'Points'>('Cash');
  const [cashReceived, setCashReceived] = useState<string>("");
  const [showDrawerModal, setShowDrawerModal] = useState<boolean>(false);
  const [drawerTransType, setDrawerTransType] = useState<'In' | 'Out'>('In');
  const [drawerAmount, setDrawerAmount] = useState<string>("");
  const [drawerReason, setDrawerReason] = useState<string>("");
  
  // Create customer modal
  const [showAddCustomerModal, setShowAddCustomerModal] = useState<boolean>(false);
  const [newCustName, setNewCustName] = useState<string>("");
  const [newCustEmail, setNewCustEmail] = useState<string>("");
  const [newCustPhone, setNewCustPhone] = useState<string>("");
  const [newCustNotes, setNewCustNotes] = useState<string>("");

  // POS-side Loyalty Campaign & QR Code Share Modal states
  const [showPosShareModal, setShowPosShareModal] = useState<boolean>(false);
  const [posShareCust, setPosShareCust] = useState<Customer | null>(null);
  const [posPromoQrItems, setPosPromoQrItems] = useState<string[]>([]);
  const [posPromoQrAction, setPosPromoQrAction] = useState<'remove' | 'mark_as_paid'>('mark_as_paid');
  const [posPromoQrItemSearch, setPosPromoQrItemSearch] = useState<string>("");
  const [posPromoTemplate, setPosPromoTemplate] = useState<string>("general");
  const [posCustomPromoMessage, setPosCustomPromoMessage] = useState<string>("");
  const posCustomerQrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Shift form states
  const [formShiftManager, setFormShiftManager] = useState<string>("Associate David");
  const [formShiftStartingCash, setFormShiftStartingCash] = useState<string>("150.00");
  const [showShiftDetailModal, setShowShiftDetailModal] = useState<boolean>(false);
  const [closeShiftActualCash, setCloseShiftActualCash] = useState<string>("");

  // Checkout complete status / receipt simulation
  const [completedReceipt, setCompletedReceipt] = useState<Sale | null>(null);

  // QR Code employee scanning login / logoff states
  const [showQrScanner, setShowQrScanner] = useState<boolean>(false);
  const [qrScannerMode, setQrScannerMode] = useState<'login' | 'logout' | 'loyalty_promo'>('login');
  const [qrError, setQrError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scanAnimationFrameRef = useRef<number | null>(null);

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

  useEffect(() => {
    if (completedReceipt) {
      setCustomLogo(localStorage.getItem("loyverse_bill_logo"));
      setMapsQrCode(localStorage.getItem("loyverse_maps_qr_code"));
    }
  }, [completedReceipt]);

  // Generate POS shareable QR badge on change
  useEffect(() => {
    if (showPosShareModal && posShareCust && posCustomerQrCanvasRef.current) {
      const payloadString = posPromoQrItems.length > 0
        ? `PROMO_QR:${JSON.stringify({
            customerId: posShareCust.id,
            action: posPromoQrAction,
            itemIds: posPromoQrItems
          })}`
        : posShareCust.id;

      QRCode.toCanvas(
        posCustomerQrCanvasRef.current,
        payloadString,
        {
          width: 140,
          margin: 1,
          color: {
            dark: "#0F172A",
            light: "#FFFFFF",
          },
        },
        (err) => {
          if (err) console.error("QR Code Generation Error in POS Portal:", err);
        }
      );
    }
  }, [showPosShareModal, posShareCust, posPromoQrItems, posPromoQrAction]);

  // QR CODE SCANNER CONTROLLER HOOKS & BEEPS
  const startQrScanner = (mode: 'login' | 'logout' | 'loyalty_promo') => {
    setQrScannerMode(mode);
    setQrError(null);
    setShowQrScanner(true);
  };

  const playBeepThreshold = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = "sine";
      oscillator.frequency.value = 880; 
      gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
      console.warn("Native browser beep failed:", e);
    }
  };

  const handleScannedCode = async (code: string) => {
    playBeepThreshold();
    setShowQrScanner(false);

    const matchValue = code.trim();

    // 1. Check for custom Promo QR Code formatting
    if (matchValue.startsWith("PROMO_QR:")) {
      try {
        const jsonStr = matchValue.substring("PROMO_QR:".length);
        const { customerId, action, itemIds } = JSON.parse(jsonStr);

        // Find and assign customer
        const cust = customers.find(c => c.id === customerId);
        if (cust) {
          setSelectedCustomer(cust);
        }

        if (Array.isArray(itemIds) && itemIds.length > 0) {
          let updatedCart = [...cart];
          let itemsModifiedCount = 0;

          if (action === "remove") {
            const beforeLen = updatedCart.length;
            updatedCart = updatedCart.filter(item => !itemIds.includes(item.id));
            itemsModifiedCount = beforeLen - updatedCart.length;
          } else if (action === "mark_as_paid") {
            updatedCart = updatedCart.map(item => {
              if (itemIds.includes(item.id)) {
                itemsModifiedCount += item.quantity;
                return { ...item, price: 0 }; // Discount to $0.00
              }
              return item;
            });
          }

          setCart(updatedCart);
          alert(`🎁 Loyalty Promo applied successfully!\nCustomer: ${cust ? cust.name : customerId}\nAction: ${action === 'remove' ? 'Removed selected items' : 'Marked selected items as paid ($0.00)'}\nItems affected: ${itemsModifiedCount}`);
        } else {
          alert(`Loyalty Customer assigned! Verified Member: ${cust ? cust.name : customerId}`);
        }
        return;
      } catch (err: any) {
        alert("Incorrect item promo QR format: " + err.message);
        return;
      }
    }

    // 2. Check if the scanned value belongs to a standard loyalty customer ID
    const matchedCustomer = customers.find(c => c.id === matchValue);
    if (matchedCustomer) {
      setSelectedCustomer(matchedCustomer);
      alert(`✅ Customer Loyalty Code scanned: "${matchedCustomer.name}" assigned successfully.`);
      return;
    }

    const matchedEmployee = employees.find(
      emp => emp.passcode === matchValue || emp.id === matchValue
    );

    if (!matchedEmployee) {
      alert(`Unidentified Code: Scanned PIN code "${matchValue}" does not correspond to any registered staff members.`);
      return;
    }

    if (matchedEmployee.status !== "Active") {
      alert(`Clearance Suspended: Employee "${matchedEmployee.name}" is currently set as Inactive.`);
      return;
    }

    if (qrScannerMode === 'login') {
      setFormShiftManager(matchedEmployee.name);
      alert(`Access Approved: Authenticating ${matchedEmployee.name}. Initializing shift session drawer...`);
      await onOpenShift(matchedEmployee.name, parseFloat(formShiftStartingCash) || 150.00);
    } else {
      // Logout mode
      if (activeShift && activeShift.openedBy === matchedEmployee.name) {
        alert(`Checkout Verified: Opening reconciliation card to conclude ${matchedEmployee.name}'s active shift.`);
        setShowShiftDetailModal(true);
      } else if (activeShift) {
        const confirmIntervene = confirm(`Active Shift is set to "${activeShift.openedBy}". Do you want to close this shift first to register lockoff for "${matchedEmployee.name}"?`);
        if (confirmIntervene) {
          setShowShiftDetailModal(true);
        }
      }
    }
  };

  useEffect(() => {
    let activeStream: MediaStream | null = null;

    const stopCamera = () => {
      if (scanAnimationFrameRef.current) {
        cancelAnimationFrame(scanAnimationFrameRef.current);
        scanAnimationFrameRef.current = null;
      }
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
        activeStream = null;
      }
    };

    if (showQrScanner) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
        .then(stream => {
          activeStream = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.setAttribute("playsinline", "true");
            videoRef.current.play()
              .then(() => {
                scanAnimationFrameRef.current = requestAnimationFrame(scanTick);
              })
              .catch(err => {
                console.error("Video stream playback failure:", err);
                setQrError("Webcam preview access is currently blocked or busy.");
              });
          }
        })
        .catch(err => {
          console.error("Webcam device capture failed:", err);
          setQrError("Webcam permissions missing, or no capture device found on your current screen.");
        });
    }

    return () => {
      stopCamera();
    };

    function scanTick() {
      if (!videoRef.current || !scanCanvasRef.current || !showQrScanner) return;
      const video = videoRef.current;
      const canvas = scanCanvasRef.current;
      const ctx = canvas.getContext("2d");

      if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
        canvas.height = video.videoHeight;
        canvas.width = video.videoWidth;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        try {
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const scannedResult = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert"
          });

          if (scannedResult && scannedResult.data) {
            handleScannedCode(scannedResult.data);
            return;
          }
        } catch (e) {
          // Silent catch for initial render cycle sizes
        }
      }
      scanAnimationFrameRef.current = requestAnimationFrame(scanTick);
    }
  }, [showQrScanner]);

  // Auto-focus barcode simulation
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const barcodeNormalized = barcodeQuery.trim();
    if (!barcodeNormalized) return;

    const matchedItem = items.find(i => i.barcode === barcodeNormalized || i.sku.toLowerCase() === barcodeNormalized.toLowerCase());
    if (matchedItem) {
      handleAddToCart(matchedItem);
      // Brief success animation indicator
      setBarcodeQuery("");
    } else {
      alert(`No product matched SKU/Barcode: ${barcodeNormalized}`);
    }
  };

  const handleAddToCart = (item: InventoryItem) => {
    if (item.stock <= 0) {
      alert(`Warning: ${item.name} is currently out of stock, but registering order per customer pre-request.`);
    }

    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, cost: item.cost, quantity: 1 }];
    });
  };

  const handleRemoveFromCart = (itemId: string) => {
    setCart(prev => prev.filter(i => i.id !== itemId));
  };

  const updateCartQty = (itemId: string, increment: boolean) => {
    setCart(prev => prev.map(item => {
      if (item.id === itemId) {
        const nextQty = increment ? item.quantity + 1 : item.quantity - 1;
        return { ...item, quantity: Math.max(1, nextQty) };
      }
      return item;
    }));
  };

  // Pricing calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartDiscountAmount = parseFloat(((cartSubtotal * discountPercent) / 100).toFixed(2));
  const cartTax = parseFloat(((cartSubtotal - cartDiscountAmount) * 0.08).toFixed(2));
  const cartTotal = parseFloat((cartSubtotal - cartDiscountAmount + cartTax).toFixed(2));

  // Customer Loyalty Calculations
  const pointsWorth = selectedCustomer ? selectedCustomer.points : 0; // 1 point = $1 cashback balance
  const maxSpendableMultiplier = cartTotal; // they can pay up to cartTotal using point credits

  const handleAssignCustomer = (c: Customer) => {
    setSelectedCustomer(c);
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setCashReceived(cartTotal.toString());
    setShowCheckoutModal(true);
  };

  const submitTransaction = async () => {
    try {
      let pointsSpent = 0;
      if (paymentMethod === 'Points') {
        // deduct exact cashback dollar amount matching the total spent (1 point = $1)
        pointsSpent = Math.min(selectedCustomer?.points || 0, cartTotal);
      }

      const saleData = {
        items: cart,
        paymentMethod,
        customerId: selectedCustomer?.id,
        discount: cartDiscountAmount,
        discountCode: discountCode || (discountPercent > 0 ? "MANUAL" : undefined),
        tax: cartTax,
        subtotal: cartSubtotal,
        total: cartTotal,
        pointsSpent
      };

      const result = await onRegisterSale(saleData);
      setCompletedReceipt(result);
      
      // Clean up workflow
      setCart([]);
      setSelectedCustomer(null);
      setShowCheckoutModal(false);
      onRefreshData();
    } catch (err: any) {
      alert("Failed to submit transaction: " + err.message);
    }
  };

  const submitQuickCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName) return;
    const added = await onQuickRegisterCustomer({
      name: newCustName,
      email: newCustEmail,
      phone: newCustPhone,
      notes: newCustNotes
    });
    setSelectedCustomer(added);
    setNewCustName("");
    setNewCustEmail("");
    setNewCustPhone("");
    setNewCustNotes("");
    setShowAddCustomerModal(false);
    onRefreshData();
  };

  const submitDrawerTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(drawerAmount);
    if (!val || val <= 0) return;
    await onAddTransaction(drawerTransType, val, drawerReason || "General Drift");
    setDrawerAmount("");
    setDrawerReason("");
    setShowDrawerModal(false);
    onRefreshData();
  };

  const submitOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    await onOpenShift(formShiftManager, parseFloat(formShiftStartingCash) || 150.00);
    onRefreshData();
  };

  const submitCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCloseShift(parseFloat(closeShiftActualCash) || 0);
    setCloseShiftActualCash("");
    setShowShiftDetailModal(false);
    onRefreshData();
  };

  // Filter items matching query
  const filteredItems = items.filter(item => {
    const matchesCategory = selectedCategory === "all" || item.categoryId === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.sku.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.barcode.includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  return (
    <div id="loyverse_pos_terminal" className="flex flex-col lg:flex-row h-[calc(100vh-80px)] overflow-hidden bg-zinc-50 font-sans">
      
      {/* SHIFT LOCKOUT COVER */}
      {!activeShift && (
        <div id="shift_lockout" className="absolute inset-0 z-50 flex items-center justify-center bg-zinc-900/80 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-xl border border-zinc-200 p-8 max-w-md w-full"
          >
             <div className="flex justify-center mb-4">
              <div className="bg-teal-50 text-teal-700 p-4 rounded-full border border-teal-200 shadow-xs">
                <Clock className="w-10 h-10" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-center text-zinc-900 mb-1">Open Cash Drawer Shift</h2>
            <p className="text-zinc-500 text-sm text-center mb-6">
              Establish starting safe money before launching the premium Loyverse front office terminal.
            </p>

            {/* QR LOGIN PORTAL QUICK ACTION */}
            <div className="bg-teal-50/50 rounded-2xl p-4 border border-teal-100 mb-6 flex flex-col items-center text-center">
              <div className="bg-teal-600 text-white p-2 rounded-xl mb-2">
                <QrCode className="w-5 h-5" />
              </div>
              <p className="text-xs font-black text-[#0F172A] uppercase tracking-wider">Fast Employee Badge Login</p>
              <p className="text-[10px] text-slate-500 max-w-[280px] mt-0.5 font-medium">Hold up your staff badge QR code to bypass manual entry and log on instantly.</p>
              <button
                id="btn_scan_login_qr"
                type="button"
                onClick={() => startQrScanner('login')}
                className="mt-3 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold tracking-wide transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                Scan Login QR badge
              </button>
            </div>

            <form onSubmit={submitOpenShift} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-500 block mb-1 font-semibold">CASHIER NAME</label>
                <input 
                  id="open_shift_cashier"
                  type="text" 
                  value={formShiftManager}
                  onChange={(e) => setFormShiftManager(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-zinc-500 block mb-1 font-semibold">DRAWER STARTING CASH ($)</label>
                <input 
                  id="open_shift_starting_cash"
                  type="number" 
                  step="0.01"
                  value={formShiftStartingCash}
                  onChange={(e) => setFormShiftStartingCash(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold"
                  required
                />
              </div>

              <button 
                id="btn_open_drawer"
                type="submit"
                className="w-full py-4 px-6 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg shadow-md transition duration-200 mt-2 cursor-pointer"
              >
                Access POS Terminal
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* LEFT COLUMN: PRODUCT GRID CATALOG */}
      <div id="pos_catalog_panel" className="flex-1 flex flex-col p-4 overflow-y-auto">
        
        {/* UPPER CONTROLS (SEARCH & BARCODE SIMULATOR) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-4">
          
          {/* SEARCH CONTROLS */}
          <div className="md:col-span-7 relative">
            <span className="absolute left-3.5 top-3.5 text-zinc-400">
              <Search className="w-5 h-5" />
            </span>
            <input 
              id="pos_search_items"
              type="text"
              placeholder="Search product SKU, barcode, title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white font-medium border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm shadow-sm"
            />
          </div>

          {/* QUICK BARCODE SIMULATION */}
          <div className="md:col-span-5">
            <form onSubmit={handleBarcodeSubmit} className="relative flex">
              <span className="absolute left-3.5 top-3.5 text-teal-600">
                <Barcode className="w-5 h-5" />
              </span>
              <input 
                id="pos_barcode_sim"
                type="text"
                placeholder="Simulate SKU (e.g., BAK-SCO-04)"
                value={barcodeQuery}
                onChange={(e) => setBarcodeQuery(e.target.value)}
                className="w-full pl-11 pr-20 py-3 bg-teal-50/30 font-mono border border-teal-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs text-teal-950 shadow-sm"
              />
              <button 
                id="btn_scan"
                type="submit"
                className="absolute right-2 top-2 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[10px] font-bold tracking-wider uppercase transition cursor-pointer"
              >
                Scan
              </button>
            </form>
          </div>
        </div>

        {/* CATEGORY SWITCHERS */}
        <div id="pos_categories_slider" className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
          <button 
            id="cat_tab_all"
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap uppercase tracking-wider transition ${
              selectedCategory === "all" 
                ? "bg-zinc-900 text-white shadow-sm" 
                : "bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200"
            }`}
          >
            All Items
          </button>
          
          {categories.map(cat => (
            <button
               id={`cat_tab_${cat.id}`}
               key={cat.id}
               onClick={() => setSelectedCategory(cat.id)}
               className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap uppercase tracking-wider transition flex items-center gap-1.5 border border-zinc-200 ${
                 selectedCategory === cat.id 
                   ? "bg-teal-600 text-white shadow-sm border-teal-600" 
                   : "bg-white text-zinc-600 hover:bg-zinc-100"
               }`}
            >
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: cat.color }} />
              {cat.name}
            </button>
          ))}
        </div>

        {/* PRODUCTS DIRECTORY GRID */}
        <div id="pos_products_grid" className="flex-1 overflow-y-auto pr-1">
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 bg-white rounded-2xl border border-dashed border-zinc-300 p-8">
              <Search className="w-12 h-12 text-zinc-300 mb-2" />
              <p className="text-zinc-500 text-sm font-medium">No inventory products match criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredItems.map(item => {
                const isLow = item.stock <= item.minStock;
                const isOut = item.stock <= 0;
                
                return (
                  <motion.div
                    id={`product_card_${item.id}`}
                    key={item.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleAddToCart(item)}
                    className="bg-white hover:border-teal-500 cursor-pointer border border-zinc-200 rounded-xl p-3 shadow-xs flex flex-col justify-between h-36 transition relative overflow-hidden"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-[10px] font-mono text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded uppercase">
                          {item.sku}
                        </span>
                        
                        {/* LOW STOCK ALERT GLYPH */}
                        {isOut ? (
                          <span className="bg-red-100 text-red-600 text-[9px] font-bold px-1 rounded">OUT</span>
                        ) : isLow ? (
                          <span className="bg-amber-100 text-amber-700 text-[9px] font-bold px-1 rounded flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" /> LOW
                          </span>
                        ) : null}
                      </div>

                      <h4 className="text-sm font-semibold text-zinc-800 tracking-tight leading-snug mt-1.5 line-clamp-2">
                        {item.name}
                      </h4>
                    </div>

                    <div className="flex items-end justify-between mt-2">
                      <span className="text-zinc-400 text-[11px] font-medium">
                        Qty: <strong className={isLow ? "text-amber-600 font-bold" : "text-zinc-700"}>{item.stock} <span className="text-[10px] font-bold text-zinc-500 uppercase">{item.unit || "pcs"}</span></strong>
                      </span>
                      <span className="text-teal-600 text-base font-extrabold tracking-tight">
                        ${item.price.toFixed(2)}
                      </span>
                    </div>

                    {/* TOP ACCENT STRIP BASED ON CATEGORY */}
                    <div 
                      className="absolute top-0 inset-x-0 h-1" 
                      style={{ 
                        backgroundColor: categories.find(c => c.id === item.categoryId)?.color || "#CBD5E1" 
                      }} 
                    />
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* SHIFT LOG CONTROL BUTTONS IN LOWER FOOTER */}
        {activeShift && (
          <div className="bg-zinc-800 text-zinc-100 rounded-xl p-4 mt-4 flex flex-wrap md:flex-nowrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="bg-teal-500 text-teal-950 p-2 rounded-full ring-4 ring-teal-500/10">
                <Clock className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs text-zinc-300">ACTIVE POS DRAWER</p>
                <p className="text-sm font-bold text-white flex items-center gap-2">
                  {activeShift.openedBy} 
                  <span className="inline-block w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                id="btn_scan_log_off"
                onClick={() => startQrScanner('logout')}
                className="px-3 py-2 bg-zinc-900 hover:bg-zinc-950 text-teal-400 hover:text-teal-300 border border-zinc-700 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                title="Scan QR Code to Log Off"
              >
                <QrCode className="w-3.5 h-3.5" />
                Scan QR Logoff
              </button>

              <button
                id="btn_cash_io"
                onClick={() => {
                  setDrawerTransType('In');
                  setShowDrawerModal(true);
                }}
                className="px-3 py-2 bg-zinc-700 border border-zinc-600 hover:bg-zinc-600 rounded-lg text-xs font-semibold text-white transition cursor-pointer"
              >
                Cash In/Out
              </button>

              <button
                id="btn_close_shift_trigger"
                onClick={() => {
                  // Simulate expected calc
                  setShowShiftDetailModal(true);
                }}
                className="px-3 py-2 bg-teal-600 hover:bg-teal-700 rounded-lg text-xs font-semibold text-white transition cursor-pointer"
              >
                Reconcile & Close Shift
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: SHOPPING CART WORKSPACE */}
      <div id="pos_cart_panel" className="w-full lg:w-96 bg-white border-t lg:border-t-0 lg:border-l border-zinc-200 flex flex-col shadow-lg relative z-20">
            {/* ASSIGNED CUSTOMER CRM HEADER */}
        <div className="p-3 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between gap-2 animate-fade-in">
          {selectedCustomer ? (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <div className="bg-teal-50 text-teal-700 p-2 rounded-full border border-teal-150 shadow-xs">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-zinc-900">{selectedCustomer.name}</h5>
                  <p className="text-[10px] text-zinc-500 flex items-center gap-1">
                    <Award className="w-3 h-3 text-amber-500" />
                    Tier: {selectedCustomer.tier} | <span className="text-teal-700 font-extrabold hover:underline">Cashback Balance: ${selectedCustomer.points.toFixed(2)}</span>
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5 items-center">
                <button
                  id="btn_pos_crm_campaign_share_modal"
                  type="button"
                  onClick={() => {
                    setPosPromoQrItems([]);
                    setPosPromoQrAction("mark_as_paid");
                    setPosPromoQrItemSearch("");
                    setPosPromoTemplate("general");
                    setPosCustomPromoMessage(`Hello ${selectedCustomer.name}! Hope you are having a wonderful day. As one of our valued customers, we would love to share our latest rewards with you!`);
                    setPosShareCust(selectedCustomer);
                    setShowPosShareModal(true);
                  }}
                  className="text-[10px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold px-2 py-1 rounded border border-emerald-250 transition flex items-center gap-1 cursor-pointer"
                  title="Share Campaign Promo and QR code directly via WhatsApp or Email"
                >
                  <Send className="w-3 h-3" />
                  Share Promo
                </button>
                <button 
                  id="btn_remove_customer"
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="text-[10px] text-red-600 hover:bg-red-50 font-bold bg-white px-2 py-1 rounded border border-red-200 transition cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <div className="text-xs font-bold text-zinc-600 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-zinc-400" />
                Customer Loyalty Tracking
              </div>

              <div className="flex items-center gap-1.5">
                {/* READ MEMBER QR CODE BY USING CAMERA BEFORE FINAL PAYMENT */}
                <button
                  id="btn_pos_scan_loyalty_before_checkout"
                  type="button"
                  onClick={() => startQrScanner('loyalty_promo')}
                  className="bg-purple-600 hover:bg-purple-700 text-white p-1 rounded transition cursor-pointer flex items-center justify-center shrink-0 w-7 h-7 shadow-xs font-bold"
                  title="Read customer QR loyalty badge using camera"
                >
                  <QrCode className="w-4 h-4" />
                </button>

                {/* SELECT CRM POPUP DROPDOWN */}
                <select 
                  id="crm_select_picker"
                  onChange={(e) => {
                    const found = customers.find(c => c.id === e.target.value);
                    if (found) setSelectedCustomer(found);
                    // reset
                    e.target.value = "";
                  }}
                  className="bg-white border text-[11px] py-1 px-1.5 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 font-medium"
                >
                  <option value="">Select Customer...</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.points} pts)</option>
                  ))}
                </select>

                <button 
                  id="btn_add_cust_modal"
                  type="button"
                  onClick={() => setShowAddCustomerModal(true)}
                  className="bg-teal-600 hover:bg-teal-700 text-white p-1 rounded transition cursor-pointer shrink-0 w-7 h-7 flex items-center justify-center"
                  title="Create Customer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* CART ITEMS LIST */}
        <div id="cart_items_container" className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center text-zinc-400">
              <Receipt className="w-12 h-12 stroke-1 text-zinc-300 mb-2" />
              <p className="text-xs font-semibold">Shopping Cart is empty</p>
              <p className="text-[11px] text-zinc-400">Scan SKU barcodes or tap on catalog items to populate</p>
            </div>
          ) : (
            cart.map(item => (
              <div 
                id={`cart_item_${item.id}`}
                key={item.id}
                className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-2.5"
              >
                <div className="flex-1 min-w-0">
                  <h5 className="text-xs font-bold text-zinc-800 truncate">{item.name}</h5>
                  <p className="text-[11px] font-mono text-teal-600 font-semibold">${item.price.toFixed(2)} each</p>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    id={`cart_qty_dec_${item.id}`}
                    onClick={() => updateCartQty(item.id, false)}
                    className="p-1 text-zinc-500 hover:bg-zinc-100 border rounded"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-mono font-bold w-5 text-center text-zinc-800">{item.quantity}</span>
                  <button 
                    id={`cart_qty_inc_${item.id}`}
                    onClick={() => updateCartQty(item.id, true)}
                    className="p-1 text-zinc-500 hover:bg-zinc-100 border rounded"
                  >
                    <Plus className="w-3 h-3" />
                  </button>

                  <button 
                    id={`cart_delete_${item.id}`}
                    onClick={() => handleRemoveFromCart(item.id)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded ml-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* PRICING AND SUB-TOTALS */}
        <div id="cart_aggregates_panel" className="p-4 bg-zinc-50 border-t border-zinc-200">
          
          <div className="space-y-1 text-xs text-zinc-600">
            <div className="flex justify-between font-medium">
              <span>Items Subtotal:</span>
              <span className="font-mono text-zinc-800">${cartSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span>Sales Tax (8.0%):</span>
              <span className="font-mono text-zinc-800">${cartTax.toFixed(2)}</span>
            </div>
          </div>

          <div className="border-t border-zinc-200 my-3" />

          <div className="flex items-baseline justify-between mb-4">
            <span className="text-sm font-extrabold text-zinc-900 uppercase">Total Due:</span>
            <span className="text-2xl font-extrabold tracking-tight text-teal-600 font-mono">
              ${cartTotal.toFixed(2)}
            </span>
          </div>

          {/* CHECKOUT ACTION BUTTONS */}
          <button 
            id="btn_pos_payment_trigger"
            onClick={handleCheckout}
            disabled={cart.length === 0}
            className={`w-full py-3.5 px-4 rounded-xl font-bold uppercase text-sm tracking-wider shadow-md transition flex items-center justify-center gap-2 ${
              cart.length === 0 
                ? "bg-zinc-300 text-zinc-500 cursor-not-allowed" 
                : "bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
            }`}
          >
            <Calculator className="w-5 h-5" />
            Proceed to Checkout
          </button>
        </div>

      </div>

      {/* CHECKOUT FLOW DRAWER MODAL (OVERLAY) */}
      <AnimatePresence>
        {showCheckoutModal && (
          <div id="checkout_modal" className="fixed inset-0 bg-zinc-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden"
            >
              <div className="bg-zinc-900 p-5 text-white flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold">POS Payment Processing</h3>
                  <p className="text-xs text-zinc-400 font-mono">Total Charge: ${cartTotal.toFixed(2)}</p>
                </div>
                <button 
                  id="checkout_close_x"
                  onClick={() => setShowCheckoutModal(false)}
                  className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6">
                
                {/* PAYMENT METHOD CHOICES */}
                <div>
                  <label className="text-xs font-bold text-zinc-500 block mb-2 uppercase tracking-wider">Method of Payment</label>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      id="pay_cash"
                      onClick={() => setPaymentMethod('Cash')}
                      className={`py-3.5 px-2 rounded-xl flex flex-col items-center gap-1 border transition ${
                        paymentMethod === 'Cash' 
                          ? "bg-teal-50 border-teal-500 text-teal-850" 
                          : "bg-white hover:bg-zinc-50 text-zinc-600"
                      }`}
                    >
                      <DollarSign className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase">Cash</span>
                    </button>

                    <button
                      id="pay_card"
                      onClick={() => setPaymentMethod('Card')}
                      className={`py-3.5 px-2 rounded-xl flex flex-col items-center gap-1 border transition ${
                        paymentMethod === 'Card' 
                          ? "bg-teal-50 border-teal-500 text-teal-850" 
                          : "bg-white hover:bg-zinc-50 text-zinc-600"
                      }`}
                    >
                      <CreditCard className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase">Card</span>
                    </button>

                    <button
                      id="pay_loyalty_qr"
                      onClick={() => setPaymentMethod('LoyaltyQR')}
                      className={`py-3.5 px-2 rounded-xl flex flex-col items-center gap-1 border transition ${
                        paymentMethod === 'LoyaltyQR' 
                          ? "bg-teal-50 border-teal-500 text-teal-850" 
                          : "bg-white hover:bg-zinc-50 text-zinc-600"
                      }`}
                    >
                      <QrCode className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase">Loyalty QR</span>
                    </button>

                    <button
                      id="pay_loyalty"
                      disabled={!selectedCustomer || selectedCustomer.points < cartTotal}
                      onClick={() => setPaymentMethod('Points')}
                      className={`py-3.5 px-2 rounded-xl flex flex-col items-center gap-1 border transition ${
                        paymentMethod === 'Points' 
                          ? "bg-teal-50 border-teal-500 text-teal-850" 
                          : !selectedCustomer || selectedCustomer.points < cartTotal
                            ? "bg-zinc-100 border-zinc-200 text-zinc-400 cursor-not-allowed opacity-50"
                            : "bg-white hover:bg-zinc-50 text-zinc-600"
                      }`}
                    >
                      <Award className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase">Cashback</span>
                    </button>
                  </div>

                  {!selectedCustomer && paymentMethod === 'Points' && (
                    <p className="text-[10px] text-zinc-400 mt-2">
                       * Point checkout requires assigning an active CRM loyalty customer.
                    </p>
                  )}
                </div>

                {/* DYNAMIC CHECKOUT FORM LOGIC */}
                {paymentMethod === 'Cash' && (
                  <div className="bg-zinc-50 p-4 rounded-xl border space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-zinc-600 font-bold">CASH TENDERED:</span>
                      <input 
                        id="tendered_cash_input"
                        type="number" 
                        step="0.01"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        className="w-32 text-right bg-white border font-mono font-extrabold text-sm px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      />
                    </div>

                    {/* QUICK CASH ASSISTANCE */}
                    <div className="flex gap-1.5 flex-wrap">
                      {[cartTotal, Math.ceil(cartTotal), Math.ceil(cartTotal / 5) * 5, Math.ceil(cartTotal / 10) * 10, 20, 50, 100].map((va, idx) => {
                        if (va < cartTotal) return null;
                        return (
                          <button
                            key={idx}
                            onClick={() => setCashReceived(parseFloat(va.toString()).toFixed(2))}
                            className="bg-zinc-200 hover:bg-zinc-300 text-zinc-800 text-[10px] font-bold px-2.5 py-1.5 rounded-lg border focus:ring-1"
                          >
                            ${va.toFixed(2)}
                          </button>
                        );
                      })}
                    </div>

                    <div className="border-t pt-2 flex justify-between text-xs font-bold text-zinc-700">
                      <span>CHANGE DUE:</span>
                      <span className="font-mono text-teal-700">
                        ${Math.max(0, (parseFloat(cashReceived) || 0) - cartTotal).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}

                {paymentMethod === 'Points' && selectedCustomer && (
                  <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-xl space-y-1">
                    <p className="text-xs text-amber-800 font-bold flex items-center gap-1">
                      <Award className="w-4 h-4 text-amber-500" /> Cashback Credit Authorization
                    </p>
                    <p className="text-[11px] text-zinc-600">
                      Customer has <strong>${selectedCustomer.points.toFixed(2)} cashback balance</strong>.
                    </p>
                    <p className="text-[11px] text-zinc-600">
                      We will deduct <strong>${cartTotal.toFixed(2)} credit</strong> to cover this entire ${cartTotal.toFixed(2)} ticket.
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1 font-mono">
                      New balance will be: ${(selectedCustomer.points - cartTotal).toFixed(2)} cashback points.
                    </p>
                  </div>
                )}

                {paymentMethod === 'Card' && (
                  <div className="bg-sky-50 border border-sky-200 p-4 rounded-xl text-center">
                    <CreditCard className="w-8 h-8 text-sky-600 mx-auto mb-1 animate-pulse" />
                    <p className="text-xs text-sky-950 font-bold">Waiting for physical EMV terminal swipe / Tap...</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Mock external card transactions auto-approved.</p>
                  </div>
                )}

                {paymentMethod === 'LoyaltyQR' && (
                  <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl text-center space-y-3">
                    <QrCode className="w-8 h-8 text-purple-600 mx-auto mb-1 animate-pulse" />
                    <p className="text-xs text-purple-950 font-bold">Loyalty & Promo QR Checkout</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5 leading-normal font-semibold">
                      Scan the customer's QR loyalty code or item-specific promotional QR to apply discounts or automatically assign the club member.
                    </p>
                    
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => startQrScanner('loyalty_promo')}
                        className="py-2 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[10px] font-black uppercase transition cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Scan QR Code
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const payloadString = prompt(
                            "🔑 POS QR Code Emulator:\n\n- Enter a customer ID (e.g., cust_1) to assign details, OR\n- Paste the complete PROMO_QR string (such as the item-specific reward string generated under backoffice crm details):"
                          );
                          if (payloadString) {
                            handleScannedCode(payloadString);
                          }
                        }}
                        className="py-2 px-3 bg-zinc-800 hover:bg-zinc-900 border border-zinc-700 text-zinc-200 hover:text-white rounded-lg text-[10px] font-black uppercase transition cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Barcode className="w-3.5 h-3.5" />
                        Emulate scan
                      </button>
                    </div>
                  </div>
                )}

                <button 
                  id="btn_pos_finalize_checkout"
                  onClick={submitTransaction}
                  className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-extrabold rounded-xl transition shadow-md uppercase text-xs tracking-wider cursor-pointer"
                >
                  Authorize Payment & Print Receipt
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* COMPLETED RECEIPT LOG POPUP (SIMULATED TICKET PRINTER) */}
      <AnimatePresence>
        {completedReceipt && (
          <div id="receipt_simulation_modal" className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white text-zinc-900 rounded-lg p-6 max-w-sm w-full border border-zinc-300 font-mono text-xs shadow-2xl relative"
            >
              <div className="text-center space-y-1 mb-4 border-b border-dashed border-zinc-300 pb-3">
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
                  <div className="group relative inline-block mx-auto mb-2">
                    <img 
                      src={customLogo} 
                      alt="Store Logo" 
                      className="max-h-12 max-w-[140px] object-contain mx-auto rounded border border-zinc-200 p-1 bg-zinc-50" 
                    />
                    <div className="mt-1 flex items-center justify-center gap-1.5 text-[8px] text-zinc-400 font-mono">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="hover:underline font-extrabold uppercase cursor-pointer"
                      >
                        Edit
                      </button>
                      <span>|</span>
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem("loyverse_bill_logo");
                          setCustomLogo(null);
                        }}
                        className="hover:underline font-extrabold uppercase text-red-500 cursor-pointer"
                      >
                        Del
                      </button>
                    </div>
                  </div>
                ) : (
                  <div 
                    onClick={() => logoInputRef.current?.click()}
                    className="border border-dashed border-zinc-300 p-2 rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-400 group transition flex flex-col items-center gap-1 max-w-[160px] mx-auto mb-2 select-none"
                  >
                    <Upload className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-650 animate-pulse" />
                    <span className="text-[8px] font-black uppercase text-zinc-500 tracking-wider">Upload PNG/JPG Logo</span>
                  </div>
                )}
                <h4 className="text-sm font-black uppercase text-zinc-900 leading-none">★ LOYVERSE PREMIUM ★</h4>
                <p className="text-[10px] text-zinc-500">128 ROASTERS & CO.</p>
                <p className="text-[10px] text-zinc-500">Toll Free: +1 (555) POS-TICK</p>
                <p className="text-[9px] text-zinc-400 mt-1">{new Date(completedReceipt.timestamp).toLocaleString()}</p>
                <p className="text-[10px] font-bold text-zinc-800">RECEIPT: {completedReceipt.receiptNumber}</p>
              </div>

              {/* TICKET ITEMS CODES */}
              <div className="space-y-2 mb-4">
                {completedReceipt.items.map((it, i) => (
                  <div key={i} className="flex justify-between">
                    <div>
                      <p className="font-bold">{it.name}</p>
                      <p className="text-zinc-600 text-[10px]">{it.quantity} x ${it.price.toFixed(2)}</p>
                    </div>
                    <span>${it.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* TICKET CALCULATIONS */}
              <div className="border-t border-dashed border-zinc-300 pt-2 space-y-1 mb-4">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${completedReceipt.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (8.0%):</span>
                  <span>${completedReceipt.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-black text-sm pt-1 uppercase border-t border-dashed border-zinc-100">
                  <span>Grand Total:</span>
                  <span>${completedReceipt.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Google Maps Review QR Code Section */}
              <div className="pt-2 border-t border-dashed border-zinc-200 text-center mb-4">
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
                <div className="bg-zinc-50 border border-zinc-200 p-2 rounded flex flex-col items-center justify-center space-y-1 max-w-[180px] mx-auto select-none">
                  <span className="text-[9px] font-black text-zinc-850 uppercase tracking-widest flex items-center gap-1">⭐ Rate Us ⭐</span>
                  {mapsQrCode ? (
                    <div className="group relative">
                      <img 
                        src={mapsQrCode} 
                        alt="Google Maps QR Code" 
                        className="w-14 h-14 object-contain mx-auto rounded border p-1 bg-white" 
                      />
                      <div className="mt-1 flex gap-2 justify-center text-[7px] text-zinc-400 font-mono">
                        <button
                          type="button"
                          onClick={() => mapsQrInputRef.current?.click()}
                          className="hover:underline font-extrabold uppercase cursor-pointer"
                        >
                          Edit
                        </button>
                        <span>|</span>
                        <button
                          type="button"
                          onClick={() => {
                            localStorage.removeItem("loyverse_maps_qr_code");
                            setMapsQrCode(null);
                          }}
                          className="hover:underline font-extrabold uppercase text-red-500 cursor-pointer"
                        >
                          Del
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div 
                      onClick={() => mapsQrInputRef.current?.click()}
                      className="border border-dashed border-zinc-300 p-2 rounded cursor-pointer bg-white hover:bg-zinc-100 hover:border-zinc-400 group transition flex flex-col items-center gap-1 w-14 h-14 justify-center"
                    >
                      <Upload className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-650 animate-pulse" />
                      <span className="text-[6.5px] font-bold text-zinc-400 tracking-tight text-center leading-tight">Upload QR</span>
                    </div>
                  )}
                  <span className="text-[7.5px] text-zinc-550 font-bold uppercase tracking-wider">Review us on Google Maps</span>
                </div>
              </div>

              <div className="text-center font-bold text-[10px] uppercase text-zinc-500 pt-4 border-t border-dashed border-zinc-300">
                <p>♥ Thank you for your support ♥</p>
                <p className="text-[8px] mt-1 font-mono text-zinc-400">Powered by Loyverse POS</p>
              </div>

              {/* SIMULATION CLOSE BUTTON */}
              <button 
                id="btn_dismiss_receipt"
                onClick={() => setCompletedReceipt(null)}
                className="w-full mt-6 py-3 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-white font-extrabold uppercase rounded transition duration-200 tracking-wider text-xs"
              >
                Dismiss & Start New Order
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ADD CUSTOMER MODAL */}
      <AnimatePresence>
        {showAddCustomerModal && (
          <div id="add_customer_modal" className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full"
            >
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-base font-bold text-zinc-900">Add Premium Customer CRM</h4>
                <button onClick={() => setShowAddCustomerModal(false)} className="text-zinc-400 hover:text-zinc-600">✕</button>
              </div>

              <form onSubmit={submitQuickCustomer} className="space-y-3.5">
                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">CUSTOMER NAME *</label>
                  <input 
                    id="new_cust_name"
                    type="text"
                    required
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="e.g. Rachel Adams"
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">EMAIL ADDRESS</label>
                  <input 
                    id="new_cust_email"
                    type="email"
                    value={newCustEmail}
                    onChange={(e) => setNewCustEmail(e.target.value)}
                    placeholder="rachel@gmail.com"
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">PHONE NUMBER</label>
                  <input 
                    id="new_cust_phone"
                    type="text"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="+1 (555) 777-1234"
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">BIO NOTES</label>
                  <textarea 
                    id="new_cust_notes"
                    value={newCustNotes}
                    onChange={(e) => setNewCustNotes(e.target.value)}
                    placeholder="Morning coffee regular. VIP preference tags."
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 text-xs h-16 resize-none"
                  />
                </div>

                <button 
                  id="btn_submit_customer_quick"
                  type="submit"
                  className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg uppercase shadow transition cursor-pointer"
                >
                  Create & Select CRM
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* POS CAMPAIGN & QR CODE MARKETERS PORTAL */}
      <AnimatePresence>
        {showPosShareModal && posShareCust && (
          <div id="pos_campaign_share_modal" className="fixed inset-0 bg-zinc-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-zinc-100 relative max-h-[90vh] overflow-y-auto"
            >
              <button 
                type="button" 
                onClick={() => setShowPosShareModal(false)} 
                className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 font-extrabold cursor-pointer bg-zinc-100 hover:bg-zinc-200 w-8 h-8 rounded-full flex items-center justify-center transition"
              >
                ✕
              </button>

              <div className="flex items-center gap-2 mb-4">
                <div className="bg-emerald-100 text-emerald-800 rounded-lg p-2 flex items-center justify-center shrink-0">
                  <Send className="w-5 h-5 text-emerald-600 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-zinc-950 uppercase tracking-tight">Direct CRM Campaign Share</h3>
                  <p className="text-[10px] text-zinc-500">Edit loyalty promotions & QR codes, then share via WhatsApp or Email instantly.</p>
                </div>
              </div>

              {/* CARD PREVIEW AND QR BADGE GENERATION */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 border-t border-b border-zinc-100 py-3 my-3">
                
                {/* CAMPAIGN TEMPLATE TUNER */}
                <div className="md:col-span-3 space-y-3.5">
                  <div>
                    <span className="text-[9px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">Target Members Segment:</span>
                    <div className="text-[10px] text-teal-950 font-black bg-teal-50 px-2 py-1 border rounded-lg border-teal-150 inline-flex items-center gap-1 uppercase">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
                      {posShareCust.category || "General Loyalty Customer"}
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">Quick Campaign Templates</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPosPromoTemplate("general");
                          setPosCustomPromoMessage(`Hello ${posShareCust.name}! Hope you are having a wonderful day. As one of our valued customers, we would love to share our latest rewards with you!`);
                        }}
                        className={`py-1 px-1.5 rounded text-[9px] font-bold text-left border cursor-pointer transition ${
                          posPromoTemplate === "general" 
                            ? "bg-emerald-50 border-emerald-300 text-emerald-700 font-black" 
                            : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        }`}
                      >
                        👋 General Greeting
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPosPromoTemplate("airbnb");
                          setPosCustomPromoMessage(`Dear ${posShareCust.name}, we love your Airbnb guests! Recommend us and track your 3% cashback reward. Present your loyalty QR at check-out! See you soon.`);
                        }}
                        className={`py-1 px-1.5 rounded text-[9px] font-bold text-[9px] text-left border cursor-pointer transition ${
                          posPromoTemplate === "airbnb" 
                            ? "bg-emerald-50 border-emerald-300 text-emerald-700 font-black" 
                            : "bg-zinc-50 border-zinc-200 text-zinc-650 hover:bg-zinc-100"
                        }`}
                      >
                        🏡 Airbnb Managers
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPosPromoTemplate("tour");
                          setPosCustomPromoMessage(`Hi ${posShareCust.name}! Tour season is in full swing. Stop by with your tour group to scan your leadership loyalty QR and earn your 3% cashback instantly.`);
                        }}
                        className={`py-1 px-1.5 rounded text-[9px] font-bold text-left border cursor-pointer transition ${
                          posPromoTemplate === "tour" 
                            ? "bg-emerald-50 border-emerald-300 text-emerald-700 font-black" 
                            : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        }`}
                      >
                        🚩 Tour Leaders
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPosPromoTemplate("cashback_alert");
                          setPosCustomPromoMessage(`Value Alert! Hello ${posShareCust.name}, you have accumulated $${posShareCust.points.toFixed(2)} in cashback points (3% cashback from total spent!). Present this message to redeem at checkout!`);
                        }}
                        className={`py-1 px-1.5 rounded text-[9px] font-bold text-left border cursor-pointer transition ${
                          posPromoTemplate === "cashback_alert" 
                            ? "bg-emerald-50 border-emerald-300 text-emerald-700 font-black" 
                            : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        }`}
                      >
                        🎁 3% Cashback Balance
                      </button>
                    </div>
                  </div>

                  {/* CUSTOM TEXT AREA */}
                  <div>
                    <label className="text-[9px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">Campaign Message Content:</label>
                    <textarea
                      value={posCustomPromoMessage}
                      onChange={(e) => setPosCustomPromoMessage(e.target.value)}
                      rows={3}
                      className="w-full text-[10px] p-2.5 font-semibold bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white text-zinc-800"
                      placeholder="Type Campaign promo message..."
                    />
                  </div>

                  {/* CONTACT INPUT FIELDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] text-zinc-400 font-bold block mb-0.5 uppercase tracking-wider">Send To Phone (WhatsApp):</label>
                      <input
                        type="text"
                        value={posShareCust.phone || ""}
                        onChange={(e) => {
                          setPosShareCust({ ...posShareCust, phone: e.target.value });
                        }}
                        className="w-full text-[10px] font-mono font-bold p-2 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-700 focus:outline-none"
                        placeholder="No phone registered."
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-zinc-400 font-bold block mb-0.5 uppercase tracking-wider">Send To Email:</label>
                      <input
                        type="email"
                        value={posShareCust.email || ""}
                        onChange={(e) => {
                          setPosShareCust({ ...posShareCust, email: e.target.value });
                        }}
                        className="w-full text-[10px] font-mono font-bold p-2 bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-700 focus:outline-none"
                        placeholder="No email registered."
                      />
                    </div>
                  </div>

                  {/* SELECT CUSTOM ITEMS PROMO QR CODE BUILDER */}
                  <div>
                    <span className="text-[9px] text-zinc-400 font-bold block mb-1 uppercase tracking-wider">
                      Attach Promo Items to QR Code ({posPromoQrItems.length} selected):
                    </span>

                    {/* SEARCH FILTER */}
                    <div className="relative mb-2">
                      <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-[10px]">
                        🔍
                      </span>
                      <input
                        type="text"
                        value={posPromoQrItemSearch}
                        onChange={(e) => setPosPromoQrItemSearch(e.target.value)}
                        placeholder="Search promo items..."
                        className="w-full pl-7 pr-7 py-1 bg-white border border-zinc-200 rounded-lg text-[10px] focus:outline-none placeholder-zinc-400"
                      />
                      {posPromoQrItemSearch && (
                        <button
                          type="button"
                          onClick={() => setPosPromoQrItemSearch("")}
                          className="absolute inset-y-0 right-0 pr-2.5 flex items-center font-bold text-[10px] text-zinc-400 hover:text-zinc-650"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="max-h-[110px] overflow-y-auto border rounded-xl p-2 bg-white border-zinc-200 space-y-1">
                      {(() => {
                        const q = posPromoQrItemSearch.toLowerCase().trim();
                        const filtered = items?.filter(item => 
                          item.name.toLowerCase().includes(q)
                        );

                        if (!filtered || filtered.length === 0) {
                          return (
                            <p className="text-[9px] text-zinc-400 text-center py-2">
                              No promo items found.
                            </p>
                          );
                        }

                        return filtered.map(item => {
                          const isSel = posPromoQrItems.includes(item.id);
                          return (
                            <button
                              type="button"
                              key={item.id}
                              onClick={() => {
                                if (isSel) {
                                  setPosPromoQrItems(posPromoQrItems.filter(id => id !== item.id));
                                } else {
                                  setPosPromoQrItems([...posPromoQrItems, item.id]);
                                }
                              }}
                              className={`w-full text-left py-1 px-2 rounded-lg text-[10px] flex items-center justify-between border cursor-pointer transition ${
                                isSel
                                  ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-extrabold"
                                  : "bg-zinc-50 border-transparent text-zinc-700 hover:bg-zinc-100"
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${isSel ? "bg-emerald-600 animate-pulse" : "bg-zinc-300"}`} />
                                <span className="truncate max-w-[120px]">{item.name}</span>
                              </div>
                              <span className="font-mono text-zinc-500">${item.price.toFixed(2)}</span>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>

                {/* THE DIGITAL BADGE VISUALIZER */}
                <div className="md:col-span-2 flex flex-col items-center justify-between bg-zinc-900 rounded-2xl p-3 border border-zinc-800 text-center relative overflow-hidden">
                  <div className="w-full flex flex-col items-center">
                    <div className="w-full bg-[#10B981] h-1 absolute top-0 left-0 rounded-t-xl" />
                    <span className="text-[7px] font-black tracking-widest text-[#94A3B8] uppercase block mt-1">LOYALTY MEMBER</span>

                    <h4 className="font-extrabold text-white text-[11px] mt-1 truncate max-w-full leading-tight">{posShareCust.name}</h4>
                    <span className="text-[7px] text-emerald-400 font-bold uppercase tracking-widest block bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 mt-1">3% Cashback</span>

                    {posPromoQrItems.length > 0 && (
                      <div className="mt-1 px-1.5 py-0.5 rounded border bg-purple-950/80 border-purple-500/40 text-center w-full animate-fade-in animate-once">
                        <span className="text-[7px] text-fuchsia-400 font-black uppercase tracking-wider block">
                          ⚡ SPECIAL PROMO ACTIVE
                        </span>
                        <span className="text-[6.5px] text-zinc-300 font-mono tracking-tight block truncate max-w-full">
                          Paid ({posPromoQrItems.length}) items
                        </span>
                      </div>
                    )}

                    {/* QR Code Canvas */}
                    <div className="bg-white p-1 rounded-lg border border-zinc-200 my-2 shadow">
                      <canvas ref={posCustomerQrCanvasRef} className="w-24 h-24" style={{ width: "96px", height: "96px" }} />
                    </div>

                    <span className="text-[7.5px] text-zinc-400 font-mono tracking-wider">{posShareCust.id}</span>
                    <span className="text-[7.5px] text-emerald-400 font-extrabold block mt-0.5 bg-emerald-950/40 p-1 w-full rounded border border-emerald-900">
                      Balance: ${posShareCust.points.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!posShareCust || !posCustomerQrCanvasRef.current) return;
                      const canvas = posCustomerQrCanvasRef.current;
                      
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
                      ctx.fillText(posShareCust.name, badgeCanvas.width / 2, 150);

                      ctx.fillStyle = "#64748B";
                      ctx.font = "bold 11px sans-serif";
                      ctx.fillText(`CATEGORY: ${(posShareCust.category || "General").toUpperCase()}`, badgeCanvas.width / 2, 175);

                      ctx.drawImage(canvas, badgeCanvas.width / 2 - 85, 200, 170, 170);

                      ctx.font = "bold 13px monospace";
                      ctx.fillStyle = "#0F172A";
                      ctx.fillText(posShareCust.id, badgeCanvas.width / 2, 395);

                      ctx.font = "bold 10px sans-serif";
                      ctx.fillStyle = "#64748B";
                      ctx.fillText("SCAN AT POS TERMINAL TO REGISTER ORDER", badgeCanvas.width / 2, 425);

                      ctx.fillStyle = "#10B981";
                      ctx.font = "bold 16px sans-serif";
                      ctx.fillText(`3% CASHBACK ACTIVE`, badgeCanvas.width / 2, 490);

                      ctx.fillStyle = "#475569";
                      ctx.font = "bold 11px monospace";
                      ctx.fillText(`Balance: $${posShareCust.points.toFixed(2)}`, badgeCanvas.width / 2, 515);

                      const link = document.createElement("a");
                      link.download = `POS_Badge_${posShareCust.name.replace(/\s+/g, "_")}.png`;
                      link.href = badgeCanvas.toDataURL("image/png");
                      link.click();
                    }}
                    className="w-full mt-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-150 active:bg-black text-white rounded-lg text-[8px] font-black uppercase tracking-wider shadow transition cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3 text-emerald-400" /> Save Badge Image
                  </button>
                </div>
              </div>

              {/* CRM ACTION SEND BUTTONS */}
              <div className="flex flex-col sm:flex-row gap-2 mt-3 block">
                <button
                  type="button"
                  onClick={() => {
                    if (!posShareCust.phone) {
                      alert("Please enter a valid phone number for WhatsApp sharing!");
                      return;
                    }
                    const clean = posShareCust.phone.replace(/[^0-9+]/g, "");
                    const url = `https://wa.me/${clean}?text=${encodeURIComponent(posCustomPromoMessage)}`;
                    window.open(url, "_blank");
                  }}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl shadow transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                  SMS/WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!posShareCust.email) {
                      alert("Please enter a valid email address for email sharing!");
                      return;
                    }
                    const subject = "Loyalty Club Promotion & Special QR Code";
                    const body = `${posCustomPromoMessage}\n\nScan your unique QR code or apply the active promotional campaign items at the POS.\n\nThank you for choosing us!`;
                    const url = `mailto:${posShareCust.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                    window.open(url, "_self");
                  }}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl shadow transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-white" />
                  Email CRM Promo
                </button>
              </div>
              <p className="text-center text-[8.5px] text-zinc-400 font-semibold max-w-sm mx-auto leading-relaxed mt-2">
                * Direct integration sends pre-generated digital CRM links to the customer's phone or email instantaneously.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* INOUT CASH DRAWER TRANS MODAL */}
      <AnimatePresence>
        {showDrawerModal && (
          <div id="drawer_modal" className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full"
            >
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-bold text-zinc-900">Register Drawer Transit (Cash In/Out)</h4>
                <button onClick={() => setShowDrawerModal(false)} className="text-zinc-300 hover:text-zinc-600">✕</button>
              </div>

              <form onSubmit={submitDrawerTransaction} className="space-y-3.5">
                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">TRANSACTION DIRECTION</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      id="btn_io_type_in"
                      type="button" 
                      onClick={() => setDrawerTransType('In')}
                      className={`py-2 text-xs font-bold rounded-lg uppercase border transition cursor-pointer ${
                        drawerTransType === 'In' ? "bg-teal-50 border-teal-500 text-teal-850" : "bg-white text-zinc-600"
                      }`}
                    >
                      Cash In
                    </button>
                    <button 
                      id="btn_io_type_out"
                      type="button" 
                      onClick={() => setDrawerTransType('Out')}
                      className={`py-2 text-xs font-bold rounded-lg uppercase border transition cursor-pointer ${
                        drawerTransType === 'Out' ? "bg-red-50 border-red-500 text-red-800" : "bg-white text-zinc-600"
                      }`}
                    >
                      Cash Drop (Out)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">CASH AMOUNT ($)</label>
                  <input 
                    id="io_amount_input"
                    type="number"
                    step="0.01"
                    required
                    value={drawerAmount}
                    onChange={(e) => setDrawerAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none font-mono font-bold text-sm text-zinc-800 focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">JUSTIFICATION REASON</label>
                  <input 
                    id="io_reason_input"
                    type="text"
                    required
                    value={drawerReason}
                    onChange={(e) => setDrawerReason(e.target.value)}
                    placeholder="e.g., Change safe delivery or Bank deposit drop"
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none text-xs focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <button 
                  id="btn_submit_io_logs"
                  type="submit"
                  className="w-full py-3 bg-[#1E293B] hover:bg-slate-800 text-white font-bold text-xs rounded-lg uppercase shadow transition cursor-pointer"
                >
                  Log Transaction
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SHIFT CLOSE / RECONCILE MODAL */}
      <AnimatePresence>
        {activeShift && showShiftDetailModal && (
          <div id="shift_reconcile_modal" className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden"
            >
              <div className="bg-zinc-900 p-5 text-white flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold">Shift Reconciliation Audit</h3>
                  <p className="text-[10px] text-zinc-400">Shift Started: {new Date(activeShift.openedAt).toLocaleTimeString()}</p>
                </div>
                <button onClick={() => setShowShiftDetailModal(false)} className="text-zinc-400 hover:text-white">✕</button>
              </div>

              <div className="p-6 space-y-5">
                <div className="space-y-1.5 text-xs text-zinc-600 bg-zinc-50 p-4 border rounded-xl">
                  <div className="flex justify-between">
                    <span>Opening Cash Load:</span>
                    <span className="font-mono text-zinc-900 font-bold">${activeShift.startingCash.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sales Counts Registered:</span>
                    <span className="font-mono text-zinc-900 font-bold">{activeShift.salesCount} Tickets</span>
                  </div>
                  <div className="flex justify-between border-t border-dashed pt-2">
                    <span>Accumulated Shift Revenue Volume:</span>
                    <span className="font-mono text-teal-700 font-bold">${activeShift.salesVolume.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-zinc-500 font-bold block mb-1">INPUT ACTUAL COUNTED CASH IN DRAWER ($)</label>
                  <input 
                    id="close_shift_actual_input"
                    type="number"
                    step="0.01"
                    required
                    value={closeShiftActualCash}
                    onChange={(e) => setCloseShiftActualCash(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 border font-mono font-extrabold text-base text-zinc-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                  <p className="text-[10px] text-zinc-400 mt-1">
                     * Discrepancies (Actual Cash vs Card vs Point expectations) will be saved to Back Office historical ledger automatically.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button 
                    id="btn_reconcile_close_confirm"
                    onClick={submitCloseShift}
                    className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs uppercase rounded-lg shadow transition cursor-pointer"
                  >
                    Confirm & Complete Checkout Shift
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EMPLOYEE STAFF QR CAMERA SCANNER OVERLAY */}
      <AnimatePresence>
        {showQrScanner && (
          <div id="pos_qr_scanner_modal" className="fixed inset-0 bg-black/85 z-55 flex flex-col items-center justify-center p-4 backdrop-blur-xs animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl relative text-white flex flex-col items-center"
            >
              <button 
                type="button" 
                onClick={() => setShowQrScanner(false)} 
                className="absolute top-4 right-4 text-zinc-400 hover:text-white font-black cursor-pointer bg-zinc-800 hover:bg-zinc-700 w-8 h-8 rounded-full flex items-center justify-center transition"
              >
                ✕
              </button>

              <div className="text-center mb-5 mt-2">
                <span className="bg-teal-500/10 text-teal-400 border border-teal-500/20 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                  Live Scanner
                </span>
                <h3 className="text-xs font-black text-white mt-1.5 uppercase tracking-wider">
                  {qrScannerMode === 'login' 
                    ? "Employee Card Sign In" 
                    : qrScannerMode === 'logout'
                    ? "Employee Shift Checkout"
                    : "Member Promo QR scan"}
                </h3>
                <p className="text-zinc-400 text-[10px] mt-0.5">
                  {qrScannerMode === 'loyalty_promo'
                    ? "Scan customer ID or item promo QR card to redeem rewards."
                    : "Please display your staff QR badge to the camera."}
                </p>
              </div>

              {/* CAMERA BOX / SCANNING SIMULATOR FRAME */}
              <div className="relative w-60 h-60 bg-zinc-950 border-2 border-zinc-700 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
                
                {/* VIDEO ELEMENT FEED */}
                <video 
                  ref={videoRef} 
                  className="absolute inset-0 w-full h-full object-cover z-10"
                />

                {/* HIDDEN CANVAS */}
                <canvas 
                  ref={scanCanvasRef} 
                  className="hidden"
                />

                {/* ANIMATED SCAN LASER LINE */}
                <div className="absolute inset-x-0 h-1 bg-teal-400 shadow-[0_0_10px_2px_#14b8a6] z-10 animate-pulse" style={{ top: "45%" }} />

                {/* CAMERA DECORATOR BORDERS */}
                <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-teal-400 z-10" />
                <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-teal-400 z-10" />
                <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-teal-400 z-10" />
                <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-teal-400 z-10" />

                {/* LOADING BACKUP */}
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/20 text-center p-4">
                  <span className="text-[9px] font-mono tracking-wider text-zinc-500 uppercase">Acquiring focus...</span>
                </div>
              </div>

              {/* DYNAMIC ERROR WARNINGS */}
              {qrError && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-[10px] text-center w-full">
                  ⚠️ <span className="font-extrabold block">Camera Inaccessible:</span>
                  <span className="block text-zinc-404 mt-1">{qrError}</span>
                </div>
              )}

              {/* IN-SITE MANUAL PIN OVERRIDE */}
              <div className="mt-5 w-full border-t border-zinc-850 pt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    const promptMsg = qrScannerMode === 'loyalty_promo'
                      ? "Scanner Emulation Mode:\nEnter member ID (e.g., cust_1) or paste the complete PROMO_QR string generated in campaign details (e.g. PROMO_QR:{\"customerId\":\"cust_1\",\"action\":\"remove\",\"itemIds\":[\"item_1\"]}) :"
                      : "Scanner Emulation Mode:\nEnter employee's 4-digit pin numerical passcode to simulate a direct QR code sweep (e.g., 1234):";
                    const fallbackCode = prompt(promptMsg);
                    if (fallbackCode) {
                      handleScannedCode(fallbackCode);
                    }
                  }}
                  className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg text-[11px] font-bold cursor-pointer transition inline-flex items-center gap-1.5 border border-zinc-700"
                >
                  <Barcode className="w-3.5 h-3.5 text-zinc-400" />
                  {qrScannerMode === 'loyalty_promo' ? "Manual Input / Emulation" : "Manually Unlock Instead"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
