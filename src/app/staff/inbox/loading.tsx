import {
  CardListSkeleton,
  PageHeaderSkeleton,
  SkeletonBlock,
} from "@/components/staff/StaffSkeletons";

export default function StaffInboxLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction={false} />
      <div className="flex gap-2">
        <SkeletonBlock className="h-10 w-36 rounded-xl" />
        <SkeletonBlock className="h-10 w-40 rounded-xl" />
        <SkeletonBlock className="h-10 w-44 rounded-xl" />
      </div>
      <CardListSkeleton count={4} />
    </div>
  );
}
