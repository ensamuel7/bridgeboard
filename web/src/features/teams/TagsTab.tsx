import { useState, type FormEvent } from "react";
import { Tag as TagIcon, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { can } from "@/lib/permissions";
import type { Tag, Team } from "@/lib/types";
import { swatches } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ColorPicker } from "@/components/ColorPicker";
import { EmptyState } from "@/components/EmptyState";
import { Section } from "@/components/Section";
import { TagPill } from "@/components/TagPill";
import { useTags, useTeamMutation } from "@/features/teams/hooks";

function TagRow({ team, tag, manage }: { team: Team; tag: Tag; manage: boolean }) {
  const update = useTeamMutation(team.id, (input: { name?: string; color?: string }) => api.tags.update(tag.id, input));
  const remove = useTeamMutation(team.id, () => api.tags.remove(tag.id), `Deleted ${tag.name}`);

  return (
    <li className="flex items-center gap-3 px-4 py-2">
      {manage ? (
        <Popover>
          <PopoverTrigger className="size-4 rounded-full" style={{ backgroundColor: tag.color }} aria-label="Change colour" />
          <PopoverContent className="w-auto">
            <ColorPicker value={tag.color} onChange={(color) => update.mutate({ color })} />
          </PopoverContent>
        </Popover>
      ) : null}
      <TagPill tag={tag} />
      <span className="flex-1" />
      {manage ? (
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${tag.name}`} onClick={() => remove.mutate(undefined)}>
          <Trash2 />
        </Button>
      ) : null}
    </li>
  );
}

export function TagsTab({ team }: { team: Team }) {
  const { data: tags = [] } = useTags(team.id);
  const [name, setName] = useState("");
  const [color, setColor] = useState(swatches[0]);
  const create = useTeamMutation(team.id, () => api.tags.create(team.id, { name, color }), "Tag created");
  const manage = can(team, "tags.manage");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(undefined, { onSuccess: () => setName("") });
  };

  return (
    <Section title="Tags" description="Labels shared by every board in the team.">
      {tags.length === 0 ? (
        <div className="p-4">
          <EmptyState icon={TagIcon} title="No tags yet" description="Tags like bug, design or customer make a busy board easy to filter." />
        </div>
      ) : (
        <ul className="divide-y">
          {tags.map((tag) => (
            <TagRow key={tag.id} team={team} tag={tag} manage={manage} />
          ))}
        </ul>
      )}
      {manage ? (
        <form onSubmit={submit} className="flex flex-wrap items-center gap-3 border-t px-4 py-3">
          <Input required placeholder="Tag name" value={name} onChange={(e) => setName(e.target.value)} className="max-w-56" />
          <ColorPicker value={color} onChange={setColor} />
          <Button type="submit" disabled={create.isPending}>
            Add tag
          </Button>
        </form>
      ) : null}
    </Section>
  );
}
