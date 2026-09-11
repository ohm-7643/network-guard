import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_API_BASE_URL } from "@/lib/audit-api";

interface ApiSettingsModalProps {
  open: boolean;
  apiUrl: string;
  onOpenChange: (open: boolean) => void;
  onSave: (url: string) => void;
}

export function ApiSettingsModal({ open, apiUrl, onOpenChange, onSave }: ApiSettingsModalProps) {
  const [value, setValue] = useState(apiUrl);

  useEffect(() => {
    if (open) setValue(apiUrl);
  }, [open, apiUrl]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Backend connection</DialogTitle>
          <DialogDescription>
            Set the API base URL. Audit requests go to{" "}
            <span className="font-mono text-foreground">/audit/cisco</span>,{" "}
            <span className="font-mono text-foreground">/audit/juniper</span>, and{" "}
            <span className="font-mono text-foreground">/audit/arista</span> as
            multipart/form-data with the field name{" "}
            <span className="font-mono text-foreground">file</span>.
            The connection check uses <span className="font-mono text-foreground">/</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="api-url" className="text-xs uppercase tracking-widest">
              API base URL
            </Label>
            <Input
              id="api-url"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              spellCheck={false}
              className="font-mono text-xs"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Default: <span className="font-mono text-foreground">{DEFAULT_API_BASE_URL}</span>
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setValue(DEFAULT_API_BASE_URL)}>
            Reset
          </Button>
          <Button
            onClick={() => {
              onSave(value);
              onOpenChange(false);
            }}
          >
            Save endpoint
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
