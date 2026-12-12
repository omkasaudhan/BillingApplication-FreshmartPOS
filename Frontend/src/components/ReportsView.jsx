import { useState, useEffect, useMemo } from 'react';
import { REPORT_TYPES } from '../data/groceryData';
import { posApi } from '../api/posApi';

export default function ReportsView({
  activeReport,
  onSelectReport,
  orders,
  items,
  backendConnected = false,
}) {
  const [serverReport, setServerReport] = useState(null);

  useEffect(() => {
    if (!backendConnected) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await posApi.getReport(activeReport);
        if (!cancelled) {
          setServerReport(data);
        }
      } catch {
        if (!cancelled) {
          setServerReport(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeReport, backendConnected, orders, items]);

  const localAnalytics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Hold');
    const totalSales = validOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalGst = validOrders.reduce((sum, o) => sum + Number(o.gstTotal), 0);
    const totalDiscount = validOrders.reduce((sum, o) => sum + Number(o.discount || 0), 0);
    const avgBill = validOrders.length > 0 ? totalSales / validOrders.length : 0;

    const itemMap = {};
    items.forEach((it) => {
      itemMap[it.id] = it;
    });

    const byCategory = {};
    const byItem = {};
    const byPayment = {};
    const byCounter = {};
    const byGstSlab = { '0%': 0, '5%': 0, '12%': 0, '18%': 0 };

    validOrders.forEach((order) => {
      byPayment[order.paymentMethod] = (byPayment[order.paymentMethod] || 0) + Number(order.total);
      byCounter[order.counter] = (byCounter[order.counter] || 0) + Number(order.total);

      order.items.forEach((line) => {
        const cat = itemMap[line.id]?.category || 'General';
        const lineAmt = Number(line.price) * Number(line.qty);
        const lineGst = (lineAmt * Number(line.gstRate || 0)) / 100;
        byCategory[cat] = (byCategory[cat] || 0) + lineAmt;
        if (!byItem[line.name]) {
          byItem[line.name] = { name: line.name, qty: 0, revenue: 0 };
        }
        byItem[line.name].qty += Number(line.qty);
        byItem[line.name].revenue += lineAmt;
        const slabKey = `${line.gstRate || 0}%`;
        byGstSlab[slabKey] = (byGstSlab[slabKey] || 0) + lineGst;
      });
    });

    const lowStockItems = items.filter((i) => Number(i.stock) <= Number(i.minStock));

    return {
      totalSales,
      totalBills: validOrders.length,
      avgBill,
      totalGst,
      totalDiscount,
      byCategory: Object.entries(byCategory).map(([label, value]) => ({ label, value })),
      byItem: Object.values(byItem).sort((a, b) => b.revenue - a.revenue),
      byPayment: Object.entries(byPayment).map(([label, value]) => ({ label, value })),
      byCounter: Object.entries(byCounter).map(([label, value]) => ({ label, value })),
      byGstSlab: Object.entries(byGstSlab).map(([label, value]) => ({ label: `GST ${label}`, value: Number(value.toFixed(2)) })),
      lowStockItems,
    };
  }, [orders, items]);

  const localRows = useMemo(() => {
    switch (activeReport) {
      case 'Item Summary':
        return localAnalytics.byItem.map((i) => ({ label: `${i.name} (Qty: ${i.qty})`, value: i.revenue }));
      case 'Payment Mode Summary':
        return localAnalytics.byPayment;
      case 'Counter Summary':
        return localAnalytics.byCounter;
      case 'GST & Tax Summary':
        return localAnalytics.byGstSlab;
      case 'Low Stock Summary':
        return localAnalytics.lowStockItems.map((i) => ({
          label: `${i.name} (${i.category}) — Min ${i.minStock}`,
          value: Number(i.stock),
          unitCount: true,
        }));
      case 'Discount Summary':
        return [
          { label: 'Total Bill Discounts Applied', value: localAnalytics.totalDiscount },
          { label: 'Net Sales After Discount', value: localAnalytics.totalSales },
        ];
      default:
        return localAnalytics.byCategory;
    }
  }, [activeReport, localAnalytics]);

  const activeData =
    backendConnected && serverReport && serverReport.reportType === activeReport
      ? {
          totalSales: Number(serverReport.grossSales),
          totalBills: serverReport.totalBills,
          avgBill: Number(serverReport.avgBasketValue),
          totalGst: Number(serverReport.gstCollected),
          rows: serverReport.rows.map((r) => ({
            label: r.label,
            value: Number(r.value),
            unitCount: r.unitCount,
          })),
        }
      : {
          totalSales: localAnalytics.totalSales,
          totalBills: localAnalytics.totalBills,
          avgBill: localAnalytics.avgBill,
          totalGst: localAnalytics.totalGst,
          rows: localRows,
        };

  const maxValue = Math.max(1, ...activeData.rows.map((r) => r.value));

  const exportCsv = () => {
    const header = `Metric,Value\n`;
    const body = activeData.rows.map((r) => `"${r.label}",${r.value}`).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeReport.toLowerCase().replace(/\s+/g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pos-page-shell">
      <div className="pos-counter-topbar">
        <div>
          <h4 className="mb-0 fw-semibold">{activeReport}</h4>
          <small className="text-muted">Live shift analytics computed from POS bills &amp; stock</small>
        </div>

        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={exportCsv}>
          <i className="bi bi-download me-1"></i> Export CSV
        </button>
      </div>

      <div className="pos-report-pills">
        {REPORT_TYPES.map((rep) => (
          <button
            key={rep}
            type="button"
            className={`pos-report-pill ${activeReport === rep ? 'active' : ''}`}
            onClick={() => onSelectReport(rep)}
          >
            {rep}
          </button>
        ))}
      </div>

      <div className="pos-ops-scroll">
        <div className="row g-3 mb-3">
          <div className="col-6 col-md-3">
            <div className="pos-kpi-card">
              <small className="text-muted">Gross Sales</small>
              <div className="fs-4 fw-bold text-dark">₹{activeData.totalSales.toFixed(0)}</div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="pos-kpi-card">
              <small className="text-muted">Total Bills</small>
              <div className="fs-4 fw-bold text-dark">{activeData.totalBills}</div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="pos-kpi-card">
              <small className="text-muted">Avg Basket Value</small>
              <div className="fs-4 fw-bold text-dark">₹{activeData.avgBill.toFixed(0)}</div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="pos-kpi-card">
              <small className="text-muted">GST Collected</small>
              <div className="fs-4 fw-bold text-dark">₹{activeData.totalGst.toFixed(2)}</div>
            </div>
          </div>
        </div>

        <div className="bg-white border rounded-2 p-3">
          <h6 className="fw-bold mb-3">{activeReport} Breakdown</h6>
          {activeData.rows.length === 0 ? (
            <p className="text-muted small mb-0">No records recorded yet for this report.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {activeData.rows.map((row) => {
                const pct = Math.round((row.value / maxValue) * 100);
                return (
                  <div key={row.label}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">{row.label}</span>
                      <span className="fw-bold">
                        {row.unitCount ? `${row.value} left` : `₹${row.value.toFixed(2)}`}
                      </span>
                    </div>
                    <div className="progress" style={{ height: 10 }}>
                      <div
                        className="progress-bar"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: row.unitCount ? '#d97706' : '#a61d24',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
