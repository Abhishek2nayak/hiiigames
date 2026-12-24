import { Pals } from "@hiii/ui/toys";
import { Link } from "react-router";
import { Head } from "./head";
import { Picture } from "./picture";

export function NotFound() {
  return (
    <div className="flex flex-col items-center px-4 pt-14 text-center">
      <Head title="Page not found" hidden />
      <Picture name="lost" className="h-52 w-80"><Pals faces={["oops", "wow", "oops"]} className="h-48" /></Picture>
      <h1 className="mt-6 text-4xl">This page isn't here</h1>
      <p className="mt-2 text-soft">Gutter ball. The link may be old, or the game was removed.</p>
      <Link to="/" className="btn btn-primary btn-large mt-6">See all games</Link>
    </div>
  );
}
