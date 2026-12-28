// Poll in the existing render loop. A circuit can be replaced or disposed
// mid-compile, so only inspect programs still owned by this renderer.
export function shaderWarmup(renderer) {
  const gl = renderer.getContext();
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let deadline = 0;
  return {
    start(scene, camera) {
      if (!parallel || gl.isContextLost()) return;
      renderer.compile(scene, camera);
      deadline = performance.now() + 2000;
    },
    waiting() {
      // Fall back to a normal first draw if a driver never reports completion.
      if (!deadline || performance.now() > deadline || gl.isContextLost())
        return false;
      const pending = renderer.info.programs.some(
        ({ program }) =>
          program &&
          !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
      );
      if (!pending) deadline = 0;
      return pending;
    },
  };
}
