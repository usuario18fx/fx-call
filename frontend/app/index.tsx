import { Redirect } from "expo-router";

import { useAuth } from "@/src/auth";
import { Loading } from "@/src/components/ui";

export default function Index() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading label="Securing session" />;
  return <Redirect href={!user ? "/auth/login" : user.profile_completed === false ? { pathname: "/(tabs)/account", params: { welcome: "1" } } : "/(tabs)/room"} />;
}
