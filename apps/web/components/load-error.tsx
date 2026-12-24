import { Pals } from "@hiii/ui/toys";
import { Head } from "./head";

export function LoadError() {
  return (
    <div className="mx-auto max-w-md px-4 pt-14 text-center">
      <Head title="Something went wrong" hidden />
      <Pals faces={["oops", "oops", "wow"]} className="mx-auto mb-6 h-44" />
      <h1 className="text-4xl">This page did not load</h1>
      <p className="mt-2 text-soft">Something went wrong on our side. Try again in a moment.</p>
      <button type="button" className="btn btn-primary btn-large mt-6" onClick={() => location.reload()}>Try again</button>
    </div>
  );
}
