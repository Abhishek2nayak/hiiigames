import { Code } from "@/components/code";
import { C, Doc, Note } from "@/components/docs";

export default function EnginesPage() {
  return (
    <Doc id="engines">
      <p>Every engine that exports to the web works, with two rules: the build may not need browser threads, and it may not install a service worker. The names of menus can differ a little between versions.</p>
      <nav aria-label="Engines" className="mt-5 flex flex-wrap gap-2">{[["unity", "Unity"], ["godot", "Godot"], ["phaser", "Phaser and other JavaScript"], ["construct", "Construct"], ["gamemaker", "GameMaker"]].map(([id, name]) => <a key={id} href={`#${id}`} className="btn btn-small no-underline!">{name}</a>)}</nav>

      <h2 id="unity">Unity</h2>
      <ul>
        <li>Build for <strong>Web</strong> (called WebGL in older versions), and zip the folder that has <C>index.html</C> in it.</li>
        <li>In Player Settings, Publishing Settings: Compression Format <strong>Brotli</strong> or <strong>Gzip</strong>, and Decompression Fallback <strong>off</strong>. We send the right headers for both, so the browser unpacks them itself.</li>
        <li>Leave native multithreading <strong>off</strong>.</li>
        <li>A smaller build loads faster: strip engine code, use compressed textures and audio, and leave out packages you do not use.</li>
      </ul>
      <p>Add the script tag to the <C>index.html</C> of your WebGL template. Then call it through a small plugin:</p>
      <div className="mt-4"><Code title="Assets/Plugins/WebGL/hiii.jslib">{`
mergeInto(LibraryManager.library, {
  HiiiInit: function () { if (window.Hiii) Hiii.init(); },
  HiiiStart: function () { if (window.Hiii) Hiii.gameplayStart(); },
  HiiiStop: function () { if (window.Hiii) Hiii.gameplayStop(); },
  HiiiSave: function (key, json) {
    if (window.Hiii) Hiii.storage.set(UTF8ToString(key), JSON.parse(UTF8ToString(json)));
  },
});
`}</Code></div>
      <div className="mt-4"><Code title="Hiii.cs">{`
using System.Runtime.InteropServices;

public static class HiiiGames {
#if UNITY_WEBGL && !UNITY_EDITOR
  [DllImport("__Internal")] public static extern void HiiiInit();
  [DllImport("__Internal")] public static extern void HiiiStart();
  [DllImport("__Internal")] public static extern void HiiiStop();
  [DllImport("__Internal")] public static extern void HiiiSave(string key, string json);
#else
  public static void HiiiInit() {}
  public static void HiiiStart() {}
  public static void HiiiStop() {}
  public static void HiiiSave(string key, string json) {}
#endif
}
`}</Code></div>

      <h2 id="godot">Godot</h2>
      <ul>
        <li>Use the <strong>Web</strong> export and name the file <C>index.html</C>.</li>
        <li>Turn <strong>Thread Support</strong> off. Godot 4.3 was the first version 4 that can export without threads.</li>
        <li>Turn <strong>Progressive Web App</strong> off, because it installs a service worker.</li>
        <li>Projects in C# cannot be exported to the web in every version of Godot 4. GDScript always works.</li>
      </ul>
      <p>Put the script tag into <strong>Head Include</strong> of the export settings, and call it from GDScript:</p>
      <div className="mt-4"><Code title="hiii.gd">{`
extends Node

func call_hiii(code: String) -> void:
    if OS.has_feature("web"):
        JavaScriptBridge.eval("window.Hiii && Hiii." + code)

func _ready() -> void:
    call_hiii("init()")

func round_started() -> void:
    call_hiii("gameplayStart()")

func round_over(best: int) -> void:
    call_hiii("gameplayStop()")
    call_hiii("storage.set('best', %d)" % best)
`}</Code></div>

      <h2 id="phaser">Phaser and other JavaScript</h2>
      <p>Phaser, PixiJS, Three.js, PlayCanvas, Babylon.js or no engine at all: upload the finished build, not the source folder. Addresses have to be relative, because your game does not live at the top of our site.</p>
      <div className="mt-4"><Code title="vite.config.js">{`
export default {
  base: "./",                              // assets/game.js and not /assets/game.js
  build: { sourcemap: false },
};
`}</Code></div>
      <ul>
        <li>Put libraries and fonts into the build. Nothing loads from a CDN here.</li>
        <li>Call <C>Hiii.init()</C> after your loading scene, not at the start of it.</li>
      </ul>

      <h2 id="construct">Construct</h2>
      <ul>
        <li>Export as <strong>Web (HTML5)</strong>. The file you get is the ZIP to upload.</li>
        <li>Turn offline support off in the project's properties, because it uses a service worker.</li>
        <li>Add the script tag through a script file of the project, or in <C>index.html</C> after the export.</li>
        <li>Advanced minify makes code hard to read. Choose Simple, so that a reviewer can follow it.</li>
      </ul>

      <h2 id="gamemaker">GameMaker</h2>
      <ul>
        <li>Choose the <strong>HTML5</strong> target and create a ZIP package.</li>
        <li>Name the page <C>index.html</C> in the game options for HTML5.</li>
        <li>To call the SDK, add a JavaScript extension with a function for each call, or put your calls into a custom <C>index.html</C>.</li>
      </ul>
      <Note>Did a build that works on your computer fail here? The findings of the check say why in most cases. For everything else, open the browser's console while you play the preview.</Note>
    </Doc>
  );
}
