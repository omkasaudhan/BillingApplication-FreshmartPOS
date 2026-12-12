import { useState, useEffect, useMemo, useCallback } from 'react';
import './App.css';
import {
  INITIAL_GROCERY_ITEMS,
  INITIAL_COUNTERS,
  INITIAL_ORDERS,
  INITIAL_CUSTOMERS,
  STORE_INFO,
} from './data/groceryData';
import { posApi } from './api/posApi';
import NavBar from './components/NavBar';
import SideBar from './components/SideBar';
import BillingView from './components/BillingView';
import OperationsView from './components/OperationsView';
import CounterView from './components/CounterView';
import OrdersView from './components/OrdersView';
import InventoryView from './components/InventoryView';
import ReportsView from './components/ReportsView';
import ReceiptModal from './components/ReceiptModal';
import { AlertsView, SettingsView, UtilityModal } from './components/UtilityModals';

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
  const [activeReport, setActiveReport] = useState('Category Summary');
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
  const [billerName, setBillerName] = useState(STORE_INFO.billerName);
  const [storeOpen, setStoreOpen] = useState(true);
  const [showBanner, setShowBanner] = useState(true);
  const [receiptModal, setReceiptModal] = useState(null);
  const [utilityModal, setUtilityModal] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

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
      setBillerName(data.settings.billerName || STORE_INFO.billerName);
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
      } catch {
        if (!cancelled) {
          setBackendConnected(false);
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

  const handleSelectCounter = async (counter) => {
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

  const handleNewOrder = async () => {
    if (activeCounter && activeCounter.status === 'paid') {
      if (backendConnected) {
        try {
          const updatedCounter = await posApi.updateCounter(activeCounter.id, {
            status: 'blank',
            activeBillNo: '',
          });
          setCounters((prev) => prev.map((c) => (c.id === updatedCounter.id ? updatedCounter : c)));
          setActiveCounter(updatedCounter);
        } catch {
          // ignore non-critical counter reset failure
        }
      } else {
        setCounters((prev) =>
          prev.map((c) =>
            c.id === activeCounter.id
              ? { ...c, status: 'blank', amount: 0, itemsCount: 0, activeBillNo: null }
              : c
          )
        );
        setActiveCounter((prev) => ({ ...prev, status: 'blank', amount: 0, itemsCount: 0, activeBillNo: null }));
      }
    }

    resetActiveBill();
    setActiveView('billing');
    showToast(`Started new bill on ${activeCounter.name}`);
  };

  // Save / Print / EBill / Token (updates existing open/token order when editingOrder is active)
  const handleSaveBill = async (actionType, totals) => {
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
          ? await posApi.updateOrder(editingOrder.billNo, payload)
          : await posApi.createOrder(payload);

        setOrders((prev) =>
          isUpdatingEditableOrder
            ? prev.map((o) => (o.billNo === savedOrder.billNo ? savedOrder : o))
            : [savedOrder, ...prev]
        );
        await refreshAfterOrder();

        if (actionType !== 'save') {
          setReceiptModal({ bill: savedOrder, mode: actionType });
        } else {
          showToast(`Bill ${savedOrder.billNo} saved (₹${savedOrder.total})`);
        }
        resetActiveBill();
      } catch (err) {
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

    const markPaid = isPaid || actionType === 'save-print' || actionType === 'save-ebill';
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
      status: isTokenOnly ? 'Token Issued' : actionType === 'save-print' ? 'Printed' : 'Completed',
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
  const handleHoldBill = async (totals) => {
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
          ? await posApi.updateOrder(editingOrder.billNo, payload)
          : await posApi.createOrder(payload);

        setOrders((prev) =>
          isUpdatingEditableOrder
            ? prev.map((o) => (o.billNo === heldOrder.billNo ? heldOrder : o))
            : [heldOrder, ...prev]
        );
        await refreshAfterOrder();
        resetActiveBill();
        showToast(`Bill ${heldOrder.billNo} placed on Hold`);
      } catch (err) {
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
      prev.map((o) => (o.billNo === billNo ? { ...o, paid: true, status: 'Completed' } : o))
    );
    setCounters((prev) =>
      prev.map((c) => (c.activeBillNo === billNo ? { ...c, status: 'paid' } : c))
    );
    showToast(`Marked ${billNo} as Paid`);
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
      showToast('Backend server not reachable at localhost:8080.');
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
    if (backendConnected) {
      try {
        const updated = await posApi.updateSettings(settingsPayload);
        setBillerName(updated.billerName);
        setStoreOpen(Boolean(updated.storeOpen));
        setShowBanner(Boolean(updated.showBanner));
      } catch (err) {
        showToast(err.message || 'Unable to update settings');
      }
    }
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
            message: `Store is currently ${storeOpen ? 'OPEN' : 'CLOSED'}. GSTIN: ${STORE_INFO.gstin}. Active Cashier: ${billerName}. Backend: ${backendConnected ? 'Connected' : 'Local Demo Mode'}.`,
          })
        }
        onLogout={() => showToast(`Cashier "${billerName}" shift locked — ready for next sign-in.`)}
        storeOpen={storeOpen}
        billerName={billerName}
        backendConnected={backendConnected}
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
        onLogout={() => showToast(`Cashier "${billerName}" logged out cleanly.`)}
        billerName={billerName}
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
                setReceiptModal({ bill: target, mode: 'save-print' });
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
            onSelectCounter={handleSelectCounter}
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
            onViewReceipt={(order) => setReceiptModal({ bill: order, mode: 'save-print' })}
            onResumeOrder={handleResumeOrder}
            onTogglePaid={handleTogglePaid}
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
            activeReport={activeReport}
            onSelectReport={setActiveReport}
            orders={orders}
            items={items}
            backendConnected={backendConnected}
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
          />
        )}
      </main>

      {receiptModal && (
        <ReceiptModal
          bill={receiptModal.bill}
          mode={receiptModal.mode}
          onClose={() => setReceiptModal(null)}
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
