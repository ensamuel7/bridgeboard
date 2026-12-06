import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { addDays, formatMonth, formatShort, toIsoDate } from "@/lib/dates";
import { keys } from "@/lib/keys";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/PageHeader";
import { Page, PageBody } from "@/components/Page";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useBoards } from "@/features/boards/hooks";
import { useSprints } from "@/features/sprints/hooks";
import { CalendarView, monthDays, weekDays, type CalendarMode } from "@/features/calendar/CalendarView";

function shifted(anchor: Date, mode: CalendarMode, n: number): Date {
  return mode === "month" ? new Date(anchor.getFullYear(), anchor.getMonth() + n, 1) : addDays(anchor, 7 * n);
}

export function CalendarPage() {
  const team = useTeamId();
  const navigate = useNavigate();
  const [mode, setMode] = useState<CalendarMode>("month");
  const [anchor, setAnchor] = useState(() => new Date());
  const days = useMemo(() => (mode === "month" ? monthDays(anchor) : weekDays(anchor)), [anchor, mode]);
  const from = toIsoDate(days[0]);
  const to = toIsoDate(days[days.length - 1]);
  const { data } = useQuery({ queryKey: keys.calendar(team, from, to), queryFn: () => api.teams.calendar(team, from, to), enabled: team > 0, placeholderData: (previous) => previous });
  const { data: boards = [] } = useBoards(team);
  const { data: sprints = [] } = useSprints(team);
  const colors = useMemo(() => new Map(boards.map((b) => [b.id, b.color])), [boards]);
  const title = mode === "month" ? formatMonth(anchor) : `${formatShort(from)} to ${formatShort(to)}`;

  return (
    <Page>
      <PageHeader
        title={title}
        description="Due dates, goal deadlines and sprints"
        icon={<CalendarDays />}
        actions={
          <div className="flex items-center gap-2">
            <Tabs value={mode} onValueChange={(v) => setMode(v as CalendarMode)}>
              <TabsList>
                <TabsTrigger value="month">Month</TabsTrigger>
                <TabsTrigger value="week">Week</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex items-center">
              <Button variant="ghost" size="icon-sm" onClick={() => setAnchor(shifted(anchor, mode, -1))} aria-label="Previous">
                <ChevronLeft />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setAnchor(new Date())}>
                Today
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => setAnchor(shifted(anchor, mode, 1))} aria-label="Next">
                <ChevronRight />
              </Button>
            </div>
          </div>
        }
      />
      <PageBody className="overflow-x-auto">
        <CalendarView
          key={`${mode}-${from}`}
          mode={mode}
          days={days}
          month={anchor.getMonth()}
          tasks={data?.tasks ?? []}
          goals={data?.goals ?? []}
          sprints={sprints}
          colors={colors}
          onTask={(t) => navigate(`/boards/${t.boardId}?task=${t.id}`)}
          onGoal={(g) => navigate(`/goals/${g.id}`)}
        />
      </PageBody>
    </Page>
  );
}
