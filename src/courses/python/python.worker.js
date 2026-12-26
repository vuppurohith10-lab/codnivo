// A fresh worker owns each run, including its filesystem and imported modules.
// Reuse the local Pi Lab CPython distribution without loading it for lessons.
async function runCPython(code, stdin) {
  const indexURL = new URL("/pi-lab/python/", self.location.origin).href;
  const { loadPyodide } = await import(/* @vite-ignore */ indexURL + "pyodide.mjs");
  const py = await loadPyodide({ indexURL, jsglobals: Object.create(null) });
  py.FS.mkdir("/workspace");
  py.FS.chdir("/workspace");
  py.FS.writeFile("main.py", code);
  py.globals.set("_stdin", stdin);
  self.postMessage({ ready: true });
  // Keep user text out of the wrapper. main.py gives tracebacks the actual
  // editor line numbers and keeps program globals separate from the runner.
  const report = py.runPython(String.raw`
import io, sys, json, pathlib, traceback, contextlib
class Console(io.StringIO):
    def write(self, text):
        space = 20000 - self.tell()
        if space > 0:
            super().write(text[:space])
            if len(text) > space:
                super().write("\n…[output truncated]")
        return len(text)

console = Console()
error, line = None, None
sys.stdin = io.StringIO(_stdin)
sys.argv = ["main.py"]
source = pathlib.Path("main.py").read_text()
with contextlib.redirect_stdout(console), contextlib.redirect_stderr(console):
    try:
        exec(compile(source, "main.py", "exec"), {"__name__": "__main__", "__file__": "main.py"})
    except BaseException as exc:
        if not isinstance(exc, SystemExit) or exc.code not in (None, 0):
            tb = exc.__traceback__.tb_next
            line = getattr(exc, "lineno", None)
            for frame, number in traceback.walk_tb(tb):
                if frame.f_code.co_filename == "main.py":
                    line = number
            error = "".join(traceback.format_exception(type(exc), exc, tb, limit=-6))[-4000:]
files = {}
for path in pathlib.Path("/workspace").iterdir():
    if len(files) >= 10:
        break
    if path.name != "main.py" and not path.is_symlink() and path.is_file():
        try:
            with path.open() as file:
                files[path.name] = file.read(8192)
        except (UnicodeError, OSError):
            pass
json.dumps({"output": console.getvalue().removesuffix("\n"), "error": error, "line": line, "files": files})
`);
  return JSON.parse(report);
}

self.onmessage = async ({ data: { code, stdin, preview } }) => {
  try {
    if (preview) {
      const { runPython } = await import("./python-sim.js");
      self.postMessage({ ready: true });
      self.postMessage({ result: runPython(code, stdin) });
    } else {
      self.postMessage({ result: await runCPython(code, stdin) });
    }
  } catch (error) {
    self.postMessage({ result: { error: "Python could not finish this run. " + String(error.message).slice(0, 240) } });
  }
};
