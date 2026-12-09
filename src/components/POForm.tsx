"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { ItemsEditor, type ItemRow } from "@/components/ItemsEditor";
import type { FormState } from "@/actions/auth";

export type PODefaults = {
  poNo?: string;
  poDate?: string;
  buyerName?: string;
  buyerCountry?: string;
  salesRepId?: number;
  currency?: string;
  paymentTerms?: string;
  incoterms?: string;
  requestedEta?: string;
  requirements?: string;
  items?: ItemRow[];
};

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults: PODefaults;
  buyers: { name: string; country: string }[];
  salesReps: { id: number; name: string }[];
  submitLabel: string;
};

const CURRENCIES = ["USD", "EUR", "JPY", "CNY", "KRW"];

/** 바이어 PO 입력 양식 */
export function POForm({ action, defaults, buyers, salesReps, submitLabel }: Props) {
  const [currency, setCurrency] = useState(defaults.currency ?? "USD");
  const [country, setCountry] = useState(defaults.buyerCountry ?? "");

  return (
    <ActionForm action={action} submitLabel={submitLabel} className="flex flex-col gap-5">
      <section className="card">
        <div className="card-head">
          <h2 className="card-title">① 바이어 PO 기본정보</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">바이어 PO 번호 *</label>
            <input name="poNo" className="input" defaultValue={defaults.poNo} required />
          </div>
          <div>
            <label className="label">PO 일자 *</label>
            <input name="poDate" type="date" className="input" defaultValue={defaults.poDate} required />
          </div>
          <div>
            <label className="label">바이어 *</label>
            <input
              name="buyerName"
              className="input"
              list="buyer-list"
              defaultValue={defaults.buyerName}
              placeholder="기존 바이어 선택 또는 새로 입력"
              required
              onChange={(e) => {
                const b = buyers.find((x) => x.name === e.target.value);
                if (b) setCountry(b.country);
              }}
            />
            <datalist id="buyer-list">
              {buyers.map((b) => (
                <option key={b.name} value={b.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label">국가</label>
            <input name="buyerCountry" className="input" value={country} onChange={(e) => setCountry(e.target.value)} />
          </div>
          <div>
            <label className="label">서울 담당자</label>
            <select name="salesRepId" className="input" defaultValue={defaults.salesRepId}>
              {salesReps.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">통화</label>
            <select name="currency" className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">결제조건 *</label>
            <input name="paymentTerms" className="input" defaultValue={defaults.paymentTerms} placeholder="예: T/T 30% advance, 70% before shipment" required />
          </div>
          <div>
            <label className="label">선적조건 (Incoterms) *</label>
            <input name="incoterms" className="input" defaultValue={defaults.incoterms} placeholder="예: FOB Busan" required />
          </div>
          <div>
            <label className="label">바이어 요청 납기</label>
            <input name="requestedEta" type="date" className="input" defaultValue={defaults.requestedEta} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="label">기타 요구사항</label>
            <textarea name="requirements" rows={2} className="input" defaultValue={defaults.requirements} placeholder="포장, 라벨, 인증서, 검사 등 바이어 요구사항" />
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">② 품목 (제품명 · 수량 · 단가)</h2>
        </div>
        <div className="p-4">
          <ItemsEditor initial={defaults.items} currency={currency} />
        </div>
      </section>
    </ActionForm>
  );
}
