"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code,
  GraduationCap,
  RotateCcw,
  Send,
  Timer,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContentContainer } from "@/components/page-primitives";
import {
  buildExam,
  clearQuizRecords,
  DEV_RATIO_DEFAULT,
  DEV_RATIO_MIN,
  EXAM_SIZE,
  EXAM_SIZE_OPTIONS,
  formatDuration,
  formatFinishedAt,
  gradeExam,
  loadQuizRecords,
  maxDevRatioPercent,
  saveQuizRecord,
  scoreGrade,
  splitExamByDevRatio,
  type ExamQuestion,
  type ExamResult,
  type QuizRecord,
} from "@/lib/quiz";
import { cn } from "@/lib/utils";

const OPTION_LABELS = ["A", "B", "C", "D"];

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

/** 首页历史成绩最多展示条数 */
const RECENT_RECORD_LIMIT = 5;

type Phase = "intro" | "exam" | "result";

export function QuizClient() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [durationMs, setDurationMs] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [records, setRecords] = useState<QuizRecord[]>([]);
  const [examSize, setExamSize] = useState<number>(EXAM_SIZE);
  const [devRatio, setDevRatio] = useState<number>(DEV_RATIO_DEFAULT);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);

  // localStorage 只能在客户端读取，放到 effect 里避免 SSR 与首帧不一致
  useEffect(() => {
    setRecords(loadQuizRecords());
  }, []);

  const answeredCount = useMemo(
    () => answers.filter((answer) => answer !== null).length,
    [answers],
  );
  const bestScore = useMemo(
    () => (records.length > 0 ? Math.max(...records.map((r) => r.score)) : null),
    [records],
  );

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const startExam = () => {
    const exam = buildExam(examSize, { devRatio });
    setQuestions(exam);
    setAnswers(new Array(exam.length).fill(null));
    setCurrent(0);
    setResult(null);
    setConfirmingSubmit(false);
    setConfirmingClear(false);
    setStartedAt(Date.now());
    setPhase("exam");
    scrollToTop();
  };

  const selectOption = (optionIndex: number) => {
    setConfirmingSubmit(false);
    setAnswers((prev) => prev.map((value, index) => (index === current ? optionIndex : value)));
  };

  const goToQuestion = (index: number) => {
    setConfirmingSubmit(false);
    setCurrent(Math.min(Math.max(index, 0), questions.length - 1));
  };

  const submitExam = () => {
    const unanswered = questions.length - answeredCount;
    // 有漏题时先提示一次，避免误触直接交卷
    if (unanswered > 0 && !confirmingSubmit) {
      setConfirmingSubmit(true);
      return;
    }

    const graded = gradeExam(questions, answers);
    const usedMs = Date.now() - startedAt;

    setResult(graded);
    setDurationMs(usedMs);
    setRecords(
      saveQuizRecord({
        score: graded.score,
        correct: graded.correct,
        total: graded.total,
        durationMs: usedMs,
        finishedAt: Date.now(),
      }),
    );
    setConfirmingSubmit(false);
    setPhase("result");
    scrollToTop();
  };

  const handleClearRecords = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    clearQuizRecords();
    setRecords([]);
    setConfirmingClear(false);
  };

  /* ------------------------------ 开始页 ------------------------------ */
  if (phase === "intro") {
    // 占比上限由开发者题库容量决定（50 题及以下可达 100%，100 题时只有 50%），
    // 所以滑块上限随题量变化，超出的旧值在这里被收敛
    const ratioMax = maxDevRatioPercent(examSize);
    const activeRatio = Math.min(devRatio, ratioMax);
    const { total: actualSize, coreCount, devCount } = splitExamByDevRatio(examSize, activeRatio);

    return (
      <div className="min-h-screen bg-background">
        <main className="py-12 md:py-20">
          <ContentContainer maxWidth="narrow">
            <header className="mb-12 border-b border-foreground/10 pb-6">
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                服务器考试
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                从题库随机抽题，考考你对 EndlessPixel 的接入方式、版本、玩法、规则与整合包了解多少。
              </p>
            </header>

            {/* -------------- 01 考前设置 -------------- */}
            <section className="mb-16">
              <p className={SECTION_LABEL}>01 / Setup</p>
              <h2 className={SECTION_TITLE}>考前设置</h2>
              <div className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
                <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <span className="text-sm font-medium text-foreground">题量</span>
                  <div className="flex flex-wrap gap-2">
                    {EXAM_SIZE_OPTIONS.map((size) => (
                      <Button
                        key={size}
                        size="sm"
                        variant={examSize === size ? "default" : "outline"}
                        aria-pressed={examSize === size}
                        onClick={() => setExamSize(size)}
                      >
                        {size} 题
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <label
                    htmlFor="dev-ratio"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground"
                  >
                    <Code className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    开发者试题占比
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      id="dev-ratio"
                      type="range"
                      min={DEV_RATIO_MIN}
                      max={ratioMax}
                      step={1}
                      value={activeRatio}
                      onChange={(event) => setDevRatio(Number(event.target.value))}
                      className="h-1.5 w-40 cursor-pointer accent-foreground sm:w-56"
                    />
                    <span className="w-9 text-right text-xs font-semibold text-foreground tabular-nums">
                      {activeRatio}%
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-muted-foreground">
                  {actualSize} 题 · 常规 {coreCount} + 开发者 {devCount}
                </span>
                <Button size="lg" onClick={startExam}>
                  <GraduationCap aria-hidden="true" />
                  开始考试
                </Button>
              </div>
            </section>

            {/* -------------- 02 历史成绩 -------------- */}
            <section>
              <p className={SECTION_LABEL}>02 / Records</p>
              <h2 className={SECTION_TITLE}>历史成绩</h2>
              {records.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  共 {records.length} 次记录，最高分 {bestScore} 分
                </p>
              )}
              <div className="mt-5">
                {records.length === 0 ? (
                  <p className="border-y border-foreground/10 py-5 text-sm text-muted-foreground">
                    暂无成绩记录
                  </p>
                ) : (
                  <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
                    {records.slice(0, RECENT_RECORD_LIMIT).map((record) => (
                      <li
                        key={record.id}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5 text-sm"
                      >
                        <span className="text-muted-foreground">
                          {formatFinishedAt(record.finishedAt)}
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="text-muted-foreground">
                            {record.correct}/{record.total} 题 · {formatDuration(record.durationMs)}
                          </span>
                          <Badge variant={record.score >= 60 ? "default" : "destructive"}>
                            {record.score} 分
                          </Badge>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {records.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                    {confirmingClear && (
                      <span className="text-xs text-destructive">再次点击确认清空</span>
                    )}
                    <Button variant="ghost" size="sm" onClick={handleClearRecords}>
                      <Trash2 aria-hidden="true" />
                      清空记录
                    </Button>
                  </div>
                )}
              </div>
            </section>
          </ContentContainer>
        </main>
      </div>
    );
  }

  /* ------------------------------ 答题页 ------------------------------ */
  if (phase === "exam" && questions.length > 0) {
    const question = questions[current];
    const unanswered = questions.length - answeredCount;
    const isLast = current === questions.length - 1;

    return (
      <div className="min-h-screen bg-background">
        <main>
          <ContentContainer maxWidth="narrow" className="py-8">
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">
                  第 {current + 1} / {questions.length} 题
                </span>
                <span className="text-muted-foreground">
                  已作答 {answeredCount} / {questions.length}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-foreground transition-all duration-300"
                  style={{ width: `${(answeredCount / questions.length) * 100}%` }}
                />
              </div>
            </div>

            <nav className="mb-6 flex flex-wrap gap-2" aria-label="题号导航">
              {questions.map((item, index) => {
                const isAnswered = answers[index] !== null;
                const isCurrent = index === current;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToQuestion(index)}
                    aria-label={`第 ${index + 1} 题${isAnswered ? "（已作答）" : "（未作答）"}`}
                    aria-current={isCurrent ? "true" : undefined}
                    className={cn(
                      "h-8 w-8 rounded-lg text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                      isCurrent
                        ? "bg-foreground text-background"
                        : isAnswered
                          ? "bg-secondary text-foreground hover:bg-secondary/70"
                          : "bg-secondary/50 text-muted-foreground hover:bg-secondary",
                    )}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </nav>

            <Card>
              <CardHeader className="pb-3">
                <Badge variant="secondary" className="mb-1 w-fit">
                  {question.category}
                </Badge>
                <CardTitle className="text-lg leading-relaxed md:text-xl">
                  {question.question}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  role="radiogroup"
                  aria-label={`第 ${current + 1} 题选项`}
                  className="space-y-2"
                >
                  {question.options.map((option, optionIndex) => {
                    const selected = answers[current] === optionIndex;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => selectOption(optionIndex)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                          selected
                            ? "border-foreground/30 bg-secondary text-foreground"
                            : "border-border bg-card hover:bg-secondary/50",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-semibold",
                            selected
                              ? "bg-foreground text-background"
                              : "bg-secondary text-muted-foreground",
                          )}
                          aria-hidden="true"
                        >
                          {OPTION_LABELS[optionIndex]}
                        </span>
                        <span className="pt-0.5 leading-relaxed">{option}</span>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {confirmingSubmit && (
              <p className="mt-4 text-center text-sm text-destructive" role="alert">
                还有 {unanswered} 题未作答，未作答按错误计分。再次点击「提交试卷」确认交卷。
              </p>
            )}

            <div className="mt-6 flex items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => goToQuestion(current - 1)}
                disabled={current === 0}
              >
                <ChevronLeft aria-hidden="true" />
                上一题
              </Button>

              {isLast ? (
                <Button onClick={submitExam}>
                  <Send aria-hidden="true" />
                  提交试卷
                </Button>
              ) : (
                <Button variant="outline" onClick={() => goToQuestion(current + 1)}>
                  下一题
                  <ChevronRight aria-hidden="true" />
                </Button>
              )}
            </div>

            {!isLast && (
              <div className="mt-3 text-center">
                <Button variant="ghost" size="sm" onClick={submitExam}>
                  <Send aria-hidden="true" />
                  提前交卷
                </Button>
              </div>
            )}
          </ContentContainer>
        </main>
      </div>
    );
  }

  /* ------------------------------ 成绩页 ------------------------------ */
  if (phase === "result" && result) {
    const grade = scoreGrade(result.score);

    return (
      <div className="min-h-screen bg-background">
        <main>
          <ContentContainer maxWidth="narrow" className="py-8">
            <Card>
              <CardContent className="text-center">
                <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
                  <GraduationCap className="h-7 w-7 text-foreground/60" aria-hidden="true" />
                </div>
                <p className="text-sm text-muted-foreground">本次得分</p>
                <p className="my-2 text-5xl font-bold tracking-tight text-foreground">
                  {result.score}
                </p>
                <Badge variant={result.score >= 60 ? "default" : "destructive"}>
                  {grade.label}
                </Badge>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  {grade.remark}
                </p>

                <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
                  <div className="rounded-xl bg-secondary/60 p-3">
                    <p className="text-xs text-muted-foreground">答对</p>
                    <p className="mt-1 font-semibold text-foreground">
                      {result.correct} / {result.total}
                    </p>
                  </div>
                  <div className="rounded-xl bg-secondary/60 p-3">
                    <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                      <Timer className="h-3 w-3" aria-hidden="true" />
                      用时
                    </p>
                    <p className="mt-1 font-semibold text-foreground">
                      {formatDuration(durationMs)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-secondary/60 p-3">
                    <p className="text-xs text-muted-foreground">最高分</p>
                    <p className="mt-1 font-semibold text-foreground">
                      {bestScore !== null ? `${bestScore} 分` : "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button onClick={startExam}>
                    <RotateCcw aria-hidden="true" />
                    再考一次
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/about">去了解更多</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <h2 className="mt-10 mb-4 text-lg font-semibold text-foreground">逐题解析</h2>
            <div className="space-y-4">
              {result.details.map((detail, index) => (
                <Card key={detail.question.id}>
                  <CardContent>
                    <div className="mb-3 flex items-start gap-3">
                      <span
                        className={cn(
                          "grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-semibold",
                          detail.isCorrect
                            ? "bg-foreground text-background"
                            : "bg-destructive/10 text-destructive",
                        )}
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <p className="leading-relaxed font-medium text-foreground">
                        {detail.question.question}
                      </p>
                    </div>

                    <ul className="space-y-1.5 text-sm">
                      {detail.question.options.map((option, optionIndex) => {
                        const isAnswer = optionIndex === detail.question.answer;
                        const isPicked = optionIndex === detail.picked;
                        return (
                          <li
                            key={option}
                            className={cn(
                              "flex items-start gap-2 rounded-lg px-3 py-2",
                              isAnswer
                                ? "bg-secondary text-foreground"
                                : isPicked
                                  ? "bg-destructive/10 text-destructive"
                                  : "text-muted-foreground",
                            )}
                          >
                            <span className="font-mono text-xs" aria-hidden="true">
                              {OPTION_LABELS[optionIndex]}
                            </span>
                            <span className="leading-relaxed">{option}</span>
                            {isAnswer && (
                              <CheckCircle2
                                className="ml-auto h-4 w-4 shrink-0"
                                aria-label="正确答案"
                              />
                            )}
                            {isPicked && !isAnswer && (
                              <XCircle className="ml-auto h-4 w-4 shrink-0" aria-label="你的选择" />
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    <p className="mt-2 text-xs text-muted-foreground">
                      {detail.picked === null
                        ? "本题未作答"
                        : detail.isCorrect
                          ? "回答正确"
                          : `你选择了 ${OPTION_LABELS[detail.picked]}，正确答案是 ${OPTION_LABELS[detail.question.answer]}`}
                    </p>

                    <p className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">解析：</span>
                      {detail.question.explanation}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ContentContainer>
        </main>
      </div>
    );
  }

  // 兜底：状态异常时回到开始页
  return (
    <div className="min-h-screen bg-background">
      <main>
        <ContentContainer maxWidth="narrow" className="py-8 text-center">
          <p className="mb-4 text-muted-foreground">考试状态异常，请重新开始。</p>
          <Button onClick={startExam}>重新开始</Button>
        </ContentContainer>
      </main>
    </div>
  );
}
