import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Cpu, CodeXml, Terminal, Layers, Sparkles, ShieldCheck } from "lucide-react";

const TRACKS = [
  { icon: Terminal, label: "C17 + Clang WASM", tone: "blue" },
  { icon: CodeXml, label: "Python 3 + PyQt5", tone: "amber" },
  { icon: Cpu, label: "Arduino Uno R3", tone: "cyan" },
  { icon: Cpu, label: "ESP32 Wi-Fi & IoT", tone: "violet" },
  { icon: Cpu, label: "Pi Pico RP2040", tone: "emerald" },
  { icon: Layers, label: "Raspberry Pi 4 + Vision", tone: "rose" },
];

// Lightweight Three.js orbital hardware lattice with WebGL fallback & reduced-motion support.
export function AuthBackdrop3D() {
  const hostRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const host = hostRef.current;
    if (!host) return;
    let raf = 0;
    let disposed = false;
    let cleanup = null;

    import("three")
      .then((THREE) => {
        if (disposed || !hostRef.current) return;
        let renderer;
        try {
          renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
        } catch {
          return;
        }
        const width = host.clientWidth || window.innerWidth;
        const height = host.clientHeight || window.innerHeight;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(width, height);
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
        camera.position.z = 9;

        const group = new THREE.Group();
        scene.add(group);

        // Glowing central wireframe icosahedron + orbital silicon rings
        const coreGeo = new THREE.IcosahedronGeometry(1.7, 1);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x2563eb,
          metalness: 0.55,
          roughness: 0.25,
          wireframe: true,
          transparent: true,
          opacity: 0.38,
        });
        const core = new THREE.Mesh(coreGeo, coreMat);
        group.add(core);

        const ringPalette = [0x0047ff, 0x0ea5e9, 0xf59e0b, 0x10b981];
        const rings = ringPalette.map((color, i) => {
          const geo = new THREE.TorusGeometry(2.5 + i * 0.65, 0.028, 12, 84);
          const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42 - i * 0.06 });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.rotation.set(0.55 + i * 0.4, i * 0.7, 0);
          group.add(mesh);
          return mesh;
        });

        // Floating nodes representing I2C/SPI/GPIO hardware pins
        const nodeGeo = new THREE.SphereGeometry(0.085, 14, 14);
        const nodes = Array.from({ length: 18 }, (_, i) => {
          const mat = new THREE.MeshBasicMaterial({ color: ringPalette[i % ringPalette.length] });
          const m = new THREE.Mesh(nodeGeo, mat);
          const r = 2.6 + (i % 4) * 0.6;
          const a = (i / 18) * Math.PI * 2;
          m.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * 1.9, Math.sin(a) * r * 0.65);
          group.add(m);
          return m;
        });

        const lightA = new THREE.DirectionalLight(0xffffff, 1.4);
        lightA.position.set(4, 5, 6);
        scene.add(lightA, new THREE.AmbientLight(0x93c5fd, 0.9));

        const pointer = { x: 0, y: 0 };
        const onMove = (e) => {
          pointer.x = (e.clientX / window.innerWidth - 0.5) * 0.7;
          pointer.y = (e.clientY / window.innerHeight - 0.5) * 0.5;
        };
        const onResize = () => {
          const w = host.clientWidth || window.innerWidth;
          const h = host.clientHeight || window.innerHeight;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("resize", onResize);

        const clock = new THREE.Clock();
        const render = () => {
          if (disposed) return;
          raf = requestAnimationFrame(render);
          if (document.hidden) return;
          const t = clock.getElapsedTime();
          core.rotation.y = t * 0.16;
          core.rotation.x = t * 0.08;
          rings.forEach((ring, i) => {
            ring.rotation.z = t * (0.09 + i * 0.03) * (i % 2 ? -1 : 1);
          });
          nodes.forEach((n, i) => {
            n.position.y += Math.sin(t * 1.2 + i) * 0.0022;
          });
          group.rotation.y += (pointer.x - group.rotation.y) * 0.035;
          group.rotation.x += (pointer.y - group.rotation.x) * 0.035;
          renderer.render(scene, camera);
        };
        render();

        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("resize", onResize);
          coreGeo.dispose();
          coreMat.dispose();
          nodeGeo.dispose();
          rings.forEach((r) => { r.geometry.dispose(); r.material.dispose(); });
          nodes.forEach((n) => n.material.dispose());
          renderer.dispose();
          renderer.domElement.remove();
        };
      })
      .catch(() => {});

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, []);

  return <div ref={hostRef} className="authCanvas3d" aria-hidden="true" />;
}

export function AuthHeroShowcase() {
  return (
    <motion.div
      className="authShowcase"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
    >
      <div className="authEyebrow">
        <Sparkles aria-hidden="true" />
        Interactive Embedded &amp; Software Studio
      </div>
      <h2>
        Code, wire, and simulate <span>6 full tracks</span> in your browser.
      </h2>
      <p>
        From C17 pointers and Python PyQt5 apps to 3D Arduino Uno, ESP32, Pi Pico,
        and Raspberry Pi 4 labs with SPI, I²C, TFT LCDs, and AI Vision.
      </p>
      <div className="authTrackPills" role="list" aria-label="Included learning tracks">
        {TRACKS.map(({ icon: Icon, label, tone }, i) => (
          <motion.span
            key={label}
            role="listitem"
            className={"authPill " + tone}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.06 * i, type: "spring", stiffness: 320, damping: 24 }}
          >
            <Icon aria-hidden="true" />
            {label}
          </motion.span>
        ))}
      </div>
      <div className="authTrustRow">
        <span><ShieldCheck aria-hidden="true" /> AES-256-GCM encrypted progress</span>
        <span>Zero install · Free guest mode</span>
      </div>
    </motion.div>
  );
}
