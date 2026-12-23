import { createCompiler } from "@live-codes/clang-wasm";
let compiler;
onmessage = async ({ data: { code, input, tests } }) => {
  try {
    compiler ??= await createCompiler("c", {
      std: "gnu17",
      baseUrl: new URL("/clang/", location.href),
    });
    const results = [];
    for (const sample of tests ?? [input]) {
      postMessage({ ready: true });
      const { errors, stdout, output, exitCode } = await compiler.run(
        code,
        (sample ?? "") + "\n",
      );
      if (errors?.length) {
        postMessage({ result: errors.join("\n") });
        return;
      }
      if (!tests) {
        postMessage({
          ok: exitCode === 0,
          result: output + "\nProcess exited with code " + exitCode,
        });
        return;
      }
      results.push({
        ok: exitCode === 0,
        output: exitCode === 0 ? stdout : output + "\nExit code " + exitCode,
      });
    }
    postMessage({ results });
  } catch (e) {
    postMessage({ result: e?.message || String(e) });
  }
};
