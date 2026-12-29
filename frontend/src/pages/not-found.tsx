"use client";

import { Link } from "react-router-dom";
import { Card, CardHeader, CardDescription, CardFooter } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/use-auth";

export function NotFoundPage() {
  const { user } = useAuth();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background px-4 py-10 text-foreground">
      <Link to="/" className="font-display text-3xl font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-4" aria-label="LLMQ home">LLMQ</Link>
      <Card className="w-full max-w-md border-border bg-surface text-center">
        <CardHeader>
          <p className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">Radar Atlas / 404</p>
          <h1 className="text-2xl font-semibold leading-none tracking-tight">Page not found</h1>
          <CardDescription>
            Sorry, we couldn't find the page you're looking for. It might have been moved or doesn't exist.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex justify-center">
          <Link to={user ? "/projects" : "/"} className="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            {user ? "Back to projects" : "Back to home"}
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
