"use client";



export interface CalendarProps {
  selected?: { from: Date | null; to: Date | null };
  onSelect?: (range: { from: Date | null; to: Date | null }) => void;
  mode?: string;
  initialFocus?: boolean;
}

export function Calendar(_props: CalendarProps) {
  return <div className="text-sm text-muted-foreground">Use date inputs to select a range.</div>;
}