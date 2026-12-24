"use client";

import * as React from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  value?: { from: Date | null; to: Date | null };
  from?: Date | null;
  to?: Date | null;
  onChange?: (range: { from: Date | null; to: Date | null }) => void;
  placeholder?: string;
  className?: string;
}

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

export function DateRangePicker({ value, from: fromProp, to: toProp, onChange, className }: DateRangePickerProps) {
  const from = value?.from ?? fromProp ?? null;
  const to = value?.to ?? toProp ?? null;
  const stateKey = `${from?.getTime() ?? ""}:${to?.getTime() ?? ""}`;

  return (
    <DateRangePickerControl
      key={stateKey}
      from={from}
      to={to}
      onChange={onChange}
      className={className}
    />
  );
}

function DateRangePickerControl({ from: initialFrom, to: initialTo, onChange, className }: {
  from: Date | null;
  to: Date | null;
  onChange?: DateRangePickerProps["onChange"];
  className?: string;
}) {
  const [from, setFrom] = React.useState<string>(initialFrom ? formatDate(initialFrom) : "");
  const [to, setTo] = React.useState<string>(initialTo ? formatDate(initialTo) : "");

  const apply = () => {
    onChange?.({
      from: from ? new Date(from + "T00:00:00Z") : null,
      to: to ? new Date(to + "T00:00:00Z") : null,
    });
  };

  const label = from || to ? `${from || "..."} to ${to || "..."}` : "Pick a date range";

  return (
    <Popover>
      <PopoverTrigger aria-label={label} className={cn("inline-flex h-10 items-center justify-start rounded-md border border-input bg-background px-3 text-sm font-normal", className)}>
        <CalendarIcon className="mr-2 h-4 w-4" />
        <span>{label}</span>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm">
            <span className="text-muted-foreground">From</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 rounded-md border bg-background px-2" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-muted-foreground">To</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 rounded-md border bg-background px-2" />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => { setFrom(""); setTo(""); onChange?.({ from: null, to: null }); }}>Clear</Button>
            <Button type="button" size="sm" onClick={apply}>Apply</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
