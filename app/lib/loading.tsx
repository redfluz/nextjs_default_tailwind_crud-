interface LoadingStateProps {
  /** Text shown while the page is loading, e.g. "Loading users…". */
  message: string;
  /** Extra classes for the full-screen wrapper, e.g. a background color. */
  className?: string;
}

export function LoadingState({ message, className }: LoadingStateProps) {
  return (
    <div
      className={`min-h-screen flex items-center justify-center text-sm text-gray-500${className ? ` ${className}` : ""}`}
    >
      {message}
    </div>
  );
}
