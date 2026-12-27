import { Nursery, Para } from "~/components/Blanket";
import { Tip } from "~/components/ui";
import SignInButtons from "./SignInButtons";

/** Shown by the start screen, not a route: a redirect made while signing out gets lost. */
export default function Login() {
  return (
    <Nursery names={["Seren", "Ruairí", "Saoirse"]} title="Find the name you both love" foot={<><SignInButtons /><Tip style={{ textAlign: "center" }}>Then invite your partner, or accept their invite.</Tip></>}>
      <Para>Swipe through thousands of baby names, each on your own phone. When you both swipe right, it&apos;s a match.</Para>
    </Nursery>
  );
}
