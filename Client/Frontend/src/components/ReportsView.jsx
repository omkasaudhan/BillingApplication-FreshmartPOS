import { useState, useEffect, useMemo } from 'react';
import { posApi } from '../api/posApi';
import PosSelect from './PosSelect';

const TABLE_FILTER_OPTIONS = [
  { id: 'all', label: 'All Tables', icon: 'bi-grid-1x2' },
  { id: 'sales', label: 'Sales', icon: 'bi-table' },
  { id: 'category', label: 'Category Breakdown', icon: 'bi-tags' },
  { id: 'payment', label: 'Payment Breakdown', icon: 'bi-credit-card-2-front' },
  { id: 'order', label: 'Order Breakdown', icon: 'bi-shop-window' },
  { id: 'gst', label: 'GST Breakdown', icon: 'bi-percent' },
  { id: 'items', label: 'Top Items Breakdown', icon: 'bi-basket2' },
];

const TODAY_SORT_OPTIONS = [
  { value: 'time', label: 'Time / Bill' },
  { value: 'total', label: 'Bill Total (₹)' },
  { value: 'items', label: 'Items Count' },
  { value: 'customer', label: 'Customer (A–Z)' },
  { value: 'payment', label: 'Payment Option' },
];

const SALES_SUMMARY_LINKED_REPORTS = new Set([
  'Sales Summary',
  'Category Summary',
  'Item Summary',
  'Order Summary',
  'GST & Tax Summary',
  'Payment Mode Summary',
]);

const UTILITY_ONLY_REPORTS = new Set([
  'Counter Summary',
  'Low Stock Summary',
  'Discount Summary',
]);

function mapReportToTableFilter(reportName) {
  switch (reportName) {
    case 'Category Summary':
      return 'category';
    case 'Payment Mode Summary':
      return 'payment';
    case 'Order Summary':
      return 'order';
    case 'GST & Tax Summary':
      return 'gst';
    case 'Item Summary':
      return 'items';
    default:
      return 'all';
  }
}

function extractTimeText(orderDateStr) {
  if (!orderDateStr || typeof orderDateStr !== 'string') return '';
  const match = orderDateStr.trim().match(/(\d{1,2}:\d{2}\s*[AP]M)$/i);
  return match ? match[1] : orderDateStr;
}

function getPaymentPillClass(method) {
  const norm = normalizePaymentLabel(method);
  if (norm === 'Credit Card') return 'mix-card';
  if (norm === 'UPI') return 'mix-upi';
  if (norm === 'Part Payment') return 'mix-split';
  if (norm === 'Not Paid') return 'mix-due';
  return 'mix-cash';
}

const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

const SORT_OPTIONS = [
  { value: 'date', label: 'Date' },
  { value: 'total', label: 'Day Sales (Total)' },
  { value: 'bills', label: 'Bills Count' },
  { value: 'items', label: 'Items Sold' },
  { value: 'subtotal', label: 'Subtotal' },
  { value: 'discount', label: 'Discount' },
  { value: 'gst', label: 'GST Collected' },
  { value: 'avgBill', label: 'Avg Basket Value' },
  { value: 'paidAmount', label: 'Paid Amount' },
];

const BREAKDOWN_SORT_OPTIONS = [
  { value: 'amount-desc', label: 'Sales: High to Low' },
  { value: 'amount-asc', label: 'Sales: Low to High' },
  { value: 'count-desc', label: 'Count / Orders: High to Low' },
  { value: 'label-asc', label: 'Name: A to Z' },
];

function extractIsoDate(orderDateStr) {
  if (!orderDateStr || typeof orderDateStr !== 'string') return '';
  const trimmed = orderDateStr.trim();
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const dmyMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  return '';
}

function formatMoney(value) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactMoney(value) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return {
    dateText: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    weekday: dt.toLocaleDateString('en-IN', { weekday: 'short' }),
  };
}

function normalizePaymentLabel(method) {
  if (!method) return 'Cash';
  const trimmed = String(method).trim();
  if (trimmed === 'Card' || trimmed === 'Credit Card') return 'Credit Card';
  if (trimmed === 'Split' || trimmed === 'Part Payment') return 'Part Payment';
  return trimmed;
}

function paymentSubLabel(method) {
  switch (method) {
    case 'Credit Card':
      return 'POS Card Terminal';
    case 'UPI':
      return 'UPI / QR Instant';
    case 'Part Payment':
      return 'Split Payment';
    case 'Not Paid':
      return 'Pending / Hold';
    default:
      return 'Cash Drawer';
  }
}

