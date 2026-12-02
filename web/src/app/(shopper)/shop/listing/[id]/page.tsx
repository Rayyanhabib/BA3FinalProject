"use client";

import { useParams } from "next/navigation";
import { ItemView } from "../../_panels/ItemView";

export default function ListingPage() {
  const id = Number(useParams<{ id: string }>().id);
  return <ItemView id={id} mode="page" />;
}
