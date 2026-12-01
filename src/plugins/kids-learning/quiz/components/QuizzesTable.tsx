'use client';

import Link from 'next/link';
import { Eye, BookOpen, GraduationCap, Hash, Sigma, Text } from 'lucide-react';
import { RecordTable } from '@/core/ui/RecordTable';
import { AssignDialog, type AssignableKid } from '@/plugins/kids-learning/assignment/client';
import { Button } from '@/themes/neobrutal/ui/button';
import { areaPaths, type Area } from '../lib/area';
import { QuizPreview } from './QuizPreview';

type Row = {
  id: string;
  title: string;
  subjectId: string;
  gradeId: string;
  subjectName: string;
  gradeName: string;
  questionCount: number;
  totalPoints: number;
};

type Option = { id: string; name: string };

export function QuizzesTable({
  rows,
  area = 'admin',
  kids,
  subjects,
  grades,
}: {
  rows: Row[];
  area?: Area;
  kids: AssignableKid[];
  subjects: Option[];
  grades: Option[];
}) {
  const paths = areaPaths(area);
  return (
    <RecordTable
      view={{ label: 'đề' }}
      columns={[
        {
          key: 'title',
          label: 'Tên',
          icon: Text,
          sortValue: (row) => row.title,
          filterValue: (row) => row.title,
          render: (row) => <span className="font-heading">{row.title}</span>,
        },
        {
          key: 'subject',
          label: 'Môn',
          icon: BookOpen,
          sortValue: (row) => row.subjectName,
          filterValue: (row) => row.subjectName,
          filterFacet: true,
          render: (row) => row.subjectName,
        },
        {
          key: 'grade',
          label: 'Lớp',
          icon: GraduationCap,
          sortValue: (row) => row.gradeName,
          filterValue: (row) => row.gradeName,
          filterFacet: true,
          render: (row) => row.gradeName,
        },
        {
          key: 'count',
          label: 'Số câu',
          icon: Hash,
          sortValue: (row) => row.questionCount,
          render: (row) => row.questionCount,
        },
        {
          key: 'points',
          label: 'Tổng điểm',
          icon: Sigma,
          sortValue: (row) => row.totalPoints,
          render: (row) => row.totalPoints,
        },
        {
          key: 'preview',
          label: '',
          icon: Eye,
          render: (row) => (
            <span
              className="inline-flex items-center gap-1.5"
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <QuizPreview
                quizId={row.id}
                title={row.title}
                trigger={
                  <Button type="button" variant="neutral" size="xs" className="h-7">
                    Xem trước
                  </Button>
                }
              />
              <AssignDialog
                kids={kids}
                subjects={subjects}
                grades={grades}
                preset={{
                  quizId: row.id,
                  title: row.title,
                  subjectId: row.subjectId,
                  gradeId: row.gradeId,
                }}
                trigger={
                  <Button type="button" variant="neutral" size="xs" className="h-7">
                    Giao
                  </Button>
                }
              />
            </span>
          ),
        },
      ]}
      rows={rows}
      getId={(row) => row.id}
      getHref={(row) => paths.quiz(row.id)}
      empty="Chưa có đề nào."
      addRow={
        <Link href={paths.newQuiz} className="text-[13px] text-foreground/60">
          + Thêm mới
        </Link>
      }
    />
  );
}
