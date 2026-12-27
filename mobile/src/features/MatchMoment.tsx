import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown } from "react-native-reanimated";
import type { NameCard } from "@/lib/types";
import { Blanket, Sky, SkyPage } from "~/components/Blanket";
import { spin } from "~/components/CotMobile";
import { Btn, Serif, TextBtn, Txt } from "~/components/ui";
import { cheer, thud } from "~/lib/haptics";
import { R, useTheme } from "~/theme";
import { SpeakBtn, useNames } from "./Card";
import { localPop, popLine } from "./popularity";
import { BigStars, StarScale } from "./Stars";

/**
 * Both of them liked it: the cot mobile comes back with their two initials, and goes for a spin. Rating a name moves
 * on to the next. Matches made while the member was away are counted first, then shown one by one.
 */
export default function MatchMoment({ names, away, me, partner, partnerName, onSeen, onRate, onList, onClose }: {
  names: NameCard[];
  away: boolean;
  me: string;
  partner?: string | null;
  partnerName: string;
  onSeen: (ids: string[]) => void;
  onRate: (n: NameCard, stars: number) => void;
  onList: () => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const { geos, home } = useNames();
  const [at, setAt] = useState(away && names.length > 1 ? -1 : 0); // -1: the count, before the first name
  const [picked, setPicked] = useState(0);
  useEffect(() => spin(520), []);

  const n = at < 0 ? undefined : names[at];
  const id = n?.id;
  useEffect(() => {
    if (id) onSeen([id]);
  }, [id, onSeen]);

  const many = names.length > 1;
  const last = at === names.length - 1;
  const next = useCallback(() => {
    cheer();
    setPicked(0);
    setAt((i) => i + 1);
  }, []);
  // long enough to see the stars land
  useEffect(() => {
    if (!picked) return;
    const timer = setTimeout(last ? onClose : next, 750);
    return () => clearTimeout(timer);
  }, [picked, last, next, onClose]);

  const pop = n && localPop(n.popularity ?? [], geos, home, 1)[0];
  const heading = n ? n.name : `${names.length} new matches`;
  return (
    <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(260)} style={[StyleSheet.absoluteFill, { zIndex: 50 }]} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <SkyPage>
        <Sky me={me} partner={partner} />
        <Animated.View entering={SlideInDown.duration(520)} style={{ flexShrink: 1 }}>
          <Blanket screen={id ?? "count"}>
            <View style={{ paddingHorizontal: 22, paddingTop: 22, paddingBottom: 14, alignItems: "center" }}>
              <Txt weight="600" color={t.link}>{!n ? "While you were away" : many ? `Match ${at + 1} of ${names.length}` : "It's a match"}</Txt>
              <Serif cut="Display" size={n ? Math.min(76, 340 / (heading.length * 0.56)) : 40} align="center" numberOfLines={n ? 1 : 2} accessibilityRole="header" maxFontSizeMultiplier={1} style={{ marginTop: 4, marginBottom: 12 }}>{heading}</Serif>
              {n ? (
                <>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 }}>
                    {!!n.pron && <Txt size={19} weight="500">/ {n.pron} /</Txt>}
                    <SpeakBtn n={n} />
                  </View>
                  <Txt color={t.muted} align="center">{away && !many ? `You and ${partnerName} matched on this while you were away.` : `You and ${partnerName} both love this one.`}</Txt>
                  {!!(n.meaning || pop) && (
                    <View style={{ alignSelf: "stretch", backgroundColor: t.muslin, borderRadius: R.field, paddingHorizontal: 16, paddingVertical: 12, marginTop: 14 }}>
                      {!!n.meaning && <Txt size={15}>Means “{n.meaning}”</Txt>}
                      {pop && <Txt size={15}>{popLine(pop, geos)}</Txt>}
                    </View>
                  )}
                </>
              ) : (
                <Txt color={t.muted} align="center">There are more names you and {partnerName} both love.</Txt>
              )}
            </View>
            <View style={{ paddingHorizontal: 22, alignItems: "center", gap: 6 }}>
              {n ? (
                <>
                  <BigStars
                    on="blanket"
                    value={picked}
                    name={n.name}
                    onPick={(k) => {
                      thud(k >= 4);
                      setPicked(k);
                      onRate(n, k);
                    }}
                  />
                  <StarScale />
                  <TextBtn label={!last ? "Skip for now" : away ? "Done" : "Keep swiping"} disabled={!!picked} onPress={last ? onClose : next} />
                </>
              ) : (
                <>
                  <Btn label="Go through them" onPress={next} style={{ alignSelf: "stretch" }} />
                  <TextBtn label="See them all in a list" onPress={onList} />
                </>
              )}
            </View>
          </Blanket>
        </Animated.View>
      </SkyPage>
    </Animated.View>
  );
}
