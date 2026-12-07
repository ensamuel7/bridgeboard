import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ColorPicker } from "@/components/ColorPicker";
import { Section } from "@/components/Section";
import { useMe } from "@/features/auth/useMe";

export function ProfileTab() {
  const { data: me } = useMe();
  const queries = useQueryClient();
  const [name, setName] = useState("");
  const [color, setColor] = useState("#2f5bea");

  const [loaded, setLoaded] = useState(me);

  if (me && me !== loaded) {
    setLoaded(me);
    setName(me.name);
    setColor(me.avatarColor);
  }

  const save = useMutation({
    mutationFn: api.me.update,
    onSuccess: (user) => {
      queries.setQueryData(keys.me, user);
      void queries.invalidateQueries({ queryKey: ["team"] });
      toast.success("Profile saved");
    },
    onError: toastError,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ name, avatarColor: color });
  };

  return (
    <Section title="Profile" description="How teammates see you on cards and in comments.">
      <form onSubmit={submit} className="grid gap-4 p-4">
        <div className="flex items-center gap-3">
          <Avatar name={name || "?"} color={color} size="lg" />
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <Field label="Name" htmlFor="profile-name">
          <Input id="profile-name" required value={name} onChange={(e) => setName(e.target.value)} className="max-w-sm" />
        </Field>
        <Field label="Email">
          <Input value={me?.email ?? ""} disabled className="max-w-sm" />
        </Field>
        <div>
          <Button type="submit" disabled={save.isPending}>Save profile</Button>
        </div>
      </form>
    </Section>
  );
}
