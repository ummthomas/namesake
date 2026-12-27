import { useState, type ReactNode } from "react";
import { filterProblem, ORIGINS, pickFilters, type Filters } from "@/lib/filters";
import type { Geo } from "@/lib/types";
import { Blanket, Para, Screen, Sky, SkyPage } from "~/components/Blanket";
import { ChevronLeft } from "~/components/icons";
import { Btn, Err, IconBtn, TextBtn } from "~/components/ui";
import { thud } from "~/lib/haptics";
import { useTheme } from "~/theme";
import { CollectionField, GenderField, PlacesField, PopularityField, ShortensField } from "./FilterFields";

type Stage = "gender" | "places" | "popularity" | "shortens" | "collection";
/** The filters each stage sets. Skipping a stage puts these back to how they were. */
const SETS: Record<Stage, (f: Filters) => Partial<Filters>> = {
  gender: (f) => ({ genders: f.genders }),
  places: (f) => ({ geos: f.geos }),
  popularity: (f) => ({ max_rank: f.max_rank, year_from: f.year_from }),
  shortens: (f) => ({ shortens: f.shortens }),
  collection: (f) => ({ include_curated: f.include_curated, origins: f.origins }),
};
/** How popular only means something once there's a place to be popular in. */
const stagesFor = (f: Filters, geos: Geo[]): Stage[] => ["gender", ...(geos.length ? (["places"] as const) : []), ...(geos.length && f.geos?.length !== 0 ? (["popularity"] as const) : []), "shortens", "collection"];

/** Setting up name filters, one question at a time. Any of them can be skipped, or all of them. */
export default function FilterSteps({ me, partner, initial, geos, onSave, onDone, onBack }: { me: string; partner?: string | null; initial: Filters; geos: Geo[]; onSave: (f: Filters) => Promise<boolean>; onDone: () => void; onBack?: () => void }) {
  const t = useTheme();
  const [saved] = useState(() => pickFilters(initial));
  const [d, setD] = useState(saved);
  const [stage, setStage] = useState<Stage | null>(null); // null: the introduction
  const [way, setWay] = useState<"fwd" | "back">("fwd");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const stages = stagesFor(d, geos);
  const at = stage ? stages.indexOf(stage) : -1;
  const last = at === stages.length - 1;

  const go = (next: Stage | null, dir: "fwd" | "back") => {
    thud();
    setErr("");
    setWay(dir);
    setStage(next);
  };
  const advance = async (f: Filters) => {
    setD(f);
    const list = stagesFor(f, geos);
    const next = list[(stage ? list.indexOf(stage) : -1) + 1];
    if (next) return go(next, "fwd");
    setErr("");
    setBusy(true);
    if (JSON.stringify(f) !== JSON.stringify(saved) && !(await onSave(f))) {
      setErr("Couldn't save your filters. Check your connection and try again.");
      return setBusy(false);
    }
    onDone();
  };
  const skip = () => {
    if (!stage) return;
    const f = { ...d, ...SETS[stage](saved) };
    // with no places picked, the collection is the only source of names left
    void advance(stage === "collection" && filterProblem(f) ? { ...f, include_curated: true, origins: null } : f);
  };
  const back = busy ? undefined : stage ? () => go(stages[at - 1] ?? null, "back") : onBack;
  const field = { value: d, onChange: (change: Partial<Filters>) => setD((f) => ({ ...f, ...change })) };
  const problem = (stage === "gender" && !d.genders.length) || last ? filterProblem(d) : null;

  const ASK: Record<Stage, [string, string, ReactNode]> = {
    gender: ["Girls, boys or both?", "Unisex names are used for either.", <GenderField {...field} />],
    places: ["Popular where?", d.geos?.length === 0 ? "With no places picked, you'll only see our British & Irish collection." : "You'll see names from these places' popularity charts.", <PlacesField {...field} geos={geos} />],
    popularity: ["How popular?", "Top 100 keeps to the best known. Top 1000 lets in rarer names. Pick how far back to look, too.", <PopularityField {...field} />],
    shortens: ["Should it shorten?", "Some names have a natural short form, like Liv for Olivia. For rarer names we guess from the length.", <ShortensField {...field} />],
    collection: ["Add our British & Irish collection?", "Hand-picked names with pronunciations and meanings, popular or not.", <CollectionField {...field} origins={ORIGINS} />],
  };
  return (
    <SkyPage>
      <Sky me={me} partner={partner} steps={stage ? { at, of: stages.length } : undefined} corner={back && <IconBtn label="Back" onPress={back}><ChevronLeft size={26} color={t.ink} /></IconBtn>} />
      <Blanket screen={`filters-${stage ?? "intro"}`} way={way}>
        {!stage ? (
          <Screen title="What kind of names do you like?" foot={<><Btn label="Choose my filters" onPress={() => go(stages[0], "fwd")} /><TextBtn label="Skip for now" onPress={onDone} /></>}>
            <Para>A few quick questions decide which names you&apos;ll see. Skip any you don&apos;t mind about.</Para>
            <Para>Nothing&apos;s fixed. You can change your filters at any time from the bar above the names.</Para>
          </Screen>
        ) : (
          <Screen title={ASK[stage][0]} foot={<><Btn disabled={busy || !!problem} label={busy ? "Saving…" : problem ?? (last ? "Start swiping" : "Next")} onPress={() => void advance(d)} /><TextBtn label="Skip this one" disabled={busy} onPress={skip} /></>}>
            <Para>{ASK[stage][1]}</Para>
            {ASK[stage][2]}
            <Err>{err}</Err>
          </Screen>
        )}
      </Blanket>
    </SkyPage>
  );
}
