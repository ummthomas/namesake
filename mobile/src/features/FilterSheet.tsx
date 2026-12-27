import { useState } from "react";
import { View } from "react-native";
import { filterProblem, filterRows, ORIGINS, pickFilters, type Filters } from "@/lib/filters";
import { firstName, type Geo, type Person, type Prefs } from "@/lib/types";
import Sheet from "~/components/Sheet";
import { Avatar, Btn, TextBtn, Tip, Txt } from "~/components/ui";
import { R, useTheme } from "~/theme";
import { CollectionField, GenderField, PlacesField, PopularityField, ShortensField } from "./FilterFields";

export default function FilterSheet({ open, prefs, partner, partnerPrefs, geos, onClose, onApply }: { open: boolean; prefs: Prefs; partner: Person | null; partnerPrefs: Prefs | null; geos: Geo[]; onClose: () => void; onApply: (p: Prefs) => void }) {
  const t = useTheme();
  const [d, setD] = useState(prefs);
  // start each opening from the saved filters
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setD(prefs);
  }
  const problem = filterProblem(d);
  const field = { value: d, onChange: (change: Partial<Filters>) => setD((f) => ({ ...f, ...change })) };
  const mine = filterRows(d, geos, ORIGINS);
  const theirs = partner && partnerPrefs ? filterRows(partnerPrefs, geos, ORIGINS) : null;
  const same = !!theirs?.every((r, i) => r.value === mine[i].value);
  return (
    <Sheet open={open} onClose={onClose} title="Filters" action={<TextBtn muted label="Cancel" onPress={onClose} />} footer={<Btn disabled={!!problem} label={problem ?? "Show names"} onPress={() => onApply(d)} />}>
      {partner && partnerPrefs && theirs && (
        <View style={{ backgroundColor: t.muslin, borderRadius: R.group, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, marginTop: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }}>
            <Avatar partner name={partner.display_name} url={partner.avatar_url} />
            <Txt size={16} weight="600" style={{ flex: 1 }}>{firstName(partner.display_name)}&apos;s filters</Txt>
            {same && <Txt size={14} color={t.muted}>Same as yours</Txt>}
          </View>
          {theirs.map((r, i) => {
            const differs = r.value !== mine[i].value;
            return (
              <View key={r.label} accessible accessibilityLabel={`${r.label}: ${r.value}${differs ? ", different from yours" : ""}`} style={{ flexDirection: "row", gap: 12, paddingVertical: 3 }}>
                <Txt size={14} color={t.muted} style={{ width: 92 }}>{r.label}</Txt>
                <Txt size={14} weight={differs ? "600" : "400"} color={differs ? t.ink : t.muted} style={{ flex: 1 }}>{r.value}</Txt>
              </View>
            );
          })}
          {!same && (
            <>
              <Tip>Bold is where you differ. The closer your filters, the more names you&apos;ll both see.</Tip>
              <Btn ghost label={`Match ${firstName(partner.display_name)}'s filters`} style={{ minHeight: 46, marginTop: 12 }} onPress={() => setD({ ...d, ...pickFilters(partnerPrefs) })} />
            </>
          )}
        </View>
      )}
      <GenderField title="Gender" {...field} />
      {!!geos.length && <PlacesField title="Popular in" {...field} geos={geos} />}
      {!!geos.length && <PopularityField title="How popular" {...field} />}
      <ShortensField title="Shortened" {...field} />
      <Tip style={{ marginHorizontal: 4 }}>Whether a name has a natural short form, like Liv for Olivia. For rarer names it&apos;s a guess from the length.</Tip>
      <CollectionField title="British & Irish collection" tip="Hand-picked names with pronunciations and meanings, popular or not." {...field} origins={ORIGINS} />
    </Sheet>
  );
}
