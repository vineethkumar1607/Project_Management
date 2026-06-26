import { Suspense, useState } from "react";
import CurrentPlanCard from "~/features/billing/CurrentPlanCard";
import WorkspaceUsageCard from "~/features/billing/WorkspaceUsageCard";
import UpgradePlanDialog from "./UpgradePlanDialog";
import BillingHistory, { type BillingInvoice } from "./BillingHistory";
import { invoices } from "./billingConfig";
import { Card, CardContent } from "~/components/ui/card";
import { Lock } from "lucide-react";
import { billingApi } from "./billingApi";
import toast from "react-hot-toast";
import { useParams } from "react-router";
import { loadRazorpayScript } from "~/lib/loadRazorpayScript";

export default function BillingOverview() {
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const { workspaceId } = useParams();

  // const handleDownload = (invoice: BillingInvoice) => { window.open(`/api/workspaces/${workspaceId}/billing/invoices/${invoice.id}/download`, "_blank"); };

  const handleDownload = (
    invoice: BillingInvoice
  ) => {
    console.log(
      "Download invoice:",
      invoice.id
    );
  };


  const handleUpgrade = async (plan: "PRO" | "ENTERPRISE", billingCycle: "MONTHLY" | "QUARTERLY" | "YEARLY") => {
    if (!workspaceId) {
      toast.error("Workspace not found");
      return;
    }

    try {
      const result = await billingApi.createSubscription({
        workspaceId,
        plan,
        billingCycle,
      });

      const loaded = await loadRazorpayScript();

      if (!loaded) {
        toast.error("Failed to load payment gateway");
        return;
      }

      const razorpay = new window.Razorpay({
        key: result.razorpayKey,
        subscription_id: result.subscriptionId,
        name: "PMA",
        description: `${plan} Subscription`,

        handler: (response: any) => {
          console.log("PAYMENT SUCCESS", response);
          toast.success("Payment successful. Waiting for activation.");
          setIsUpgradeOpen(false);
        },
        modal: {
          ondismiss: () => {
            console.log("PAYMENT CANCELLED");
            toast("Payment cancelled");
          },
        },
      });

      razorpay.on("payment.failed", (response: any) => {
        console.log("PAYMENT FAILED", response);
      });

      razorpay.open();

    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Failed to create subscription");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">
          Billing
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Manage your subscription and workspace limits.
        </p>
      </div>

      {/* Top cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <CurrentPlanCard
          plan="FREE"
          projectsUsed={3}
          projectsLimit={5}
          membersUsed={2}
          membersLimit={3}
          onUpgrade={() =>
            setIsUpgradeOpen(true)
          }
        />

        <WorkspaceUsageCard
          projectsUsed={4}
          projectsLimit={5}
          membersUsed={2}
          membersLimit={3}
        />
      </div>

      {/* Full-width Billing History */}
      <BillingHistory
        invoices={invoices}
        onDownload={handleDownload}
      />

      <Card>
        <CardContent className="flex items-center gap-2 px-6 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0" />

          <span>
            Secure billing powered by
          </span>

          <img
            src="/razorpay-logo.svg"
            alt="Razorpay"
            className="h-5 w-auto"
          />
        </CardContent>
      </Card>

      <Suspense fallback={null}>
        {isUpgradeOpen && (
          <UpgradePlanDialog
            open={isUpgradeOpen}
            onOpenChange={setIsUpgradeOpen}
            onUpgrade={handleUpgrade}
          />
        )}
      </Suspense>
    </div>
  );
}