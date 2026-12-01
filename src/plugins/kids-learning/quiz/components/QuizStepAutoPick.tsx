'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button } from '@/themes/neobrutal/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/themes/neobrutal/ui/card';
import { Label } from '@/themes/neobrutal/ui/label';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import { countMatchingQuestionsAction, pickAutoQuestionsAction } from '../actions';
import type { Area } from '../lib/area';
import {
  hasAnyRuleOverlap,
  type AutoPickRule,
  type WizardItem,
  type WizardScope,
} from '../lib/wizard';
import { AutoPickRuleRow, type RuleAvailability } from './AutoPickRuleRow';

type Option = { id: string; name: string };
type TopicOption = Option & { subjectId: string; gradeId: string };

type CachedAvailability =
  { sig: string; status: 'ready'; count: number } | { sig: string; status: 'error'; error: string };

const ADMIN_SCOPES: readonly { value: WizardScope; label: string }[] = [
  { value: 'system', label: 'Hệ thống' },
  { value: 'all', label: 'Tất cả' },
  { value: 'parent', label: 'Phụ huynh' },
];

const PARENT_SCOPES: readonly { value: WizardScope; label: string }[] = [
  { value: 'systemOrMine', label: 'Hệ thống + Của tôi' },
  { value: 'system', label: 'Hệ thống' },
  { value: 'mine', label: 'Của tôi' },
];

function createRule(seq: number): AutoPickRule {
  return {
    id: `rule-${seq}`,
    topicId: null,
    type: null,
    difficulty: null,
    count: 5,
  };
}

function ruleSignature(
  subjectId: string,
  gradeId: string,
  scope: WizardScope,
  rule: AutoPickRule,
  excludeKey: string,
  retryNonce: number,
): string {
  return `${subjectId}|${gradeId}|${scope}|${rule.topicId ?? ''}|${rule.type ?? ''}|${rule.difficulty ?? ''}|${excludeKey}|${retryNonce}`;
}

