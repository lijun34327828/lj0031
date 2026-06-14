import { useState } from 'react';
import {
  FileSpreadsheet,
  Package,
  BarChart3,
  Download,
  Calendar,
  FileJson,
  FileText,
  Loader2,
} from 'lucide-react';
import { exportApi } from '@/lib/api';
import { cn } from '@/lib/utils';

type ExportFormat = 'csv' | 'json';

function getDateStamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ExportData() {
  const [ordersFormat, setOrdersFormat] = useState<ExportFormat>('csv');
  const [ordersStartDate, setOrdersStartDate] = useState('');
  const [ordersEndDate, setOrdersEndDate] = useState('');
  const [salesStartDate, setSalesStartDate] = useState('');
  const [salesEndDate, setSalesEndDate] = useState('');
  const [exportingOrders, setExportingOrders] = useState(false);
  const [exportingInventory, setExportingInventory] = useState(false);
  const [exportingSales, setExportingSales] = useState(false);

  const handleExportOrders = async () => {
    setExportingOrders(true);
    try {
      const blob = await exportApi.exportOrders(
        ordersFormat,
        ordersStartDate || undefined,
        ordersEndDate || undefined
      );
      const stamp = getDateStamp();
      const ext = ordersFormat;
      const filename = `orders_${stamp}.${ext}`;
      downloadBlob(blob, filename);
    } catch (error) {
      console.error('导出订单失败:', error);
      alert('导出失败');
    } finally {
      setExportingOrders(false);
    }
  };

  const handleExportInventory = async () => {
    setExportingInventory(true);
    try {
      const blob = await exportApi.exportInventory();
      const stamp = getDateStamp();
      const filename = `inventory_${stamp}.csv`;
      downloadBlob(blob, filename);
    } catch (error) {
      console.error('导出库存失败:', error);
      alert('导出失败');
    } finally {
      setExportingInventory(false);
    }
  };

  const handleExportSales = async () => {
    if (!salesStartDate || !salesEndDate) {
      alert('请选择日期范围');
      return;
    }
    setExportingSales(true);
    try {
      const blob = await exportApi.exportSales(salesStartDate, salesEndDate);
      const stamp = getDateStamp();
      const filename = `sales_${stamp}.csv`;
      downloadBlob(blob, filename);
    } catch (error) {
      console.error('导出销售数据失败:', error);
      alert('导出失败');
    } finally {
      setExportingSales(false);
    }
  };

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl md:text-4xl font-bold gold-text mb-2">
          数据导出
        </h1>
        <p className="text-ivory/60">导出订单、库存、销售等业务数据</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-warm-gold/15 flex items-center justify-center">
              <FileSpreadsheet className="w-6 h-6 text-warm-gold" />
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-ivory">
                订单数据导出
              </h3>
              <p className="text-ivory/50 text-sm">导出所有订单信息</p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-ivory/80 text-sm mb-2 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                日期范围（可选）
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={ordersStartDate}
                  onChange={(e) => setOrdersStartDate(e.target.value)}
                  className="input-field text-sm flex-1"
                />
                <span className="text-ivory/40">至</span>
                <input
                  type="date"
                  value={ordersEndDate}
                  onChange={(e) => setOrdersEndDate(e.target.value)}
                  className="input-field text-sm flex-1"
                />
              </div>
            </div>

            <div>
              <label className="block text-ivory/80 text-sm mb-2">导出格式</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="ordersFormat"
                    value="csv"
                    checked={ordersFormat === 'csv'}
                    onChange={() => setOrdersFormat('csv')}
                    className="w-4 h-4 accent-warm-gold"
                  />
                  <FileText className="w-4 h-4 text-ivory/60" />
                  <span className="text-ivory">CSV</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="ordersFormat"
                    value="json"
                    checked={ordersFormat === 'json'}
                    onChange={() => setOrdersFormat('json')}
                    className="w-4 h-4 accent-warm-gold"
                  />
                  <FileJson className="w-4 h-4 text-ivory/60" />
                  <span className="text-ivory">JSON</span>
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-warm-gold/10">
              <p className="text-ivory/50 text-sm mb-4">
                说明：导出所有订单信息、商品明细、收货地址等。
              </p>
              <button
                onClick={handleExportOrders}
                disabled={exportingOrders}
                className={cn(
                  'w-full btn-gold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2'
                )}
              >
                {exportingOrders ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    导出中...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    导出订单
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-warm-gold/15 flex items-center justify-center">
              <Package className="w-6 h-6 text-warm-gold" />
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-ivory">
                库存数据导出
              </h3>
              <p className="text-ivory/50 text-sm">导出所有配件库存</p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="flex-1 flex flex-col justify-center">
              <div className="p-4 bg-ink-light/30 rounded-lg mb-4">
                <p className="text-ivory/70 text-sm mb-1">导出内容</p>
                <ul className="text-ivory/50 text-sm space-y-1 list-disc list-inside">
                  <li>配件ID、名称、分类</li>
                  <li>价格、库存数量</li>
                  <li>库存预警状态</li>
                  <li>创建/更新时间</li>
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-warm-gold/10">
              <p className="text-ivory/50 text-sm mb-4">
                说明：导出所有配件库存信息，含分类、价格、库存、预警状态。
              </p>
              <button
                onClick={handleExportInventory}
                disabled={exportingInventory}
                className={cn(
                  'w-full btn-gold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2'
                )}
              >
                {exportingInventory ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    导出中...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    导出库存
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-warm-gold/15 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-warm-gold" />
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-ivory">
                销售数据导出
              </h3>
              <p className="text-ivory/50 text-sm">按日期汇总销售数据</p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-ivory/80 text-sm mb-2 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                日期范围 <span className="text-red-400">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={salesStartDate}
                  onChange={(e) => setSalesStartDate(e.target.value)}
                  className="input-field text-sm flex-1"
                />
                <span className="text-ivory/40">至</span>
                <input
                  type="date"
                  value={salesEndDate}
                  onChange={(e) => setSalesEndDate(e.target.value)}
                  className="input-field text-sm flex-1"
                />
              </div>
            </div>

            <div className="flex-1">
              <div className="p-4 bg-ink-light/30 rounded-lg">
                <p className="text-ivory/70 text-sm mb-1">导出内容</p>
                <ul className="text-ivory/50 text-sm space-y-1 list-disc list-inside">
                  <li>日期、销售额、订单数</li>
                  <li>商品销量排行</li>
                  <li>分类销售统计</li>
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-warm-gold/10">
              <p className="text-ivory/50 text-sm mb-4">
                说明：按日期汇总销售额、订单数、商品销量排行。
              </p>
              <button
                onClick={handleExportSales}
                disabled={exportingSales}
                className={cn(
                  'w-full btn-gold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2'
                )}
              >
                {exportingSales ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    导出中...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    导出销售
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
