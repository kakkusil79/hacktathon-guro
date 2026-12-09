"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { FormState } from "@/actions/auth";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  children: ReactNode;
  submitLabel?: string;
  className?: string;
  /** 성공 시 입력값 비우기 (추가용 폼) */
  resetOnOk?: boolean;
  submitClassName?: string;
};

/**
 * 서버 액션 폼. 오류가 나도 입력값이 지워지지 않도록 직접 submit 합니다.
 */
export function ActionForm({
  action,
  children,
  submitLabel = "저장",
  className,
  resetOnOk,
  submitClassName = "btn-primary",
}: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnOk && state?.ok) formRef.current?.reset();
  }, [state, resetOnOk]);

  return (
    <form
      ref={formRef}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {children}
      <div className="mt-3 flex items-center gap-3">
        <button type="submit" className={submitClassName} disabled={pending}>
          {pending ? "처리 중…" : submitLabel}
        </button>
        {state?.error && <p className="text-sm font-semibold text-red-700">{state.error}</p>}
        {state?.ok && !pending && (
          <p className="text-sm font-semibold text-green-800">{state.ok}</p>
        )}
      </div>
    </form>
  );
}