/** Step 2A: Rule-based random auto-pick builder with realtime bank availability checks. */
export function QuizStepAutoPick({
  area,
  subjectId,
  subjectName,
  gradeId,
  gradeName,
  topics,
  types,
  existingQuestionIds,
  onPicked,
  onBack,
}: {
  area: Area;
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  topics: TopicOption[];
  types: Option[];
  existingQuestionIds: string[];
  onPicked: (items: WizardItem[]) => void;
  onBack: () => void;
}) {
  const scopeOptions = area === 'admin' ? ADMIN_SCOPES : PARENT_SCOPES;
  const [scope, setScope] = useState<WizardScope>(area === 'admin' ? 'system' : 'systemOrMine');
  const nextIdRef = useRef(2);
  const [rules, setRules] = useState<AutoPickRule[]>(() => [createRule(1)]);
  const [availability, setAvailability] = useState<Record<string, CachedAvailability>>({});
  const [retryNonce, setRetryNonce] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const unmountedRef = useRef(false);
  const lastSigRef = useRef<Record<string, string>>({});
  const seqRef = useRef<Record<string, number>>({});

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  const scopedTopics = topics.filter(
    (topic) => topic.subjectId === subjectId && topic.gradeId === gradeId,
  );
  const excludeKey = existingQuestionIds.join(',');

  useEffect(() => {
    const activeIds = new Set(rules.map((rule) => rule.id));
    for (const id of Object.keys(lastSigRef.current)) {
      if (!activeIds.has(id)) {
        delete lastSigRef.current[id];
        delete seqRef.current[id];
      }
    }

    for (const rule of rules) {
      const sig = ruleSignature(
        subjectId,
        gradeId,
        scope,
        rule,
        excludeKey,
        retryNonce[rule.id] ?? 0,
      );
      if (lastSigRef.current[rule.id] === sig) continue;
      lastSigRef.current[rule.id] = sig;
      const nextSeq = (seqRef.current[rule.id] ?? 0) + 1;
      seqRef.current[rule.id] = nextSeq;

      countMatchingQuestionsAction({
        subjectId,
        gradeId,
        topicId: rule.topicId,
        type: rule.type,
        difficulty: rule.difficulty,
        scope,
        excludeIds: existingQuestionIds,
      })
        .then((result) => {
          if (unmountedRef.current || seqRef.current[rule.id] !== nextSeq) return;
          setAvailability((current) => ({
            ...current,
            [rule.id]: result.ok
              ? { sig, status: 'ready', count: result.count }
              : { sig, status: 'error', error: result.error },
          }));
        })
        .catch(() => {
          if (unmountedRef.current || seqRef.current[rule.id] !== nextSeq) return;
          setAvailability((current) => ({
            ...current,
            [rule.id]: { sig, status: 'error', error: 'Không kiểm tra được số câu, thử lại' },
          }));
        });
    }
  }, [rules, scope, subjectId, gradeId, excludeKey, existingQuestionIds, retryNonce]);

  function getRuleAvailability(rule: AutoPickRule): RuleAvailability {
    const sig = ruleSignature(
      subjectId,
      gradeId,
      scope,
      rule,
      excludeKey,
      retryNonce[rule.id] ?? 0,
    );
    const cached = availability[rule.id];
    if (!cached || cached.sig !== sig) return { status: 'loading' };
    return cached.status === 'ready'
      ? { status: 'ready', count: cached.count }
      : { status: 'error', error: cached.error };
  }

  function retryRule(id: string) {
    setSubmitError('');
    setRetryNonce((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
  }

  function updateRule(id: string, patch: Partial<AutoPickRule>) {
    setSubmitError('');
    setRules((current) => current.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));
  }

  function addRule() {
    if (rules.length >= 20) return;
    setSubmitError('');
    const seq = nextIdRef.current;
    nextIdRef.current += 1;
    setRules((current) => [...current, createRule(seq)]);
  }

  function removeRule(id: string) {
    if (rules.length <= 1) return;
    setSubmitError('');
    setRules((current) => current.filter((rule) => rule.id !== id));
    setAvailability((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setRetryNonce((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  const ruleStates = rules.map((rule) => ({ rule, av: getRuleAvailability(rule) }));
  const hasOverlap = hasAnyRuleOverlap(rules);
  const totalCount = rules.reduce(
    (sum, rule) => sum + (Number.isInteger(rule.count) && rule.count > 0 ? rule.count : 0),
    0,
  );
  const anyLoading = ruleStates.some(({ av }) => av.status === 'loading');
  const anyInsufficient = ruleStates.some(
    ({ rule, av }) => av.status === 'ready' && rule.count > av.count,
  );
  const anyInvalidInput = rules.some(
    (rule) => !Number.isInteger(rule.count) || rule.count < 1 || rule.count > 50,
  );
  const canSubmit = !submitting && !anyLoading && !anyInsufficient && !anyInvalidInput;

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await pickAutoQuestionsAction({
        subjectId,
        gradeId,
        scope,
        excludeIds: existingQuestionIds,
        rules,
      });
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      onPicked(result.items);
    } catch {
      setSubmitError('Không thể bốc câu hỏi, vui lòng thử lại');
    } finally {
      if (!unmountedRef.current) setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-4 p-4">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{subjectName}</Badge>
          <Badge variant="neutral">{gradeName}</Badge>
          {existingQuestionIds.length > 0 ? (
            <Badge variant="neutral">Loại trừ {existingQuestionIds.length} câu đã có</Badge>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Label htmlFor="auto-pick-scope" className="text-xs">
            Nguồn
          </Label>
          <NativeSelect
            id="auto-pick-scope"
            value={scope}
            className="h-8 w-48 py-0 text-xs"
            onChange={(event) => {
              setSubmitError('');
              setScope(event.target.value as WizardScope);
            }}
          >
            {scopeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <Card size="sm" className="flex min-h-0 flex-1 flex-col bg-secondary-background">
        <CardHeader className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Quy tắc bốc câu hỏi</CardTitle>
          <Button
            type="button"
            variant="neutral"
            size="xs"
            disabled={rules.length >= 20}
            onClick={addRule}
          >
            <Plus className="size-3.5" />
            Thêm dòng
          </Button>
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto">
          {ruleStates.map(({ rule, av }, index) => (
            <AutoPickRuleRow
              key={rule.id}
              rule={rule}
              index={index}
              topics={scopedTopics}
              types={types}
              availability={av}
              canRemove={rules.length > 1}
              onChange={(patch) => updateRule(rule.id, patch)}
              onRemove={() => removeRule(rule.id)}
              onRetry={() => retryRule(rule.id)}
            />
          ))}
        </CardContent>
      </Card>

      <div className="flex shrink-0 flex-col gap-2">
        {hasOverlap ? (
          <div className="flex items-start gap-2 rounded-base border-2 border-border bg-main/15 p-3 text-xs">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              Một số dòng có điều kiện giao nhau. Hệ thống sẽ ưu tiên bốc dòng chi tiết trước để
              tránh trùng câu; nếu ngân hàng không đủ, hãy giảm số lượng hoặc thu hẹp điều kiện.
            </span>
          </div>
        ) : null}

        {submitError ? (
          <p className="rounded-base border-2 border-red-600 bg-red-50 p-3 text-xs text-red-700">
            {submitError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="neutral" onClick={onBack} disabled={submitting}>
            ← Quay lại
          </Button>
          <Button type="button" disabled={!canSubmit} onClick={handleSubmit}>
            {submitting ? 'Đang bốc câu…' : `Bốc ${totalCount} câu & sang Bước 3 →`}
          </Button>
        </div>
      </div>
    </div>
  );
}
