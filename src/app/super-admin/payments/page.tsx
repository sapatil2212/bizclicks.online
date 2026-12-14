"use client";

import { PaymentsTab } from "@/components/super-admin/offers/payments-tab";

export default function PaymentsPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Every subscription payment from tenants: successful, failed and in process. Open or download the invoice PDF issued by SAP DigiTech Solutions for any transaction.
        </p>
      </div>
      <PaymentsTab />
    </div>
  );
}
