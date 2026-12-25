"use client";

import {
  CircleCheck,
  Info,
  LoaderCircle,
  OctagonX,
  TriangleAlert,
} from "lucide-react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheck className="h-4 w-4 text-[#15803d]" />,
        info: <Info className="h-4 w-4 text-[#16301c]" />,
        warning: <TriangleAlert className="h-4 w-4 text-[#d97706]" />,
        error: <OctagonX className="h-4 w-4 text-[#dc2626]" />,
        loading: <LoaderCircle className="h-4 w-4 animate-spin text-[#16301c]" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-[#0f1410] group-[.toaster]:border group-[.toaster]:border-[#e5e7eb] group-[.toaster]:shadow-sm group-[.toaster]:rounded-lg",
          description: "group-[.toast]:text-[#4b5563]",
          actionButton:
            "group-[.toast]:bg-[#16301c] group-[.toast]:text-white hover:group-[.toast]:bg-[#1f4227]",
          cancelButton:
            "group-[.toast]:bg-[#eef5f0] group-[.toast]:text-[#16301c]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
