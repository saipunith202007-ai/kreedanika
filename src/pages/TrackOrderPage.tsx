import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Truck, MapPin, Package, CheckCircle, Clock, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

interface TrackingEvent {
  scan_datetime: string | null;
  scan_type: string;
  status: string;
  location: string;
  remark: string;
}

interface TrackingResult {
  waybill: string;
  status: string;
  order_status: string;
  tracking_history: TrackingEvent[];
}

const statusIcons: Record<string, React.ReactNode> = {
  'Confirmed': <CheckCircle className="w-5 h-5 text-blue-500" />,
  'Shipped': <Truck className="w-5 h-5 text-purple-500" />,
  'In Transit': <Truck className="w-5 h-5 text-indigo-500" />,
  'Out for Delivery': <MapPin className="w-5 h-5 text-cyan-500" />,
  'Delivered': <CheckCircle className="w-5 h-5 text-green-500" />,
  'RTO': <AlertCircle className="w-5 h-5 text-orange-500" />,
  'Cancelled': <AlertCircle className="w-5 h-5 text-red-500" />,
};

export default function TrackOrderPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchId, setSearchId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tracking, setTracking] = useState<TrackingResult | null>(null);
  const [orderInfo, setOrderInfo] = useState<{ id: string; status: string; created_at: string; delivery_name: string; total_amount: number; delhivery_waybill: string | null } | null>(null);

  async function handleTrack() {
    setError('');
    setTracking(null);
    setOrderInfo(null);

    const orderId = searchId.trim();
    if (!orderId) {
      setError('Please enter an order ID');
      return;
    }

    setLoading(true);
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setError('Please sign in to track your order');
        setLoading(false);
        return;
      }

      // Try to find the order - allow searching by full UUID or short ID
      let orderQuery = supabase
        .from('orders')
        .select('id, status, created_at, delivery_name, total_amount, delhivery_waybill, user_id')
        .limit(1);

      // If it looks like a UUID, search by id; otherwise we need a broader search
      if (orderId.length > 20) {
        orderQuery = orderQuery.eq('id', orderId);
      } else {
        // Short ID - we'll try to find it, but Supabase doesn't support LIKE on uuid
        // So we fetch user's orders and match client-side
        if (!user) {
          setError('Please sign in to track orders');
          setLoading(false);
          return;
        }
        const { data: userOrders } = await supabase
          .from('orders')
          .select('id, status, created_at, delivery_name, total_amount, delhivery_waybill')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        const match = userOrders?.find(
          (o) => o.id.slice(0, 8).toUpperCase() === orderId.toUpperCase()
        );
        if (!match) {
          setError('Order not found. Please check your order ID.');
          setLoading(false);
          return;
        }
        // Fetch tracking for this order
        const trackRes = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delhivery-track-shipment`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
            body: JSON.stringify({ order_id: match.id }),
          }
        );
        const trackBody = await trackRes.json().catch(() => ({}));
        if (!trackRes.ok) {
          setError(trackBody.error || 'Failed to fetch tracking');
        } else {
          setOrderInfo(match);
          setTracking(trackBody);
        }
        setLoading(false);
        return;
      }

      const { data: order, error: orderErr } = await orderQuery.maybeSingle();

      if (orderErr || !order) {
        setError('Order not found. Please check your order ID.');
        setLoading(false);
        return;
      }

      setOrderInfo(order);

      if (!order.delhivery_waybill) {
        setError('No shipment has been created for this order yet. Your order is being processed.');
        setLoading(false);
        return;
      }

      const trackRes = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delhivery-track-shipment`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ order_id: order.id }),
        }
      );
      const trackBody = await trackRes.json().catch(() => ({}));
      if (!trackRes.ok) {
        setError(trackBody.error || 'Failed to fetch tracking');
      } else {
        setTracking(trackBody);
      }
    } catch {
      setError('Failed to track order. Please try again.');
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-[#001F3F] font-bold mb-6 hover:text-[#FF6B35] transition-colors">
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <h1 className="text-3xl font-bold text-[#001F3F] mb-2 flex items-center gap-3">
          <Truck className="w-8 h-8 text-[#FF6B35]" />
          Track Your Order
        </h1>
        <p className="text-gray-500 mb-6">Enter your order ID to see the latest shipment status.</p>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTrack()}
                placeholder="Enter Order ID (e.g. A1B2C3D4)"
                className="w-full pl-11 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] font-semibold text-sm"
              />
            </div>
            <button
              onClick={handleTrack}
              disabled={loading}
              className="px-6 py-3 bg-[#FF6B35] hover:bg-[#E85A2A] disabled:opacity-50 text-white font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
              Track
            </button>
          </div>
          {error && (
            <p className="text-sm text-red-500 mt-3 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              {error}
            </p>
          )}
        </div>

        {orderInfo && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
              <div>
                <p className="text-xs text-gray-500 font-semibold">Order #{orderInfo.id.slice(0, 8).toUpperCase()}</p>
                <p className="text-xs text-gray-400">{new Date(orderInfo.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
              <div className="flex items-center gap-2">
                {statusIcons[orderInfo.status] || <Clock className="w-5 h-5 text-gray-400" />}
                <span className="text-sm font-bold text-gray-700">{orderInfo.status}</span>
              </div>
            </div>

            {tracking && (
              <>
                <div className="mb-4 p-3 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-600">AWB / Tracking Number: <span className="font-mono font-bold text-[#001F3F]">{tracking.waybill}</span></p>
                  <p className="text-sm text-gray-600 mt-1">Shipment Status: <span className="font-semibold">{tracking.status}</span></p>
                </div>

                {tracking.tracking_history && tracking.tracking_history.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-gray-700 mb-3">Tracking History</h3>
                    <div className="space-y-3">
                      {tracking.tracking_history.map((event, i) => (
                        <div key={i} className="flex gap-3">
                          <div className="flex flex-col items-center">
                            <div className="w-3 h-3 rounded-full bg-[#FF6B35] flex-shrink-0 mt-1" />
                            {i < tracking.tracking_history.length - 1 && <div className="w-0.5 flex-1 bg-gray-200 mt-1" />}
                          </div>
                          <div className="flex-1 pb-3">
                            <p className="text-sm font-semibold text-gray-800">{event.status}</p>
                            {event.location && <p className="text-xs text-gray-500">{event.location}</p>}
                            {event.remark && <p className="text-xs text-gray-400 mt-0.5">{event.remark}</p>}
                            {event.scan_datetime && (
                              <p className="text-xs text-gray-400 mt-0.5">
                                {new Date(event.scan_datetime).toLocaleString('en-IN', {
                                  day: 'numeric', month: 'short', year: 'numeric',
                                  hour: '2-digit', minute: '2-digit',
                                })}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tracking.tracking_history && tracking.tracking_history.length === 0 && (
                  <div className="text-center py-6">
                    <Package className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Your shipment has been created. Tracking updates will appear here once the package is picked up.</p>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-gray-100">
                  <a
                    href={`https://www.delhivery.com/tracking?waybill=${tracking.waybill}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF6B35] hover:text-[#E85A2A] transition-colors"
                  >
                    <Truck className="w-4 h-4" />
                    Track on Delhivery.com
                  </a>
                </div>
              </>
            )}
          </div>
        )}

        {!user && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mt-4 text-center">
            <p className="text-sm text-blue-700">
              <a href="/login" className="font-bold underline">Sign in</a> to easily track all your orders.
            </p>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
