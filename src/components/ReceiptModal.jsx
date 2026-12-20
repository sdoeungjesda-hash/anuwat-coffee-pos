import React, { useState } from 'react';
import { X, Printer, QrCode, CheckCircle2, Tag } from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime } from '../utils/format';

const ORDER_TYPE_LABEL = {
  takeaway: 'ខ្ចប់ (Takeaway)',
  dine_in: 'នៅហាង (Dine-in)',
  delivery: 'ដឹកជញ្ជូន (Delivery)',
};

export default function ReceiptModal({ order, settings, onClose }) {
  const [viewMode, setViewMode] = useState('receipt'); // 'receipt' | 'sticker'
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] bg-[#FAF6F1] px-4 py-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            <div>
              <h3 className="text-sm font-bold sm:text-base">
                ជោគជ័យ • លេខរៀង #{String(order.queueNumber || 1).padStart(3, '0')}
              </h3>
              <p className="text-[11px] text-[#7A6252]">{order.orderNumber}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'receipt' ? 'sticker' : 'receipt'))}
              className="flex items-center gap-1 rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-xs font-bold text-[#3B2113] hover:bg-[#EFE6DC] cursor-pointer"
            >
              <Tag className="h-3.5 w-3.5" />
              <span>{viewMode === 'receipt' ? 'Sticker កែវ' : 'វិក្កយបត្រ'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-[#C87D44] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B26A34] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>បោះពុម្ព</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#7A6252] hover:bg-[#EDE3D8] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="grid flex-1 gap-5 overflow-y-auto bg-[#F4EFE9] p-4 sm:p-5 md:grid-cols-2">
          {viewMode === 'receipt' ? (
            <div
              id="printable-receipt"
              className="mx-auto w-full max-w-[300px] rounded-xl border border-[#E5D8C9] bg-white p-4 text-xs text-[#222] shadow-sm"
            >
              <div className="border-b border-dashed border-gray-300 pb-3 text-center">
                <img
                  src="/images/logo-red.png"
                  alt="Logo"
                  className="mx-auto mb-1.5 h-16 w-16 object-contain"
                />
                <h4 className="text-sm font-bold text-[#2C1A12]">{settings.shopNameKh}</h4>
                <p className="text-[10px] font-semibold tracking-wider text-gray-500">
                  {settings.shopNameEn}
                </p>
                {settings.address && <p className="mt-0.5 text-[10px] text-gray-600">{settings.address}</p>}
                {settings.phone && <p className="text-[10px] text-gray-600">Tel: {settings.phone}</p>}
                <div className="mt-2 inline-block rounded-lg bg-[#2C1A12] px-3 py-1 text-sm font-extrabold text-white">
                  Queue #{String(order.queueNumber || 1).padStart(3, '0')}
                </div>
              </div>

              <div className="space-y-0.5 border-b border-dashed border-gray-300 py-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-gray-500">លេខវិក្កយបត្រ:</span>
                  <span className="font-bold">{order.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">ប្រភេទ:</span>
                  <span className="font-semibold">
                    {ORDER_TYPE_LABEL[order.orderType] || 'ខ្ចប់'}
                    {order.tableLabel ? ` (${order.tableLabel})` : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">កាលបរិច្ឆេទ:</span>
                  <span>{formatDateTime(order.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">ទូទាត់តាម:</span>
                  <span className="font-semibold">
                    {order.paymentMethod === 'khqr'
                      ? 'KHQR / ស្កេន QR'
                      : order.paymentMethod === 'split'
                      ? `បំបែក (${formatRiel(order.splitCashRiel)} + KHQR ${formatRiel(order.splitKhqrRiel)})`
                      : 'សាច់ប្រាក់'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-b border-dashed border-gray-300 py-2.5">
                {order.items.map((entry, i) => (
                  <div key={i} className="text-[11px]">
                    <div className="flex justify-between font-semibold">
                      <span>
                        {entry.item.name} x{entry.qty}
                      </span>
                      <span>{formatRiel(entry.unitPrice * entry.qty)}</span>
                    </div>
                    <div className="text-[10px] text-gray-500">
                      {entry.size ? `Size ${entry.size} • ` : ''}
                      {entry.serving ? `${entry.serving} • ` : ''}
                      {entry.sweetness} • {entry.ice}
                      {entry.toppings?.length > 0 &&
                        ` • +${entry.toppings.map((t) => t.name).join(', ')}`}
                    </div>
                    {entry.note && <div className="text-[10px] italic text-gray-500">"{entry.note}"</div>}
                  </div>
                ))}
              </div>

              <div className="space-y-1 border-b border-dashed border-gray-300 py-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-gray-600">សរុប:</span>
                  <span>{formatRiel(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>បញ្ចុះតម្លៃ ({order.discountLabel}):</span>
                    <span>-{formatRiel(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 text-sm font-bold text-[#2C1A12]">
                  <span>សរុបត្រូវបង់:</span>
                  <span>{formatRiel(order.total)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-gray-600">
                  <span>គិតជាដុល្លារ:</span>
                  <span className="font-semibold">{formatUsd(order.total, settings.exchangeRate)}</span>
                </div>
                {order.paymentMethod === 'cash' && (
                  <>
                    <div className="flex justify-between pt-1 text-[11px]">
                      <span className="text-gray-600">ប្រាក់ទទួល:</span>
                      <span>{formatRiel(order.cashReceivedRiel)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-gray-600">ប្រាក់អាប់:</span>
                      <span>{formatRiel(order.changeRiel)}</span>
                    </div>
                  </>
                )}
              </div>

              <p className="pt-3 text-center text-[11px] font-medium text-gray-600">
                សូមអរគុណ! សូមអញ្ជើញមកពិសាម្ដងទៀត ☕
              </p>
            </div>
          ) : (
            /* Cup Sticker Labels */
            <div id="printable-receipt" className="mx-auto w-full max-w-[300px] space-y-3">
              {order.items.map((entry, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border-2 border-dashed border-[#3B2113] bg-white p-3 text-xs shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-gray-200 pb-1.5">
                    <span className="font-extrabold text-[#2C1A12]">
                      #{String(order.queueNumber || 1).padStart(3, '0')}
                    </span>
                    <span className="text-[10px] font-bold text-[#A45D28]">
                      {settings.shopNameKh}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold text-[#2C1A12]">
                    {entry.item.name} (x{entry.qty})
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-gray-700">
                    {entry.size ? `Size ${entry.size} • ` : ''}
                    {entry.serving ? `${entry.serving} • ` : ''}
                    {entry.sweetness} • {entry.ice}
                  </div>
                  {entry.toppings?.length > 0 && (
                    <div className="mt-0.5 text-[11px] font-bold text-emerald-700">
                      + {entry.toppings.map((t) => t.name).join(', ')}
                    </div>
                  )}
                  {entry.note && (
                    <div className="mt-0.5 text-[11px] italic text-red-600">"{entry.note}"</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* KHQR Payment Card */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5D8C9] bg-white p-4 text-center shadow-sm">
            <div className="mb-2 flex items-center gap-1.5 rounded-full bg-[#E1232E] px-3.5 py-1 text-xs font-bold text-white">
              <QrCode className="h-3.5 w-3.5" />
              <span>KHQR PAYMENT</span>
            </div>
            <p className="text-xs font-bold text-[#2C1A12]">{settings.khqrAccountName}</p>
            <p className="mb-3 text-[11px] text-[#7A6252]">គណនី: {settings.khqrAccountNumber}</p>

            {settings.khqrImage ? (
              <img
                src={settings.khqrImage}
                alt="KHQR Code"
                className="mb-3 h-48 w-48 rounded-xl border border-gray-200 object-contain p-1"
              />
            ) : (
              <div className="mb-3 flex h-44 w-44 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8C7B4] bg-[#FAF6F1] p-3 text-center">
                <QrCode className="mb-1.5 h-16 w-16 text-[#3B2113]" />
                <p className="text-[10px] text-[#7A6252]">
                  Upload រូប KHQR ពិតប្រាកដនៅក្នុងផ្ទាំង <strong>ការកំណត់</strong>
                </p>
              </div>
            )}

            <div className="w-full rounded-xl bg-[#FAF6F1] px-3 py-2">
              <div className="text-base font-extrabold text-[#A45D28]">
                {formatRiel(order.paymentMethod === 'split' ? order.splitKhqrRiel : order.total)}
              </div>
              <div className="text-xs font-semibold text-[#7A6252]">
                {formatUsd(
                  order.paymentMethod === 'split' ? order.splitKhqrRiel : order.total,
                  settings.exchangeRate
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
