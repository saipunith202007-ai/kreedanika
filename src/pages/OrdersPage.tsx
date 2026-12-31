import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  Clock,
  CheckCircle,
  Truck,
  XCircle,
  ArrowLeft,
  Star,
  Check,
  RotateCcw,
  RefreshCw,
  Hourglass,
  XCircle as XReject,
  CreditCard,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ReviewModal from '../components/ReviewModal';
import ReturnExchangeModal from '../components/ReturnExchangeModal';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface OrderItem {
  id: string;
  toy_id: string;
  toy_name: string;
  toy_image_url: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface Order {
  id: string;
  status: string;
  payment_method: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  coupon_code: string | null;
  delivery_name: string;
  delivery_phone: string | null;
  delivery_address_line1: string | null;
  delivery_address_line2: string | null;
  delivery_city: string;
  delivery_state: string;
  delivery_pincode: string | null;
  created_at: string;
  order_items: OrderItem[];
}

interface ReturnRequest {
  id: string;
  order_item_id: string;
  type: string;
  status: string;
  reason: string;
}

const statusConfig: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
  Pending: { color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200', icon: <Clock className="w-4 h-4" /> },
  'Awaiting Payment': { color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200', icon: <Clock className="w-4 h-4" /> },
  Confirmed: { color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200', icon: <CheckCircle className="w-4 h-4" /> },
  Shipped: { color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200', icon: <Truck className="w-4 h-4" /> },
  Delivered: { color: 'text-green-700', bg: 'bg-green-50 border-green-200', icon: <CheckCircle className="w-4 h-4" /> },
  Cancelled: { color: 'text-red-700', bg: 'bg-red-50 border-red-200', icon: <XCircle className="w-4 h-4" /> },
};

export default function OrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewedKeys, setReviewedKeys] = useState<Set<string>>(new Set());
  const [returnKeys, setReturnKeys] = useState<Map<string, ReturnRequest>>(new Map());
  const [reviewTarget, setReviewTarget] = useState<{
    toyId: string;
    toyName: string;
    orderId: string;
  } | null>(null);
  const [returnTarget, setReturnTarget] = useState<{
    toyId: string;
    toyName: string;
    orderId: string;
    orderItemId: string;
  } | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadOrders();
  }, [user]);

  async function loadOrders() {
    if (!user) return;
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) {
      setOrders(data);
      const deliveredOrderIds = data.filter((o) => o.status === 'Delivered').map((o) => o.id);
      if (deliveredOrderIds.length > 0) {
        loadReviewedKeys(deliveredOrderIds);
        loadReturnRequests(deliveredOrderIds);
      }
    }
    setLoading(false);
  }

  async function loadReviewedKeys(orderIds: string[]) {
    if (!user || orderIds.length === 0) return;
    const { data } = await supabase
      .from('reviews')
      .select('toy_id, order_id')
      .eq('user_id', user.id)
      .in('order_id', orderIds);

    if (data) {
      setReviewedKeys(new Set(data.map((r) => `${r.toy_id}:${r.order_id}`)));
    }
  }

  async function loadReturnRequests(orderIds: string[]) {
    if (!user || orderIds.length === 0) return;
    const { data } = await supabase
      .from('return_requests')
      .select('id, order_item_id, type, status, reason')
      .eq('user_id', user.id)
      .in('order_id', orderIds);

    if (data) {
      const map = new Map<string, ReturnRequest>();
      data.forEach((r) => map.set(r.order_item_id, r));
      setReturnKeys(map);
    }
  }

  function handleReviewSubmitted() {
    if (reviewTarget) {
      setReviewedKeys((prev) => new Set(prev).add(`${reviewTarget.toyId}:${reviewTarget.orderId}`));
    }
    setReviewTarget(null);
  }

  function handleReturnSubmitted() {
    if (returnTarget) {
      setReturnKeys((prev) =>
        new Map(prev).set(returnTarget.orderItemId, {
          id: 'temp',
          order_item_id: returnTarget.orderItemId,
          type: 'return',
          status: 'pending',
          reason: '',
        })
      );
    }
    setReturnTarget(null);
  }

  async function retryPayment(order: Order) {
    setActionError('');
    setPayingOrderId(order.id);
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setActionError('Session expired. Please sign in again.');
        setPayingOrderId(null);
        return;
      }

      const createRes = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/razorpay-create-order`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            amount: Math.round(order.total_amount * 100),
            currency: 'INR',
            receipt: `order_${order.id.slice(0, 8)}`,
            order_db_id: order.id,
          }),
        }
      );

      if (!createRes.ok) {
        const errBody = await createRes.json().catch(() => ({}));
        setActionError(errBody.error || 'Failed to create payment order. Please try again.');
        setPayingOrderId(null);
        return;
      }

      const { order_id, amount, currency, key_id } = await createRes.json();

      if (!key_id) {
        setActionError('Razorpay is not configured. Please contact support.');
        setPayingOrderId(null);
        return;
      }

      const options = {
        key: key_id,
        amount,
        currency,
        order_id,
        name: 'Kreedanika',
        description: 'Order Payment',
        prefill: {
          name: order.delivery_name || '',
          contact: order.delivery_phone || '',
        },
        theme: { color: '#FF6B35' },
        handler: async (response: any) => {
          await verifyRetryPayment(
            response.razorpay_order_id,
            response.razorpay_payment_id,
            response.razorpay_signature,
            order.id
          );
        },
        modal: {
          ondismiss: () => {
            setPayingOrderId(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp: any) => {
        setActionError(resp?.error?.description || 'Payment failed. Please try again.');
        setPayingOrderId(null);
      });
      rzp.open();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Payment failed to start.');
      setPayingOrderId(null);
    }
  }

  async function verifyRetryPayment(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    orderDbId: string
  ) {
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setActionError('Session expired. Please sign in again.');
        setPayingOrderId(null);
        return;
      }

      const verifyRes = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/razorpay-verify-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            razorpay_order_id: razorpayOrderId,
            razorpay_payment_id: razorpayPaymentId,
            razorpay_signature: razorpaySignature,
            order_db_id: orderDbId,
          }),
        }
      );

      const body = await verifyRes.json().catch(() => ({}));

      if (!verifyRes.ok || !body.success) {
        setActionError(body.error || 'Payment verification failed. Please contact support.');
        setPayingOrderId(null);
        return;
      }

      setPayingOrderId(null);
      loadOrders();
    } catch {
      setActionError('Payment verification failed.');
      setPayingOrderId(null);
    }
  }

  async function cancelAwaitingOrder(orderId: string) {
    setCancellingId(orderId);
    setActionError('');
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'Cancelled' })
        .eq('id', orderId);

      if (error) {
        setActionError('Failed to cancel order. Please try again.');
      } else {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelled' } : o)));
      }
    } catch {
      setActionError('Failed to cancel order. Please try again.');
    }
    setCancellingId(null);
    setCancelConfirmId(null);
  }

  function renderReturnBadge(orderItemId: string) {
    const req = returnKeys.get(orderItemId);
    if (!req) return null;

    if (req.status === 'approved') {
      return (
        <div className="mt-1 p-2 bg-red-50 border border-red-200 rounded-lg">
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
            <RotateCcw className="w-3 h-3" />
            Returned
          </span>
          {req.reason && (
            <p className="text-xs text-red-600 mt-1">{req.reason}</p>
          )}
        </div>
      );
    }

    const config = {
      pending: { color: 'text-yellow-700', bg: 'bg-yellow-50', icon: <Hourglass className="w-3.5 h-3.5" />, label: `${req.type} pending` },
      rejected: { color: 'text-red-700', bg: 'bg-red-50', icon: <XReject className="w-3.5 h-3.5" />, label: `${req.type} rejected` },
    }[req.status] || { color: 'text-gray-600', bg: 'bg-gray-50', icon: null, label: req.type };

    return (
      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${config.bg} ${config.color}`}>
        {config.icon}
        {config.label}
      </span>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-[#001F3F] font-bold mb-6 hover:text-[#FF6B35] transition-colors">
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <h1 className="text-3xl font-bold text-[#001F3F] mb-8 flex items-center gap-3">
          <Package className="w-8 h-8 text-[#FF6B35]" />
          My Orders
        </h1>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg font-semibold mb-4">No orders yet</p>
            <Link to="/shop" className="inline-block px-6 py-3 bg-[#FF6B35] text-white rounded-xl font-bold hover:bg-[#E85A2A] transition-colors">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const config = statusConfig[order.status] || statusConfig.Pending;
              const isDelivered = order.status === 'Delivered';
              return (
                <div key={order.id} className="bg-white rounded-2xl shadow-lg overflow-hidden">
                  <div className="p-5 border-b border-gray-100">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-gray-500 font-semibold">Order #{order.id.slice(0, 8).toUpperCase()}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                      </div>
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${config.bg} ${config.color}`}>
                        {config.icon}
                        <span className="text-sm font-bold">{order.status}</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="space-y-3">
                      {order.order_items.map((item) => {
                        const reviewKey = `${item.toy_id}:${order.id}`;
                        const alreadyReviewed = reviewedKeys.has(reviewKey);
                        const existingReturn = returnKeys.get(item.id);
                        return (
                          <div key={item.id} className="flex items-center gap-3">
                            <img src={item.toy_image_url || ''} alt={item.toy_name} className="w-12 h-12 object-contain rounded-lg bg-gray-50" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-800 line-clamp-1">{item.toy_name}</p>
                              <p className="text-xs text-gray-500">Qty: {item.quantity} x ₹{Math.round(item.unit_price)}</p>
                              {isDelivered && existingReturn && renderReturnBadge(item.id)}
                              {isDelivered && existingReturn && existingReturn.status === 'approved' && (
                                <span className="text-sm font-bold text-red-500 line-through">₹{Math.round(item.total_price)}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {isDelivered && !existingReturn && (
                                <button
                                  onClick={() =>
                                    setReturnTarget({
                                      toyId: item.toy_id,
                                      toyName: item.toy_name,
                                      orderId: order.id,
                                      orderItemId: item.id,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-gray-300 hover:border-[#FF6B35] hover:text-[#FF6B35] text-gray-600 text-xs font-semibold rounded-lg transition-colors"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  Return/Exchange
                                </button>
                              )}
                              {isDelivered && (
                                alreadyReviewed ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-600">
                                    <Check className="w-4 h-4" />
                                    Reviewed
                                  </span>
                                ) : (
                                  <button
                                    onClick={() =>
                                      setReviewTarget({
                                        toyId: item.toy_id,
                                        toyName: item.toy_name,
                                        orderId: order.id,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF6B35] hover:bg-[#E85A2A] text-white text-xs font-semibold rounded-lg transition-colors"
                                  >
                                    <Star className="w-3.5 h-3.5" />
                                    Review
                                  </button>
                                )
                              )}
                              {!(isDelivered && existingReturn && existingReturn.status === 'approved') && (
                                <span className="text-sm font-bold text-gray-800">₹{Math.round(item.total_price)}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <hr className="my-4 border-gray-100" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm text-gray-500">
                        <span className="font-semibold">Delivering to:</span> {order.delivery_city}, {order.delivery_state}
                      </div>
                      <div className="flex items-center gap-3">
                        <Link to="/track-order" className="text-sm font-semibold text-[#FF6B35] hover:text-[#E85A2A] transition-colors">
                          Track Order →
                        </Link>
                        <div className="text-right">
                        {order.discount_amount > 0 && (
                          <p className="text-xs text-green-600 font-semibold">Saved ₹{Math.round(order.discount_amount)} {order.coupon_code && `(${order.coupon_code})`}</p>
                        )}
                        <p className="text-lg font-bold text-[#001F3F]">₹{Math.round(order.total_amount)}</p>
                        <p className="text-xs text-gray-400">{order.payment_method}</p>
                        </div>
                      </div>
                    </div>

                    {order.status === 'Awaiting Payment' && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        {actionError && cancelConfirmId !== order.id && (
                          <p className="text-xs text-red-500 mb-2 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" /> {actionError}
                          </p>
                        )}
                        {cancelConfirmId === order.id ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm text-gray-600">Cancel this unpaid order?</p>
                            <button
                              onClick={() => cancelAwaitingOrder(order.id)}
                              disabled={cancellingId === order.id}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
                            >
                              {cancellingId === order.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                              Yes, cancel order
                            </button>
                            <button
                              onClick={() => setCancelConfirmId(null)}
                              className="px-4 py-2 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-100 transition-colors"
                            >
                              Keep order
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              onClick={() => retryPayment(order)}
                              disabled={payingOrderId === order.id}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF6B35] hover:bg-[#E85A2A] disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors"
                            >
                              {payingOrderId === order.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                              {payingOrderId === order.id ? 'Processing...' : 'Complete Payment'}
                            </button>
                            <button
                              onClick={() => { setCancelConfirmId(order.id); setActionError(''); }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 border border-gray-300 hover:border-red-400 hover:text-red-500 text-gray-600 text-sm font-semibold rounded-lg transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Cancel Order
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <Footer />

      {reviewTarget && (
        <ReviewModal
          open={true}
          onClose={() => setReviewTarget(null)}
          toyId={reviewTarget.toyId}
          toyName={reviewTarget.toyName}
          orderId={reviewTarget.orderId}
          onSubmitted={handleReviewSubmitted}
        />
      )}

      {returnTarget && (
        <ReturnExchangeModal
          open={true}
          onClose={() => setReturnTarget(null)}
          toyId={returnTarget.toyId}
          toyName={returnTarget.toyName}
          orderId={returnTarget.orderId}
          orderItemId={returnTarget.orderItemId}
          onSubmitted={handleReturnSubmitted}
        />
      )}
    </div>
  );
}
