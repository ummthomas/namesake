import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { Filters } from "@/lib/filters";
import { G, type Gender, type Geo } from "@/lib/types";
import { CheckIcon } from "~/components/icons";
import { Chip, Seg, TextBtn, Tip, Txt } from "~/components/ui";
import { tick } from "~/lib/haptics";
import { genderBg, genderInk, R, useTheme } from "~/theme";

// One control per filter, the same in onboarding and in the filter sheet. Give one a `title` when it sits among others.
interface Field {
  value: Filters;
  onChange: (change: Partial<Filters>) => void;
  title?: string;
}
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
/** Everything picked is saved as null, so places and origins added later are included too. */
const norm = <T,>(list: T[], all: T[]) => (list.length === all.length ? null : list);

export function Head({ title, action, onAction }: { title?: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  if (!title && !action) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: title ? "space-between" : "flex-end", marginTop: title ? 18 : -8, marginBottom: title ? 6 : 4, marginHorizontal: 4, minHeight: 32 }}>
      {title && <Txt size={13} weight="500" color={t.muted} accessibilityRole="header">{title}</Txt>}
      {action && <TextBtn size={14} label={action} a11y={title ? `${action}: ${title}` : action} onPress={onAction!} />}
    </View>
  );
}
const Wrap = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>;

export function GenderChips({ picked, onPick, plural }: { picked: Gender[]; onPick: (g: Gender) => void; plural?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {(["f", "m", "u"] as const).map((g) => {
        const on = picked.includes(g), ink = on ? genderInk(t, g) : t.muted;
        return (
          <Pressable key={g} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => (tick(), onPick(g))} style={{ flex: 1, minHeight: 50, borderRadius: R.field, borderWidth: 2, borderColor: on ? ink : "transparent", backgroundColor: on ? genderBg(t, g) : t.well, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" }}>
            {on && <CheckIcon size={16} color={ink} />}
            <Txt size={16} weight="600" color={ink}>{plural ? G[g].plural : G[g].label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function GenderField({ value, onChange, title }: Field) {
  const all = value.genders.length === 3;
  return (
    <>
      <Head title={title} action={all ? "Clear" : "Select all"} onAction={() => onChange({ genders: all ? [] : ["f", "m", "u"] })} />
      <GenderChips plural picked={value.genders} onPick={(g) => onChange({ genders: toggle(value.genders, g) })} />
    </>
  );
}
export function PlacesField({ value, onChange, title, geos }: Field & { geos: Geo[] }) {
  const all = geos.map((g) => g.code);
  const picked = value.geos ?? all;
  return (
    <>
      <Head title={title} action={value.geos === null ? "Clear" : "Select all"} onAction={() => onChange({ geos: value.geos === null ? [] : null })} />
      <Wrap>
        {geos.map((g) => (
          <Chip key={g.code} label={`${g.flag ?? ""} ${g.label}`.trim()} small={g.first_year ? `${g.first_year}–${g.last_year}` : undefined} on={picked.includes(g.code)} onPress={() => onChange({ geos: norm(toggle(picked, g.code), all) })} />
        ))}
      </Wrap>
    </>
  );
}
export const PopularityField = ({ value, onChange, title }: Field) => (
  <>
    <Head title={title} />
    <View style={{ gap: 8 }}>
      <Seg label="How popular" value={value.max_rank} onPick={(max_rank) => onChange({ max_rank })} options={[100, 500, 1000].map((n) => ({ value: n, label: `Top ${n}` }))} />
      <Seg label="Since" value={value.year_from} onPick={(year_from) => onChange({ year_from })} options={[1995, 2005, 2015].map((y) => ({ value: y, label: `Since ${y}` }))} />
    </View>
  </>
);
export const ShortensField = ({ value, onChange, title }: Field) => (
  <>
    <Head title={title} />
    <Seg<boolean | null> label="Can the name be shortened" value={value.shortens} onPick={(shortens) => onChange({ shortens })} options={[{ value: null, label: "Either" }, { value: true, label: "Can be" }, { value: false, label: "Can't be" }]} />
  </>
);
export function CollectionField({ value, onChange, title, tip, origins }: Field & { tip?: string; origins: string[] }) {
  const picked = value.origins ?? origins;
  return (
    <>
      <Head title={title} action={value.include_curated ? "Turn off" : "Turn on"} onAction={() => onChange({ include_curated: !value.include_curated })} />
      {tip && <Tip style={{ marginTop: -2, marginBottom: 10, marginHorizontal: 4 }}>{tip}</Tip>}
      {value.include_curated && <Wrap>{origins.map((o) => <Chip key={o} label={o} on={picked.includes(o)} onPress={() => onChange({ origins: norm(toggle(picked, o), origins) })} />)}</Wrap>}
    </>
  );
}
