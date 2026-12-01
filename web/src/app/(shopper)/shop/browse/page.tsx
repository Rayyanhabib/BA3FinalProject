import { redirect } from "next/navigation";

// Browse now lives on the home page. Old links keep working.
export default function BrowseRedirect() {
  redirect("/shop");
}
