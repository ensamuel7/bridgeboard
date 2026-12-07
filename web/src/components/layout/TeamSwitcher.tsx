import { useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { chooseTeam } from "@/features/teams/chooseTeam";
import { BrandMark } from "@/components/BrandMark";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCurrentTeam } from "@/features/teams/useCurrentTeam";
import { CreateTeamDialog } from "@/features/teams/CreateTeamDialog";

function TeamMark({ name }: { name: string }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-white">
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function TeamSwitcher() {
  const { team, teams } = useCurrentTeam();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-white/[0.05]">
          <BrandMark size={30} variant="dark" title="BridgeBoard" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-white">{team?.name ?? "BridgeBoard"}</span>
            <span className="block truncate text-[11px] text-sidebar-muted">{team ? team.role.name : "No team yet"}</span>
          </span>
          <ChevronsUpDown className="size-4 text-sidebar-muted" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel>Teams</DropdownMenuLabel>
          {teams.map((t) => (
            <DropdownMenuItem key={t.id} onSelect={() => chooseTeam(t.id)}>
              <TeamMark name={t.name} />
              <span className="flex-1 truncate">{t.name}</span>
              {t.id === team?.id ? <Check /> : null}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setCreating(true)}>
            <Plus /> New team
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CreateTeamDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
