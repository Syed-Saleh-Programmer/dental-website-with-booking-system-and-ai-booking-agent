import {
  PageHeaderSkeleton,
  SkeletonBlock,
} from "@/components/staff/StaffSkeletons";

export default function StaffSettingsLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction={false} />
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
        <SkeletonBlock className="h-5 w-48" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonBlock className="h-11 rounded-xl" />
          <SkeletonBlock className="h-11 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-3">
        <SkeletonBlock className="h-5 w-44 mb-2" />
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
