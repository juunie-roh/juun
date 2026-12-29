import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Link } from "@/i18n/navigation";

export default function PostNotFound() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Post not found</EmptyTitle>
        <EmptyDescription>
          It does not exist, or it was deleted.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link href="/admin/posts">All posts</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
