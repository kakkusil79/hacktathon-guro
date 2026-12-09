"use client";

import { useState } from "react";

export type ItemRow = {
  productName: string;
  spec: string;
  quantity: string;
  unit: string;
  unitPrice: string;
};

const empty: ItemRow = { productName: "", spec: "", quantity: "", unit: "PCS", unitPrice: "" };

const toNum = (s: string) => Number(s.replace(/,/g, "")) || 0;

export function ItemsEditor({ initial, currency }: { initial?: ItemRow[]; currency: string }) {
  const [rows, setRows] = useState<ItemRow[]>(initial?.length ? initial : [{ ...empty }]);

  const update = (i: number, key: keyof ItemRow, value: string) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [key]: value } : row)));

  const total = rows.reduce((s, r) => s + toNum(r.quantity) * toNum(r.unitPrice), 0);

  return (
    <div className="overflow-x-auto">
      <table className="table min-w-[760px]">
        <thead>
          <tr>
            <th className="w-10">No</th>
            <th>제품명 *</th>
            <th>규격/사양</th>
            <th className="w-28">수량 *</th>
            <th className="w-24">단위</th>
            <th className="w-32">단가 ({currency})</th>
            <th className="w-36 text-right">금액</th>
            <th className="w-12" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="text-center text-gray-500">{i + 1}</td>
              <td>
                <input name="item.productName" className="input" value={r.productName} onChange={(e) => update(i, "productName", e.target.value)} />
              </td>
              <td>
                <input name="item.spec" className="input" value={r.spec} onChange={(e) => update(i, "spec", e.target.value)} />
              </td>
              <td>
                <input name="item.quantity" inputMode="numeric" className="input text-right" value={r.quantity} onChange={(e) => update(i, "quantity", e.target.value)} />
              </td>
              <td>
                <input name="item.unit" className="input" value={r.unit} onChange={(e) => update(i, "unit", e.target.value)} />
              </td>
              <td>
                <input name="item.unitPrice" inputMode="decimal" className="input text-right" value={r.unitPrice} onChange={(e) => update(i, "unitPrice", e.target.value)} />
              </td>
              <td className="text-right font-semibold tabular-nums">
                {(toNum(r.quantity) * toNum(r.unitPrice)).toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </td>
              <td>
                {rows.length > 1 && (
                  <button type="button" className="text-sm font-bold text-red-700 hover:underline" onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}>
                    삭제
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={6} className="pt-3">
              <button type="button" className="btn-outline" onClick={() => setRows((r) => [...r, { ...empty }])}>
                + 품목 추가
              </button>
            </td>
            <td className="pt-3 text-right text-base font-extrabold tabular-nums">
              {currency} {total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
