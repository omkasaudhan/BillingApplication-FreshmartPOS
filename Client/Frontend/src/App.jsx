import { useState, useEffect, useMemo, useCallback } from 'react';
import './App.css';
import {
  INITIAL_GROCERY_ITEMS,
  INITIAL_COUNTERS,
  INITIAL_ORDERS,
  INITIAL_CUSTOMERS,
  STORE_INFO,
} from './data/groceryData';
import { getPosOperatorUsername, posApi, setPosOperatorUsername } from './api/posApi';
import NavBar from './components/NavBar';
import SideBar from './components/SideBar';
import BillingView from './components/BillingView';
import OperationsView from './components/OperationsView';
import CounterView from './components/CounterView';
import OrdersView from './components/OrdersView';
import InventoryView from './components/InventoryView';
import ReportsView from './components/ReportsView';
import ReceiptModal from './components/ReceiptModal';
import SettleBillModal from './components/SettleBillModal';
import OrderDetailsModal from './components/OrderDetailsModal';
import BillerAuthModal from './components/BillerAuthModal';
import PolicyOverrideModal from './components/PolicyOverrideModal';
import { AlertsView, SettingsView, UtilityModal } from './components/UtilityModals';

const BILLER_SESSION_KEY = 'freshmart_pos_biller_session_v1';

