import {
  PageHeaderSkeleton,
  SkeletonBlock,
  TableSkeleton,
} from "@/components/staff/StaffSkeletons";

export default function StaffAppointmentsLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton />
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs grid md:grid-cols-5 gap-3">
        <SkeletonBlock className="h-10 md:col-span-2 rounded-xl" />
        <SkeletonBlock className="h-10 rounded-xl" />
        <SkeletonBlock className="h-10 rounded-xl" />
        <SkeletonBlock className="h-10 rounded-xl" />
      </div>
      <TableSkeleton rows={7} cols={7} />
    </div>
  );
}
