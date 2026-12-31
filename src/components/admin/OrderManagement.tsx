import { useState, useEffect } from 'react';
import { Package, ChevronDown, ChevronUp, RotateCcw, Truck, RefreshCw, ExternalLink, X, CreditCard as Edit3, Box } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface OrderItem {
  id: string;
  toy_name: string;
  toy_image_url: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface Order {
  id: string;
  user_id: string;
  status: string;
  payment_method: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  coupon_code: string | null;
  delivery_name: string;
  delivery_phone: string;
  delivery_address_line1: string;
  delivery_address_line2: string | null;
  delivery_city: string;
  delivery_state: string;
  delivery_pincode: string;
  created_at: string;
  delhivery_waybill: string | null;
  delhivery_shipment_id: string | null;
  delhivery_status: string | null;
  delhivery_error: string | null;
  order_items: OrderItem[];
}

interface ReturnRequest {
  id: string;
  order_id: string;
  order_item_id: string;
  toy_id: string;
  type: string;
  reason: string;
  status: string;
}

const STATUSES = ['Pending', 'Confirmed', 'Shipped', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled', 'RTO'];

const statusColors: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Confirmed: 'bg-blue-100 text-blue-800',
  Shipped: 'bg-purple-100 text-purple-800',
  'In Transit': 'bg-indigo-100 text-indigo-800',
  'Out for Delivery': 'bg-cyan-100 text-cyan-800',
  Delivered: 'bg-green-100 text-green-800',
  Cancelled: 'bg-red-100 text-red-800',
  RTO: 'bg-orange-100 text-orange-800',
  Paid: 'bg-emerald-100 text-emerald-800',
  'Awaiting Payment': 'bg-amber-100 text-amber-800',
};

export default function OrderManagement() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [returns, setReturns] = useState<Map<string, ReturnRequest>>(new Map());
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (data) setOrders(data);

    const { data: returnData } = await supabase
      .from('return_requests')
      .select('id, order_id, order_item_id, toy_id, type, reason, status')
      .eq('status', 'approved');

    if (returnData) {
      const map = new Map<string, ReturnRequest>();
      returnData.forEach((r) => map.set(r.order_item_id, r));
      setReturns(map);
    }
    setLoading(false);
  }

  async function updateStatus(orderId: string, newStatus: string) {
    await supabase.from('orders').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', orderId);
    loadOrders();
  }

  const [creatingShipment, setCreatingShipment] = useState<string | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<string | null>(null);
  const [trackingData, setTrackingData] = useState<any>(null);
  const [trackingError, setTrackingError] = useState('');
  const [trackingWaybill, setTrackingWaybill] = useState<string | null>(null);

  const [packageModalOrder, setPackageModalOrder] = useState<Order | null>(null);
  const [pkgDetails, setPkgDetails] = useState({
    product_name: '',
    quantity: 1,
    weight: 500,
    length: 10,
    width: 10,
    height: 10,
  });

  function openPackageEditor(order: Order) {
    const totalQty = order.order_items.reduce((sum, item) => sum + item.quantity, 0);
    const autoName = order.order_items.map((item) => item.toy_name).join(', ').slice(0, 500);
    setPkgDetails({
      product_name: autoName,
      quantity: totalQty,
      weight: 500,
      length: 10,
      width: 10,
      height: 10,
    });
    setPackageModalOrder(order);
  }

  function closePackageEditor() {
    setPackageModalOrder(null);
  }

  async function createShipmentWithPackage(orderId: string) {
    if (!packageModalOrder) return;
    setCreatingShipment(orderId);
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        alert('Your session has expired. Please log out and log back in, then try again.');
        setCreatingShipment(null);
        return;
      }
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delhivery-create-shipment`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({
            order_id: orderId,
            package_details: {
              product_name: pkgDetails.product_name,
              quantity: pkgDetails.quantity,
              weight: pkgDetails.weight,
              length: pkgDetails.length,
              width: pkgDetails.width,
              height: pkgDetails.height,
            },
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.error) {
        alert(body.error || body.details || `Failed to create shipment (HTTP ${res.status})`);
      } else {
        setPackageModalOrder(null);
      }
      loadOrders();
    } catch (err) {
      alert('Failed to create shipment: ' + (err instanceof Error ? err.message : 'network error'));
    }
    setCreatingShipment(null);
  }

  async function createShipment(orderId: string) {
    setCreatingShipment(orderId);
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        alert('Your session has expired. Please log out and log back in, then try again.');
        setCreatingShipment(null);
        return;
      }
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delhivery-create-shipment`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ order_id: orderId }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.error) {
        alert(body.error || body.details || `Failed to create shipment (HTTP ${res.status})`);
      }
      loadOrders();
    } catch (err) {
      alert('Failed to create shipment: ' + (err instanceof Error ? err.message : 'network error'));
    }
    setCreatingShipment(null);
  }

  async function trackShipment(order: Order) {
    const orderId = order.id;
    const waybill = order.delhivery_waybill;
    setTrackingOrder(orderId);
    setTrackingData(null);
    setTrackingError('');
    setTrackingWaybill(waybill);
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setTrackingError('Your session has expired. Please log out and log back in.');
        setTrackingOrder(null);
        return;
      }
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delhivery-track-shipment`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ order_id: orderId }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTrackingError(body.error || body.details || `Failed to fetch tracking (HTTP ${res.status})`);
      } else {
        setTrackingData(body);
      }
    } catch {
      setTrackingError('Failed to fetch tracking. Check your connection and try again.');
    }
    setTrackingOrder(null);
  }

  const filteredOrders = filterStatus === 'all' ? orders : orders.filter((o) => o.status === filterStatus);

  const refundAmount = Array.from(returns.values()).reduce((sum, r) => {
    const order = orders.find((o) => o.id === r.order_id);
    if (!order) return sum;
    const item = order.order_items.find((oi) => oi.id === r.order_item_id);
    return sum + (item?.total_price || 0);
  }, 0);

  const grossRevenue = orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + o.total_amount, 0);
  const netRevenue = Math.max(0, grossRevenue - refundAmount);

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === 'Pending').length,
    confirmed: orders.filter((o) => o.status === 'Confirmed').length,
    shipped: orders.filter((o) => o.status === 'Shipped').length,
    delivered: orders.filter((o) => o.status === 'Delivered').length,
    revenue: netRevenue,
    grossRevenue,
    refundAmount,
    returnsCount: returns.size,
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-[#001F3F] mb-6">Order Management</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <p className="text-xs font-bold text-gray-500 uppercase">Total Orders</p>
          <p className="text-2xl font-bold text-[#001F3F]">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <p className="text-xs font-bold text-gray-500 uppercase">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <p className="text-xs font-bold text-gray-500 uppercase">Delivered</p>
          <p className="text-2xl font-bold text-green-600">{stats.delivered}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <p className="text-xs font-bold text-gray-500 uppercase">Net Revenue</p>
          <p className="text-2xl font-bold text-[#FF6B35]">₹{Math.round(stats.revenue)}</p>
          {stats.refundAmount > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              Gross ₹{Math.round(stats.grossRevenue)} − Refunds ₹{Math.round(stats.refundAmount)}
            </p>
          )}
        </div>
      </div>

      {stats.returnsCount > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-red-600" />
          <p className="text-sm text-red-700 font-semibold">
            {stats.returnsCount} approved return{stats.returnsCount !== 1 ? 's' : ''} — ₹{Math.round(stats.refundAmount)} deducted from revenue
          </p>
        </div>
      )}

      <div className="flex gap-2 mb-4 overflow-x-auto">
        <button
          onClick={() => setFilterStatus('all')}
          className={`px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap ${filterStatus === 'all' ? 'bg-[#001F3F] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          All ({stats.total})
        </button>
        {STATUSES.map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap ${filterStatus === status ? 'bg-[#001F3F] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-gray-500">Loading orders...</p>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-8 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-semibold">No orders found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const orderReturns = order.order_items.filter((item) => returns.has(item.id));
            const orderRefund = orderReturns.reduce((sum, item) => sum + item.total_price, 0);
            const hasReturns = orderReturns.length > 0;

            return (
              <div key={order.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                  onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-bold text-sm text-[#001F3F]">#{order.id.slice(0, 8).toUpperCase()}</p>
                      <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString('en-IN')}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-lg text-xs font-bold ${statusColors[order.status]}`}>
                      {order.status}
                    </span>
                    {hasReturns && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-red-100 text-red-700">
                        <RotateCcw className="w-3 h-3" />
                        {orderReturns.length} Returned
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-bold text-[#001F3F]">₹{Math.round(order.total_amount)}</p>
                      {hasReturns && (
                        <p className="text-xs text-red-500 font-semibold">−₹{Math.round(orderRefund)} returned</p>
                      )}
                      <p className="text-xs text-gray-500">{order.delivery_name}</p>
                    </div>
                    {expandedOrder === order.id ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                  </div>
                </div>

                {expandedOrder === order.id && (
                  <div className="border-t border-gray-100 p-4 bg-gray-50">
                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <h4 className="text-sm font-bold text-gray-700 mb-2">Delivery Address</h4>
                        <p className="text-sm text-gray-600">{order.delivery_name}</p>
                        <p className="text-sm text-gray-600">{order.delivery_phone}</p>
                        <p className="text-sm text-gray-600">{order.delivery_address_line1}</p>
                        {order.delivery_address_line2 && <p className="text-sm text-gray-600">{order.delivery_address_line2}</p>}
                        <p className="text-sm text-gray-600">{order.delivery_city}, {order.delivery_state} - {order.delivery_pincode}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-gray-700 mb-2">Update Status</h4>
                        <select
                          value={order.status}
                          onChange={(e) => updateStatus(order.id, e.target.value)}
                          className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] font-semibold"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <div className="mt-2 text-sm text-gray-500">
                          <p>Payment: {order.payment_method}</p>
                          {order.coupon_code && <p>Coupon: {order.coupon_code} (-₹{Math.round(order.discount_amount)})</p>}
                        </div>
                      </div>
                      <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200">
                        <h4 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                          <Truck className="w-4 h-4 text-[#FF6B35]" />
                          Delhivery Shipment
                        </h4>
                        {order.delhivery_waybill ? (
                          <div className="space-y-1.5">
                            <p className="text-sm text-gray-600">AWB: <span className="font-mono font-bold text-[#001F3F]">{order.delhivery_waybill}</span></p>
                            {order.delhivery_status && (
                              <p className="text-sm text-gray-600">Status: <span className="font-semibold">{order.delhivery_status}</span></p>
                            )}
                            {order.delhivery_shipment_id && (
                              <p className="text-sm text-gray-600">Shipment ID: {order.delhivery_shipment_id}</p>
                            )}
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={() => trackShipment(order)}
                                disabled={trackingOrder === order.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#001F3F] text-white text-xs font-semibold rounded-lg hover:bg-[#003366] transition-colors disabled:opacity-50"
                              >
                                {trackingOrder === order.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                                Track
                              </button>
                              <a
                                href={`https://www.delhivery.com/tracking?waybill=${order.delhivery_waybill}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 hover:border-[#FF6B35] text-gray-600 text-xs font-semibold rounded-lg transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Track on Delhivery
                              </a>
                            </div>
                            {trackingData && trackingData.waybill === order.delhivery_waybill && (
                              <div className="mt-2 p-2 bg-gray-50 rounded-lg max-h-40 overflow-y-auto">
                                {trackingData.tracking_history?.length > 0 ? (
                                  trackingData.tracking_history.map((scan: any, i: number) => (
                                    <div key={i} className="text-xs text-gray-600 py-1 border-b border-gray-100 last:border-0">
                                      <span className="font-semibold">{scan.status}</span>
                                      {scan.location && <span> — {scan.location}</span>}
                                      {scan.scan_datetime && <span className="text-gray-400 ml-1">{new Date(scan.scan_datetime).toLocaleString('en-IN')}</span>}
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-xs text-gray-400">No tracking history yet. Current status: {trackingData.status || 'Unknown'}</p>
                                )}
                              </div>
                            )}
                            {trackingError && trackingWaybill === order.delhivery_waybill && (
                              <p className="text-xs text-red-500 mt-1">{trackingError}</p>
                            )}
                          </div>
                        ) : (
                          <div>
                            {order.delhivery_error && (
                              <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-xs text-red-600 font-semibold">Shipment error:</p>
                                <p className="text-xs text-red-500 mt-0.5">{order.delhivery_error.slice(0, 200)}</p>
                              </div>
                            )}
                            {['Paid', 'Confirmed', 'Pending'].includes(order.status) ? (
                              <div className="space-y-2">
                                <button
                                  onClick={() => openPackageEditor(order)}
                                  disabled={creatingShipment === order.id}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#001F3F] hover:bg-[#003366] text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 w-full justify-center"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Edit Package Details & Ship
                                </button>
                                <button
                                  onClick={() => createShipment(order.id)}
                                  disabled={creatingShipment === order.id}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF6B35] hover:bg-[#E85A2A] text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 w-full justify-center"
                                >
                                  {creatingShipment === order.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5" />}
                                  Create Shipment (Auto)
                                </button>
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400">No shipment created (order status: {order.status})</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-700 mb-2">Items</h4>
                      <div className="space-y-2">
                        {order.order_items.map((item) => {
                          const ret = returns.get(item.id);
                          const isReturned = !!ret;
                          return (
                            <div
                              key={item.id}
                              className={`flex items-start gap-3 bg-white rounded-lg p-2 ${isReturned ? 'border border-red-200' : ''}`}
                            >
                              <img src={item.toy_image_url || ''} alt="" className="w-10 h-10 object-contain rounded" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold">{item.toy_name}</p>
                                <p className="text-xs text-gray-500">Qty: {item.quantity} x ₹{Math.round(item.unit_price)}</p>
                                {isReturned && (
                                  <div className="mt-1 p-2 bg-red-50 rounded text-xs">
                                    <p className="font-bold text-red-700 capitalize">
                                      <RotateCcw className="w-3 h-3 inline mr-1" />
                                      {ret.type} — Refunded ₹{Math.round(item.total_price)}
                                    </p>
                                    <p className="text-red-600 mt-0.5">{ret.reason}</p>
                                  </div>
                                )}
                              </div>
                              <span className={`text-sm font-bold ${isReturned ? 'text-red-500 line-through' : ''}`}>
                                ₹{Math.round(item.total_price)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {packageModalOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Box className="w-5 h-5 text-[#FF6B35]" />
                <h3 className="text-lg font-bold text-[#001F3F]">Package Details</h3>
              </div>
              <button onClick={closePackageEditor} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                <p className="text-xs text-blue-700 font-medium">
                  Order #{packageModalOrder.id.slice(0, 8).toUpperCase()} has {packageModalOrder.order_items.length} product(s) with {packageModalOrder.order_items.reduce((s, i) => s + i.quantity, 0)} total pieces.
                  Edit the package details below before sending to Delhivery.
                </p>
              </div>

              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs font-bold text-gray-500 uppercase mb-2">Items in this order</p>
                {packageModalOrder.order_items.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 py-1">
                    <img src={item.toy_image_url || ''} alt="" className="w-8 h-8 object-contain rounded" />
                    <span className="text-sm text-gray-700 flex-1 truncate">{item.toy_name}</span>
                    <span className="text-xs text-gray-500 font-semibold">Qty: {item.quantity}</span>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Package / Product Name</label>
                <input
                  type="text"
                  value={pkgDetails.product_name}
                  onChange={(e) => setPkgDetails({ ...pkgDetails, product_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] text-sm"
                  placeholder="e.g. 2x Wooden Puzzle, 1x Car"
                />
                <p className="text-xs text-gray-400 mt-1">This appears as the product name on the Delhivery label.</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={pkgDetails.quantity}
                    onChange={(e) => setPkgDetails({ ...pkgDetails, quantity: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Weight (g)</label>
                  <input
                    type="number"
                    min={50}
                    value={pkgDetails.weight}
                    onChange={(e) => setPkgDetails({ ...pkgDetails, weight: Math.max(50, Number(e.target.value) || 50) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">&nbsp;</label>
                  <p className="text-xs text-gray-400 mt-1">Min 50g</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dimensions (cm)</label>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <input
                      type="number"
                      min={1}
                      value={pkgDetails.length}
                      onChange={(e) => setPkgDetails({ ...pkgDetails, length: Math.max(1, Number(e.target.value) || 1) })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] text-sm"
                      placeholder="Length"
                    />
                    <p className="text-xs text-gray-400 mt-1 text-center">Length</p>
                  </div>
                  <div>
                    <input
                      type="number"
                      min={1}
                      value={pkgDetails.width}
                      onChange={(e) => setPkgDetails({ ...pkgDetails, width: Math.max(1, Number(e.target.value) || 1) })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] text-sm"
                      placeholder="Width"
                    />
                    <p className="text-xs text-gray-400 mt-1 text-center">Width</p>
                  </div>
                  <div>
                    <input
                      type="number"
                      min={1}
                      value={pkgDetails.height}
                      onChange={(e) => setPkgDetails({ ...pkgDetails, height: Math.max(1, Number(e.target.value) || 1) })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] text-sm"
                      placeholder="Height"
                    />
                    <p className="text-xs text-gray-400 mt-1 text-center">Height</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={closePackageEditor}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-600 font-semibold text-sm rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => createShipmentWithPackage(packageModalOrder.id)}
                  disabled={creatingShipment === packageModalOrder.id}
                  className="flex-1 px-4 py-2.5 bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-bold text-sm rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {creatingShipment === packageModalOrder.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
                  Create Shipment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
