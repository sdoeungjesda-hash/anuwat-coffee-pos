import React from 'react';
import { X, Printer, QrCode, CheckCircle2 } from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime } from '../utils/format';

export default function ReceiptModal({ order, settings, onClose }) {
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FAF6F1] px-4 py-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            <div>
              <h3 className="text-sm font-bold">
                រក្សាទុកជោគជ័យ • #{String(order.queueNumber || 1).padStart(3, '0')}
              </h3>
              <p className="tnum text-[11px] text-[#7A6252]">{order.orderNumber}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 rounded-xl bg-[#C87D44] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B26A34] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>បោះពុម្ព</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#7A6252] hover:bg-[#EDE3D8] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Receipt + KHQR */}
        <div className="grid flex-1 gap-4 overflow-y-auto bg-[#F4EFE9] p-4 sm:grid-cols-2">
          <div
            id="printable-receipt"
            className="mx-auto w-full max-w-[280px] rounded-xl border border-[#E5D8C9] bg-white p-4 text-xs text-[#222] shadow-xs"
          >
            <div className="border-b border-dashed border-gray-300 pb-2.5 text-center">
              <img
                src="/images/logo-red.png"
                alt="Logo"
                className="mx-auto mb-1 h-14 w-14 object-contain"
              />
              <h4 className="text-sm font-bold text-[#2C1A12]">{settings.shopNameKh}</h4>
              <p className="text-[10px] text-gray-500">{formatDateTime(order.createdAt)}</p>
            </div>

            <div className="space-y-1.5 border-b border-dashed border-gray-300 py-2.5">
              {order.items.map((entry, i) => (
                <div key={i} className="text-[11px]">
                  <div className="flex justify-between font-bold">
                    <span>
                      {entry.item.name} x{entry.qty}
                    </span>
                    <span className="tnum">{formatRiel(entry.unitPrice * entry.qty)}</span>
                  </div>
                  <div className="text-[10px] text-gray-500">
                    {entry.sweetness} • {entry.ice}
                    {entry.toppings?.length > 0 &&
                      ` • +${entry.toppings.map((t) => t.name).join(', ')}`}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 pt-2 text-[11px]">
              <div className="flex justify-between text-sm font-extrabold text-[#2C1A12]">
                <span>សរុប:</span>
                <span className="tnum">{formatRiel(order.total)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>គិតជាដុល្លារ:</span>
                <span className="tnum font-semibold">
                  {formatUsd(order.total, settings.exchangeRate)}
                </span>
              </div>
              {order.paymentMethod === 'cash' && order.changeRiel > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>ប្រាក់អាប់:</span>
                  <span className="tnum">{formatRiel(order.changeRiel)}</span>
                </div>
              )}
            </div>
          </div>

          {/* KHQR Card */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5D8C9] bg-white p-4 text-center shadow-xs">
            <div className="mb-2 flex items-center gap-1.5 rounded-full bg-[#E1232E] px-3 py-1 text-xs font-bold text-white">
              <QrCode className="h-3.5 w-3.5" />
              <span>KHQR</span>
            </div>
            <p className="mb-2 text-xs font-bold text-[#2C1A12]">{settings.khqrAccountName}</p>

            {settings.khqrImage ? (
              <img
                src={settings.khqrImage}
                alt="KHQR"
                className="mb-3 h-44 w-44 rounded-xl border border-gray-200 object-contain p-1"
              />
            ) : (
              <div className="mb-3 flex h-40 w-40 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8C7B4] bg-[#FAF6F1] p-3">
                <QrCode className="mb-1 h-14 w-14 text-[#3B2113]" />
                <p className="text-[10px] text-[#7A6252]">Upload រូប QR ក្នុងការកំណត់</p>
              </div>
            )}

            <div className="w-full rounded-xl bg-[#FAF6F1] py-2">
              <div className="tnum text-base font-extrabold text-[#A45D28]">
                {formatRiel(order.total)}
              </div>
              <div className="tnum text-xs font-semibold text-[#7A6252]">
                {formatUsd(order.total, settings.exchangeRate)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
