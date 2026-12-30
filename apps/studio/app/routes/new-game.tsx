import { api } from "@hiii/ui/client";
import { Field, Problem } from "@hiii/ui/form";
import { useAction } from "@hiii/ui/hooks";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Private } from "@/components/head";
import { Journey } from "@/components/journey";
import { DropZone, uploadVersion } from "@/components/upload";

/** "my-cool_game v2.zip" becomes "My cool game v2". */
const titleFrom = (file: string) => {
  const words = file.replace(/\.zip$/i, "").replace(/[-_.]+/g, " ").trim().slice(0, 50);
  return words.slice(0, 1).toUpperCase() + words.slice(1);
};

export default function NewGamePage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [part, setPart] = useState(0);
  const { busy, error, run } = useAction();
  const created = useRef<string>(undefined);
  return (
    <div className="mx-auto max-w-2xl">
      <Private title="New game" />
      <Journey at={2} />
      <h1 className="poster studio-title">New game</h1>
      <p className="mt-4 text-lg text-soft">A name and a ZIP are enough to start. Only you can see it until a person has reviewed it. No game yet? <Link to="/docs/start" className="font-semibold text-text underline underline-offset-4">Start with our example</Link>.</p>
      <form className="panel pop-in mt-6 space-y-5 sm:p-8" onSubmit={(event) => {
        event.preventDefault();
        void run(async () => {
          // After a failed upload the game already exists, so a second try only sends the file again.
          created.current ??= (await api<{ id: string }>("/v1/studio/games", { body: { title } })).id;
          if (file) await uploadVersion(created.current, file, "", setPart);
          navigate(`/games/${created.current}`);
        });
      }}>
        <DropZone file={file} busy={busy} part={part} onFile={(next) => { setFile(next); if (next && !title) setTitle(titleFrom(next.name)); }} />
        <Field label="Title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} readOnly={created.current !== undefined} minLength={2} maxLength={50} required hint="Also becomes the address of your game, which stays the same later" />
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary btn-large w-full" disabled={busy}>{busy ? "One moment" : file ? "Create and upload" : "Create without a ZIP for now"}</button>
      </form>
    </div>
  );
}
