import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Eye, RefreshCw } from 'lucide-react';
import { useMyQuizAttempts } from '../hooks/useQuiz';
import type { LearnerQuizAttemptHistoryDto } from '../types/quizTypes';

interface Props {
  quizId: number;
  maxAttempts: number;
  passingScore: number;
  returnTo: string;
  onTake: () => void;
  canTakeQuiz?: boolean;
  hasRetakeGrant?: boolean;
  retakeAttemptsRemaining?: number;
  retakeExpiresAt?: string | null;
}

const statusIs = (
  status: LearnerQuizAttemptHistoryDto['resultStatus'],
  value: string,
  code: number
) => status === value || status === code;

const statusLabel = (
  status: LearnerQuizAttemptHistoryDto['resultStatus']
) =>
  statusIs(status, 'PASSED', 3)
    ? 'Đã đạt'
    : statusIs(status, 'FAILED', 4)
      ? 'Chưa đạt'
      : statusIs(status, 'PENDING_GRADING', 2)
        ? 'Chờ chấm'
        : 'Đã nộp';

export const LearnerQuizHistoryActions: React.FC<Props> = ({
  quizId,
  maxAttempts,
  passingScore,
  returnTo,
  onTake,
  canTakeQuiz = true,
  hasRetakeGrant = false,
  retakeAttemptsRemaining = 1,
  retakeExpiresAt
}) => {
  const navigate = useNavigate();

  const {
    data = [],
    isLoading,
    isError,
    refetch,
    isFetching
  } = useMyQuizAttempts(quizId);

  const history = useMemo(
    () =>
      [...data]
        .filter(a => a.submittedAt)
        .sort((a, b) => b.attemptNumber - a.attemptNumber),
    [data]
  );

  const passed = history.some(a =>
    statusIs(a.resultStatus, 'PASSED', 3)
  );

  const pending = history.some(a =>
    statusIs(a.resultStatus, 'PENDING_GRADING', 2)
  );

  // API chỉ trả về lượt đã nộp; lượt đang làm dở không có trong danh sách này.
  // Backend TakeQuizAsync vẫn là nơi quyết định có được tạo/tiếp tục lượt làm hay không.
  const exhausted =
    maxAttempts > 0 && history.length >= maxAttempts;

  const canTake =
    canTakeQuiz &&
    !isLoading &&
    !isError &&
    !passed &&
    !pending &&
    (hasRetakeGrant || !exhausted);

  const openResult = (attemptId: number) =>
    navigate(`/quizzes/${quizId}/result/${attemptId}`, {
      state: { returnTo }
    });

  return (
    <div
      className="
        mt-2 w-full space-y-2 text-xs
        max-md:min-w-0
        max-md:max-w-full
        max-md:space-y-3
        max-md:[overflow-wrap:anywhere]
        max-md:box-border
        max-md:text-[13px]
      "
    >
      <div
        className="
          flex flex-wrap items-center gap-2
          max-md:gap-1.5
          max-md:min-w-0
          max-md:w-full
          max-md:items-stretch
        "
      >
        {canTake && (
          <button
            type="button"
            onClick={onTake}
            className="
              inline-flex items-center gap-1.5
              rounded-lg bg-violet-600 px-3 py-2
              font-bold text-white transition
              hover:bg-violet-700 active:scale-95
              max-md:min-h-[44px]
              max-md:flex-1
              max-md:justify-center
              max-md:px-2.5
              max-md:touch-manipulation
              max-md:min-w-0
              max-md:max-w-full
              max-md:basis-full
              max-md:whitespace-normal
              max-md:text-center
              max-md:leading-5
              max-md:py-2.5
            "
          >
            <ClipboardList
              size={14}
              className="max-md:shrink-0"
            />
            Làm Quiz
          </button>
        )}

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => openResult(history[0].attemptId)}
            className="
              inline-flex items-center gap-1.5
              rounded-lg border border-violet-200
              bg-white px-3 py-2 font-bold
              text-violet-700 transition
              hover:bg-violet-50
              max-md:min-h-[44px]
              max-md:flex-1
              max-md:min-w-0
              max-md:justify-center
              max-md:px-2.5
              max-md:text-center
              max-md:leading-4
              max-md:touch-manipulation
              max-md:max-w-full
              max-md:whitespace-normal
              max-md:py-2.5
              max-md:[overflow-wrap:anywhere]
            "
          >
            <Eye
              size={14}
              className="max-md:shrink-0"
            />
            Xem điểm & nhận xét
          </button>
        )}

        <button
          type="button"
          title="Cập nhật lịch sử điểm"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="
            rounded-lg p-2 text-slate-500
            transition hover:bg-violet-50
            disabled:opacity-40
            max-md:inline-flex
            max-md:min-h-[44px]
            max-md:min-w-[44px]
            max-md:shrink-0
            max-md:items-center
            max-md:justify-center
            max-md:touch-manipulation
            max-md:border
            max-md:border-violet-100
            max-md:bg-white
            max-md:self-stretch
          "
        >
          <RefreshCw
            size={14}
            className={isFetching ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {isLoading ? (
        <p className="text-slate-500 max-md:leading-5">
          Đang tải lịch sử Quiz...
        </p>
      ) : isError ? (
        <p className="text-rose-600 max-md:leading-5">
          Không tải được lịch sử. Hãy bấm làm mới.
        </p>
      ) : (
        <p
          className="
            text-slate-600
            max-md:leading-5
            max-md:whitespace-normal
            max-md:[overflow-wrap:anywhere]
            max-md:min-w-0
            max-md:max-w-full
          "
        >
          {hasRetakeGrant
            ? `Bạn còn ${retakeAttemptsRemaining} lượt làm lại${
                retakeExpiresAt
                  ? ` trước ${new Date(
                      retakeExpiresAt
                    ).toLocaleString('vi-VN')}`
                  : ''
              }.`
            : passed
              ? 'Đã đạt · Không cần làm lại'
              : pending
                ? 'Đang chờ giáo viên chấm'
                : exhausted
                  ? 'Đã hết lượt làm'
                  : `${history.length} lượt đã sử dụng · ${
                      maxAttempts > 0
                        ? `${maxAttempts} lượt tối đa`
                        : 'Không giới hạn lượt'
                    } · Điểm đạt ${passingScore}%`}
        </p>
      )}

      {history.length > 0 && (
        <details
          className="
            rounded-xl border border-violet-100
            bg-white p-3
            max-md:min-w-0
            max-md:max-w-full
            max-md:p-2.5
            max-md:w-full
            max-md:box-border
          "
        >
          <summary
            className="
              cursor-pointer font-semibold
              text-violet-700
              max-md:min-h-[44px]
              max-md:py-3
              max-md:leading-5
              max-md:touch-manipulation
              max-md:whitespace-normal
              max-md:[overflow-wrap:anywhere]
              max-md:select-none
            "
          >
            Lịch sử điểm ({history.length} lượt)
          </summary>

          <div
            className="
              mt-2 space-y-1
              max-md:mt-1
              max-md:min-w-0
              max-md:w-full
              max-md:space-y-2
            "
          >
            {history.map(a => (
              <button
                key={a.attemptId}
                type="button"
                onClick={() => openResult(a.attemptId)}
                className="
                  flex w-full items-center
                  justify-between gap-2
                  rounded-lg px-2 py-2
                  text-left transition
                  hover:bg-violet-50
                  max-md:min-h-[44px]
                  max-md:min-w-0
                  max-md:flex-wrap
                  max-md:gap-x-2
                  max-md:gap-y-1
                  max-md:px-2
                  max-md:py-2.5
                  max-md:touch-manipulation
                  max-md:max-w-full
                  max-md:border
                  max-md:border-violet-100
                  max-md:bg-violet-50/30
                  max-md:items-start
                "
              >
                <span
                  className="
                    max-md:min-w-0
                    max-md:flex-1
                    max-md:leading-5
                    max-md:[overflow-wrap:anywhere]
                    max-md:whitespace-normal
                    max-md:max-w-full
                    max-[360px]:basis-full
                  "
                >
                  Lần {a.attemptNumber} ·{' '}
                  {statusLabel(a.resultStatus)}
                </span>

                <span
                  className="
                    font-bold text-violet-700
                    max-md:shrink-0
                    max-md:max-w-full
                    max-md:text-right
                    max-md:leading-5
                    max-md:whitespace-normal
                    max-md:[overflow-wrap:anywhere]
                    max-[360px]:ml-auto
                  "
                >
                  {a.score == null
                    ? 'Chưa có điểm'
                    : `${a.score.toFixed(1)}/100`}{' '}
                  →
                </span>
              </button>
            ))}
          </div>
        </details>
      )}
    </div>
  );
};