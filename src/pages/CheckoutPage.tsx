import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Tag, CheckCircle, Truck, Loader2, Navigation, CreditCard, Banknote, ChevronDown, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface CustomerProfile {
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, subtotal, clearCart, buyNowItem, clearBuyNow } = useCart();
  const [stateOpen, setStateOpen] = useState(false);
  const [stateQuery, setStateQuery] = useState('');

  const [profile, setProfile] = useState<CustomerProfile>({
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState<{ id: string; code: string; discount_type: string; discount_value: number; description: string | null } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptCancellation, setAcceptCancellation] = useState(false);
  const [acceptReturn, setAcceptReturn] = useState(false);

  const [saveAddress, setSaveAddress] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [placedTotalAmount, setPlacedTotalAmount] = useState(0);
  const [error, setError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'razorpay'>('razorpay');

  const [pincodeChecking, setPincodeChecking] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<{ serviceable: boolean; cod: boolean; prepaid: boolean; pincode: string } | null>(null);
  const [pincodeError, setPincodeError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadProfile();
  }, [user]);

  useEffect(() => {
    if (!stateOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-state-select]')) setStateOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [stateOpen]);

  async function loadProfile() {
    if (!user) return;
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      setProfile({
        full_name: data.full_name || '',
        phone: data.phone || '',
        address_line1: data.address_line1 || '',
        address_line2: data.address_line2 || '',
        city: data.city || '',
        state: data.state || '',
        pincode: data.pincode || '',
      });
    }
  }

  async function applyCoupon() {
    if (!couponCode.trim()) return;
    setCouponError('');
    setCouponLoading(true);

    const { data: coupon, error: fetchErr } = await supabase
      .from('coupon_codes')
      .select('*')
      .eq('code', couponCode.trim().toUpperCase())
      .eq('is_active', true)
      .maybeSingle();

    if (fetchErr || !coupon) {
      setCouponError('Invalid coupon code');
      setCouponLoading(false);
      return;
    }

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      setCouponError('This coupon has expired');
      setCouponLoading(false);
      return;
    }

    if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
      setCouponError('This coupon has reached its usage limit');
      setCouponLoading(false);
      return;
    }

    if (coupon.minimum_order_value && checkoutSubtotal < coupon.minimum_order_value) {
      setCouponError(`Minimum order value is ₹${coupon.minimum_order_value}`);
      setCouponLoading(false);
      return;
    }

    if (user) {
      const { data: usage } = await supabase
        .from('coupon_usage')
        .select('id')
        .eq('coupon_id', coupon.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (usage) {
        setCouponError('You have already used this coupon');
        setCouponLoading(false);
        return;
      }
    }

    setCouponApplied({
      id: coupon.id,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      description: coupon.description,
    });
    setCouponLoading(false);
  }

  function removeCoupon() {
    setCouponApplied(null);
    setCouponCode('');
    setCouponError('');
  }

  function calculateDiscount(base: number): number {
    if (!couponApplied) return 0;
    if (couponApplied.discount_type === 'percentage') {
      return Math.round((base * couponApplied.discount_value) / 100);
    }
    return Math.min(couponApplied.discount_value, base);
  }

  const checkoutItems = buyNowItem
    ? [{ id: 'buynow', toy_id: buyNowItem.toy.id, quantity: buyNowItem.quantity, toy: buyNowItem.toy }]
    : items;
  const checkoutSubtotal = checkoutItems.reduce(
    (sum, item) => sum + (item.toy?.discount_price || item.toy?.price || 0) * item.quantity,
    0
  );
  const discount = calculateDiscount(checkoutSubtotal);
  const totalAmount = checkoutSubtotal - discount;
  const allPoliciesAccepted = acceptPrivacy && acceptCancellation && acceptReturn;
  const addressValid = profile.full_name && profile.phone && profile.address_line1 && profile.city && profile.state && profile.pincode;
  const pincodeVerified = pincodeResult?.serviceable === true;
  const codAvailable = pincodeResult?.cod === true;
  const canPlaceOrder = allPoliciesAccepted && addressValid && pincodeVerified && checkoutItems.length > 0 && (paymentMethod === 'razorpay' || codAvailable);

  async function checkPincode() {
    if (!profile.pincode || !/^\d{6}$/.test(profile.pincode)) {
      setPincodeError('Please enter a valid 6-digit pincode');
      setPincodeResult(null);
      return;
    }
    setPincodeChecking(true);
    setPincodeError('');
    setPincodeResult(null);
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setPincodeError('Session expired. Please sign in again.');
        setPincodeChecking(false);
        return;
      }
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delhivery-pincode-check`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ pincode: profile.pincode }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPincodeError(body.error || 'Failed to check pincode serviceability');
        setPincodeChecking(false);
        return;
      }
      setPincodeResult(body);
      if (!body.serviceable) {
        setPincodeError('Sorry, we do not deliver to this pincode yet.');
      }
    } catch {
      setPincodeError('Failed to check pincode. Please try again.');
    }
    setPincodeChecking(false);
  }

  async function placeOrder() {
    if (!user || !canPlaceOrder) return;
    if (paymentMethod === 'cod' && pincodeVerified && !codAvailable) {
      setError('COD is currently unavailable for this pincode. Please choose online payment.');
      setPaymentMethod('razorpay');
      return;
    }
    setPlacing(true);
    setError('');

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        status: paymentMethod === 'razorpay' ? 'Awaiting Payment' : 'Pending',
        payment_method: paymentMethod === 'razorpay' ? 'Razorpay' : 'Cash on Delivery',
        subtotal: buyNowItem ? checkoutSubtotal : subtotal,
        discount_amount: discount,
        total_amount: totalAmount,
        coupon_code: couponApplied?.code || null,
        coupon_id: couponApplied?.id || null,
        delivery_name: profile.full_name,
        delivery_phone: profile.phone,
        delivery_address_line1: profile.address_line1,
        delivery_address_line2: profile.address_line2 || null,
        delivery_city: profile.city,
        delivery_state: profile.state,
        delivery_pincode: profile.pincode,
        accepted_privacy_policy: acceptPrivacy,
        accepted_cancellation_policy: acceptCancellation,
        accepted_return_policy: acceptReturn,
      })
      .select('id')
      .single();

    if (orderErr || !order) {
      setError('Failed to place order. Please try again.');
      setPlacing(false);
      return;
    }

    const orderItems = checkoutItems.map((item) => ({
      order_id: order.id,
      toy_id: item.toy_id,
      toy_name: item.toy?.name || 'Unknown',
      toy_image_url: item.toy?.image_url || null,
      quantity: item.quantity,
      unit_price: item.toy?.discount_price || item.toy?.price || 0,
      total_price: (item.toy?.discount_price || item.toy?.price || 0) * item.quantity,
    }));

    await supabase.from('order_items').insert(orderItems);

    if (couponApplied) {
      await supabase.from('coupon_usage').insert({
        coupon_id: couponApplied.id,
        user_id: user.id,
        order_id: order.id,
      });
      await supabase
        .from('coupon_codes')
        .update({ current_uses: (await supabase.from('coupon_codes').select('current_uses').eq('id', couponApplied.id).single()).data?.current_uses + 1 })
        .eq('id', couponApplied.id);
    }

    if (saveAddress) {
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();

      const customerData = {
        full_name: profile.full_name,
        phone: profile.phone,
        email: user.email || '',
        address_line1: profile.address_line1,
        address_line2: profile.address_line2,
        city: profile.city,
        state: profile.state,
        pincode: profile.pincode,
      };

      if (existingCustomer) {
        await supabase.from('customers').update(customerData).eq('id', user.id);
      } else {
        await supabase.from('customers').insert({ id: user.id, ...customerData });
      }
    }

    if (paymentMethod === 'razorpay') {
      await startRazorpayPayment(order.id);
      return;
    }

    // COD order: mark as Confirmed. Shipment creation is deferred to the admin
    // dashboard so the admin can review/edit package details before shipping.
    await supabase.from('orders').update({ status: 'Confirmed', updated_at: new Date().toISOString() }).eq('id', order.id);

    setPlacedTotalAmount(totalAmount);
    await clearCart();
    clearBuyNow();
    setOrderPlaced(true);
    setOrderId(order.id);
    setPlacing(false);
  }

  async function startRazorpayPayment(orderDbId: string) {
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setError('Session expired. Please sign in again.');
        setPlacing(false);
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
            amount: Math.round(totalAmount * 100),
            currency: 'INR',
            receipt: `order_${orderDbId.slice(0, 8)}`,
            order_db_id: orderDbId,
          }),
        }
      );

      if (!createRes.ok) {
        const errBody = await createRes.json().catch(() => ({}));
        setError(errBody.error || 'Failed to create payment order. Please try again.');
        setPlacing(false);
        return;
      }

      const { order_id, amount, currency, key_id } = await createRes.json();

      if (!key_id) {
        setError('Razorpay is not configured. Please use Cash on Delivery.');
        setPlacing(false);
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
          name: profile.full_name,
          contact: profile.phone,
          email: user?.email || '',
        },
        theme: { color: '#FF6B35' },
        handler: async (response: any) => {
          await verifyRazorpayPayment(
            response.razorpay_order_id,
            response.razorpay_payment_id,
            response.razorpay_signature,
            orderDbId
          );
        },
        modal: {
          ondismiss: () => {
            setError('Payment cancelled. You can retry payment from your orders page.');
            setPlacing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp: any) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setPlacing(false);
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed to start.');
      setPlacing(false);
    }
  }

  async function verifyRazorpayPayment(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    orderDbId: string
  ) {
    try {
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) {
        setError('Session expired. Please sign in again.');
        setPlacing(false);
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
        setError(body.error || 'Payment verification failed. Please contact support.');
        setPlacing(false);
        return;
      }

      // Delhivery shipment creation is now triggered server-side by the
      // razorpay-verify-payment function, so no client-side call needed here.

      setPlacedTotalAmount(totalAmount);
      await clearCart();
      clearBuyNow();
      setOrderPlaced(true);
      setOrderId(orderDbId);
      setPlacing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed.');
      setPlacing(false);
    }
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-[#f0f2f5]">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <div className="bg-white rounded-2xl shadow-md p-10 border border-gray-100">
            <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" />
            <h1 className="text-3xl font-bold text-[#001F3F] mb-3">Order Placed Successfully!</h1>
            <p className="text-gray-500 mb-2">Your order ID is:</p>
            <p className="text-lg font-mono bg-gray-100 px-4 py-2 rounded-lg inline-block mb-6">{orderId.slice(0, 8).toUpperCase()}</p>
            <p className="text-gray-500 mb-8">
              Payment: {paymentMethod === 'razorpay' ? 'Razorpay (Online)' : 'Cash on Delivery'}.{' '}
              {paymentMethod === 'razorpay' ? 'Your payment has been received.' : `You will pay ₹${Math.round(placedTotalAmount)} at the time of delivery.`}
            </p>
            <div className="flex gap-4 justify-center">
              <Link to="/orders" className="px-6 py-3 bg-[#001F3F] text-white rounded-xl font-bold hover:bg-[#003366] transition-colors">
                View Orders
              </Link>
              <Link to="/shop" className="px-6 py-3 bg-[#FF6B35] text-white rounded-xl font-bold hover:bg-[#E85A2A] transition-colors">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const inputCls = "w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] text-gray-800 placeholder-gray-400 bg-white transition-colors text-sm";
  const labelCls = "block text-sm font-medium text-gray-700 mb-1.5";

  return (
    <div className="min-h-screen bg-[#f0f2f5] overflow-x-hidden">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8 overflow-x-hidden">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-1.5 hover:text-[#FF6B35] text-gray-500 transition-colors flex-shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-[#001F3F]">Checkout</h1>
        </div>

        {checkoutItems.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center">
            <p className="text-gray-500 text-lg">Your cart is empty</p>
            <Link to="/shop" className="inline-block mt-4 px-6 py-3 bg-[#FF6B35] text-white rounded-xl font-bold hover:bg-[#E85A2A]">
              Shop Now
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6 [&>*]:min-w-0">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-5">

              {/* Delivery Address */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
                <div className="flex items-center gap-2.5 mb-5">
                  <Truck className="w-5 h-5 text-[#FF6B35] flex-shrink-0" />
                  <h2 className="text-base sm:text-lg font-bold text-[#001F3F]">Delivery Address</h2>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 [&>*]:min-w-0">
                  <div>
                    <label className={labelCls}>Full Name *</label>
                    <input type="text" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} className={inputCls} placeholder="Enter full name" />
                  </div>
                  <div>
                    <label className={labelCls}>Phone Number *</label>
                    <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className={inputCls} placeholder="10-digit phone number" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>House/Flat No., Building *</label>
                    <input type="text" value={profile.address_line1} onChange={(e) => setProfile({ ...profile, address_line1: e.target.value })} className={inputCls} placeholder="House/Flat No., Building name" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Street, Locality</label>
                    <input type="text" value={profile.address_line2} onChange={(e) => setProfile({ ...profile, address_line2: e.target.value })} className={inputCls} placeholder="Street, Area, Locality" />
                  </div>
                  <div>
                    <label className={labelCls}>City *</label>
                    <input type="text" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} className={inputCls} placeholder="City" />
                  </div>
                  <div className="relative" data-state-select>
                    <label className={labelCls}>State *</label>
                    <button
                      type="button"
                      onClick={() => { setStateOpen((o) => !o); setStateQuery(''); }}
                      className={`${inputCls} flex items-center justify-between text-left ${!profile.state ? 'text-gray-400' : 'text-gray-800'}`}
                    >
                      <span className="truncate flex-1 min-w-0">{profile.state || 'Select state'}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${stateOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {stateOpen && (
                      <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                        <input
                          type="text"
                          value={stateQuery}
                          onChange={(e) => setStateQuery(e.target.value)}
                          placeholder="Type to search..."
                          className="w-full px-4 py-2.5 border-b border-gray-100 focus:outline-none text-sm text-gray-800 placeholder-gray-400"
                          autoFocus
                        />
                        <div className="max-h-52 overflow-y-auto">
                          {INDIAN_STATES.filter((s) => s.toLowerCase().includes(stateQuery.toLowerCase())).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => { setProfile({ ...profile, state: s }); setStateOpen(false); setStateQuery(''); }}
                              className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-gray-700 hover:bg-[#FFF7F3] hover:text-[#FF6B35] transition-colors text-left"
                            >
                              <span>{s}</span>
                              {profile.state === s && <Check className="w-4 h-4 text-[#FF6B35] flex-shrink-0" />}
                            </button>
                          ))}
                          {INDIAN_STATES.filter((s) => s.toLowerCase().includes(stateQuery.toLowerCase())).length === 0 && (
                            <p className="px-4 py-3 text-sm text-gray-400">No state found</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Pincode *</label>
                    <div className="flex gap-2">
                      <input type="text" value={profile.pincode} onChange={(e) => { setProfile({ ...profile, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }); setPincodeResult(null); setPincodeError(''); }} className={inputCls} placeholder="6-digit pincode" maxLength={6} />
                      <button
                        type="button"
                        onClick={checkPincode}
                        disabled={pincodeChecking || !/^\d{6}$/.test(profile.pincode)}
                        className="px-4 py-3 bg-[#001F3F] text-white font-semibold text-sm rounded-xl hover:bg-[#003366] transition-colors disabled:opacity-50 whitespace-nowrap flex-shrink-0"
                      >
                        {pincodeChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check'}
                      </button>
                    </div>
                    {pincodeResult?.serviceable && (
                      <p className="text-xs text-green-600 font-semibold mt-1.5 flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Delivery available (COD: {pincodeResult.cod ? 'Yes' : 'No'}, Prepaid: {pincodeResult.prepaid ? 'Yes' : 'No'})
                      </p>
                    )}
                    {pincodeError && (
                      <p className="text-xs text-red-500 font-semibold mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {pincodeError}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="w-4 h-4 accent-[#FF6B35] rounded" />
                      <span className="text-sm text-gray-600">Save address for future orders</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Coupon Code */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
                <div className="flex items-center gap-2.5 mb-4">
                  <Tag className="w-5 h-5 text-[#FF6B35]" />
                  <h2 className="text-lg font-bold text-[#001F3F]">Coupon Code</h2>
                </div>
                {couponApplied ? (
                  <div className="bg-green-50 border border-green-200 px-4 py-3 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-green-700">{couponApplied.code}</span>
                        <span className="text-green-600 text-sm ml-2">
                          ({couponApplied.discount_type === 'percentage' ? `${couponApplied.discount_value}% off` : `₹${couponApplied.discount_value} off`})
                        </span>
                      </div>
                      <button onClick={removeCoupon} className="text-red-500 font-semibold text-sm hover:text-red-700">Remove</button>
                    </div>
                    {couponApplied.description && (
                      <p className="text-green-600 text-xs mt-1.5 font-medium">{couponApplied.description}</p>
                    )}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="ENTER COUPON CODE"
                      className="flex-1 min-w-0 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#FF6B35] text-sm font-medium uppercase tracking-wide text-gray-700 placeholder-gray-400 bg-white transition-colors"
                    />
                    <button
                      onClick={applyCoupon}
                      disabled={couponLoading}
                      className="px-6 py-3 bg-[#001F3F] text-white font-bold text-sm rounded-xl hover:bg-[#003366] transition-colors disabled:opacity-50"
                    >
                      {couponLoading ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                )}
                {couponError && <p className="text-red-500 text-sm mt-2">{couponError}</p>}
              </div>

              {/* Terms & Policies */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
                <h2 className="text-base sm:text-lg font-bold text-[#001F3F] mb-1">Terms & Policies</h2>
                <p className="text-sm text-gray-400 mb-4">Please read and accept the following policies before placing your order:</p>
                <div className="space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" checked={acceptPrivacy} onChange={(e) => setAcceptPrivacy(e.target.checked)} className="w-4 h-4 mt-0.5 accent-[#FF6B35] rounded flex-shrink-0" />
                    <span className="text-sm text-gray-600">
                      I have read and agree to the{' '}
                      <Link to="/privacy" target="_blank" className="text-[#004E89] underline hover:text-[#FF6B35]">Privacy Policy</Link>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" checked={acceptCancellation} onChange={(e) => setAcceptCancellation(e.target.checked)} className="w-4 h-4 mt-0.5 accent-[#FF6B35] rounded flex-shrink-0" />
                    <span className="text-sm text-gray-600">
                      I have read and agree to the{' '}
                      <Link to="/cancellation" target="_blank" className="text-[#004E89] underline hover:text-[#FF6B35]">Cancellation Policy</Link>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" checked={acceptReturn} onChange={(e) => setAcceptReturn(e.target.checked)} className="w-4 h-4 mt-0.5 accent-[#FF6B35] rounded flex-shrink-0" />
                    <span className="text-sm text-gray-600">
                      I have read and agree to the{' '}
                      <Link to="/returns" target="_blank" className="text-[#004E89] underline hover:text-[#FF6B35]">Refund & Return Policy</Link>
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Right column — Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6 lg:sticky lg:top-6">
                <h2 className="text-lg font-bold text-[#001F3F] mb-4">Order Summary</h2>

                {/* Items */}
                <div className="space-y-3 mb-4 max-h-52 overflow-y-auto pr-1">
                  {checkoutItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <img src={item.toy?.image_url || ''} alt="" className="w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-xl bg-gray-50 border border-gray-100 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{item.toy?.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">Qty: {item.quantity}</p>
                      </div>
                      <span className="text-sm font-bold text-[#001F3F] flex-shrink-0">
                        ₹{Math.round((item.toy?.discount_price || item.toy?.price || 0) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-100 pt-4 space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Subtotal</span>
                    <span className="font-semibold text-gray-800">₹{Math.round(checkoutSubtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount ({couponApplied?.code})</span>
                      <span className="font-semibold">- ₹{Math.round(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Delivery</span>
                    <span className="font-semibold text-green-600">FREE</span>
                  </div>
                  <div className="border-t border-gray-100 pt-2.5 flex justify-between">
                    <span className="text-base font-bold text-[#001F3F]">Total</span>
                    <span className="text-base font-bold text-[#FF6B35]">₹{Math.round(totalAmount)}</span>
                  </div>
                </div>

                {/* Payment Methods */}
                <div className="mt-5 space-y-2.5">
                  <label
                    className="flex items-center gap-3 cursor-pointer p-3.5 rounded-xl border-2 transition-all"
                    style={{ borderColor: paymentMethod === 'razorpay' ? '#FF6B35' : '#e5e7eb', background: paymentMethod === 'razorpay' ? '#FFF7F3' : 'white' }}
                  >
                    <input type="radio" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} className="w-4 h-4 accent-[#FF6B35]" />
                    <CreditCard className="w-4 h-4 text-[#FF6B35]" />
                    <span className="text-sm font-medium text-gray-700">Razorpay (Cards, UPI, Wallets)</span>
                  </label>
                  <label
                    className={`flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all ${pincodeVerified && !codAvailable ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    style={{ borderColor: paymentMethod === 'cod' ? '#FF6B35' : '#e5e7eb', background: paymentMethod === 'cod' ? '#FFF7F3' : 'white' }}
                  >
                    <input
                      type="radio"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      disabled={pincodeVerified && !codAvailable}
                      className="w-4 h-4 accent-[#FF6B35]"
                    />
                    <Banknote className="w-4 h-4 text-[#FF6B35]" />
                    <span className="text-sm font-medium text-gray-700">Cash on Delivery</span>
                    {pincodeVerified && !codAvailable && (
                      <span className="ml-auto text-xs text-red-500 font-semibold">Not available</span>
                    )}
                  </label>
                </div>

                {/* Payment label */}
                <div className="mt-3 px-3 py-2 bg-blue-50 border border-blue-100 rounded-xl">
                  <p className="text-xs font-semibold text-[#004E89] text-center">
                    Payment: {paymentMethod === 'razorpay' ? 'Razorpay (Online)' : 'Cash on Delivery'}
                  </p>
                </div>

                {error && <p className="text-red-500 text-sm mt-3 text-center">{error}</p>}

                <button
                  onClick={placeOrder}
                  disabled={!canPlaceOrder || placing}
                  className="w-full mt-4 bg-[#FF6B35] hover:bg-[#E85A2A] disabled:bg-[#ffb49a] text-white font-bold py-4 rounded-xl transition-all shadow-sm disabled:cursor-not-allowed text-base"
                >
                  {placing ? (paymentMethod === 'razorpay' ? 'Processing Payment...' : 'Placing Order...') : 'Place Order'}
                </button>
                {!allPoliciesAccepted && (
                  <p className="text-xs text-gray-400 text-center mt-2">Please accept all policies to continue</p>
                )}
                {allPoliciesAccepted && addressValid && !pincodeVerified && (
                  <p className="text-xs text-orange-500 text-center mt-2">Please verify your pincode for delivery</p>
                )}
                {pincodeVerified && !codAvailable && paymentMethod === 'cod' && (
                  <p className="text-xs text-red-500 text-center mt-2 font-semibold">COD is currently unavailable for this pincode. Please choose online payment.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
