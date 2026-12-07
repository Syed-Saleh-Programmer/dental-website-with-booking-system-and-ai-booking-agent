import {
  PageHeaderSkeleton,
  SkeletonBlock,
  TableSkeleton,
} from "@/components/staff/StaffSkeletons";

export default function StaffPatientsLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs flex gap-3">
        <SkeletonBlock className="h-10 flex-1 max-w-md rounded-xl" />
        <SkeletonBlock className="h-10 w-24 rounded-xl" />
      </div>
      <TableSkeleton rows={6} cols={6} />
    </div>
  );
}
