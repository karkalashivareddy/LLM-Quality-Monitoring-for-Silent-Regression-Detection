"use client";

import { useParams } from "react-router-dom";
import { useTrends } from "@/api/hooks";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2 } from "lucide-react";

export function TrendPage() {
  const { projectId, trendId } = useParams<{ projectId: string; trendId: string }>();
  const { data: trends, isLoading } = useTrends(projectId!, trendId);

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const trendPoints = trends?.items || [];
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Trend: {trendId}</h1>
          <p className="text-muted-foreground">{trendPoints.length} data points</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="drilldown">Drill-down</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-4 md:grid-cols-3">
            <Card><CardHeader><CardTitle className="text-sm font-medium">Current Value</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{trendPoints[0]?.value.toFixed(4) || "N/A"}</div></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-sm font-medium">Min</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{Math.min(...trendPoints.map(t => t.value)).toFixed(4) || "N/A"}</div></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-sm font-medium">Max</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{Math.max(...trendPoints.map(t => t.value)).toFixed(4) || "N/A"}</div></CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader><CardTitle>Trend Timeline</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendPoints.slice().reverse()}>
                    <defs>
                      <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="recorded_at" tickFormatter={(v) => new Date(v).toLocaleDateString()} />
                    <YAxis />
                    <Tooltip formatter={(value: unknown) => [(value as number)?.toFixed?.(4) ?? "N/A", "Value"]} />
                    <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorTrend)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="drilldown">
          <Card>
            <CardHeader><CardTitle>Data Points</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-2">Run ID</th>
                      <th className="text-left p-2">Value</th>
                      <th className="text-left p-2">Recorded At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trendPoints.slice(0, 50).map((t, i) => (
                      <tr key={t.id} className={i % 2 === 0 ? "bg-muted/50" : ""}>
                        <td className="p-2 font-mono">{t.run_id?.slice(0, 8)}...</td>
                        <td className="p-2">{t.value.toFixed(4)}</td>
                        <td className="p-2">{new Date(t.recorded_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}