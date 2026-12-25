import { Redirect } from "expo-router";

// The Post tab opens the compose modal (see the tab listener); this route only exists for the tab slot.
export default function CreateTab() {
  return <Redirect href="/" />;
}
