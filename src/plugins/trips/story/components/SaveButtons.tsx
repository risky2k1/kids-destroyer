/** Error, submit and cancel of every small form in the story. */
export function SaveButtons({
  pending,
  error,
  label = 'Lưu',
  onCancel,
  focusCancel = false,
}: {
  pending: boolean;
  error: string | null;
  label?: string;
  onCancel?: () => void;
  focusCancel?: boolean;
}) {
  return (
    <>
      {error && (
        <p role="alert" className="story-error">
          {error}
        </p>
      )}
      <div className="story-buttons">
        <button type="submit" className="story-button" data-main disabled={pending}>
          {pending ? 'Đang gửi…' : label}
        </button>
        {onCancel && (
          <button
            type="button"
            className="story-button"
            onClick={onCancel}
            disabled={pending}
            autoFocus={focusCancel}
          >
            Thôi
          </button>
        )}
      </div>
    </>
  );
}