function toIsoDate(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function resolveFilterWindow({ filterType, year, month, startDate, endDate }) {
  if (filterType === 'today') {
    const todayIso = toIsoDate(new Date());
    const fmt = formatDisplayDate(todayIso);
    return { periodLabel: `Today (${fmt.dateText})`, startDate: todayIso, endDate: todayIso };
  }
  if (filterType === 'month') {
    const ymStart = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const ymEnd = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    const mName = MONTH_OPTIONS.find((m) => m.value === Number(month))?.label || String(month);
    return { periodLabel: `${mName} ${year}`, startDate: ymStart, endDate: ymEnd };
  }
  if (filterType === 'year') {
    return { periodLabel: `Year ${year}`, startDate: `${year}-01-01`, endDate: `${year}-12-31` };
  }
  if (filterType === 'range' && (startDate || endDate)) {
    let from = startDate || endDate;
    let to = endDate || startDate;
    if (from > to) {
      [from, to] = [to, from];
    }
    const fInfo = formatDisplayDate(from);
    const tInfo = formatDisplayDate(to);
    return {
      periodLabel: `${fInfo.dateText} – ${tInfo.dateText}`,
      startDate: from,
      endDate: to,
    };
  }
  return { periodLabel: 'All Time', startDate: '', endDate: '' };
}

function buildLocalSalesSummary({
  orders,
  items,
  filterType,
  year,
  month,
  startDate,
  endDate,
  sortBy,
  sortDir,
  selectedDate,
}) {
  const validOrders = orders.filter((o) => o.status !== 'Hold');
  const yearsSet = new Set(
    validOrders
      .map((o) => extractIsoDate(o.date).slice(0, 4))
      .filter((y) => y.length === 4)
      .map(Number)
  );
  const availableYears = [...yearsSet].sort((a, b) => b - a);
  const windowInfo = resolveFilterWindow({ filterType, year, month, startDate, endDate });

  const filteredOrders = validOrders.filter((order) => {
    if (!windowInfo.startDate && !windowInfo.endDate) return true;
    const iso = extractIsoDate(order.date);
    if (!iso) return false;
    if (windowInfo.startDate && iso < windowInfo.startDate) return false;
    if (windowInfo.endDate && iso > windowInfo.endDate) return false;
    return true;
  });

  const itemLookup = {};
  items.forEach((it) => {
    itemLookup[it.id] = it;
  });

  const dailyMap = new Map();
  let grossSales = 0;
  let subtotalSum = 0;
  let gstCollected = 0;
  let totalDiscount = 0;
  let paidTotal = 0;
  let dueTotal = 0;
  let totalItemsSold = 0;

  filteredOrders.forEach((order) => {
    const iso = extractIsoDate(order.date) || toIsoDate(new Date());
    const total = Number(order.total || 0);
    const subtotal = Number(order.subtotal || 0);
    const discount = Number(order.discount || 0);
    const gst = Number(order.gstTotal || 0);
    const paidAmt =
      order.paidAmount != null ? Number(order.paidAmount) : order.paid ? total : 0;
    const dueAmt =
      order.dueAmount != null ? Number(order.dueAmount) : Math.max(0, total - paidAmt);
    const orderQty = (order.items || []).reduce((s, l) => s + Number(l.qty || 0), 0);

    grossSales += total;
    subtotalSum += subtotal;
    gstCollected += gst;
    totalDiscount += discount;
    paidTotal += paidAmt;
    dueTotal += dueAmt;
    totalItemsSold += orderQty;

    if (!dailyMap.has(iso)) {
      dailyMap.set(iso, {
        date: iso,
        billCount: 0,
        itemCount: 0,
        subtotal: 0,
        discount: 0,
        gstTotal: 0,
        totalSales: 0,
        paidAmount: 0,
        dueAmount: 0,
        cashAmount: 0,
        upiAmount: 0,
        cardAmount: 0,
        modeCounts: {},
      });
    }
    const day = dailyMap.get(iso);
    day.billCount += 1;
    day.itemCount += orderQty;
    day.subtotal += subtotal;
    day.discount += discount;
    day.gstTotal += gst;
    day.totalSales += total;
    day.paidAmount += paidAmt;
    day.dueAmount += dueAmt;
    day.modeCounts[order.mode || 'Walk-In'] = (day.modeCounts[order.mode || 'Walk-In'] || 0) + 1;

    const hasSplit =
      order.splitCash != null || order.splitCard != null || order.splitUpi != null;
    if (hasSplit) {
      day.cashAmount += Number(order.splitCash || 0);
      day.cardAmount += Number(order.splitCard || 0);
      day.upiAmount += Number(order.splitUpi || 0);
    } else if (paidAmt > 0) {
      const m = normalizePaymentLabel(order.paymentMethod);
      if (m === 'Credit Card') day.cardAmount += paidAmt;
      else if (m === 'UPI') day.upiAmount += paidAmt;
      else day.cashAmount += paidAmt;
    }
  });

  const dayRows = Array.from(dailyMap.values()).map((d) => {
    const avgBill = d.billCount > 0 ? d.totalSales / d.billCount : 0;
    const topMode =
      Object.entries(d.modeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Walk-In';
    const dFmt = formatDisplayDate(d.date);
    return {
      ...d,
      displayDate: `${dFmt.dateText} (${dFmt.weekday})`,
      avgBill: Number(avgBill.toFixed(2)),
      topMode,
    };
  });

  const factor = sortDir === 'asc' ? 1 : -1;
  dayRows.sort((a, b) => {
    const fieldMap = {
      bills: 'billCount',
      items: 'itemCount',
      subtotal: 'subtotal',
      discount: 'discount',
      gst: 'gstTotal',
      avgBill: 'avgBill',
      paidAmount: 'paidAmount',
      total: 'totalSales',
      date: 'date',
    };
    const prop = fieldMap[sortBy] || 'date';
    if (prop === 'date') {
      return a.date.localeCompare(b.date) * factor;
    }
    const diff = Number(a[prop]) - Number(b[prop]);
    if (diff !== 0) return diff * factor;
    return b.date.localeCompare(a.date);
  });

  const breakdownOrders = selectedDate
    ? filteredOrders.filter((o) => extractIsoDate(o.date) === selectedDate)
    : filteredOrders;

  const catMap = {};
  const payMap = {};
  const modeMap = {};
  const gstMap = {
    'GST 0%': { label: 'GST 0%', count: 0, taxable: 0, amount: 0 },
    'GST 5%': { label: 'GST 5%', count: 0, taxable: 0, amount: 0 },
    'GST 12%': { label: 'GST 12%', count: 0, taxable: 0, amount: 0 },
    'GST 18%': { label: 'GST 18%', count: 0, taxable: 0, amount: 0 },
  };
  const prodMap = {};
  let bOrderRev = 0;
  let bLineRev = 0;
  let bGstRev = 0;

  breakdownOrders.forEach((order) => {
    const total = Number(order.total || 0);
    bOrderRev += total;
    const payLabel = normalizePaymentLabel(order.paymentMethod);
    if (!payMap[payLabel]) {
      payMap[payLabel] = {
        label: payLabel,
        subLabel: paymentSubLabel(payLabel),
        count: 0,
        qty: 0,
        amount: 0,
      };
    }
    payMap[payLabel].count += 1;
    payMap[payLabel].qty += 1;
    payMap[payLabel].amount += total;

    const modeLabel = order.mode || 'Walk-In';
    if (!modeMap[modeLabel]) {
      modeMap[modeLabel] = {
        label: modeLabel,
        subLabel: 'Order Channel',
        count: 0,
        qty: 0,
        amount: 0,
      };
    }
    modeMap[modeLabel].count += 1;
    modeMap[modeLabel].qty += 1;
    modeMap[modeLabel].amount += total;

    (order.items || []).forEach((line) => {
      const cat = itemLookup[line.id]?.category || 'General';
      const qty = Number(line.qty || 0);
      const lineAmt = Number(line.price || 0) * qty;
      const gstRate = Number(line.gstRate || 0);
      const lineGst = (lineAmt * gstRate) / 100;
      bLineRev += lineAmt;
      bGstRev += lineGst;

      if (!catMap[cat]) {
        catMap[cat] = { label: cat, subLabel: 'Grocery Category', count: 0, qty: 0, amount: 0 };
      }
      catMap[cat].count += 1;
      catMap[cat].qty += qty;
      catMap[cat].amount += lineAmt;

      const slabKey = `GST ${gstRate}%`;
      if (!gstMap[slabKey]) {
        gstMap[slabKey] = { label: slabKey, count: 0, taxable: 0, amount: 0 };
      }
      gstMap[slabKey].count += 1;
      gstMap[slabKey].taxable += lineAmt;
      gstMap[slabKey].amount += lineGst;

      if (!prodMap[line.name]) {
        prodMap[line.name] = {
          label: line.name,
          subLabel: cat,
          count: 0,
          qty: 0,
          amount: 0,
        };
      }
      prodMap[line.name].count += 1;
      prodMap[line.name].qty += qty;
      prodMap[line.name].amount += lineAmt;
    });
  });

  const finalize = (arr, base) =>
    arr
      .map((r) => ({
        ...r,
        amount: Number(r.amount.toFixed(2)),
        qty: Number(r.qty.toFixed(2)),
        sharePct: base > 0 ? Number(((r.amount / base) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

  return {
    filterType,
    periodLabel: windowInfo.periodLabel,
    startDate: windowInfo.startDate,
    endDate: windowInfo.endDate,
    selectedDate,
    availableYears,
    kpis: {
      grossSales: Number(grossSales.toFixed(2)),
      netSales: Number(Math.max(0, subtotalSum - totalDiscount).toFixed(2)),
      totalBills: filteredOrders.length,
      totalItemsSold: Number(totalItemsSold.toFixed(2)),
      activeDays: dayRows.length,
      avgBasketValue: filteredOrders.length > 0 ? Number((grossSales / filteredOrders.length).toFixed(2)) : 0,
      avgDailySales: dayRows.length > 0 ? Number((grossSales / dayRows.length).toFixed(2)) : 0,
      gstCollected: Number(gstCollected.toFixed(2)),
      totalDiscount: Number(totalDiscount.toFixed(2)),
      paidTotal: Number(paidTotal.toFixed(2)),
      dueTotal: Number(dueTotal.toFixed(2)),
    },
    daySales: dayRows,
    periodOrders: filterType === 'today' ? filteredOrders : [],
    byCategory: finalize(Object.values(catMap), bLineRev),
    byPaymentMode: finalize(Object.values(payMap), bOrderRev),
    byOrderMode: finalize(Object.values(modeMap), bOrderRev),
    byGstSlab: Object.values(gstMap).map((g) => ({
      label: g.label,
      subLabel: `Taxable: ${formatMoney(g.taxable)}`,
      count: g.count,
      qty: Number(g.taxable.toFixed(2)),
      amount: Number(g.amount.toFixed(2)),
      sharePct: bGstRev > 0 ? Number(((g.amount / bGstRev) * 100).toFixed(1)) : 0,
    })),
    topItems: finalize(Object.values(prodMap), bLineRev).slice(0, 12),
  };
}

function sortBreakdownRows(rows, breakdownSort, preserveOrder = false) {
  if (!rows || rows.length === 0) return [];
  if (preserveOrder && breakdownSort === 'amount-desc') return rows;
  const copy = [...rows];
  switch (breakdownSort) {
    case 'amount-asc':
      return copy.sort((a, b) => Number(a.amount) - Number(b.amount));
    case 'count-desc':
      return copy.sort(
        (a, b) => Number(b.count ?? b.qty ?? 0) - Number(a.count ?? a.qty ?? 0)
      );
    case 'label-asc':
      return copy.sort((a, b) => String(a.label).localeCompare(String(b.label)));
    default:
      return copy.sort((a, b) => Number(b.amount) - Number(a.amount));
  }
}

function BreakdownTableCard({
  title,
  icon,
  rows,
  primaryHeader = 'Group',
  countHeader = 'Bills',
  showQty = false,
  amountHeader = 'Revenue',
  accentColor = '#a61d24',
  unitCount = false,
  emptyText = 'No breakdown data in selected period.',
}) {
  const totalAmount = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalCount = rows.reduce((s, r) => s + Number(r.count || 0), 0);
  const maxAmt = Math.max(1, ...rows.map((r) => Number(r.amount || 0)));

  return (
    <div className="pos-sales-card h-100 d-flex flex-column">
      <div className="pos-sales-card-header">
        <div className="d-flex align-items-center gap-2">
          <span className="pos-breakdown-icon" style={{ color: accentColor }}>
            <i className={`bi ${icon}`}></i>
          </span>
          <h6 className="mb-0 fw-bold">{title}</h6>
        </div>
        <span className="badge text-bg-light border text-secondary">
          {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="p-4 text-center text-muted small">{emptyText}</div>
      ) : (
        <div className="table-responsive flex-grow-1">
          <table className="table table-sm table-hover align-middle mb-0 pos-breakdown-table">
            <thead>
              <tr>
                <th>{primaryHeader}</th>
                {countHeader && <th className="text-center">{countHeader}</th>}
                {showQty && <th className="text-center">Qty</th>}
                <th className="text-end">{amountHeader}</th>
                <th style={{ width: 120 }}>Share</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const amt = Number(row.amount || 0);
                const share =
                  row.sharePct != null
                    ? Number(row.sharePct)
                    : Number(((amt / Math.max(1, totalAmount)) * 100).toFixed(1));
                const barWidth = Math.max(4, Math.round((amt / maxAmt) * 100));
                return (
                  <tr key={`${row.label}-${row.subLabel || ''}`}>
                    <td>
                      <div className="fw-semibold text-dark">{row.label}</div>
                      {row.subLabel && <div className="pos-cell-sub">{row.subLabel}</div>}
                    </td>
                    {countHeader && (
                      <td className="text-center">
                        <span className="badge rounded-pill text-bg-light border text-dark">
                          {row.count ?? 0}
                        </span>
                      </td>
                    )}
                    {showQty && (
                      <td className="text-center fw-medium pos-num">{row.qty ?? 0}</td>
                    )}
                    <td className="text-end fw-bold pos-num">
                      {unitCount ? `${amt} left` : formatMoney(amt)}
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div className="pos-share-track flex-grow-1">
                          <div
                            className="pos-share-fill"
                            style={{ width: `${barWidth}%`, backgroundColor: accentColor }}
                          />
                        </div>
                        <span className="pos-share-pct">{share.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {!unitCount && (
              <tfoot>
                <tr>
                  <td className="fw-bold">Total</td>
                  {countHeader && <td className="text-center fw-bold pos-num">{totalCount}</td>}
                  {showQty && (
                    <td className="text-center fw-bold pos-num">
                      {Number(
                        rows.reduce((s, r) => s + Number(r.qty || 0), 0).toFixed(2)
                      )}
                    </td>
                  )}
                  <td className="text-end fw-bold pos-num">{formatMoney(totalAmount)}</td>
                  <td className="text-muted small">100%</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </div>
  );
}

export default function ReportsView({
  activeReport,
  onSelectReport,
  orders,
  items,
  backendConnected = false,
  onViewOrderDetails,
  onEditOrderDetails,
  onOpenPaymentUpdate,
}) {
  const todayDate = new Date();
  const currentYear = todayDate.getFullYear();
  const currentMonth = todayDate.getMonth() + 1;
  const currentIsoDate = toIsoDate(todayDate);

  const [tableFilter, setTableFilter] = useState(() => mapReportToTableFilter(activeReport));
  const [filterType, setFilterType] = useState('month');
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [startDate, setStartDate] = useState(
    `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`
  );
  const [endDate, setEndDate] = useState(currentIsoDate);
  const [sortBy, setSortBy] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [todaySortBy, setTodaySortBy] = useState('time');
  const [todaySortDir, setTodaySortDir] = useState('desc');
  const [selectedDate, setSelectedDate] = useState('');
  const [breakdownSort, setBreakdownSort] = useState('amount-desc');

  const [serverSummary, setServerSummary] = useState(null);
  const [serverReport, setServerReport] = useState(null);

  useEffect(() => {
    if (!backendConnected) return;
    let cancelled = false;
    (async () => {
      try {
        const [summaryData, reportData] = await Promise.all([
          posApi.getSalesSummary({
            filterType,
            year: selectedYear,
            month: selectedMonth,
            startDate,
            endDate,
            sortBy,
            sortDir,
            selectedDate,
          }),
          activeReport !== 'Sales Summary'
            ? posApi.getReport(activeReport, {
                filterType,
                year: selectedYear,
                month: selectedMonth,
                startDate,
                endDate,
              })
            : Promise.resolve(null),
        ]);
        if (!cancelled) {
          setServerSummary(summaryData);
          setServerReport(reportData);
        }
      } catch {
        if (!cancelled) {
          setServerSummary(null);
          setServerReport(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    backendConnected,
    activeReport,
    filterType,
    selectedYear,
    selectedMonth,
    startDate,
    endDate,
    sortBy,
    sortDir,
    selectedDate,
    orders,
    items,
  ]);

  const localSummary = useMemo(
    () =>
      buildLocalSalesSummary({
        orders,
        items,
        filterType,
        year: selectedYear,
        month: selectedMonth,
        startDate,
        endDate,
        sortBy,
        sortDir,
        selectedDate,
      }),
    [
      orders,
      items,
      filterType,
      selectedYear,
      selectedMonth,
      startDate,
      endDate,
      sortBy,
      sortDir,
      selectedDate,
    ]
  );

  const summary = backendConnected && serverSummary ? serverSummary : localSummary;

  const yearOptions = useMemo(() => {
    const years = new Set([currentYear, selectedYear, ...(summary.availableYears || [])]);
    return [...years].filter((y) => y > 2000).sort((a, b) => b - a);
  }, [currentYear, selectedYear, summary.availableYears]);

  const handleChangeFilterType = (nextType) => {
    setSelectedDate('');
    setFilterType(nextType);
  };

  const applyRangePreset = (daysBack) => {
    setSelectedDate('');
    setFilterType('range');
    if (daysBack === 'this-month') {
      const mStart = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;
      setStartDate(mStart);
      setEndDate(currentIsoDate);
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (daysBack - 1));
    setStartDate(toIsoDate(start));
    setEndDate(toIsoDate(end));
  };

  const handleSortHeader = (colKey) => {
    if (sortBy === colKey) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(colKey);
      setSortDir('desc');
    }
  };

  const renderSortIcon = (colKey) => {
    if (sortBy !== colKey) {
      return <i className="bi bi-arrow-down-up ms-1 opacity-50"></i>;
    }
    return sortDir === 'asc' ? (
      <i className="bi bi-sort-up ms-1 text-danger"></i>
    ) : (
      <i className="bi bi-sort-down ms-1 text-danger"></i>
    );
  };

  const dayRows = useMemo(() => summary.daySales || [], [summary.daySales]);
  const kpis = useMemo(
    () =>
      summary.kpis || {
        grossSales: 0,
        netSales: 0,
        totalBills: 0,
        totalItemsSold: 0,
        activeDays: 0,
        avgBasketValue: 0,
        avgDailySales: 0,
        gstCollected: 0,
        totalDiscount: 0,
        paidTotal: 0,
        dueTotal: 0,
      },
    [summary.kpis]
  );

  const maxDaySales = Math.max(1, ...dayRows.map((d) => Number(d.totalSales || 0)));

  const dayTotals = useMemo(
    () =>
      dayRows.reduce(
        (acc, d) => {
          acc.bills += Number(d.billCount || 0);
          acc.items += Number(d.itemCount || 0);
          acc.subtotal += Number(d.subtotal || 0);
          acc.discount += Number(d.discount || 0);
          acc.gst += Number(d.gstTotal || 0);
          acc.cash += Number(d.cashAmount || 0);
          acc.upi += Number(d.upiAmount || 0);
          acc.card += Number(d.cardAmount || 0);
          acc.paid += Number(d.paidAmount || 0);
          acc.due += Number(d.dueAmount || 0);
          acc.total += Number(d.totalSales || 0);
          return acc;
        },
        {
          bills: 0,
          items: 0,
          subtotal: 0,
          discount: 0,
          gst: 0,
          cash: 0,
          upi: 0,
          card: 0,
          paid: 0,
          due: 0,
          total: 0,
        }
      ),
    [dayRows]
  );

  // Focused report rows for specialized pills (Counter Summary, Item Summary, Low Stock, etc.)
  const focusedRows = useMemo(() => {
    if (
      activeReport === 'Sales Summary' ||
      activeReport === 'Executive Sales Summary' ||
      activeReport === 'Order Summary'
    ) {
      return [];
    }
    if (backendConnected && serverReport && serverReport.reportType === activeReport) {
      const total = serverReport.rows.reduce((s, r) => s + Number(r.value || 0), 0);
      return serverReport.rows.map((r) => ({
        label: r.label,
        subLabel: r.unitCount ? 'Low Inventory Alert' : summary.periodLabel,
        count: null,
        amount: Number(r.value || 0),
        unitCount: Boolean(r.unitCount),
        sharePct: total > 0 ? Number(((Number(r.value || 0) / total) * 100).toFixed(1)) : 0,
      }));
    }
    if (activeReport === 'Category Summary') return summary.byCategory || [];
    if (activeReport === 'Payment Mode Summary') return summary.byPaymentMode || [];
    if (activeReport === 'GST & Tax Summary') return summary.byGstSlab || [];
    if (activeReport === 'Item Summary') return summary.topItems || [];
    if (activeReport === 'Discount Summary') {
      return [
        {
          label: 'Total Bill Discounts Applied',
          subLabel: summary.periodLabel,
          amount: Number(kpis.totalDiscount || 0),
          sharePct:
            Number(kpis.grossSales || 0) > 0
              ? Number(
                  ((Number(kpis.totalDiscount || 0) / Number(kpis.grossSales || 1)) * 100).toFixed(1)
                )
              : 0,
        },
        {
          label: 'Net Sales After Discount',
          subLabel: summary.periodLabel,
          amount: Number(kpis.grossSales || 0),
          sharePct: 100,
        },
      ];
    }
    if (activeReport === 'Low Stock Summary') {
      return items
        .filter((i) => Number(i.stock) <= Number(i.minStock))
        .map((i) => ({
          label: `${i.name} (${i.category})`,
          subLabel: `Min threshold: ${i.minStock}`,
          amount: Number(i.stock),
          unitCount: true,
          sharePct: Number(((Number(i.stock) / Math.max(1, Number(i.minStock))) * 100).toFixed(1)),
        }));
    }
    // Counter Summary fallback locally
    const byCounter = {};
    orders
      .filter((o) => {
        if (o.status === 'Hold') return false;
        const iso = extractIsoDate(o.date);
        if (summary.startDate && iso < summary.startDate) return false;
        if (summary.endDate && iso > summary.endDate) return false;
        return true;
      })
      .forEach((o) => {
        const key = o.counter || 'Counter 1';
        if (!byCounter[key]) {
          byCounter[key] = { label: key, subLabel: 'POS Counter', count: 0, amount: 0 };
        }
        byCounter[key].count += 1;
        byCounter[key].amount += Number(o.total || 0);
      });
    const list = Object.values(byCounter).sort((a, b) => b.amount - a.amount);
    const base = list.reduce((s, r) => s + r.amount, 0);
    return list.map((r) => ({
      ...r,
      amount: Number(r.amount.toFixed(2)),
      sharePct: base > 0 ? Number(((r.amount / base) * 100).toFixed(1)) : 0,
    }));
  }, [activeReport, backendConnected, serverReport, summary, kpis, items, orders]);

  const sortedCategories = useMemo(
    () => sortBreakdownRows(summary.byCategory || [], breakdownSort),
    [summary.byCategory, breakdownSort]
  );
  const sortedPayments = useMemo(
    () => sortBreakdownRows(summary.byPaymentMode || [], breakdownSort),
    [summary.byPaymentMode, breakdownSort]
  );
  const sortedOrderModes = useMemo(
    () => sortBreakdownRows(summary.byOrderMode || [], breakdownSort),
    [summary.byOrderMode, breakdownSort]
  );
  const sortedGstSlabs = useMemo(
    () => sortBreakdownRows(summary.byGstSlab || [], breakdownSort, true),
    [summary.byGstSlab, breakdownSort]
  );
  const sortedTopItems = useMemo(
    () => sortBreakdownRows(summary.topItems || [], breakdownSort),
    [summary.topItems, breakdownSort]
  );

  const rawTodayOrders = useMemo(() => {
    if (
      backendConnected &&
      serverSummary?.filterType === 'today' &&
      Array.isArray(serverSummary.periodOrders)
    ) {
      return serverSummary.periodOrders;
    }
    return orders.filter(
      (o) => o.status !== 'Hold' && extractIsoDate(o.date) === currentIsoDate
    );
  }, [backendConnected, serverSummary, orders, currentIsoDate]);

  const sortedTodayOrders = useMemo(() => {
    const copy = [...rawTodayOrders];
    const dirFactor = todaySortDir === 'asc' ? 1 : -1;
    copy.sort((a, b) => {
      if (todaySortBy === 'total') {
        const diff = Number(a.total || 0) - Number(b.total || 0);
        if (diff !== 0) return diff * dirFactor;
      } else if (todaySortBy === 'items') {
        const aQty = (a.items || []).reduce((s, l) => s + Number(l.qty || 0), 0);
        const bQty = (b.items || []).reduce((s, l) => s + Number(l.qty || 0), 0);
        if (aQty !== bQty) return (aQty - bQty) * dirFactor;
      } else if (todaySortBy === 'customer') {
        const diff = String(a.customerName || '').localeCompare(String(b.customerName || ''));
        if (diff !== 0) return diff * dirFactor;
      } else if (todaySortBy === 'payment') {
        const diff = normalizePaymentLabel(a.paymentMethod).localeCompare(
          normalizePaymentLabel(b.paymentMethod)
        );
        if (diff !== 0) return diff * dirFactor;
      }
      return String(a.billNo || '').localeCompare(String(b.billNo || '')) * dirFactor;
    });
    return copy;
  }, [rawTodayOrders, todaySortBy, todaySortDir]);

  const todayTotals = useMemo(
    () =>
      sortedTodayOrders.reduce(
        (acc, ord) => {
          const itemQty = (ord.items || []).reduce((s, l) => s + Number(l.qty || 0), 0);
          acc.items += itemQty;
          acc.gst += Number(ord.gstTotal || 0);
          acc.total += Number(ord.total || 0);
          return acc;
        },
        { items: 0, gst: 0, total: 0 }
      ),
    [sortedTodayOrders]
  );

  const handleTodaySortHeader = (colKey) => {
    if (todaySortBy === colKey) {
      setTodaySortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setTodaySortBy(colKey);
      setTodaySortDir(colKey === 'customer' || colKey === 'payment' ? 'asc' : 'desc');
    }
  };

  const renderTodaySortIcon = (colKey) => {
    if (todaySortBy !== colKey) {
      return <i className="bi bi-arrow-down-up ms-1 opacity-50"></i>;
    }
    return todaySortDir === 'asc' ? (
      <i className="bi bi-sort-up ms-1 text-danger"></i>
    ) : (
      <i className="bi bi-sort-down ms-1 text-danger"></i>
    );
  };

  const exportCsv = () => {
    const primarySection =
      filterType === 'today'
        ? [
            "TODAY'S ORDERS & SALES",
            'Bill No,Time,Customer,Mode,Items,Payment Option,Paid,GST,Total',
            ...sortedTodayOrders.map((o) =>
              [
                o.billNo,
                `"${o.date}"`,
                `"${o.customerName}"`,
                o.mode,
                (o.items || []).length,
                `"${normalizePaymentLabel(o.paymentMethod)}"`,
                o.paid ? 'Paid' : 'Due',
                o.gstTotal,
                o.total,
              ].join(',')
            ),
          ]
        : [
            'DAY SALES SUMMARY',
            'Date,Bills,Items,Subtotal,Discount,GST,Cash,UPI,Card,Paid,Due,Avg Bill,Total Sales',
            ...dayRows.map((d) =>
              [
                d.date,
                d.billCount,
                d.itemCount,
                d.subtotal,
                d.discount,
                d.gstTotal,
                d.cashAmount,
                d.upiAmount,
                d.cardAmount,
                d.paidAmount,
                d.dueAmount,
                d.avgBill,
                d.totalSales,
              ].join(',')
            ),
          ];

    const lines = [
      `FreshMart POS — ${activeReport} (${summary.periodLabel})`,
      '',
      ...primarySection,
      '',
      'CATEGORY BREAKDOWN',
      'Category,Lines,Qty,Revenue,Share %',
      ...(summary.byCategory || []).map(
        (c) => `"${c.label}",${c.count},${c.qty},${c.amount},${c.sharePct}%`
      ),
      '',
      'PAYMENT MODE BREAKDOWN',
      'Payment Mode,Bills,Amount,Share %',
      ...(summary.byPaymentMode || []).map(
        (p) => `"${p.label}",${p.count},${p.amount},${p.sharePct}%`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeReport.toLowerCase().replace(/\s+/g, '-')}-${filterType}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const isSalesSummaryView = SALES_SUMMARY_LINKED_REPORTS.has(activeReport);
  const isLegacyUtilityReport = UTILITY_ONLY_REPORTS.has(activeReport);
  const isNoDataReport = !isSalesSummaryView && !isLegacyUtilityReport;
  const showSalesTable = isSalesSummaryView && (tableFilter === 'all' || tableFilter === 'sales');
  const showBreakdownSection =
    isSalesSummaryView &&
    (tableFilter === 'all' ||
      ['category', 'payment', 'order', 'gst', 'items'].includes(tableFilter));
  const activeSortBy = filterType === 'today' ? todaySortBy : sortBy;
  const activeSortDir = filterType === 'today' ? todaySortDir : sortDir;
  const todayDisplay = formatDisplayDate(currentIsoDate);

  if (isNoDataReport) {
    return (
      <div className="pos-page-shell">
        <div className="pos-counter-topbar">
          <div>
            <h4 className="mb-0 fw-semibold">{activeReport}</h4>
            <small className="text-muted">POS analytics &amp; reporting module</small>
          </div>
          {onSelectReport && (
            <button
              type="button"
              className="btn pos-btn-crimson btn-sm"
              onClick={() => onSelectReport('Sales Summary')}
            >
              <i className="bi bi-bar-chart-line me-1"></i> Go to Sales Summaries
            </button>
          )}
        </div>

        <div className="pos-ops-scroll">
          <div className="pos-sales-card p-5 text-center">
            <div className="mb-2 text-muted" style={{ fontSize: 40 }}>
              <i className="bi bi-inbox"></i>
            </div>
            <h5 className="fw-bold text-dark mb-1">No related data found</h5>
            <p className="text-muted small mb-3">
              No records or report metrics are currently available for{' '}
              <strong>{activeReport}</strong>.
            </p>
            {onSelectReport && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => onSelectReport('Sales Summary')}
              >
                <i className="bi bi-arrow-left me-1"></i> Open Sales Summaries
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pos-page-shell">
      <div className="pos-counter-topbar">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <div>
            <h4 className="mb-0 fw-semibold">
              {isLegacyUtilityReport ? activeReport : 'Sales Summaries'}
            </h4>
            <small className="text-muted">
              {isLegacyUtilityReport
                ? `${activeReport} metrics from live POS data`
                : filterType === 'today'
                ? "Today's 1-day orders with item edit, details view & payment update"
                : 'Day-wise sales register, period filters & detailed revenue breakdowns'}
            </small>
          </div>
          {activeReport !== 'Low Stock Summary' && (
            <span className="pos-period-badge">
              <i className="bi bi-calendar3 me-1"></i>
              {summary.periodLabel}
            </span>
          )}
        </div>

        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={exportCsv}>
          <i className="bi bi-download me-1"></i> Export CSV
        </button>
      </div>

      {/* Filter for all tables (Sales / Category / Payment / Order / GST / Top Items Breakdown) */}
      {isSalesSummaryView && (
        <div className="pos-report-pills" role="tablist" aria-label="Sales tables filter">
          {TABLE_FILTER_OPTIONS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tableFilter === tab.id}
              className={`pos-report-pill ${tableFilter === tab.id ? 'active' : ''}`}
              onClick={() => setTableFilter(tab.id)}
            >
              <i className={`bi ${tab.icon} me-1`}></i>
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="pos-ops-scroll">
        {/* Period Filter & Sorting Toolbar */}
        {activeReport !== 'Low Stock Summary' && (
          <div className="pos-sales-toolbar mb-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="pos-filter-segment" role="group" aria-label="Sales filter period">
              {[
                { id: 'today', label: 'Today', icon: 'bi-calendar-check' },
                { id: 'month', label: 'Monthly', icon: 'bi-calendar-month' },
                { id: 'year', label: 'Yearly', icon: 'bi-calendar-range' },
                { id: 'range', label: 'Custom Period', icon: 'bi-calendar2-week' },
                { id: 'all', label: 'All Time', icon: 'bi-infinity' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`pos-filter-tab ${filterType === opt.id ? 'active' : ''}`}
                  onClick={() => handleChangeFilterType(opt.id)}
                >
                  <i className={`bi ${opt.icon} me-1`}></i>
                  {opt.label}
                </button>
              ))}
            </div>

            {filterType === 'today' && (
              <span className="pos-period-badge">
                <i className="bi bi-clock-history me-1"></i>
                {todayDisplay.dateText} &middot; 1 Day Orders ({sortedTodayOrders.length})
              </span>
            )}

            {filterType === 'month' && (
              <div className="d-flex align-items-center gap-2">
                <PosSelect
                  ariaLabel="Filter Month"
                  value={selectedMonth}
                  options={MONTH_OPTIONS}
                  onChange={(val) => {
                    setSelectedDate('');
                    setSelectedMonth(Number(val));
                  }}
                />
                <PosSelect
                  ariaLabel="Filter Month Year"
                  value={selectedYear}
                  options={yearOptions.map((y) => ({ value: y, label: String(y) }))}
                  onChange={(val) => {
                    setSelectedDate('');
                    setSelectedYear(Number(val));
                  }}
                />
              </div>
            )}

            {filterType === 'year' && (
              <div className="d-flex align-items-center gap-2">
                <PosSelect
                  ariaLabel="Filter Year"
                  value={selectedYear}
                  options={yearOptions.map((y) => ({ value: y, label: String(y) }))}
                  onChange={(val) => {
                    setSelectedDate('');
                    setSelectedYear(Number(val));
                  }}
                />
              </div>
            )}

            {filterType === 'range' && (
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div className="d-flex align-items-center gap-1">
                  <span className="small text-muted fw-semibold">From</span>
                  <input
                    type="date"
                    aria-label="Start Date"
                    className="form-control form-control-sm"
                    value={startDate}
                    onChange={(e) => {
                      setSelectedDate('');
                      setStartDate(e.target.value);
                    }}
                  />
                </div>
                <div className="d-flex align-items-center gap-1">
                  <span className="small text-muted fw-semibold">To</span>
                  <input
                    type="date"
                    aria-label="End Date"
                    className="form-control form-control-sm"
                    value={endDate}
                    onChange={(e) => {
                      setSelectedDate('');
                      setEndDate(e.target.value);
                    }}
                  />
                </div>
                <div className="d-flex align-items-center gap-1">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm py-0 px-2"
                    onClick={() => applyRangePreset(7)}
                  >
                    Last 7d
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm py-0 px-2"
                    onClick={() => applyRangePreset(30)}
                  >
                    Last 30d
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm py-0 px-2"
                    onClick={() => applyRangePreset('this-month')}
                  >
                    This Month
                  </button>
                </div>
              </div>
            )}

            {filterType === 'all' && (
              <span className="small text-muted px-2">
                Showing all recorded dates ({yearOptions[yearOptions.length - 1] || currentYear}–
                {yearOptions[0] || currentYear})
              </span>
            )}
          </div>

            <div className="d-flex align-items-center gap-2 ms-auto">
              {isSalesSummaryView && (
                <>
                  <span className="small text-muted fw-semibold text-nowrap">
                    {filterType === 'today' ? "Sort Today's Orders:" : 'Sort Day Sales:'}
                  </span>
                  <PosSelect
                    ariaLabel={
                      filterType === 'today' ? "Sort Today's Orders By" : 'Sort Day Sales By'
                    }
                    value={activeSortBy}
                    options={filterType === 'today' ? TODAY_SORT_OPTIONS : SORT_OPTIONS}
                    onChange={(val) =>
                      filterType === 'today' ? setTodaySortBy(val) : setSortBy(val)
                    }
                    align="right"
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm text-nowrap"
                    onClick={() =>
                      filterType === 'today'
                        ? setTodaySortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
                        : setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
                    }
                    title="Toggle sort direction"
                  >
                    <i
                      className={`bi ${
                        activeSortDir === 'asc' ? 'bi-sort-up' : 'bi-sort-down'
                      } me-1`}
                    ></i>
                    {activeSortDir === 'asc' ? 'Asc' : 'Desc'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* KPI Cards */}
        {isSalesSummaryView && (
          <div className="row g-3 mb-3">
          <div className="col-6 col-xl-3">
            <div className="pos-kpi-card pos-kpi-accent-crimson">
              <div className="d-flex justify-content-between align-items-start">
                <small className="text-muted fw-semibold">Gross Sales ({summary.periodLabel})</small>
                <i className="bi bi-currency-rupee text-danger"></i>
              </div>
              <div className="fs-4 fw-bold text-dark pos-num mt-1">
                {formatMoney(kpis.grossSales)}
              </div>
              <div className="small text-muted mt-1">
                Avg {formatCompactMoney(kpis.avgDailySales)} / day across {kpis.activeDays} days
              </div>
            </div>
          </div>

          <div className="col-6 col-xl-3">
            <div className="pos-kpi-card pos-kpi-accent-blue">
              <div className="d-flex justify-content-between align-items-start">
                <small className="text-muted fw-semibold">Bills &amp; Units Sold</small>
                <i className="bi bi-receipt text-primary"></i>
              </div>
              <div className="fs-4 fw-bold text-dark pos-num mt-1">{kpis.totalBills} Bills</div>
              <div className="small text-muted mt-1">
                {kpis.totalItemsSold} items &middot; Net {formatCompactMoney(kpis.netSales)}
              </div>
            </div>
          </div>

          <div className="col-6 col-xl-3">
            <div className="pos-kpi-card pos-kpi-accent-amber">
              <div className="d-flex justify-content-between align-items-start">
                <small className="text-muted fw-semibold">Avg Basket &amp; Discounts</small>
                <i className="bi bi-basket2 text-warning"></i>
              </div>
              <div className="fs-4 fw-bold text-dark pos-num mt-1">
                {formatMoney(kpis.avgBasketValue)}
              </div>
              <div className="small text-muted mt-1">
                Discounts: {formatMoney(kpis.totalDiscount)}
              </div>
            </div>
          </div>

          <div className="col-6 col-xl-3">
            <div className="pos-kpi-card pos-kpi-accent-green">
              <div className="d-flex justify-content-between align-items-start">
                <small className="text-muted fw-semibold">Collected &amp; GST</small>
                <i className="bi bi-shield-check text-success"></i>
              </div>
              <div className="fs-4 fw-bold text-dark pos-num mt-1">
                {formatMoney(kpis.paidTotal)}
              </div>
              <div className="small text-muted mt-1">
                GST {formatMoney(kpis.gstCollected)}
                {Number(kpis.dueTotal || 0) > 0 && (
                  <span className="text-warning fw-semibold">
                    {' '}
                    &middot; Due {formatMoney(kpis.dueTotal)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        {isLegacyUtilityReport && (
          <div className="mb-3">
            <BreakdownTableCard
              title={`${activeReport} Breakdown`}
              icon="bi-bar-chart-steps"
              rows={sortBreakdownRows(focusedRows, breakdownSort)}
              primaryHeader={activeReport.replace(' Summary', '')}
              countHeader={focusedRows.some((r) => r.count != null) ? 'Count' : null}
              amountHeader={activeReport === 'Low Stock Summary' ? 'Stock Left' : 'Amount'}
              accentColor={activeReport === 'Low Stock Summary' ? '#d97706' : '#a61d24'}
              unitCount={activeReport === 'Low Stock Summary'}
              emptyText="No related data found."
            />
          </div>
        )}

        {/* Section 1: Today's Orders/Sales Table (1 Day) OR Multi-Day Sales Summary Table */}
        {showSalesTable && filterType === 'today' && (
          <div className="pos-sales-card mb-4">
            <div className="pos-sales-card-header flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="pos-breakdown-icon" style={{ color: '#a61d24' }}>
                  <i className="bi bi-calendar-check"></i>
                </span>
                <div>
                  <h6 className="mb-0 fw-bold">Today&apos;s Orders &amp; Sales ({todayDisplay.dateText})</h6>
                  <small className="text-muted">
                    1-day live orders &middot; View details, edit order items, or update payment option
                  </small>
                </div>
              </div>
              <span className="badge text-bg-light border text-dark">
                {sortedTodayOrders.length}{' '}
                {sortedTodayOrders.length === 1 ? 'Order' : 'Orders'}
              </span>
            </div>

            {sortedTodayOrders.length === 0 ? (
              <div className="p-4 text-center text-muted small">
                No sales orders recorded for today (<strong>{todayDisplay.dateText}</strong>) yet.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 pos-sales-table">
                  <thead>
                    <tr>
                      <th className={todaySortBy === 'time' ? 'pos-th-active' : ''}>
                        <button
                          type="button"
                          className="pos-sort-header-btn"
                          onClick={() => handleTodaySortHeader('time')}
                        >
                          Bill &amp; Time {renderTodaySortIcon('time')}
                        </button>
                      </th>
                      <th className={todaySortBy === 'customer' ? 'pos-th-active' : ''}>
                        <button
                          type="button"
                          className="pos-sort-header-btn"
                          onClick={() => handleTodaySortHeader('customer')}
                        >
                          Customer {renderTodaySortIcon('customer')}
                        </button>
                      </th>
                      <th className={todaySortBy === 'items' ? 'pos-th-active' : ''}>
                        <button
                          type="button"
                          className="pos-sort-header-btn"
                          onClick={() => handleTodaySortHeader('items')}
                        >
                          Order List {renderTodaySortIcon('items')}
                        </button>
                      </th>
                      <th className={todaySortBy === 'payment' ? 'pos-th-active' : ''}>
                        <button
                          type="button"
                          className="pos-sort-header-btn"
                          onClick={() => handleTodaySortHeader('payment')}
                        >
                          Payment Option {renderTodaySortIcon('payment')}
                        </button>
                      </th>
                      <th className={`text-end ${todaySortBy === 'total' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-end"
                          onClick={() => handleTodaySortHeader('total')}
                        >
                          Total {renderTodaySortIcon('total')}
                        </button>
                      </th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedTodayOrders.map((ord) => {
                      const itemsList = ord.items || [];
                      const itemQtySum = itemsList.reduce((s, l) => s + Number(l.qty || 0), 0);
                      const itemsPreview = itemsList
                        .slice(0, 2)
                        .map((l) => `${l.name} ×${l.qty}`)
                        .join(', ');
                      const extraCount = itemsList.length > 2 ? ` +${itemsList.length - 2}` : '';
                      const payLabel = normalizePaymentLabel(ord.paymentMethod);

                      return (
                        <tr key={ord.billNo}>
                          <td>
                            <div className="fw-bold text-dark">{ord.billNo}</div>
                            <div className="pos-cell-sub">
                              {extractTimeText(ord.date)} &middot; {ord.counter} &middot; {ord.mode}
                            </div>
                          </td>
                          <td>
                            <div className="fw-semibold text-dark">{ord.customerName}</div>
                            {ord.customerPhone && (
                              <div className="pos-cell-sub">{ord.customerPhone}</div>
                            )}
                          </td>
                          <td>
                            <div className="d-flex align-items-center gap-1">
                              <span className="badge rounded-pill text-bg-light border text-dark pos-num">
                                {Number(itemQtySum.toFixed(2))} qty
                              </span>
                              <span className="text-truncate" style={{ maxWidth: 165 }}>
                                {itemsPreview}
                                {extraCount}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="d-flex flex-wrap align-items-center gap-1">
                              <span className={`pos-mix-pill ${getPaymentPillClass(ord.paymentMethod)}`}>
                                {payLabel}
                              </span>
                              <span
                                className={`badge ${
                                  ord.paid
                                    ? 'text-bg-success'
                                    : ord.status === 'Token Issued'
                                    ? 'text-bg-primary'
                                    : 'text-bg-warning text-dark'
                                }`}
                              >
                                {ord.paid
                                  ? 'Paid'
                                  : Number(ord.dueAmount || 0) > 0
                                  ? `Due ${formatCompactMoney(ord.dueAmount)}`
                                  : ord.status}
                              </span>
                            </div>
                          </td>
                          <td className="text-end">
                            <div className="fw-bold text-dark pos-num">{formatMoney(ord.total)}</div>
                            <div className="pos-cell-sub pos-num">
                              GST {formatMoney(ord.gstTotal)}
                            </div>
                          </td>
                          <td className="text-end text-nowrap">
                            <div className="d-inline-flex gap-1">
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm py-0 px-2"
                                aria-label={`View ${ord.billNo}`}
                                title="View order details"
                                onClick={() => onViewOrderDetails?.(ord)}
                              >
                                <i className="bi bi-eye me-1"></i>View
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm py-0 px-2"
                                aria-label={`Edit ${ord.billNo}`}
                                title="Edit order list details"
                                onClick={() => onEditOrderDetails?.(ord)}
                              >
                                <i className="bi bi-pencil-square me-1"></i>Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm py-0 px-2"
                                aria-label={`Update Payment ${ord.billNo}`}
                                title="Update payment option"
                                onClick={() => onOpenPaymentUpdate?.(ord)}
                              >
                                <i className="bi bi-credit-card me-1"></i>Pay
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="fw-bold">Today Total ({sortedTodayOrders.length})</td>
                      <td></td>
                      <td className="fw-bold pos-num">
                        {Number(todayTotals.items.toFixed(2))} total qty
                      </td>
                      <td className="fw-semibold text-muted small">
                        GST {formatMoney(todayTotals.gst)}
                      </td>
                      <td className="text-end fw-bold text-danger pos-num">
                        {formatMoney(todayTotals.total)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        )}

        {showSalesTable && filterType !== 'today' && (
          <div className="pos-sales-card mb-4">
            <div className="pos-sales-card-header flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="pos-breakdown-icon" style={{ color: '#a61d24' }}>
                  <i className="bi bi-table"></i>
                </span>
                <div>
                  <h6 className="mb-0 fw-bold">Day Sales Summary</h6>
                  <small className="text-muted">
                    Click any column heading to sort &middot; Click a day row to inspect its breakdown
                  </small>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                {selectedDate && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger py-0 px-2"
                    onClick={() => setSelectedDate('')}
                  >
                    <i className="bi bi-x-circle me-1"></i>
                    Day Filter: {selectedDate} (Clear)
                  </button>
                )}
                <span className="badge text-bg-light border text-dark">
                  {dayRows.length} {dayRows.length === 1 ? 'Day' : 'Days'}
                </span>
              </div>
            </div>

            {dayRows.length === 0 ? (
              <div className="p-4 text-center text-muted small">
                No sales orders recorded for <strong>{summary.periodLabel}</strong>. Try switching to
                another month, year, or custom date range.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 pos-sales-table">
                  <thead>
                    <tr>
                      <th className={sortBy === 'date' ? 'pos-th-active' : ''}>
                        <button
                          type="button"
                          className="pos-sort-header-btn"
                          onClick={() => handleSortHeader('date')}
                        >
                          Date {renderSortIcon('date')}
                        </button>
                      </th>
                      <th className={`text-center ${sortBy === 'bills' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-center"
                          onClick={() => handleSortHeader('bills')}
                        >
                          Bills {renderSortIcon('bills')}
                        </button>
                      </th>
                      <th className={`text-center ${sortBy === 'items' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-center"
                          onClick={() => handleSortHeader('items')}
                        >
                          Items {renderSortIcon('items')}
                        </button>
                      </th>
                      <th className={`text-end ${sortBy === 'subtotal' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-end"
                          onClick={() => handleSortHeader('subtotal')}
                        >
                          Subtotal {renderSortIcon('subtotal')}
                        </button>
                      </th>
                      <th className={`text-end ${sortBy === 'discount' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-end"
                          onClick={() => handleSortHeader('discount')}
                        >
                          Disc. {renderSortIcon('discount')}
                        </button>
                      </th>
                      <th className={`text-end ${sortBy === 'gst' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-end"
                          onClick={() => handleSortHeader('gst')}
                        >
                          GST {renderSortIcon('gst')}
                        </button>
                      </th>
                      <th>Payment &amp; Status</th>
                      <th className={`text-end ${sortBy === 'avgBill' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-end"
                          onClick={() => handleSortHeader('avgBill')}
                        >
                          Avg Bill {renderSortIcon('avgBill')}
                        </button>
                      </th>
                      <th className={`text-end ${sortBy === 'total' ? 'pos-th-active' : ''}`}>
                        <button
                          type="button"
                          className="pos-sort-header-btn justify-content-end"
                          onClick={() => handleSortHeader('total')}
                        >
                          Day Sales {renderSortIcon('total')}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayRows.map((day) => {
                      const isSelected = selectedDate === day.date;
                      const fmt = formatDisplayDate(day.date);
                      const pctOfPeak = Math.max(
                        6,
                        Math.round((Number(day.totalSales || 0) / maxDaySales) * 100)
                      );
                      const hasCash = Number(day.cashAmount || 0) > 0;
                      const hasUpi = Number(day.upiAmount || 0) > 0;
                      const hasCard = Number(day.cardAmount || 0) > 0;

                      return (
                        <tr
                          key={day.date}
                          className={`pos-day-row ${isSelected ? 'selected' : ''}`}
                          onClick={() =>
                            setSelectedDate((prev) => (prev === day.date ? '' : day.date))
                          }
                          title="Click to filter breakdown for this day"
                        >
                          <td>
                            <div className="fw-semibold text-dark">{fmt.dateText}</div>
                            <div className="pos-cell-sub">
                              {fmt.weekday} &middot; {day.topMode}
                            </div>
                          </td>
                          <td className="text-center">
                            <span className="badge rounded-pill text-bg-light border text-dark pos-num">
                              {day.billCount}
                            </span>
                          </td>
                          <td className="text-center fw-medium pos-num">{day.itemCount}</td>
                          <td className="text-end pos-num">{formatMoney(day.subtotal)}</td>
                          <td className="text-end pos-num text-muted">
                            {Number(day.discount || 0) > 0 ? formatMoney(day.discount) : '—'}
                          </td>
                          <td className="text-end pos-num">{formatMoney(day.gstTotal)}</td>
                          <td>
                            <div className="d-flex flex-wrap align-items-center gap-1">
                              {hasCash && (
                                <span className="pos-mix-pill mix-cash">
                                  Cash {formatCompactMoney(day.cashAmount)}
                                </span>
                              )}
                              {hasUpi && (
                                <span className="pos-mix-pill mix-upi">
                                  UPI {formatCompactMoney(day.upiAmount)}
                                </span>
                              )}
                              {hasCard && (
                                <span className="pos-mix-pill mix-card">
                                  Card {formatCompactMoney(day.cardAmount)}
                                </span>
                              )}
                              {!hasCash && !hasUpi && !hasCard && (
                                <span className="pos-mix-pill mix-due">Unpaid</span>
                              )}
                              {Number(day.dueAmount || 0) > 0 ? (
                                <span className="badge text-bg-warning text-dark">
                                  Due {formatCompactMoney(day.dueAmount)}
                                </span>
                              ) : (
                                <span className="badge text-bg-success">Paid</span>
                              )}
                            </div>
                          </td>
                          <td className="text-end pos-num text-secondary">
                            {formatMoney(day.avgBill)}
                          </td>
                          <td className="text-end">
                            <div className="fw-bold text-dark pos-num">
                              {formatMoney(day.totalSales)}
                            </div>
                            <div className="pos-day-bar-track ms-auto mt-1">
                              <div
                                className="pos-day-bar-fill"
                                style={{ width: `${pctOfPeak}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="fw-bold">Period Total ({dayRows.length}d)</td>
                      <td className="text-center fw-bold pos-num">{dayTotals.bills}</td>
                      <td className="text-center fw-bold pos-num">
                        {Number(dayTotals.items.toFixed(2))}
                      </td>
                      <td className="text-end fw-bold pos-num">
                        {formatMoney(dayTotals.subtotal)}
                      </td>
                      <td className="text-end fw-bold pos-num">
                        {formatMoney(dayTotals.discount)}
                      </td>
                      <td className="text-end fw-bold pos-num">{formatMoney(dayTotals.gst)}</td>
                      <td>
                        <div className="d-flex flex-wrap align-items-center gap-1">
                          {dayTotals.cash > 0 && (
                            <span className="pos-mix-pill mix-cash">
                              Cash {formatCompactMoney(dayTotals.cash)}
                            </span>
                          )}
                          {dayTotals.upi > 0 && (
                            <span className="pos-mix-pill mix-upi">
                              UPI {formatCompactMoney(dayTotals.upi)}
                            </span>
                          )}
                          {dayTotals.card > 0 && (
                            <span className="pos-mix-pill mix-card">
                              Card {formatCompactMoney(dayTotals.card)}
                            </span>
                          )}
                          <span
                            className={`badge ${
                              dayTotals.due > 0 ? 'text-bg-warning text-dark' : 'text-bg-success'
                            }`}
                          >
                            {dayTotals.due > 0
                              ? `Due ${formatCompactMoney(dayTotals.due)}`
                              : 'All Paid'}
                          </span>
                        </div>
                      </td>
                      <td className="text-end fw-bold pos-num">
                        {formatMoney(
                          dayTotals.bills > 0 ? dayTotals.total / dayTotals.bills : 0
                        )}
                      </td>
                      <td className="text-end fw-bold text-danger pos-num">
                        {formatMoney(dayTotals.total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Section 2: Sales Summary Breakdown Thereafter (or Focused Breakdown Pill) */}
        {showBreakdownSection && (
          <div className="pos-breakdown-section">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h5 className="mb-0 fw-bold">Sales Summary Breakdown</h5>
                <span className="pos-period-badge">
                  {selectedDate && filterType !== 'today'
                    ? `Day Breakdown: ${formatDisplayDate(selectedDate).dateText}`
                    : `Period: ${summary.periodLabel}`}
                </span>
                {selectedDate && filterType !== 'today' && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm py-0 px-2"
                    onClick={() => setSelectedDate('')}
                  >
                    Show Full Period Breakdown
                  </button>
                )}
              </div>

              <div className="d-flex align-items-center gap-2">
                <span className="small text-muted fw-semibold">Sort Breakdown:</span>
                <PosSelect
                  ariaLabel="Sort Sales Breakdown"
                  value={breakdownSort}
                  options={BREAKDOWN_SORT_OPTIONS}
                  onChange={(val) => setBreakdownSort(val)}
                  align="right"
                />
              </div>
            </div>

            <div className="row g-3">
              {(tableFilter === 'all' || tableFilter === 'category') && (
                <div className={tableFilter === 'category' ? 'col-12' : 'col-12 col-xl-6'}>
                  <BreakdownTableCard
                    title="Category Sales Breakdown"
                    icon="bi-tags"
                    rows={sortedCategories}
                    primaryHeader="Category"
                    countHeader="Lines"
                    showQty
                    amountHeader="Revenue"
                    accentColor="#a61d24"
                  />
                </div>
              )}
              {(tableFilter === 'all' || tableFilter === 'payment') && (
                <div className={tableFilter === 'payment' ? 'col-12' : 'col-12 col-xl-6'}>
                  <BreakdownTableCard
                    title="Payment Mode Breakdown"
                    icon="bi-credit-card-2-front"
                    rows={sortedPayments}
                    primaryHeader="Payment Mode"
                    countHeader="Bills"
                    amountHeader="Amount"
                    accentColor="#0d6efd"
                  />
                </div>
              )}
              {(tableFilter === 'all' || tableFilter === 'order') && (
                <div className={tableFilter === 'order' ? 'col-12' : 'col-12 col-xl-6'}>
                  <BreakdownTableCard
                    title="Order Channel Breakdown"
                    icon="bi-shop-window"
                    rows={sortedOrderModes}
                    primaryHeader="Order Mode"
                    countHeader="Bills"
                    amountHeader="Revenue"
                    accentColor="#198754"
                  />
                </div>
              )}
              {(tableFilter === 'all' || tableFilter === 'gst') && (
                <div className={tableFilter === 'gst' ? 'col-12' : 'col-12 col-xl-6'}>
                  <BreakdownTableCard
                    title="GST & Tax Slab Breakdown"
                    icon="bi-percent"
                    rows={sortedGstSlabs}
                    primaryHeader="GST Slab"
                    countHeader="Lines"
                    amountHeader="GST Tax"
                    accentColor="#d97706"
                  />
                </div>
              )}
              {(tableFilter === 'all' || tableFilter === 'items') && (
                <div className="col-12">
                  <BreakdownTableCard
                    title="Top Selling Items Breakdown"
                    icon="bi-basket2"
                    rows={sortedTopItems}
                    primaryHeader="Product"
                    countHeader="Orders"
                    showQty
                    amountHeader="Revenue"
                    accentColor="#6f42c1"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
