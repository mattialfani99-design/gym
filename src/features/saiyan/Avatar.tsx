import { useEffect, useRef, useState } from "react";
import * as T from "three";
type Props = { profile?: any; large?: boolean; color?: string };
export default function Avatar({
  profile = {},
  large = false,
  color = "#b5ed83",
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = host.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.outputColorSpace = T.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(33, 1, 0.1, 100);
    camera.position.set(0, 1.65, 7.8);
    camera.lookAt(0, 1.5, 0);
    scene.add(new T.HemisphereLight("#e7ffed", "#263b35", 2.5));
    const light = new T.DirectionalLight("#ffffff", 3);
    light.position.set(3, 5, 4);
    scene.add(light);
    const rim = new T.PointLight(color, 15, 12);
    rim.position.set(-2, 2, -1);
    scene.add(rim);
    const root = new T.Group();
    scene.add(root);
    const skin = new T.MeshStandardMaterial({
      color: profile.skin ?? "#c98f67",
      roughness: 0.7,
    });
    const cloth = new T.MeshStandardMaterial({
      color: profile.outfit ?? "#d67b35",
      roughness: 0.85,
    });
    const dark = new T.MeshStandardMaterial({
      color: "#162c39",
      roughness: 0.7,
    });
    const hair = new T.MeshStandardMaterial({
      color: profile.hairColor ?? "#11181c",
      roughness: 0.75,
    });
    const eye = new T.MeshStandardMaterial({
      color: profile.eyes ?? "#233a2a",
    });
    const white = new T.MeshStandardMaterial({ color: "#faf6e9" });
    const width = 0.85 + (profile.build ?? 0.5) * 0.25;
    function mesh(
      g: T.BufferGeometry,
      m: T.Material,
      x: number,
      y: number,
      z: number,
      parent = root,
    ) {
      const a = new T.Mesh(g, m);
      a.position.set(x, y, z);
      parent.add(a);
      return a;
    }
    function ellipsoid(
      m: T.Material,
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      parent = root,
    ) {
      const a = mesh(new T.SphereGeometry(1, 20, 16), m, x, y, z, parent);
      a.scale.set(sx, sy, sz);
      return a;
    }
    // Original modular geometry: torso, independent limbs, head, facial pieces, five hair silhouettes.
    const body = new T.Group();
    body.scale.x = width;
    root.add(body);
    ellipsoid(cloth, 0, 1.88, 0, 0.49, 0.59, 0.26, body);
    ellipsoid(cloth, -0.22, 2.1, 0.08, 0.28, 0.25, 0.24, body);
    ellipsoid(cloth, 0.22, 2.1, 0.08, 0.28, 0.25, 0.24, body);
    mesh(new T.CylinderGeometry(0.37, 0.37, 0.15, 24), dark, 0, 1.42, 0, body);
    for (const side of [-1, 1]) {
      const arm = new T.Group();
      arm.position.set(side * 0.51, 2.2, 0);
      arm.rotation.z = side * 0.16;
      body.add(arm);
      ellipsoid(skin, 0, -0.12, 0, 0.19, 0.27, 0.19, arm);
      ellipsoid(skin, 0, -0.48, 0.01, 0.16, 0.27, 0.16, arm);
      mesh(
        new T.CylinderGeometry(0.164, 0.15, 0.18, 16),
        dark,
        0,
        -0.66,
        0.01,
        arm,
      );
      ellipsoid(skin, 0, -0.83, 0.03, 0.13, 0.16, 0.13, arm);
      ellipsoid(cloth, side * 0.24, 0.92, 0, 0.25, 0.48, 0.23);
      ellipsoid(cloth, side * 0.25, 0.55, 0, 0.21, 0.3, 0.2);
      mesh(
        new T.CylinderGeometry(0.18, 0.17, 0.35, 18),
        dark,
        side * 0.25,
        0.22,
        0.02,
      );
      ellipsoid(dark, side * 0.25, 0.08, 0.12, 0.19, 0.11, 0.31);
    }
    mesh(new T.CylinderGeometry(0.13, 0.16, 0.25, 20), skin, 0, 2.47, 0);
    const head = new T.Group();
    head.position.y = 2.79;
    root.add(head);
    ellipsoid(
      skin,
      0,
      0,
      0,
      profile.face === "Angolare" ? 0.235 : 0.25,
      0.33,
      0.23,
      head,
    );
    for (const side of [-1, 1]) {
      ellipsoid(skin, side * 0.25, -0.01, 0, 0.055, 0.095, 0.055, head);
      ellipsoid(white, side * 0.105, 0.015, 0.208, 0.073, 0.035, 0.025, head);
      ellipsoid(eye, side * 0.105, 0.015, 0.23, 0.025, 0.031, 0.009, head);
      const brow = mesh(
        new T.BoxGeometry(0.14, 0.025, 0.025),
        hair,
        side * 0.1,
        0.085,
        0.216,
        head,
      );
      brow.rotation.z = side * 0.13;
    }
    mesh(
      new T.ConeGeometry(0.035, 0.1, 4),
      skin,
      0,
      -0.055,
      0.248,
      head,
    ).rotation.x = Math.PI / 2;
    mesh(new T.BoxGeometry(0.09, 0.012, 0.014), dark, 0, -0.16, 0.215, head);
    if (profile.beard) ellipsoid(hair, 0, -0.23, 0.14, 0.16, 0.07, 0.07, head);
    if (profile.scar)
      mesh(
        new T.BoxGeometry(0.012, 0.13, 0.012),
        dark,
        0.15,
        -0.06,
        0.219,
        head,
      ).rotation.z = 0.3;
    const hairGroup = new T.Group();
    head.add(hairGroup);
    ellipsoid(hair, 0, 0.2, -0.01, 0.26, 0.18, 0.245, hairGroup);
    const style = Number(profile.hair ?? 0);
    const count = [7, 5, 9, 4, 11, 12][style] ?? 7;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const h =
        (style === 2 ? 0.62 : style === 3 ? 0.27 : 0.4) +
        0.09 * Math.sin(i * 3);
      const spike = mesh(
        new T.ConeGeometry(0.115, h, 5),
        hair,
        Math.cos(angle) * 0.18,
        0.32,
        Math.sin(angle) * 0.14,
        hairGroup,
      );
      spike.rotation.z = -Math.cos(angle) * 0.5;
      spike.rotation.x = Math.sin(angle) * 0.4;
    }
    if (profile.accessory) {
      const vis = new T.MeshStandardMaterial({
        color: "#70e9c2",
        transparent: true,
        opacity: 0.6,
        emissive: "#1f7057",
      });
      mesh(new T.BoxGeometry(0.2, 0.1, 0.04), vis, -0.105, 0.02, 0.26, head);
    }
    const stage = mesh(
      new T.CylinderGeometry(0.97, 1.08, 0.12, 64),
      new T.MeshStandardMaterial({
        color: "#283a32",
        metalness: 0.5,
        roughness: 0.5,
      }),
      0,
      -0.09,
      0,
      scene as unknown as T.Group,
    );
    const ring = mesh(
      new T.TorusGeometry(1.02, 0.012, 8, 90),
      new T.MeshBasicMaterial({ color }),
      0,
      -0.02,
      0,
      scene as unknown as T.Group,
    );
    ring.rotation.x = Math.PI / 2;
    const particles = new T.Group();
    scene.add(particles);
    for (let i = 0; i < 30; i++) {
      const p = mesh(
        new T.SphereGeometry(0.012, 4, 4),
        new T.MeshBasicMaterial({ color }),
        Math.sin(i * 8) * 1.1,
        (i / 30) * 3.5,
        Math.cos(i * 8) * 0.8,
        particles,
      );
      p.userData.speed = 0.002 + (i % 4) * 0.001;
    }
    root.rotation.y = -0.2;
    let dragging = false,
      lastX = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (dragging) {
        root.rotation.y += (e.clientX - lastX) * 0.013;
        lastX = e.clientX;
      }
    };
    const up = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    const resize = () => {
      const { width, height } = el.getBoundingClientRect();
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    let visible = true;
    const visibility = new IntersectionObserver(
      ([e]) => (visible = e.isIntersecting),
    );
    visibility.observe(el);
    let frame = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let previous = 0;
    function render(time: number) {
      frame = requestAnimationFrame(render);
      if (!visible || document.hidden || time - previous < 40) return;
      previous = time;
      if (!reduced) {
        for (const p of particles.children) {
          p.position.y += p.userData.speed;
          if (p.position.y > 3.5) p.position.y = 0;
        }
        root.position.y = Math.sin(time * 0.001) * 0.015;
      }
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(render);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [JSON.stringify(profile), color]);
  return (
    <div
      className={"avatar-stage " + (large ? "large" : "")}
      ref={host}
      role="img"
      aria-label="Personaggio tridimensionale originale, trascina per ruotare"
    >
      {failed && <p>WebGL non disponibile su questo dispositivo.</p>}
      <span className="rotate-hint">TRASCINA PER RUOTARE · 360°</span>
    </div>
  );
}
