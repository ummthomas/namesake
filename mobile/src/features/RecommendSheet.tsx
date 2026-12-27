import { useCallback, useEffect, useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import { openBrowserAsync } from "expo-web-browser";
import { G, type Gender, type NameCard, type Rec } from "@/lib/types";
import { CheckIcon } from "~/components/icons";
import Sheet from "~/components/Sheet";
import { useToast } from "~/components/Toast";
import { Bone, Btn, Err, Field, Group, Seg, Sep, Serif, TextBtn, Tip, Txt } from "~/components/ui";
import type { Lookup } from "~/lib/backend";
import { thud, tick } from "~/lib/haptics";
import { useSession } from "~/lib/session";
import { R, useTheme } from "~/theme";
import { SpeakBtn, useNames } from "./Card";
import { GenderChips, Head } from "./FilterFields";
import { localPop, notCharted, popLine } from "./popularity";

interface Form { gender: Gender | null; origin: string; pron: string; meaning: string; note: string }
interface Pick { name_id: string; gender: Gender; origin: string | null; meaning: string | null; note: string | null; names: { name: string } | null }
const BLANK: Form = { gender: null, origin: "", pron: "", meaning: "", note: "" };

/** Add a name of your own to this pair's deck, or bring back ones you've added before. */
export default function RecommendSheet({ open, pairId, partnerName, inDeck, onClose, onChanged }: { open: boolean; pairId: string; partnerName: string | null; inDeck: Record<string, Rec>; onClose: () => void; onChanged: (added: string[], removed?: string) => Promise<void> }) {
  const t = useTheme();
  const toast = useToast();
  const { backend } = useSession();
  const { sb } = backend;
  const { geos, home, meId } = useNames();
  const [tab, setTab] = useState<"new" | "saved">("new");
  const [name, setName] = useState("");
  const [found, setFound] = useState<Lookup | null>(null);
  const [f, setF] = useState<Form>(BLANK);
  const [busy, setBusy] = useState<"" | "lookup" | "save">("");
  const [err, setErr] = useState("");
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);

  const loadPicks = useCallback(async () => {
    const { data } = await sb.from("picks").select("name_id, gender, origin, meaning, note, names(name)").order("created_at", { ascending: false });
    setPicks((data ?? []) as unknown as Pick[]);
  }, [sb]);
  useEffect(() => {
    if (open) void loadPicks();
  }, [open, loadPicks]);

  const lookUp = async () => {
    if (name.trim().length < 2 || busy) return;
    Keyboard.dismiss();
    setBusy("lookup");
    setErr("");
    try {
      const l = await backend.lookup(name.trim());
      if (!l) setErr("That doesn't look like a name. Use letters only.");
      else {
        setFound(l);
        setF((old) => ({ gender: l.draft.gender, origin: l.draft.origin ?? "", pron: l.draft.pron ?? "", meaning: l.draft.meaning ?? "", note: old.note }));
      }
    } catch {
      setErr("Couldn't look that up. Check your connection and try again.");
    }
    setBusy("");
  };
  const add = async () => {
    if (!found || !f.gender) return;
    setBusy("save");
    setErr("");
    const { data, error } = await sb.rpc("recommend_name", { p_pair: pairId, p_name: found.name, p_gender: f.gender, p_origin: f.origin, p_pron: f.pron, p_meaning: f.meaning, p_note: f.note });
    if (error) setErr(error.message);
    else {
      thud(true);
      await onChanged([data as string]);
      toast(`${found.name} added to the deck`);
      setName("");
      setFound(null);
      setF(BLANK);
      onClose();
    }
    setBusy("");
  };
  const reuse = async () => {
    setBusy("save");
    setErr("");
    const { data, error } = await sb.rpc("reuse_picks", { p_pair: pairId, p_names: chosen });
    if (error) setErr(error.message);
    else {
      await onChanged(chosen);
      toast(`${data} ${data === 1 ? "name" : "names"} added to the deck`);
      setChosen([]);
      onClose();
    }
    setBusy("");
  };
  const takeOut = async (p: Pick) => {
    const { error } = await sb.rpc("withdraw_pick", { p_pair: pairId, p_name: p.name_id });
    if (error) return setErr(error.message);
    await onChanged([], p.name_id);
  };
  const forget = async (p: Pick) => {
    const { error } = await sb.from("picks").delete().eq("name_id", p.name_id);
    if (error) return setErr("Couldn't delete that. Try again.");
    setChosen((c) => c.filter((x) => x !== p.name_id));
    setPicks((l) => l && l.filter((x) => x.name_id !== p.name_id));
  };

  const charted = found?.known?.popularity ?? [];
  const pop = localPop(charted, geos, home);
  const preview: NameCard | null = found && {
    ...(found.known ?? { id: "", curated: false, say: null, best_rank: null, geos: null, short_forms: null, popularity: [] }),
    name: found.name, gender: f.gender ?? "u", origin: f.origin || null, pron: f.pron || null, meaning: f.meaning || null, rec: { by: null, note: null },
  };
  const gaps = found ? [!f.origin && "origin", !f.pron && "pronunciation", !f.meaning && "meaning"].filter(Boolean) : [];
  const who = partnerName ?? "your partner";

  const footer =
    tab === "new" ? found && <Btn disabled={!f.gender || !!busy} onPress={add} label={!f.gender ? "Pick girl, boy or unisex" : busy === "save" ? "Adding…" : `Add ${found.name} to our deck`} />
    : !!picks?.length && <Btn disabled={!chosen.length || !!busy} onPress={reuse} label={chosen.length ? `Add ${chosen.length} to this deck` : "Choose names to add"} />;

  return (
    <Sheet open={open} onClose={onClose} title="Recommend a name" action={<TextBtn muted label="Cancel" onPress={onClose} />} footer={footer || undefined}>
      <Seg label="New or saved names" value={tab} onPick={setTab} options={[{ value: "new", label: "New name" }, { value: "saved", label: "Your names", count: picks?.length }]} />
      <Err>{err}</Err>
      {tab === "new" ? (
        <>
          <Head title="Name" />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Field style={{ flex: 1, minWidth: 0 }} accessibilityLabel="Name" value={name} maxLength={30} autoCapitalize="words" autoCorrect={false} spellCheck={false} returnKeyType="search" onSubmitEditing={lookUp} onChangeText={(v) => (setName(v), setFound(null))} />
            <Btn ghost label="Look up" disabled={name.trim().length < 2 || !!busy} onPress={lookUp} />
          </View>
          {busy === "lookup" ? (
            <View style={{ gap: 12, marginTop: 20 }} accessibilityLabel="Looking it up"><Bone w="70%" /><Bone h={52} r={18} /><Bone h={52} r={18} /></View>
          ) : !found ? (
            <Tip>We&apos;ll find its popularity, origin, meaning and pronunciation where we can. Only you and {who} will see it, marked as your personal recommendation.</Tip>
          ) : (
            <>
              <Tip>
                {found.draft.failed ? "The look-up sites didn't answer. Fill in what you know, or try again in a minute."
                : gaps.length ? `Check these details. We couldn't find the ${gaps.join(", ").replace(/, ([^,]*)$/, " or $1")}, so add ${gaps.length > 1 ? "them" : "it"} if you know.`
                : "Check these details before you add it."}
                {!!found.draft.sources.length && " From "}
                {found.draft.sources.map((src, i) => (
                  <Txt key={src.url} size={13} color={t.link} accessibilityRole="link" onPress={() => void openBrowserAsync(src.url)}>{i > 0 ? ` and ${src.label}` : src.label}</Txt>
                ))}
                {!!found.draft.sources.length && "."}
              </Tip>
              <Head title="Popularity" />
              <View style={{ backgroundColor: t.muslin, borderRadius: R.field, paddingHorizontal: 16, paddingVertical: 12 }}>
                {pop.length ? pop.map((p) => <Txt size={15} key={p.geo}>{popLine(p, geos)}</Txt>) : <Txt size={15} color={t.muted}>{notCharted(geos, charted.length ? home : undefined)}</Txt>}
              </View>
              <Head title="Gender" />
              <GenderChips picked={f.gender ? [f.gender] : []} onPick={(gender) => setF({ ...f, gender })} />
              <Head title="Pronunciation" />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Field style={{ flex: 1 }} accessibilityLabel="Pronunciation" placeholder="SEER-sha" maxLength={60} autoCapitalize="none" autoCorrect={false} value={f.pron} onChangeText={(pron) => setF({ ...f, pron })} />
                {preview && <SpeakBtn n={preview} />}
              </View>
              <Head title="Meaning" />
              <Field accessibilityLabel="Meaning" maxLength={160} value={f.meaning} onChangeText={(meaning) => setF({ ...f, meaning })} />
              <Head title="Origin" />
              <Field accessibilityLabel="Origin" maxLength={40} value={f.origin} onChangeText={(origin) => setF({ ...f, origin })} />
              <Head title="Why you love it (optional)" />
              <Field multiline accessibilityLabel="Why you love it" maxLength={200} placeholder={`${who[0].toUpperCase() + who.slice(1)} will see this on the card`} value={f.note} onChangeText={(note) => setF({ ...f, note })} />
              <Tip>It goes straight into your likes, so it&apos;s a match if {who} likes it too.</Tip>
            </>
          )}
        </>
      ) : !picks ? (
        <View style={{ gap: 14, marginTop: 20 }}><Bone h={40} r={12} /><Bone h={40} r={12} /></View>
      ) : !picks.length ? (
        <Tip>Names you recommend are kept here, so you can add them to any of your other pairs.</Tip>
      ) : (
        <>
          <Tip style={{ marginBottom: 10 }}>Every name you&apos;ve recommended, in any pair. Only you can see this list.</Tip>
          <Group on="sheet">
            {picks.map((p, i) => {
              const here = inDeck[p.name_id], on = chosen.includes(p.name_id), label = p.names?.name ?? "";
              return (
                <View key={p.name_id} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingLeft: 14, paddingRight: 8, paddingVertical: 8 }}>
                  {i > 0 && <Sep inset={14} />}
                  <Pressable disabled={!!here} accessibilityRole={here ? undefined : "checkbox"} accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => (tick(), setChosen(on ? chosen.filter((x) => x !== p.name_id) : [...chosen, p.name_id]))} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 }}>
                    {!here && <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center", borderColor: on ? t.yes : t.faint, backgroundColor: on ? t.yes : "transparent" }}>{on && <CheckIcon size={14} color={t.yesInk} />}</View>}
                    <View style={{ flex: 1 }}>
                      <Serif size={20}>{label}</Serif>
                      <Txt size={14} color={t.muted}>{here ? "In this deck" : [G[p.gender].label, p.origin, p.meaning].filter(Boolean).join(", ")}</Txt>
                    </View>
                  </Pressable>
                  {!here ? <TextBtn muted size={15} label="Delete" a11y={`Delete ${label} from your names`} onPress={() => forget(p)} /> : here.by === meId && <TextBtn size={15} label="Take out" a11y={`Take ${label} out of this deck`} onPress={() => takeOut(p)} />}
                </View>
              );
            })}
          </Group>
        </>
      )}
    </Sheet>
  );
}
