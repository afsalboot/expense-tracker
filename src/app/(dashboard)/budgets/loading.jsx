import { PageSkeleton } from "@/components/shared/page";

// Suspense boundary for this page segment, below the shared layout, so
// client navigations between dashboard pages show a skeleton instantly.
export default function Loading() {
  return <PageSkeleton />;
}
