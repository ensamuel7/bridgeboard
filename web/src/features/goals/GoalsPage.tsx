import { useState } from "react";
import { Link } from "react-router";
import { CalendarClock, Goal as GoalIcon, Plus } from "lucide-react";
import { formatShort } from "@/lib/dates";
import { stagger } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { PermissionGate } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { useBoards } from "@/features/boards/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useGoals } from "@/features/goals/hooks";
import { GoalForm } from "@/features/goals/GoalForm";
import { ProgressBar, StatusBadge } from "@/features/goals/GoalBits";

export function GoalsPage() {
  const team = useTeamId();
  const { data: goals = [], isLoading } = useGoals(team);
  const { data: boards = [] } = useBoards(team);
  const [creating, setCreating] = useState(false);

  const newButton = (
    <PermissionGate permission="goals.manage">
      <Button onClick={() => setCreating(true)}><Plus /> New goal</Button>
    </PermissionGate>
  );

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader title="Goals" description="Outcomes the team is working towards, measured by the tasks behind them" icon={<GoalIcon />} actions={newButton} />
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <PageLoading />
        ) : goals.length === 0 ? (
          <EmptyState icon={GoalIcon} title="No goals yet" description="Link boards and tasks to a goal and its progress fills in as work gets done." action={newButton} />
        ) : (
          <div className="mx-auto grid max-w-5xl gap-3 md:grid-cols-2">
            {goals.map((goal, i) => (
              <Link key={goal.id} to={`/goals/${goal.id}`} style={stagger(i)} className="animate-enter space-y-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50">
                <div className="flex items-start gap-2">
                  <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: goal.color }} />
                  <h2 className="flex-1 font-semibold leading-snug">{goal.title}</h2>
                  <StatusBadge status={goal.status} />
                </div>
                <ProgressBar progress={goal.progress} color={goal.color} />
                <p className="flex items-center gap-3 text-xs text-muted-foreground">
                  {goal.targetOn ? <span className="inline-flex items-center gap-1"><CalendarClock className="size-3" /> {formatShort(goal.targetOn)}</span> : null}
                  <span>{goal.boardIds.length === 1 ? "1 board" : `${goal.boardIds.length} boards`}</span>
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
      <FormSheet open={creating} onOpenChange={setCreating} title="New goal" description="An outcome, with the boards whose work counts towards it">
        <GoalForm team={team} boards={boards} onDone={() => setCreating(false)} />
      </FormSheet>
    </div>
  );
}
