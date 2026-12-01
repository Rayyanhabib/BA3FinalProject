"use client";

import { useParams, useRouter } from "next/navigation";
import { PageHeader, useToast } from "@/components/ui";
import { ReviewForm } from "../_ReviewForm";

export default function ReviewPage() {
  const orderId = Number(useParams<{ orderId: string }>().orderId);
  const router = useRouter();
  const toast = useToast();
  return (
    <>
      <PageHeader title="Leave a review" backHref="/shop/orders" />
      <div style={{ maxWidth: 560 }}>
        <ReviewForm
          orderId={orderId}
          onDone={() => {
            toast.show("Thanks for your review", { tone: "success" });
            router.replace("/shop/orders");
          }}
        />
      </div>
    </>
  );
}
