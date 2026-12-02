"use client";

import { useParams } from "next/navigation";
import { OrderView } from "../../_panels/OrderView";

export default function OrderDetailPage() {
  const id = Number(useParams<{ id: string }>().id);
  return <OrderView id={id} mode="page" />;
}
