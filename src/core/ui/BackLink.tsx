import Link from 'next/link';
import { Button } from '@/themes/neobrutal/ui/button';

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Button
      render={<Link href={href} />}
      nativeButton={false}
      variant="neutral"
      size="sm"
      className="h-8 w-fit px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm"
    >
      ← {label}
    </Button>
  );
}
