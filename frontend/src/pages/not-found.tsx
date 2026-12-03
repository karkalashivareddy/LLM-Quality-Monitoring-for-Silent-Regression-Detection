"use client";

import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Home, Search, RotateCcw } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <Search className="h-8 w-8 text-muted-foreground" />
          </div>
          <CardTitle className="text-2xl">Page Not Found</CardTitle>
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
          <Link to="/" className="text-sm text-primary hover:underline">
            <Home className="inline mr-1 h-4 w-4" />
            Return to Dashboard
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}