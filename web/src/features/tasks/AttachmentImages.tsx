import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ChevronLeft, ChevronRight, Download, ImageOff, X } from "lucide-react";
import { attachmentBlob, downloadAttachment } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import type { Attachment } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/Spinner";

export const isImage = (a: Attachment) => a.mime.startsWith("image/");

function useBlob(attachment: Attachment) {
  return useQuery({ queryKey: keys.attachmentBlob(attachment.id), queryFn: () => attachmentBlob(attachment), staleTime: Infinity, gcTime: 10 * 60_000 });
}

// The object URL lives exactly as long as the effect, so it is handed to the element rather than kept in state.
function BlobImage({ blob, ...props }: { blob: Blob } & Omit<ComponentProps<"img">, "src">) {
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(blob);

    if (img.current) img.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  return <img ref={img} {...props} />;
}

function Picture({ attachment, className }: { attachment: Attachment; className?: string }) {
  const blob = useBlob(attachment);

  if (blob.isError) {
    return (
      <span className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <ImageOff className="size-5" />
      </span>
    );
  }

  if (!blob.data) {
    return (
      <span className={cn("flex items-center justify-center bg-muted", className)}>
        <Spinner />
      </span>
    );
  }

  return <BlobImage blob={blob.data} alt={attachment.name} className={className} draggable={false} />;
}

function Lightbox({ images, index, onIndex, onClose }: { images: Attachment[]; index: number | null; onIndex: (i: number) => void; onClose: () => void }) {
  const current = index === null ? null : images[index];
  const blob = useQuery({ queryKey: keys.attachmentBlob(current?.id ?? 0), queryFn: () => attachmentBlob(current!), enabled: !!current, staleTime: Infinity });
  const step = (by: number) => index !== null && onIndex((index + by + images.length) % images.length);

  useEffect(() => {
    if (index === null) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <DialogPrimitive.Root open={!!current} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] animate-fade bg-[#05081a]/90" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-[60] flex flex-col outline-none"
          aria-describedby={undefined}
          // Focus lands on the viewer itself, not the first button, so no tooltip opens and the first Escape closes it.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
        >
          {current ? (
            <>
              <div className="flex items-center gap-3 px-4 py-3 text-white">
                <DialogPrimitive.Title className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{current.name}</DialogPrimitive.Title>
                {images.length > 1 ? (
                  <span className="text-[12.5px] tabular text-white/70">
                    {index! + 1} of {images.length}
                  </span>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Download"
                  className="text-white hover:bg-white/10"
                  onClick={() => downloadAttachment(current, blob.data).catch(toastError)}
                >
                  <Download />
                </Button>
                <DialogPrimitive.Close asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="Close" className="text-white hover:bg-white/10">
                    <X />
                  </Button>
                </DialogPrimitive.Close>
              </div>
              <div className="relative flex min-h-0 flex-1 items-center justify-center px-14 pb-8" onClick={onClose}>
                <div onClick={(e) => e.stopPropagation()} className="flex max-h-full max-w-full animate-pop items-center justify-center">
                  <Picture key={current.id} attachment={current} className="max-h-[calc(100dvh-7rem)] max-w-full rounded-lg object-contain shadow-2xl" />
                </div>
                {images.length > 1 ? (
                  <>
                    <Button variant="ghost" size="icon" aria-label="Previous image" className="absolute left-3 text-white hover:bg-white/10" onClick={(e) => (e.stopPropagation(), step(-1))}>
                      <ChevronLeft />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Next image" className="absolute right-3 text-white hover:bg-white/10" onClick={(e) => (e.stopPropagation(), step(1))}>
                      <ChevronRight />
                    </Button>
                  </>
                ) : null}
              </div>
            </>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function AttachmentImages({ images }: { images: Attachment[] }) {
  const [open, setOpen] = useState<number | null>(null);

  if (images.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {images.map((image, i) => (
          <button
            key={image.id}
            onClick={() => setOpen(i)}
            title={`View ${image.name}`}
            className="group relative overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <Picture attachment={image} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
            <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-2 pt-4 pb-1 text-left text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              {image.name}
            </span>
          </button>
        ))}
      </div>
      <Lightbox images={images} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}