function loadStoredBillerSession() {
  try {
    const raw = localStorage.getItem(BILLER_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const INITIAL_CASH_FLOW = [
  { id: 1, type: 'Opening Float', amount: 5000, note: 'Morning shift drawer', time: '08:00 AM' },
  { id: 2, type: 'Expense', amount: -350, note: 'Packing carry bags refill', time: '11:40 AM' },
  { id: 3, type: 'Cash Top-Up', amount: 2000, note: 'Change notes added', time: '01:15 PM' },
];

function isOrderSettled(order) {
  return Boolean(
    order &&
      (order.paid || order.status === 'Completed' || order.status === 'Dispatched')
  );
}

function App() {
  const [activeView, setActiveView] = useState('billing');
  const [ordersTab, setOrdersTab] = useState('all');
  const [ordersSearchQuery, setOrdersSearchQuery] = useState('');
  const [activeReport, setActiveReport] = useState('Sales Summary');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [backendConnected, setBackendConnected] = useState(false);
  const [items, setItems] = useState(INITIAL_GROCERY_ITEMS);
  const [counters, setCounters] = useState(INITIAL_COUNTERS);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [cashEntries, setCashEntries] = useState(INITIAL_CASH_FLOW);

  // Active bill state
  const [activeCounter, setActiveCounter] = useState(INITIAL_COUNTERS[0]);
  const [editingOrder, setEditingOrder] = useState(null);
  const [orderMode, setOrderMode] = useState('Walk-In');
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(INITIAL_CUSTOMERS[0]);
  const [discount, setDiscount] = useState({ type: 'percent', value: 0 });
  const [billNote, setBillNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [isPaid, setIsPaid] = useState(false);
  const [splitPayment, setSplitPayment] = useState(null);

  // Global UI state
  const [billerSession, setBillerSession] = useState(() => {
    const restored = loadStoredBillerSession();
    if (restored?.username) {
      setPosOperatorUsername(restored.username);
    }
    return restored;
  });
  const [adminConnected, setAdminConnected] = useState(false);
  const [billerName, setBillerName] = useState(
    () => loadStoredBillerSession()?.username || STORE_INFO.billerName
  );
  const [storeOpen, setStoreOpen] = useState(true);
  const [showBanner, setShowBanner] = useState(true);
  const [receiptModal, setReceiptModal] = useState(null);
  const [settleModal, setSettleModal] = useState(null);
  const [orderDetailModal, setOrderDetailModal] = useState(null);
  const [utilityModal, setUtilityModal] = useState(null);
  const [billerAuthOpen, setBillerAuthOpen] = useState(false);
  const [policyChallenge, setPolicyChallenge] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    setPosOperatorUsername(billerSession?.username || '');
    try {
      if (billerSession) {
        localStorage.setItem(BILLER_SESSION_KEY, JSON.stringify(billerSession));
      } else {
        localStorage.removeItem(BILLER_SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [billerSession]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3000);
  }, []);

  const fetchPosState = useCallback(async () => {
    const [prodList, counterList, orderList, customerList, settings, cashList] = await Promise.all([
      posApi.getProducts(),
      posApi.getCounters(),
      posApi.getOrders(),
      posApi.getCustomers(),
      posApi.getSettings(),
      posApi.getCashFlow(),
    ]);
    return { prodList, counterList, orderList, customerList, settings, cashList };
  }, []);

  const applyFetchedState = useCallback((data) => {
    setBackendConnected(true);
    setItems(data.prodList);
    setCounters(data.counterList);
    setOrders(data.orderList);
    setCustomers(data.customerList);
    setCashEntries(data.cashList);

    if (data.settings) {
      const currentOp = getPosOperatorUsername();
      setBillerName((prev) =>
        currentOp ? currentOp : data.settings.billerName || prev || STORE_INFO.billerName
      );
      setStoreOpen(Boolean(data.settings.storeOpen));
      setShowBanner(Boolean(data.settings.showBanner));
    }
    if (data.counterList.length > 0) {
      setActiveCounter((prev) => data.counterList.find((c) => c.id === prev?.id) || data.counterList[0]);
    }
    if (data.customerList.length > 0) {
      setSelectedCustomer((prev) => data.customerList.find((c) => c.id === prev?.id) || data.customerList[0]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchPosState();
        if (!cancelled) {
          applyFetchedState(data);
        }
        const adminStat = await posApi.getAdminStatus().catch(() => null);
        if (!cancelled && adminStat) {
          setAdminConnected(Boolean(adminStat.adminConnected));
          const activeOp = getPosOperatorUsername() || adminStat.activeOperator;
          if (adminStat.adminConnected && activeOp) {
            try {
              const freshUser = await posApi.getBillerPermissions(activeOp);
              if (!cancelled && freshUser) {
                setBillerSession(freshUser);
                setBillerName(freshUser.username);
              }
            } catch {
              // ignore if active user is not found in admin
            }
          }
        }
      } catch {
        if (!cancelled) {
          setBackendConnected(false);
          setAdminConnected(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchPosState, applyFetchedState]);

  const refreshAfterOrder = useCallback(async () => {
    const [prodList, counterList, customerList] = await Promise.all([
      posApi.getProducts(),
      posApi.getCounters(),
      posApi.getCustomers(),
    ]);
    setItems(prodList);
    setCounters(counterList);
    setCustomers(customerList);
    setActiveCounter((prev) => counterList.find((c) => c.id === prev?.id) || prev);
  }, []);

  const heldCount = useMemo(() => orders.filter((o) => o.status === 'Hold').length, [orders]);
  const lowStockCount = useMemo(
    () => items.filter((i) => Number(i.stock) <= Number(i.minStock)).length,
    [items]
  );

  const resetActiveBill = useCallback(() => {
    setCart([]);
    setEditingOrder(null);
    setSelectedCustomer(customers.find((c) => c.id === 'C01') || customers[0]);
    setDiscount({ type: 'percent', value: 0 });
    setBillNote('');
    setPaymentMethod('Cash');
    setIsPaid(false);
    setSplitPayment(null);
  }, [customers]);

  const loadOrderIntoCart = useCallback(
    (order) => {
      const hydratedItems = (order.items || []).map((line) => {
        const catalogItem = items.find((i) => i.id === line.id) || {};
        return {
          ...catalogItem,
          ...line,
          price: Number(line.price),
          qty: Number(line.qty),
          gstRate: Number(line.gstRate || 0),
        };
      });

      setCart(hydratedItems);
      setOrderMode(order.mode || 'Walk-In');
      setBillNote(order.note || '');
      const disc = Number(order.discount || 0);
      setDiscount(disc > 0 ? { type: 'flat', value: disc } : { type: 'percent', value: 0 });

      const matchedCustomer =
        customers.find(
          (c) =>
            (order.customerPhone && c.phone === order.customerPhone) ||
            c.name === order.customerName
        ) ||
        customers.find((c) => c.id === 'C01') ||
        customers[0];
      setSelectedCustomer(matchedCustomer);

      const hasSplit =
        Number(order.splitCash || 0) + Number(order.splitUpi || 0) + Number(order.splitCard || 0) > 0;
      setSplitPayment(
        hasSplit
          ? {
              cash: Number(order.splitCash || 0),
              upi: Number(order.splitUpi || 0),
              card: Number(order.splitCard || 0),
            }
          : null
      );
      setPaymentMethod(
        order.paymentMethod && order.paymentMethod !== 'Not Paid' ? order.paymentMethod : 'Cash'
      );
      setIsPaid(Boolean(order.paid));
      setEditingOrder({
        billNo: order.billNo,
        tokenNo: order.tokenNo,
        status: order.status,
        paid: Boolean(order.paid),
      });
    },
    [items, customers]
  );

  // Add item to active bill cart (allowed for new bills, Token orders, Hold orders, and unpaid Printed bills)
  const handleAddItem = (item) => {
    if (isOrderSettled(editingOrder)) {
      showToast(`Bill ${editingOrder.billNo} is already settled. Click New Order to add new items.`);
      return;
    }
    if (!item.available) {
      showToast(`${item.name} is currently marked OFF.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((line) => line.id === item.id);
      if (existing) {
        return prev.map((line) =>
          line.id === item.id
            ? { ...line, qty: Number((line.qty + (item.isWeighted ? 0.5 : 1)).toFixed(2)) }
            : line
        );
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const handleUpdateQty = (itemId, nextQty) => {
    if (isOrderSettled(editingOrder)) {
      showToast(`Bill ${editingOrder.billNo} is already settled.`);
      return;
    }
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((line) => line.id !== itemId));
      return;
    }
    setCart((prev) =>
      prev.map((line) => (line.id === itemId ? { ...line, qty: nextQty } : line))
    );
  };

  const handleRemoveItem = (itemId) => {
    if (isOrderSettled(editingOrder)) {
      showToast(`Bill ${editingOrder.billNo} is already settled.`);
      return;
    }
    setCart((prev) => prev.filter((line) => line.id !== itemId));
  };

  const handleSelectCounter = async (counter, fromLiveView = false) => {
    setActiveCounter(counter);

    let activeOrder = null;
    if (backendConnected) {
      try {
        activeOrder = await posApi.getCounterActiveOrder(counter.id);
      } catch {
        activeOrder = null;
      }
    } else if (counter.status !== 'blank') {
      activeOrder =
        (counter.activeBillNo && orders.find((o) => o.billNo === counter.activeBillNo)) ||
        orders.find((o) => o.counter === counter.name) ||
        null;
    }

    if (
      fromLiveView &&
      activeOrder &&
      (counter.status === 'printed' ||
        counter.status === 'paid' ||
        activeOrder.status === 'Printed' ||
        activeOrder.status === 'Partial Paid')
    ) {
      setSettleModal({ counter, order: activeOrder });
      return;
    }

    if (activeOrder) {
      loadOrderIntoCart(activeOrder);
      setActiveView('billing');
      if (activeOrder.status === 'Token Issued') {
        showToast(
          `Loaded Token ${activeOrder.tokenNo} (${activeOrder.billNo}) — add more products or settle bill`
        );
      } else {
        showToast(`Loaded ${activeOrder.billNo} (${activeOrder.items.length} items) from ${counter.name}`);
      }
    } else {
      resetActiveBill();
      setOrderMode(counter.mode || 'Walk-In');
      setActiveView('billing');
      showToast(`Switched to ${counter.name}`);
    }
  };

  const handleNewOrder = () => {
    resetActiveBill();
    setActiveView('live-view');
    showToast('Select a counter or lane to start a new order');
  };

  // Save / Print / EBill / Token (updates existing open/token order when editingOrder is active)
  const handleSaveBill = async (actionType, totals, overrideOpts = {}) => {
    if (cart.length === 0) return;

    const isUpdatingEditableOrder = editingOrder && !isOrderSettled(editingOrder);

    if (backendConnected) {
      try {
        const payload = {
          actionType,
          counterId: activeCounter.id,
          mode: orderMode,
          customerId: selectedCustomer?.id || 'C01',
          discountType: discount.type,
          discountValue: discount.value,
          paymentMethod: splitPayment ? 'Split' : paymentMethod,
          splitCash: splitPayment?.cash ?? null,
          splitUpi: splitPayment?.upi ?? null,
          splitCard: splitPayment?.card ?? null,
          paid: isPaid,
          note: billNote,
          items: cart.map((c) => ({ productId: c.id, qty: c.qty })),
        };

        const savedOrder = isUpdatingEditableOrder
          ? await posApi.updateOrder(editingOrder.billNo, payload, overrideOpts)
          : await posApi.createOrder(payload, overrideOpts);

        setOrders((prev) =>
          isUpdatingEditableOrder
            ? prev.map((o) => (o.billNo === savedOrder.billNo ? savedOrder : o))
            : [savedOrder, ...prev]
        );
        await refreshAfterOrder();

        if (actionType !== 'save') {
          setReceiptModal({ bill: savedOrder, mode: actionType, isReprint: false });
        } else {
          showToast(`Bill ${savedOrder.billNo} saved (₹${savedOrder.total})`);
        }
        resetActiveBill();
        setPolicyChallenge(null);
      } catch (err) {
        if (err.decision === 'AUTH_REQUIRED' && !overrideOpts.overrideSecret) {
          setPolicyChallenge({
            actionLabel: isUpdatingEditableOrder ? `Update ${editingOrder.billNo}` : 'Create Bill',
            authGate: err.authGate,
            message: err.message,
            askReason: isUpdatingEditableOrder,
            onAuthorize: (retryOpts) => handleSaveBill(actionType, totals, retryOpts),
          });
          return;
        }
        if (overrideOpts.overrideSecret) {
          throw err;
        }
        showToast(err.message || 'Unable to save bill');
      }
      return;
    }

    // Local demo mode fallback
    const previousOrder = isUpdatingEditableOrder
      ? orders.find((o) => o.billNo === editingOrder.billNo)
      : null;

    const nextSeq = 1045 + orders.length;
    const billNo = previousOrder ? previousOrder.billNo : `BL-${nextSeq}`;
    const tokenNo = previousOrder ? previousOrder.tokenNo : `TK-${nextSeq - 1000}`;
    const nowStr = new Date().toLocaleString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const markPaid = isPaid || actionType === 'save-ebill';
    const isTokenOnly = actionType === 'token' || actionType === 'token-print';

    const savedOrder = {
      billNo,
      tokenNo,
      date: nowStr,
      counter: activeCounter.name,
      mode: orderMode,
      customerName: selectedCustomer?.name || 'Walk-in Customer',
      customerPhone: selectedCustomer?.phone || '',
      paymentMethod: splitPayment ? 'Split' : paymentMethod,
      paid: isTokenOnly ? isPaid : markPaid,
      status: isTokenOnly
        ? 'Token Issued'
        : actionType === 'save-print'
        ? markPaid
          ? 'Completed'
          : 'Printed'
        : 'Completed',
      subtotal: totals.subtotal,
      discount: totals.discountAmount,
      gstTotal: totals.gstTotal,
      total: totals.grandTotal,
      note: billNote,
      items: cart.map((c) => ({
        id: c.id,
        name: c.name,
        unit: c.unit,
        price: c.price,
        gstRate: c.gstRate,
        qty: c.qty,
      })),
    };

    setOrders((prev) =>
      previousOrder
        ? prev.map((o) => (o.billNo === savedOrder.billNo ? savedOrder : o))
        : [savedOrder, ...prev]
    );

    const prevWasDeducted = previousOrder && previousOrder.status !== 'Hold';
    setItems((prev) =>
      prev.map((inv) => {
        const oldQty = prevWasDeducted
          ? Number(previousOrder.items.find((l) => l.id === inv.id)?.qty || 0)
          : 0;
        const newQty = Number(cart.find((c) => c.id === inv.id)?.qty || 0);
        if (oldQty === 0 && newQty === 0) return inv;
        return {
          ...inv,
          stock: Math.max(0, Number((Number(inv.stock) + oldQty - newQty).toFixed(2))),
        };
      })
    );

    const nextCounterStatus = isTokenOnly ? 'running' : markPaid ? 'paid' : 'printed';
    setCounters((prev) =>
      prev.map((c) =>
        c.id === activeCounter.id
          ? {
              ...c,
              status: nextCounterStatus,
              amount: totals.grandTotal,
              itemsCount: cart.length,
              mode: orderMode,
              activeBillNo: savedOrder.billNo,
            }
          : c
      )
    );
    setActiveCounter((prev) => ({
      ...prev,
      status: nextCounterStatus,
      amount: totals.grandTotal,
      itemsCount: cart.length,
      mode: orderMode,
      activeBillNo: savedOrder.billNo,
    }));

    if (actionType !== 'save') {
      setReceiptModal({ bill: savedOrder, mode: actionType });
    } else {
      showToast(`Bill ${billNo} saved (₹${totals.grandTotal})`);
    }
    resetActiveBill();
  };

  // Put bill on Hold (updates existing editable order if open)
  const handleHoldBill = async (totals, overrideOpts = {}) => {
    if (cart.length === 0) return;

    const isUpdatingEditableOrder = editingOrder && !isOrderSettled(editingOrder);

    if (backendConnected) {
      try {
        const payload = {
          actionType: 'hold',
          counterId: activeCounter.id,
          mode: orderMode,
          customerId: selectedCustomer?.id || 'C01',
          discountType: discount.type,
          discountValue: discount.value,
          paymentMethod: 'Not Paid',
          paid: false,
          note: billNote,
          items: cart.map((c) => ({ productId: c.id, qty: c.qty })),
        };
        const heldOrder = isUpdatingEditableOrder
          ? await posApi.updateOrder(editingOrder.billNo, payload, overrideOpts)
          : await posApi.createOrder(payload, overrideOpts);

        setOrders((prev) =>
          isUpdatingEditableOrder
            ? prev.map((o) => (o.billNo === heldOrder.billNo ? heldOrder : o))
            : [heldOrder, ...prev]
        );
        await refreshAfterOrder();
        resetActiveBill();
        setPolicyChallenge(null);
        showToast(`Bill ${heldOrder.billNo} placed on Hold`);
      } catch (err) {
        if (err.decision === 'AUTH_REQUIRED' && !overrideOpts.overrideSecret) {
          setPolicyChallenge({
            actionLabel: `Hold Bill — ${activeCounter.name}`,
            authGate: err.authGate,
            message: err.message,
            askReason: false,
            onAuthorize: (retryOpts) => handleHoldBill(totals, retryOpts),
          });
          return;
        }
        if (overrideOpts.overrideSecret) {
          throw err;
        }
        showToast(err.message || 'Unable to hold bill');
      }
      return;
    }

    const previousOrder = isUpdatingEditableOrder
      ? orders.find((o) => o.billNo === editingOrder.billNo)
      : null;

    const nextSeq = 1045 + orders.length;
    const billNo = previousOrder ? previousOrder.billNo : `BL-${nextSeq}`;
    const tokenNo = previousOrder ? previousOrder.tokenNo : `TK-${nextSeq - 1000}`;

    const heldOrder = {
      billNo,
      tokenNo,
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      counter: activeCounter.name,
      mode: orderMode,
      customerName: selectedCustomer?.name || 'Walk-in Customer',
      customerPhone: selectedCustomer?.phone || '',
      paymentMethod: 'Not Paid',
      paid: false,
      status: 'Hold',
      subtotal: totals.subtotal,
      discount: totals.discountAmount,
      gstTotal: totals.gstTotal,
      total: totals.grandTotal,
      note: billNote,
      items: cart.map((c) => ({ ...c })),
    };

    if (previousOrder && previousOrder.status !== 'Hold') {
      setItems((prev) =>
        prev.map((inv) => {
          const oldQty = Number(previousOrder.items.find((l) => l.id === inv.id)?.qty || 0);
          return oldQty > 0 ? { ...inv, stock: Number((Number(inv.stock) + oldQty).toFixed(2)) } : inv;
        })
      );
    }

    setOrders((prev) =>
      previousOrder
        ? prev.map((o) => (o.billNo === heldOrder.billNo ? heldOrder : o))
        : [heldOrder, ...prev]
    );
    setCounters((prev) =>
      prev.map((c) =>
        c.id === activeCounter.id
          ? {
              ...c,
              status: 'held',
              amount: totals.grandTotal,
              itemsCount: cart.length,
              mode: orderMode,
              activeBillNo: heldOrder.billNo,
            }
          : c
      )
    );
    resetActiveBill();
    showToast(`Bill ${billNo} placed on Hold`);
  };

  // Resume a Hold bill back into Billing Cart
  const handleResumeOrder = async (heldOrder) => {
    let targetOrder = heldOrder;
    if (backendConnected) {
      try {
        targetOrder = await posApi.resumeOrder(heldOrder.billNo);
        const counterList = await posApi.getCounters();
        setCounters(counterList);
      } catch (err) {
        showToast(err.message || 'Unable to resume held bill');
        return;
      }
    }

    const matchedCounter = counters.find((c) => c.name === targetOrder.counter);
    if (matchedCounter) {
      setActiveCounter(matchedCounter);
    }
    loadOrderIntoCart(targetOrder);
    setEditingOrder(null);
    setOrders((prev) => prev.filter((o) => o.billNo !== targetOrder.billNo));
    setActiveView('billing');
    showToast(`Resumed ${targetOrder.billNo} in Billing Screen`);
  };

  const handleConfirmSettle = async (billNo, payload, overrideOpts = {}) => {
    const fromReports = Boolean(settleModal?.fromReports);
    if (backendConnected) {
      try {
        const settled = await posApi.settleOrder(billNo, payload, overrideOpts);
        setOrders((prev) => prev.map((o) => (o.billNo === billNo ? settled : o)));
        await refreshAfterOrder();
        if (editingOrder?.billNo === billNo) {
          resetActiveBill();
        }
        setSettleModal(null);
        setPolicyChallenge(null);
        showToast(
          fromReports
            ? `Payment updated for ${billNo} (${settled.paymentMethod})`
            : settled.paid
            ? `Bill ${billNo} settled via ${settled.paymentMethod} — ${settled.counter} is now available`
            : `Part payment ₹${settled.paidAmount} recorded for ${billNo} (Due ₹${settled.dueAmount}) — ${settled.counter} is now available`
        );
      } catch (err) {
        if (err.decision === 'AUTH_REQUIRED' && !overrideOpts.overrideSecret) {
          setPolicyChallenge({
            actionLabel: `Change Payment Options — ${billNo}`,
            authGate: err.authGate,
            message: err.message,
            askReason: false,
            onAuthorize: (retryOpts) => handleConfirmSettle(billNo, payload, retryOpts),
          });
          return;
        }
        throw err;
      }
      return;
    }

    const targetOrder = orders.find((o) => o.billNo === billNo);
    if (!targetOrder) return;
    const total = Number(targetOrder.total);
    const alreadyPaid = targetOrder.paid ? 0 : Number(targetOrder.paidAmount || 0);
    const paidNow = Number(payload.paidAmount || total);
    const cumulativePaid = Math.min(total, alreadyPaid + paidNow);
    const remainingDue = Math.max(0, Number((total - cumulativePaid).toFixed(2)));
    const fullyPaid = remainingDue === 0;

    const updatedOrder = {
      ...targetOrder,
      paymentMethod: fullyPaid ? payload.paymentMethod : 'Part Payment',
      splitCash: payload.splitCash,
      splitCard: payload.splitCard,
      splitUpi: payload.splitUpi,
      paidAmount: cumulativePaid,
      dueAmount: remainingDue,
      paymentReference: payload.paymentReference,
      paid: fullyPaid,
      status: fullyPaid ? 'Completed' : 'Partial Paid',
    };

    setOrders((prev) => prev.map((o) => (o.billNo === billNo ? updatedOrder : o)));
    setCounters((prev) =>
      prev.map((c) =>
        c.activeBillNo === billNo ||
        (!c.activeBillNo && c.name === targetOrder.counter && c.status !== 'blank')
          ? { ...c, status: 'blank', amount: 0, itemsCount: 0, activeBillNo: null }
          : c
      )
    );
    if (activeCounter?.activeBillNo === billNo) {
      setActiveCounter((prev) => ({
        ...prev,
        status: 'blank',
        amount: 0,
        itemsCount: 0,
        activeBillNo: null,
      }));
    }
    if (editingOrder?.billNo === billNo) {
      resetActiveBill();
    }
    setSettleModal(null);
    showToast(
      fromReports
        ? `Payment updated for ${billNo} (${updatedOrder.paymentMethod})`
        : fullyPaid
        ? `Bill ${billNo} settled via ${updatedOrder.paymentMethod} — counter is now available`
        : `Part payment ₹${cumulativePaid} recorded for ${billNo} — counter is now available`
    );
  };

  const handleUpdateOrderDetails = async (billNo, payload, overrideOpts = {}) => {
    if (backendConnected) {
      try {
        const updated = await posApi.updateOrderDetails(billNo, payload, overrideOpts);
        setOrders((prev) => prev.map((o) => (o.billNo === billNo ? updated : o)));
        await refreshAfterOrder();
        setOrderDetailModal(null);
        setPolicyChallenge(null);
        showToast(`Updated order ${updated.billNo} (₹${updated.total})`);
      } catch (err) {
        if (err.decision === 'AUTH_REQUIRED' && !overrideOpts.overrideSecret) {
          setPolicyChallenge({
            actionLabel: `Edit Printed Bill — ${billNo}`,
            authGate: err.authGate,
            message: err.message,
            askReason: true,
            defaultReason: payload.note || '',
            onAuthorize: (retryOpts) => handleUpdateOrderDetails(billNo, payload, retryOpts),
          });
          return;
        }
        throw err;
      }
      return;
    }

    const target = orders.find((o) => o.billNo === billNo);
    if (!target) return;
    let subtotal = 0;
    let gstTotal = 0;
    const updatedItems = payload.items.map((line) => {
      const catalogItem = items.find((i) => i.id === line.productId) || {};
      const price = Number(catalogItem.price || 0);
      const gstRate = Number(catalogItem.gstRate || 0);
      const qty = Number(line.qty || 1);
      subtotal += price * qty;
      gstTotal += (price * qty * gstRate) / 100;
      return {
        id: line.productId,
        name: catalogItem.name || line.productId,
        unit: catalogItem.unit || '1 pc',
        price,
        gstRate,
        qty,
      };
    });
    const discountAmt = Math.min(subtotal, Math.max(0, Number(payload.discountValue || 0)));
    const deliveryFee = payload.mode === 'Delivery' && subtotal > 0 && subtotal < 500 ? 30 : 0;
    const grandTotal = Math.round(Math.max(0, subtotal - discountAmt + gstTotal + deliveryFee));
    const customer = customers.find((c) => c.id === payload.customerId) || customers[0];

    const updatedOrder = {
      ...target,
      mode: payload.mode || target.mode,
      customerName: customer?.name || target.customerName,
      customerPhone: customer?.phone || '',
      note: payload.note || '',
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discountAmt.toFixed(2)),
      gstTotal: Number(gstTotal.toFixed(2)),
      total: grandTotal,
      paidAmount: target.paid ? grandTotal : Math.min(grandTotal, Number(target.paidAmount || 0)),
      dueAmount: target.paid
        ? 0
        : Math.max(0, Number((grandTotal - Number(target.paidAmount || 0)).toFixed(2))),
      items: updatedItems,
    };

    setOrders((prev) => prev.map((o) => (o.billNo === billNo ? updatedOrder : o)));
    showToast(`Updated order ${updatedOrder.billNo} (₹${updatedOrder.total})`);
  };

  const handleOpenPaymentFromReports = (order) => {
    const matchedCounter = counters.find((c) => c.activeBillNo === order.billNo) || {
      id: null,
      name: order.counter,
    };
    setSettleModal({ counter: matchedCounter, order, fromReports: true });
  };

  const handleTogglePaid = async (billNo) => {
    if (backendConnected) {
      try {
        const updated = await posApi.markOrderPaid(billNo);
        setOrders((prev) => prev.map((o) => (o.billNo === billNo ? updated : o)));
        const counterList = await posApi.getCounters();
        setCounters(counterList);
        showToast(`Marked ${billNo} as Paid`);
      } catch (err) {
        showToast(err.message || 'Unable to mark bill paid');
      }
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.billNo === billNo ? { ...o, paid: true, status: 'Completed', dueAmount: 0 } : o
      )
    );
    setCounters((prev) =>
      prev.map((c) =>
        c.activeBillNo === billNo
          ? { ...c, status: 'blank', amount: 0, itemsCount: 0, activeBillNo: null }
          : c
      )
    );
    showToast(`Marked ${billNo} as Paid`);
  };

  const handleReprintBill = async (bill, overrideOpts = {}) => {
    if (!backendConnected) {
      return {
        order: bill,
        reprintCount: 1,
        duplicateWatermarkRequired: true,
        message: 'Reprint authorized (local mode)',
      };
    }

    try {
      const res = await posApi.reprintOrder(
        bill.billNo,
        {
          username: billerSession?.username || null,
          counterId: activeCounter?.id || null,
          overrideSecret: overrideOpts.overrideSecret || null,
        },
        overrideOpts
      );
      if (res?.order) {
        setOrders((prev) => prev.map((o) => (o.billNo === bill.billNo ? res.order : o)));
      }
      setPolicyChallenge(null);
      showToast(
        res?.approvedBy
          ? `Reprint #${res.reprintCount} approved by ${res.approvedBy}`
          : `Reprint #${res.reprintCount} authorized for ${bill.billNo}`
      );
      return res;
    } catch (err) {
      if (err.decision === 'AUTH_REQUIRED' && !overrideOpts.overrideSecret) {
        return new Promise((resolve, reject) => {
          setPolicyChallenge({
            actionLabel: `Reprint Tax Invoice — ${bill.billNo}`,
            authGate: err.authGate,
            message: err.message,
            askReason: false,
            onAuthorize: async (retryOpts) => {
              const retryRes = await handleReprintBill(bill, retryOpts);
              resolve(retryRes);
              return retryRes;
            },
            onCancel: () => reject(new Error('Reprint cancelled')),
          });
        }).catch(() => null);
      }
      if (overrideOpts.overrideSecret) {
        throw err;
      }
      showToast(err.message || 'Reprint blocked by Admin policy');
      return null;
    }
  };

  // Navbar search handlers
  const handleSearchBill = (query) => {
    setOrdersTab('all');
    setOrdersSearchQuery(query);
    setActiveView('orders');
  };

  const handleSearchTokenOrBarcode = async (query) => {
    const q = query.toLowerCase();
    const barcodeMatch = items.find((i) => i.barcode.toLowerCase() === q);
    if (barcodeMatch) {
      setActiveView('billing');
      handleAddItem(barcodeMatch);
      showToast(`Scanned & added ${barcodeMatch.name}`);
      return;
    }
    if (backendConnected) {
      try {
        const remoteMatch = await posApi.getProductByBarcode(query.trim());
        setActiveView('billing');
        handleAddItem(remoteMatch);
        showToast(`Scanned & added ${remoteMatch.name}`);
        return;
      } catch {
        // fall through to order/token search
      }
    }
    setOrdersTab('all');
    setOrdersSearchQuery(query);
    setActiveView('orders');
  };

  const handleNavigate = (view) => {
    if (view === 'orders') {
      setOrdersTab('all');
      setOrdersSearchQuery('');
    } else if (view === 'recents') {
      setOrdersTab('recent');
      setOrdersSearchQuery('');
    } else if (view === 'hold') {
      setOrdersTab('hold');
      setOrdersSearchQuery('');
    }
    setActiveView(view);
  };

  const handleSyncAll = async () => {
    try {
      const data = await fetchPosState();
      applyFetchedState(data);
      showToast('Catalog, counters, and orders synced with Spring Boot API.');
    } catch {
      showToast('Backend server not reachable at localhost:8081.');
    }
  };

  const handleOperationAction = (op) => {
    switch (op.action) {
      case 'billing':
        setActiveView('billing');
        break;
      case 'live-view':
        setActiveView('live-view');
        break;
      case 'orders':
        handleNavigate('orders');
        break;
      case 'orders-delivery':
        setOrdersTab('delivery');
        setOrdersSearchQuery('');
        setActiveView('orders');
        break;
      case 'recents':
        handleNavigate('recents');
        break;
      case 'inventory':
        setActiveView('inventory');
        break;
      case 'item-toggle':
        setActiveView('item-toggle');
        break;
      case 'alerts':
        setActiveView('alerts');
        break;
      case 'settings':
        setActiveView('settings');
        break;
      case 'reports-sales':
        setActiveReport('Sales Summary');
        setActiveView('reports');
        break;
      case 'reports-gst':
        setActiveReport('GST & Tax Summary');
        setActiveView('reports');
        break;
      case 'cash-flow':
        setUtilityModal({ type: 'cash-flow', title: op.label });
        break;
      case 'customers':
      case 'due-payments':
        setUtilityModal({ type: 'customers', title: 'Customer Directory & Credit Dues' });
        break;
      case 'support':
        setUtilityModal({ type: 'support', title: 'Request POS Support' });
        break;
      case 'sync':
        handleSyncAll();
        break;
      default:
        setUtilityModal({
          type: 'info',
          title: op.label,
          message: `${op.label} module is active and synchronized for ${STORE_INFO.branch} (Terminal ${STORE_INFO.refId}).`,
        });
    }
  };

  const handleAddCustomer = async ({ name, phone }) => {
    if (backendConnected) {
      try {
        const created = await posApi.createCustomer({ name, phone });
        setCustomers((prev) => [...prev, created]);
        setSelectedCustomer(created);
        showToast(`Customer ${created.name} added`);
      } catch (err) {
        showToast(err.message || 'Unable to add customer');
      }
      return;
    }

    const newCust = {
      id: `C${Date.now()}`,
      name,
      phone,
      loyaltyPoints: 0,
      dueAmount: 0,
    };
    setCustomers((prev) => [...prev, newCust]);
    setSelectedCustomer(newCust);
    showToast(`Customer ${name} added`);
  };

  const handleAddCounter = async () => {
    if (backendConnected) {
      try {
        const created = await posApi.addCounter();
        setCounters((prev) => [...prev, created]);
        showToast(`Added ${created.name}`);
      } catch (err) {
        showToast(err.message || 'Unable to add counter');
      }
      return;
    }

    const nextNum = counters.length + 1;
    const newCounter = {
      id: nextNum,
      name: `Counter ${nextNum}`,
      section: 'Main Checkout',
      status: 'blank',
      amount: 0,
      itemsCount: 0,
      mode: 'Walk-In',
      activeBillNo: null,
    };
    setCounters((prev) => [...prev, newCounter]);
    showToast(`Added ${newCounter.name}`);
  };

  const handleToggleAvailability = async (id) => {
    if (backendConnected) {
      try {
        const updated = await posApi.toggleProductAvailability(id);
        setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
      } catch (err) {
        showToast(err.message || 'Unable to toggle product');
      }
      return;
    }

    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, available: !it.available } : it))
    );
  };

  const handleAdjustStock = async (id, delta) => {
    if (backendConnected) {
      try {
        const updated = await posApi.adjustProductStock(id, delta);
        setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
      } catch (err) {
        showToast(err.message || 'Unable to update stock');
      }
      return;
    }

    setItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, stock: Math.max(0, it.stock + delta) } : it
      )
    );
  };

  const handleAddProduct = async (prod) => {
    if (backendConnected) {
      try {
        const created = await posApi.createProduct(prod);
        setItems((prev) => [created, ...prev]);
        showToast(`Added ${created.name} to grocery catalog`);
      } catch (err) {
        showToast(err.message || 'Unable to create product');
      }
      return;
    }

    const newItem = {
      id: `PR${Date.now().toString().slice(-4)}`,
      ...prod,
      barcode: `${Math.floor(100000 + Math.random() * 899999)}`,
      minStock: 8,
      available: true,
      isWeighted: prod.unit.toLowerCase().includes('kg'),
    };
    setItems((prev) => [newItem, ...prev]);
    showToast(`Added ${newItem.name} to grocery catalog`);
  };

  const handleAddCashEntry = async (entry) => {
    if (backendConnected) {
      try {
        const created = await posApi.addCashFlow(entry);
        setCashEntries((prev) => [created, ...prev]);
      } catch (err) {
        showToast(err.message || 'Unable to save cash entry');
      }
      return;
    }

    const signed =
      entry.type === 'Expense' || entry.type === 'Withdrawal'
        ? -Math.abs(entry.amount)
        : Math.abs(entry.amount);
    setCashEntries((prev) => [
      {
        id: Date.now(),
        type: entry.type,
        amount: signed,
        note: entry.note,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
  };

  const handleSaveSettings = async (settingsPayload) => {
    if (billerSession && settingsPayload.billerName !== billerSession.username) {
      setBillerSession(null);
      setPosOperatorUsername('');
    }
    if (backendConnected) {
      try {
        const updated = await posApi.updateSettings(settingsPayload);
        setBillerName(updated.billerName);
        setStoreOpen(Boolean(updated.storeOpen));
        setShowBanner(Boolean(updated.showBanner));
      } catch (err) {
        showToast(err.message || 'Unable to update settings');
      }
    } else {
      setBillerName(settingsPayload.billerName);
      setStoreOpen(Boolean(settingsPayload.storeOpen));
      setShowBanner(Boolean(settingsPayload.showBanner));
    }
  };

  const handleLoginBiller = async ({ username, password, quickPin, counterId }) => {
    if (!backendConnected) {
      setBillerSession({
        username,
        fullName: username,
        roleId: 'local',
        permissions: null,
      });
      setBillerName(username);
      if (counterId) {
        const matched = counters.find((c) => c.id === counterId);
        if (matched) setActiveCounter(matched);
      }
      showToast(`Signed in as ${username} (Local Demo Mode)`);
      return;
    }

    const res = await posApi.loginBiller({ username, password, quickPin, counterId });
    if (res?.user) {
      setBillerSession(res.user);
      setPosOperatorUsername(res.user.username);
      setBillerName(res.user.username);
      setAdminConnected(true);
      if (counterId) {
        const matched = counters.find((c) => c.id === counterId);
        if (matched) setActiveCounter(matched);
      }
      showToast(
        `Signed in as ${res.user.fullName} (@${res.user.username} · ${res.user.roleId})`
      );
    }
  };

  const handleChangeLocalBillerName = async (nextName) => {
    const prevUser = billerSession?.username;
    setBillerSession(null);
    setPosOperatorUsername('');
    setBillerName(nextName);
    if (backendConnected) {
      if (prevUser) {
        await posApi
          .logoutBiller({ username: prevUser, counterId: activeCounter?.id || null })
          .catch(() => {});
      }
      try {
        const updated = await posApi.updateSettings({
          billerName: nextName,
          storeOpen,
          showBanner,
        });
        setBillerName(updated.billerName || nextName);
      } catch (err) {
        showToast(err.message || 'Updated local biller name');
        return;
      }
    }
    showToast(`Biller changed to "${nextName}"`);
  };

  const handleLogoutBiller = async () => {
    const prevName = billerSession?.fullName || billerName;
    if (backendConnected && billerSession?.username) {
      await posApi
        .logoutBiller({
          username: billerSession.username,
          counterId: activeCounter?.id || null,
        })
        .catch(() => {});
    }
    setBillerSession(null);
    setPosOperatorUsername('');
    setBillerName(STORE_INFO.billerName);
    setBillerAuthOpen(true);
    showToast(`Signed out "${prevName}". Sign in with next biller.`);
  };

  return (
    <div className="pos-app-shell">
      <NavBar
        activeView={activeView}
        onNavigate={handleNavigate}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((p) => !p)}
        onNewOrder={handleNewOrder}
        onSearchBill={handleSearchBill}
        onSearchTokenOrBarcode={handleSearchTokenOrBarcode}
        heldCount={heldCount}
        alertCount={lowStockCount}
        onOpenSupport={() => setUtilityModal({ type: 'support', title: 'Request POS Support' })}
        onOpenStoreInfo={() =>
          setUtilityModal({
            type: 'info',
            title: `Store Status — ${STORE_INFO.branch}`,
            message: `Store is currently ${storeOpen ? 'OPEN' : 'CLOSED'}. GSTIN: ${STORE_INFO.gstin}. Active Cashier: ${billerSession?.fullName ? `${billerSession.fullName} (@${billerSession.username})` : billerName}. Backend: ${backendConnected ? 'Connected' : 'Local Demo Mode'}.`,
          })
        }
        onLogout={handleLogoutBiller}
        onOpenBillerAuth={() => setBillerAuthOpen(true)}
        storeOpen={storeOpen}
        billerName={billerName}
        billerSession={billerSession}
        backendConnected={backendConnected}
        adminConnected={adminConnected}
      />

      {showBanner && (
        <div className="pos-alert-banner">
          <div className="d-flex align-items-center gap-2 text-truncate">
            <i className="bi bi-exclamation-triangle"></i>
            <span>
              Shift #104 Active &middot; {lowStockCount} grocery items are running low on stock.
            </span>
            <button
              type="button"
              className="pos-banner-link"
              onClick={() => setActiveView('alerts')}
            >
              View Alerts
            </button>
          </div>
          <button
            type="button"
            className="pos-banner-close"
            onClick={() => setShowBanner(false)}
            aria-label="Dismiss banner"
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
      )}

      <SideBar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeView={activeView}
        activeReport={activeReport}
        onSelectView={handleNavigate}
        onSelectReport={(reportName) => {
          setActiveReport(reportName);
          setActiveView('reports');
        }}
        onCheckUpdates={() => showToast(`POS v${STORE_INFO.version} is up to date.`)}
        onLogout={handleLogoutBiller}
        onOpenBillerAuth={() => setBillerAuthOpen(true)}
        billerName={billerName}
        billerSession={billerSession}
      />

      <main className="pos-main-workspace">
        {activeView === 'billing' && (
          <BillingView
            items={items}
            cart={cart}
            orderMode={orderMode}
            setOrderMode={setOrderMode}
            activeCounter={activeCounter}
            counters={counters}
            onSelectCounter={handleSelectCounter}
            selectedCustomer={selectedCustomer}
            customers={customers}
            onSelectCustomer={setSelectedCustomer}
            onAddCustomer={handleAddCustomer}
            discount={discount}
            setDiscount={setDiscount}
            billNote={billNote}
            setBillNote={setBillNote}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            isPaid={isPaid}
            setIsPaid={setIsPaid}
            splitPayment={splitPayment}
            setSplitPayment={setSplitPayment}
            onAddItem={handleAddItem}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={resetActiveBill}
            onSaveBill={handleSaveBill}
            onHoldBill={handleHoldBill}
            editingOrder={editingOrder}
            onStartNewOrder={handleNewOrder}
            onViewEditingReceipt={() => {
              const target = orders.find((o) => o.billNo === editingOrder?.billNo);
              if (target) {
                setReceiptModal({ bill: target, mode: 'save-print', isReprint: true });
              }
            }}
          />
        )}

        {activeView === 'operations' && (
          <OperationsView onOperationAction={handleOperationAction} />
        )}

        {activeView === 'live-view' && (
          <CounterView
            counters={counters}
            activeCounterId={activeCounter.id}
            onSelectCounter={(counter) => handleSelectCounter(counter, true)}
            onAddCounter={handleAddCounter}
            onStartModeOrder={(mode) => {
              resetActiveBill();
              setOrderMode(mode);
              setActiveView('billing');
            }}
            onRefresh={handleSyncAll}
          />
        )}

        {(activeView === 'orders' || activeView === 'recents' || activeView === 'hold') && (
          <OrdersView
            key={`${activeView}-${ordersTab}-${ordersSearchQuery}`}
            orders={orders}
            initialTab={ordersTab}
            initialQuery={ordersSearchQuery}
            onViewReceipt={(order) =>
              setReceiptModal({ bill: order, mode: 'save-print', isReprint: true })
            }
            onResumeOrder={handleResumeOrder}
            onTogglePaid={handleTogglePaid}
            onSettleOrder={(order) => {
              const matchedCounter = counters.find((c) => c.name === order.counter) || {
                id: null,
                name: order.counter,
              };
              setSettleModal({ counter: matchedCounter, order });
            }}
            onGoBilling={() => setActiveView('billing')}
          />
        )}

        {(activeView === 'inventory' || activeView === 'item-toggle') && (
          <InventoryView
            items={items}
            toggleOnly={activeView === 'item-toggle'}
            onToggleAvailability={handleToggleAvailability}
            onAdjustStock={handleAdjustStock}
            onAddProduct={handleAddProduct}
          />
        )}

        {activeView === 'reports' && (
          <ReportsView
            key={activeReport}
            activeReport={activeReport}
            onSelectReport={setActiveReport}
            orders={orders}
            items={items}
            customers={customers}
            backendConnected={backendConnected}
            onViewReceipt={(order) =>
              setReceiptModal({ bill: order, mode: 'save-print', isReprint: true })
            }
            onViewOrderDetails={(order) => setOrderDetailModal({ order, mode: 'view' })}
            onEditOrderDetails={(order) => setOrderDetailModal({ order, mode: 'edit' })}
            onOpenPaymentUpdate={handleOpenPaymentFromReports}
          />
        )}

        {activeView === 'alerts' && (
          <AlertsView
            items={items}
            orders={orders}
            onGoInventory={() => setActiveView('inventory')}
            onGoOrders={() => handleNavigate('orders')}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            billerName={billerName}
            setBillerName={setBillerName}
            storeOpen={storeOpen}
            setStoreOpen={setStoreOpen}
            showBanner={showBanner}
            setShowBanner={setShowBanner}
            onSaveSettings={handleSaveSettings}
            onOpenBillerAuth={() => setBillerAuthOpen(true)}
          />
        )}
      </main>

      {receiptModal && (
        <ReceiptModal
          bill={receiptModal.bill}
          mode={receiptModal.mode}
          isReprint={Boolean(receiptModal.isReprint)}
          onReprintBill={handleReprintBill}
          onClose={() => setReceiptModal(null)}
        />
      )}

      {settleModal && (
        <SettleBillModal
          key={settleModal.order.billNo}
          counter={settleModal.counter}
          order={settleModal.order}
          confirmLabel={settleModal.fromReports ? 'Update Payment' : 'Settle & Free Counter'}
          onClose={() => setSettleModal(null)}
          onConfirmSettle={handleConfirmSettle}
          onOpenInBilling={(counter, order) => {
            setSettleModal(null);
            if (counter?.id) {
              setActiveCounter(counter);
            }
            loadOrderIntoCart(order);
            setActiveView('billing');
          }}
        />
      )}

      {orderDetailModal && (
        <OrderDetailsModal
          key={`${orderDetailModal.order.billNo}-${orderDetailModal.mode}`}
          order={orderDetailModal.order}
          items={items}
          customers={customers}
          initialMode={orderDetailModal.mode}
          onClose={() => setOrderDetailModal(null)}
          onSaveOrderDetails={handleUpdateOrderDetails}
          onOpenPaymentUpdate={(order) => {
            setOrderDetailModal(null);
            handleOpenPaymentFromReports(order);
          }}
          onViewReceipt={(order) => {
            setOrderDetailModal(null);
            setReceiptModal({ bill: order, mode: 'save-print', isReprint: true });
          }}
        />
      )}

      {utilityModal && (
        <UtilityModal
          modalData={utilityModal}
          onClose={() => setUtilityModal(null)}
          customers={customers}
          cashEntries={cashEntries}
          onAddCashEntry={handleAddCashEntry}
        />
      )}

      {billerAuthOpen && (
        <BillerAuthModal
          billerName={billerName}
          billerSession={billerSession}
          counters={counters}
          activeCounter={activeCounter}
          backendConnected={backendConnected}
          adminConnected={adminConnected}
          onClose={() => setBillerAuthOpen(false)}
          onLoginSuccess={handleLoginBiller}
          onChangeLocalBillerName={handleChangeLocalBillerName}
          onLogoutBiller={handleLogoutBiller}
        />
      )}

      {policyChallenge && (
        <PolicyOverrideModal
          challenge={policyChallenge}
          onClose={() => {
            if (policyChallenge.onCancel) policyChallenge.onCancel();
            setPolicyChallenge(null);
          }}
          onRetryWithOverride={policyChallenge.onAuthorize}
        />
      )}

      {toastMsg && (
        <div className="pos-toast" role="status">
          <i className="bi bi-check-circle-fill me-2"></i>
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default App;
