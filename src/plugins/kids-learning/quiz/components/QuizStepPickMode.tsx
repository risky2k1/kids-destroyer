'use client';

import { ListChecks, Sparkles } from 'lucide-react';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button } from '@/themes/neobrutal/ui/button';

/** Step 2 choice screen between auto-pick rules and manual bank search. */
export function QuizStepPickMode({
  subjectName,
  gradeName,
  itemCount,
  onSelectAuto,
  onSelectManual,
  onBack,
}: {
  subjectName: string;
  gradeName: string;
  itemCount: number;
  onSelectAuto: () => void;
  onSelectManual: () => void;
  onBack: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="neutral">{subjectName}</Badge>
            <Badge variant="neutral">{gradeName}</Badge>
            {itemCount > 0 ? <Badge>{itemCount} câu hiện có</Badge> : null}
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="text-base font-heading">Chọn cách lấy câu hỏi</h2>
            <p className="text-sm text-foreground/70">
              Bạn có thể bốc ngẫu nhiên theo nhiều điều kiện hoặc tự duyệt và chọn từng câu.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={onSelectAuto}
              className="flex cursor-pointer flex-col items-start gap-3 rounded-base border-2 border-border bg-secondary-background p-5 text-left shadow-shadow transition-all hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground">
                <Sparkles className="size-5" />
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-base font-heading">Bốc tự động theo điều kiện</span>
                <span className="text-sm text-foreground/75">
                  Chọn chủ đề, dạng câu, độ khó, số lượng và điểm cho từng dòng. Hệ thống bốc ngẫu
                  nhiên không trùng nhau.
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={onSelectManual}
              className="flex cursor-pointer flex-col items-start gap-3 rounded-base border-2 border-border bg-secondary-background p-5 text-left shadow-shadow transition-all hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground">
                <ListChecks className="size-5" />
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-base font-heading">Tìm & chọn tay</span>
                <span className="text-sm text-foreground/75">
                  Lọc theo từ khóa, chủ đề, dạng câu, xem trước nội dung và tích chọn các câu bạn
                  muốn đưa vào đề.
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-border/15 bg-background px-4 py-3">
        <div className="mx-auto flex w-full max-w-3xl items-center">
          <Button type="button" variant="neutral" onClick={onBack}>
            ← Quay lại
          </Button>
        </div>
      </div>
    </div>
  );
}
