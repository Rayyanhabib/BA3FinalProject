import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = { title: "Create a demo account" };

export default function SignupPage() {
  return (
    <Suspense fallback={<Skeleton height={200} radius="var(--r-xl)" />}>
      <SignupForm />
    </Suspense>
  );
}
