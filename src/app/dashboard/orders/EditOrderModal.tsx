import { getMerchantProductThumbnailUrl } from '@/utils/imageOptimizer';
import React, { useState } from 'react';
import { X, Trash2, Plus, Minus } from 'lucide-react';

interface OrderItem {
  productId: string;
  variantId?: string;
  color?: string;
  size?: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
}

interface Order {
  _id: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  note: string;
  totalPrice: number;
  subTotal: number;
  shippingCharge: number;
  discount?: number;
  paymentStatus: string;
  isDeliveryChargePaid?: boolean;
  status: string;
  orderSourceType?: 'storefront' | 'manual';
  orderSource?: string;
  deliveryMethod?: 'standard' | 'post_office';
  postOfficeName?: string;
  createdAt: string;
  items: OrderItem[];
  consignmentId?: string;
}

interface EditOrderModalProps {
  order: Order;
  onClose: () => void;
  onSave: (id: string, payload: any) => Promise<void>;
}

export function EditOrderModal({ order, onClose, onSave }: EditOrderModalProps) {
  const initialSubTotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const initialDiscount = order.discount || 0;
  const derivedShippingCharge = order.shippingCharge !== undefined && order.shippingCharge !== 0 
    ? order.shippingCharge 
    : Math.max(0, order.totalPrice - Math.max(0, initialSubTotal - initialDiscount));

  const [items, setItems] = useState<OrderItem[]>(order.items);
  const [status, setStatus] = useState(order.status);
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus || 'unpaid');
  const [isDeliveryChargePaid, setIsDeliveryChargePaid] = useState(order.isDeliveryChargePaid || false);
  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'post_office'>(
    order.deliveryMethod === 'post_office' ? 'post_office' : 'standard'
  );
  const [postOfficeName, setPostOfficeName] = useState(order.postOfficeName || '');
  const [shippingCharge] = useState(derivedShippingCharge);
  const [discount, setDiscount] = useState(initialDiscount);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subTotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const normalizedDiscount = Math.min(Math.max(0, Number(discount) || 0), subTotal);
  const discountedSubTotal = Math.max(0, subTotal - normalizedDiscount);
  const totalPrice = isDeliveryChargePaid ? discountedSubTotal : discountedSubTotal + shippingCharge;

  const handleUpdateQuantity = (index: number, delta: number) => {
    setItems(items.map((item, idx) => {
      if (idx === index) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQuantity };
      }
      return item;
    }));
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const payload = {
      status,
      paymentStatus,
      isDeliveryChargePaid,
      deliveryMethod,
      postOfficeName: deliveryMethod === 'post_office' ? postOfficeName.trim() : '',
      shippingCharge,
      discount: normalizedDiscount,
      subTotal,
      totalPrice,
      items
    };

    try {
      await onSave(order._id, payload);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans">
      <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-gray-900">Edit Order Details</h2>
            {order.orderSourceType === 'manual' && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-blue-600 border border-blue-200">
                Manual Order{order.orderSource ? ` • ${order.orderSource}` : ''}
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:bg-gray-200 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-8">
          {/* Order Items */}
          <div>
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider">Products</h3>
            <div className="space-y-4">
              {items.map((item, idx) => (
                <div key={item.variantId ? `${item.productId}-${item.variantId}` : `${item.productId}-${idx}`} className="flex items-center gap-4 border border-gray-100 rounded-xl p-3 bg-white shadow-sm">
                  <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden shrink-0 border border-gray-200 p-1">
                    <img src={getMerchantProductThumbnailUrl(item.image)} alt={item.title} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-gray-900 truncate">{item.title}</h4>
                    {(item.color || item.size) && (
                      <div className="flex flex-wrap gap-1.5 mt-0.5 mb-1">
                        {item.color && (
                          <span className="inline-flex items-center px-1.5 py-0.2 text-[10px] font-semibold bg-slate-50 text-slate-700 rounded border border-blue-200">
                            Color: {item.color}
                          </span>
                        )}
                        {item.size && (
                          <span className="inline-flex items-center px-1.5 py-0.2 text-[10px] font-semibold bg-blue-50 text-blue-700 rounded border border-blue-200">
                            Size: {item.size}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-sm text-gray-500">{item.price.toLocaleString()} BDT × {item.quantity} = <span className="font-bold text-gray-900">{(item.price * item.quantity).toLocaleString()} BDT</span></div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                      <button 
                        type="button"
                        onClick={() => handleUpdateQuantity(idx, -1)}
                        className="px-3 py-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 font-semibold text-gray-900 text-sm">{item.quantity}</span>
                      <button 
                        type="button"
                        onClick={() => handleUpdateQuantity(idx, 1)}
                        className="px-3 py-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <button 
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove product"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <div className="text-center py-6 bg-red-50 text-red-600 rounded-xl font-medium border border-red-100">
                  Order must have at least one product.
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Status & Payment */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Order Status</label>
                <select 
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-blue-600 bg-white font-medium text-gray-700"
                >
                  {order.status === 'pending' && (
                    <option value="pending">Pending (Awaiting Confirmation)</option>
                  )}
                  <option value="confirmed">Confirmed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="returned">Returned</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Payment Status</label>
                <select 
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-blue-600 bg-white font-medium text-gray-700 mb-4"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                </select>
                
                <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                  <input
                    type="checkbox"
                    checked={isDeliveryChargePaid}
                    onChange={(e) => setIsDeliveryChargePaid(e.target.checked)}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-600"
                  />
                  <span className="text-sm font-bold text-gray-700">Delivery Charge Paid in Advance</span>
                </label>

                <div className="mt-4">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Delivery Method</label>
                  <select
                    value={deliveryMethod}
                    onChange={(e) => setDeliveryMethod(e.target.value as 'standard' | 'post_office')}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-blue-600 bg-white font-medium text-gray-700"
                  >
                    <option value="standard">Regular Courier</option>
                    <option value="post_office">Post Office (ডাক বিভাগ / পোস্ট অফিস)</option>
                  </select>
                </div>

                {deliveryMethod === 'post_office' && (
                  <div className="mt-3">
                    <label className="block text-xs font-bold text-gray-600 mb-1.5">
                      Post Office / Branch Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={postOfficeName}
                      onChange={(e) => setPostOfficeName(e.target.value)}
                      placeholder="e.g. Gazipur Sadar Post Office"
                      maxLength={120}
                      className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-blue-600 bg-white text-gray-800"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
              <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider">Summary</h3>
              
              <div className="space-y-3 mb-4">
                <div className="flex justify-between items-center text-sm font-medium text-gray-600">
                  <span>Subtotal</span>
                  <span>{subTotal.toLocaleString()} BDT</span>
                </div>
                <div className="flex justify-between items-center text-sm font-medium text-gray-600">
                  <span>Discount (BDT)</span>
                  <input
                    type="number"
                    min={0}
                    max={subTotal}
                    value={discount}
                    onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-24 text-right border border-gray-300 rounded-lg px-2.5 py-1 text-sm font-bold text-gray-900 bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="flex justify-between items-center text-sm font-medium text-gray-600">
                  <span>Shipping Charge</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-900">{shippingCharge} BDT</span>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-between items-center text-lg font-black text-gray-900 border-t border-gray-200 pt-3">
                <span>Grand Total</span>
                <span className="text-blue-600">{totalPrice.toLocaleString()} BDT</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
          <button 
            type="button" 
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || items.length === 0}
            className="px-5 py-2.5 text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 rounded-xl transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting ? 'Updating...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
