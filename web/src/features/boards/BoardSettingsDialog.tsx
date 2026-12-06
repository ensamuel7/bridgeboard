import { useNavigate } from "react-router";
import type { Board } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BoardForm } from "@/features/boards/BoardForm";
import { ColumnManager } from "@/features/boards/ColumnManager";
import { useArchiveBoard, useUpdateBoard } from "@/features/boards/hooks";

export function BoardSettingsDialog({ board, open, onOpenChange }: { board: Board; open: boolean; onOpenChange: (open: boolean) => void }) {
  const update = useUpdateBoard(board);
  const archive = useArchiveBoard(board);
  const navigate = useNavigate();

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title={`${board.name} settings`} description="Columns, point scale and details" wide>
        <Tabs defaultValue="columns">
          <TabsList>
            <TabsTrigger value="columns">Columns</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>
          <TabsContent value="columns" className="pt-3">
            <ColumnManager board={board} />
          </TabsContent>
          <TabsContent value="details" className="space-y-4 pt-3">
            <BoardForm board={board} submitLabel="Save board" pending={update.isPending} error={update.error} onSubmit={(input) => update.mutate(input)} />
            <div className="flex items-center justify-between rounded-lg border border-rose/30 p-3">
              <p className="text-[13px] text-muted-foreground">Archiving hides the board from the team. Its tasks are kept.</p>
              <Button variant="destructive" size="sm" onClick={() => archive.mutate(undefined, { onSuccess: () => navigate("/boards") })}>
                Archive board
              </Button>
            </div>
          </TabsContent>
        </Tabs>
    </FormSheet>
  );
}
