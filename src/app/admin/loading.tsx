import { PanelSkeleton, Skeleton } from "@/components/ui/states";

export default function AdminLoading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <Skeleton className="h-9 w-64" />
      <div className="mt-6">
        <PanelSkeleton rows={6} />
      </div>
    </div>
  );
}
