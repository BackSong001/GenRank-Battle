import type { SVGProps } from "react";

interface BrandIconProps extends SVGProps<SVGSVGElement> {
  modelId: string;
}

/**
 * Clean, recognizable inline SVG brand marks for the 6 GenRank AI surfaces.
 */
export function BrandIcon({ modelId, className = "h-4 w-4", ...props }: BrandIconProps) {
  const id = modelId.toLowerCase();

  // OpenAI / GPT swirl mark
  if (id.includes("openai") || id.includes("gpt")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
        <path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.52 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5Zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.08 4.79 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0L4.0 14.02A4.5 4.5 0 0 1 2.34 7.9Zm16.6 3.86-5.83-3.39 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.41-.67Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.79.79 0 0 0-.4.68v6.72Zm1.1-2.36 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z" />
      </svg>
    );
  }

  // Anthropic / Claude starburst mark
  if (id.includes("anthropic") || id.includes("claude")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
        <path d="M12 2.2 13.7 8.4l4.5-4.6-2.4 5.9 6.1-.8-5.1 3.7 5.7 2.4-6.3.6 3.7 5.1-5.2-3.5-.7 6.3-2.5-5.7-4.4 4.7 1.3-6.2-6.1 1.1 4.8-4.1-5.6-2.8 6.3-.3-3.4-5.3 5 3.8L12 2.2Z" />
      </svg>
    );
  }

  // Google Gemini 4-point sparkle
  if (id.includes("gemini")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
        <path d="M12 1.5c.6 5.4 5.1 9.9 10.5 10.5-5.4.6-9.9 5.1-10.5 10.5-.6-5.4-5.1-9.9-10.5-10.5C6.9 11.4 11.4 6.9 12 1.5Z" />
      </svg>
    );
  }

  // Google AI Overviews 'G'
  if (id.includes("google")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
        <path d="M12.2 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8a6 6 0 1 1 0-12c2.2 0 3.6.9 4.4 1.7l2.9-2.8C17.6 3 15.2 2 12.2 2a10 10 0 1 0 0 20c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.3-.2-2h-9.4Z" />
      </svg>
    );
  }

  // Naver AI Tab ('N' with small sparkle dot)
  if (id.includes("naver-ai-mode")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
        <path d="M14.4 12.6 8.9 4.5H4.5v15h4.7v-8.1l5.5 8.1h4.8v-15h-4.7l-.4 8.1Z" />
        <circle cx="19.5" cy="4.5" r="2.6" fill="#FDE047" />
      </svg>
    );
  }

  // Naver AI Briefing ('N')
  if (id.includes("naver")) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
        <path d="M14.9 12.7 9.1 4.2H4.2v15.6h5v-8.5l5.8 8.5h4.8V4.2h-4.9v8.5Z" />
      </svg>
    );
  }

  // Generic fallback star
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="7" />
    </svg>
  );
}
