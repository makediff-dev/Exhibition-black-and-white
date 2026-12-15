"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { HelpCircle, Shield, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { CardField } from "@/components/ui/card-field";
import { EmptyState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import type { Payment } from "@/data/types";
import { SEED_PAYMENTS } from "@/data/mocks/seed";
import { useAuthStore, usePrototypeStore } from "@/lib/store";
import { isDealForUser } from "@/lib/utils/user-entity-map";
import { isPaymentForUser } from "@/lib/utils/cabinet-scope";
import { DisputesTab } from "@/components/finance/disputes-tab";
import { formatDate, formatPrice } from "@/lib/utils/formatters";
import { getPaymentStatus, isOpenInvoice } from "@/lib/state/payment-machine";
import {
  getEscrowLinkNote,
  getFinanceBasisLabel,
  getFinanceBreakdown,
  isFinanceEscrow,
} from "@/lib/domain/finance";
import {
  getLedgerPairNote,
  getPaymentOperationLabel,
  getPaymentTradeSideLabel,
  isViewerPayer,
  isViewerPayee,
  keepOwnLedgerCopy,
  paymentMatchesRoleLedger,
} from "@/lib/utils/payment-presentation";

const PENDING_PAYMENT_ORDER = ["pay-4", "pay-8"];

function mergePayments(storedPayments: Payment[]): Payment[] {
  const ids = new Set(storedPayments.map((payment) => payment.id));
  const missing = SEED_PAYMENTS.filter((payment) => !ids.has(payment.id));
  return missing.length ? [...storedPayments, ...missing] : storedPayments;
}

const PAYMENT_TABS = [
  { id: "payable", label: "К оплате" },
  { id: "receivable", label: "К получению" },
  { id: "history", label: "История платежей" },
  { id: "safe", label: "Безопасные сделки" },
  { id: "payouts", label: "Выплаты" },
  { id: "refunds", label: "Возвраты" },
  { id: "disputes", label: "Споры" },
];

export function PaymentsPanel({ defaultTab = "payable" }: { defaultTab?: string }) {
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const storePayments = usePrototypeStore((state) => state.payments);
  const deals = usePrototypeStore((state) => state.deals);
  const payments = useMemo(() => mergePayments(storePayments), [storePayments]);

  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || defaultTab);

  const dealMap = useMemo(
    () => Object.fromEntries(deals.map((d) => [d.id, d])),
    [deals]
  );

  const scopedPayments = useMemo(
    () =>
      keepOwnLedgerCopy(
        payments.filter(
          (payment) =>
            isPaymentForUser(payment, user, deals) && paymentMatchesRoleLedger(payment, user?.role)
        ),
        user?.role === "venue" ? "venue" : user?.role === "organizer" ? "organizer" : "other"
      ),
    [payments, user, deals]
  );

  const filteredPayments = useMemo(() => {
    const filtered = scopedPayments.filter((p) => {
      switch (activeTab) {
        case "payable":
          return isOpenInvoice(p) && isViewerPayer(p, user);
        case "receivable":
          return isOpenInvoice(p) && isViewerPayee(p, user);
        case "history":
          return p.status === "paid";
        case "safe":
          return isFinanceEscrow(p);
        case "payouts":
          return p.type === "Выплата";
        case "refunds":
          return p.status === "refunded";
        default:
          return true;
      }
    });

    if (activeTab !== "payable" && activeTab !== "receivable") return filtered;

    return [...filtered].sort((a, b) => {
      const aIndex = PENDING_PAYMENT_ORDER.indexOf(a.id);
      const bIndex = PENDING_PAYMENT_ORDER.indexOf(b.id);
      if (aIndex !== -1 || bIndex !== -1) {
        return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
      }
      return a.date.localeCompare(b.date);
    });
  }, [scopedPayments, activeTab]);

  const breakdown = useMemo(() => {
    const myDeals = deals.filter((deal) => isDealForUser(deal, user));
    const orderAmount = myDeals.reduce((sum, d) => sum + d.totalPrice, 0);
    const finance = getFinanceBreakdown(scopedPayments);
    return {
      orderAmount,
      reserve: finance.reserve,
      paid: finance.payouts,
      available: finance.available,
      refunded: finance.refunded,
    };
  }, [deals, scopedPayments, user]);

  return (
    <>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
          <Card>
            <CardDescription>Сумма заказов</CardDescription>
            <CardTitle className="mt-1">{formatPrice(breakdown.orderAmount)}</CardTitle>
          </Card>
          <Card>
            <CardDescription className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 shrink-0" />
              <span>В резерве</span>
              <Tooltip
                persistent
                placement="bottom"
                content="Замороженные на платформе средства по безопасным сделкам. Оплата зарезервирована до приёмки работ и переводится исполнителям после подтверждения этапов."
              >
                <button
                  type="button"
                  className="shrink-0 text-gray-500 hover:text-gray-900"
                  aria-label="Что такое резерв"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
              </Tooltip>
            </CardDescription>
            <CardTitle className="mt-1">{formatPrice(breakdown.reserve)}</CardTitle>
          </Card>
          <Card>
            <CardDescription>Оплачено</CardDescription>
            <CardTitle className="mt-1">{formatPrice(breakdown.paid)}</CardTitle>
          </Card>
          <Card>
            <CardDescription className="flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5" /> Доступно
            </CardDescription>
            <CardTitle className="mt-1">{formatPrice(breakdown.available)}</CardTitle>
          </Card>
          <Card>
            <CardDescription>Возвращено</CardDescription>
            <CardTitle className="mt-1">{formatPrice(breakdown.refunded)}</CardTitle>
        </Card>
      </div>

      <Tabs tabs={PAYMENT_TABS} activeTab={activeTab} onChange={setActiveTab} className="mb-6" />
      <div
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
      >
      {activeTab === "disputes" ? (
        <DisputesTab deals={deals} />
      ) : filteredPayments.length === 0 ? (
        <EmptyState
          title="Записи не найдены"
          description="В этой вкладке пока нет финансовых операций"
        />
      ) : (
        <div className="catalog-cards-grid catalog-cards-grid--projects">
          {filteredPayments.map((payment) => {
            const deal = payment.dealId ? dealMap[payment.dealId] : undefined;

            const cardHref = deal
              ? `/deals/${deal.id}`
              : payment.orderId
                ? `/orders/${payment.orderId}`
                : undefined;

            const body = (
              <>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant="muted">{getPaymentOperationLabel(payment.type, payment)}</Badge>
                  <Badge variant="outline">{getPaymentTradeSideLabel(payment, user)}</Badge>
                  <Badge variant={isOpenInvoice(payment) ? "solid" : "muted"}>
                    {getPaymentStatus(payment, user).label}
                  </Badge>
                </div>
                <p className="text-lg font-semibold mb-[10px]">{formatPrice(payment.amount)}</p>
                <div className="space-y-[10px] flex-1">
                  <CardField label="Счёт">
                    {payment.number ?? "будет присвоен после выставления"}
                  </CardField>
                  <CardField label="Валюта">{payment.currency ?? "RUB"}</CardField>
                  <CardField label="Описание">{payment.description}</CardField>
                  <CardField label="Плательщик">{payment.payerName ?? "не указан"}</CardField>
                  <CardField label="Получатель">{payment.payeeName ?? "не указан"}</CardField>
                  {getFinanceBasisLabel(payment) && (
                    <CardField label="Основание">{getFinanceBasisLabel(payment)}</CardField>
                  )}
                  {payment.dueAt && <CardField label="Срок оплаты">{formatDate(payment.dueAt)}</CardField>}
                  {getEscrowLinkNote(payment, scopedPayments) && (
                    <CardField label="Резерв">{getEscrowLinkNote(payment, scopedPayments)}</CardField>
                  )}
                  {getLedgerPairNote(payment) && (
                    <CardField label="Проводка">{getLedgerPairNote(payment)}</CardField>
                  )}
                  <CardField label="Дата">{formatDate(payment.issuedAt ?? payment.date)}</CardField>
                  {payment.orderId && !deal ? (
                    <CardField label="Заказ">Связанный заказ</CardField>
                  ) : null}
                  {deal ? (
                    <CardField label="Сделка">
                      {deal.number} — {deal.title}
                    </CardField>
                  ) : null}
                </div>
              </>
            );

            return (
              <Card key={payment.id} hoverable={Boolean(cardHref)} className="flex h-full flex-col">
                {cardHref ? (
                  <Link href={cardHref} className="flex flex-1 flex-col cursor-pointer">
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </Card>
            );
          })}
        </div>
      )}
      </div>
    </>
  );
}