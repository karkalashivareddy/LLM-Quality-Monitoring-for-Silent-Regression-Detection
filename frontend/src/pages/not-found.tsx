"use client";

import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Home, Search, RotateCcw } from "lucide-react";
import { useAuth } from "@/contexts/use-auth";

export function NotFoundPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <Search className="h-8 w-8 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-semibold leading-none tracking-tight">Page not found</h1>
          <CardDescription>
            Sorry, we couldn't find the page you're looking for. It might have been moved or doesn't exist.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={() => window.history.back()} variant="outline" className="w-full">
            <RotateCcw className="mr-2 h-4 w-4" />
            Go Back
          </Button>
        </CardContent>
        <CardFooter className="flex justify-center">
          <Link to={user ? "/projects" : "/"} className="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            <Home className="inline mr-1 h-4 w-4" />
            {user ? "Back to projects" : "Back to home"}
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
