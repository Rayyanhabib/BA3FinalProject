"use client";

import { useParams } from "next/navigation";
import { StoreView } from "../../_panels/StoreView";

export default function StorePage() {
  const id = Number(useParams<{ id: string }>().id);
  return <StoreView id={id} mode="page" />;
}
