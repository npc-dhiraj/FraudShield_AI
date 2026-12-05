import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

const COLOR_IDLE_ACCENT = new THREE.Color("#FF6B1A");
const COLOR_IDLE_BODY = new THREE.Color("#4f665c");
const COLOR_LOW = new THREE.Color("#1FB87A");
const COLOR_MEDIUM = new THREE.Color("#F08A3C");
const COLOR_HIGH = new THREE.Color("#D9656A");
const COLOR_OBSIDIAN = new THREE.Color("#131a17");

function getContinuousRiskColor(riskScore, target) {
  if (typeof riskScore !== "number" || !Number.isFinite(riskScore)) {
    return target.copy(COLOR_IDLE_ACCENT);
  }
  const s = Math.max(0, Math.min(100, riskScore));
  // Matches app thresholds: Low 0-34, Medium 35-69, High 70-100 with smooth blending
  if (s <= 25) {
    return target.copy(COLOR_LOW);
  }
  if (s <= 50) {
    const t = (s - 25) / 25;
    return target.copy(COLOR_LOW).lerp(COLOR_MEDIUM, t);
  }
  if (s <= 78) {
    const t = (s - 50) / 28;
    return target.copy(COLOR_MEDIUM).lerp(COLOR_HIGH, t);
  }
  return target.copy(COLOR_HIGH);
}

function getEffectiveLevel(riskScore, riskLevel) {
  if (typeof riskScore !== "number" || !Number.isFinite(riskScore)) return "Idle";
  if (riskLevel === "Low" || riskLevel === "Medium" || riskLevel === "High") return riskLevel;
  if (riskScore >= 70) return "High";
  if (riskScore >= 35) return "Medium";
  return "Low";
}

function isWebGLSupported() {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function createShieldPath(scale = 1) {
  const shape = new THREE.Shape();
  const w = 1.05 * scale;
  const topY = 1.15 * scale;
  const shoulderY = 0.88 * scale;
  const midY = 0.05 * scale;
  const tipY = -1.28 * scale;

  shape.moveTo(0, topY);
  shape.lineTo(w * 0.82, shoulderY);
  shape.quadraticCurveTo(w, shoulderY * 0.9, w * 0.96, midY);
  shape.bezierCurveTo(w * 0.9, -0.62 * scale, w * 0.42, -1.04 * scale, 0, tipY);
  shape.bezierCurveTo(-w * 0.42, -1.04 * scale, -w * 0.9, -0.62 * scale, -w * 0.96, midY);
  shape.quadraticCurveTo(-w, shoulderY * 0.9, -w * 0.82, shoulderY);
  shape.closePath();
  return shape;
}

function createShieldOutlineGeometry() {
  const outer = createShieldPath(0.89);
  const innerHole = createShieldPath(0.77);
  outer.holes.push(innerHole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10
  });
  geo.center();
  return geo;
}

function createCheckEmblemGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0.02);
  s.lineTo(-0.22, 0.14);
  s.lineTo(-0.06, -0.04);
  s.lineTo(0.28, 0.34);
  s.lineTo(0.4, 0.22);
  s.lineTo(-0.06, -0.28);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 4
  });
  geo.center();
  return geo;
}

class ShieldErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function ShieldScene({ riskScore, riskLevel, analysisKey, pointerRef, reducedMotion }) {
  const groupRef = useRef(null);
  const bodyMatRef = useRef(null);
  const rimOutlineMatRef = useRef(null);
  const emblemMatRef = useRef(null);
  const haloMatRef = useRef(null);
  const rimLightRef = useRef(null);
  const particlesRef = useRef(null);

  const { invalidate } = useThree();

  const currentColor = useRef(new THREE.Color(COLOR_IDLE_ACCENT));
  const targetColor = useRef(new THREE.Color(COLOR_IDLE_ACCENT));
  const bodyTintTarget = useRef(new THREE.Color(COLOR_OBSIDIAN));
  const pulseTimer = useRef(0);
  const prevKey = useRef(analysisKey);

  const effectiveLevel = getEffectiveLevel(riskScore, riskLevel);

  // Procedural geometries created once & disposed on unmount
  const geometries = useMemo(() => {
    const bodyShape = createShieldPath(1);
    const shieldBody = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.055,
      bevelSegments: 2,
      curveSegments: 10
    });
    shieldBody.center();

    const shieldOutline = createShieldOutlineGeometry();
    const emblem = createCheckEmblemGeometry();
    const haloRing = new THREE.RingGeometry(1.36, 1.56, 36);
    const particleGeo = new THREE.OctahedronGeometry(0.036, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: "#FF6B1A",
      emissive: "#FF6B1A",
      emissiveIntensity: 1.4,
      roughness: 0.3
    });

    return { shieldBody, shieldOutline, emblem, haloRing, particleGeo, particleMat };
  }, []);

  const particleSeeds = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        angle: (i / 16) * Math.PI * 2,
        radius: 1.48 + (i % 3) * 0.2,
        yOffset: ((i % 5) - 2) * 0.24,
        speed: 0.28 + (i % 4) * 0.09,
        phase: i * 1.17
      })),
    []
  );

  useEffect(() => {
    return () => {
      geometries.shieldBody.dispose();
      geometries.shieldOutline.dispose();
      geometries.emblem.dispose();
      geometries.haloRing.dispose();
      geometries.particleGeo.dispose();
      geometries.particleMat.dispose();
    };
  }, [geometries]);

  useEffect(() => {
    getContinuousRiskColor(riskScore, targetColor.current);
    if (prevKey.current !== analysisKey && analysisKey) {
      pulseTimer.current = 0.6;
      prevKey.current = analysisKey;
    }
    if (reducedMotion) {
      currentColor.current.copy(targetColor.current);
      invalidate();
    }
  }, [riskScore, analysisKey, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Smooth color lerp (~0.8s settle)
    const lerpAlpha = reducedMotion ? 1 : 1 - Math.exp(-4.2 * dt);
    currentColor.current.lerp(targetColor.current, lerpAlpha);

    const isIdle = effectiveLevel === "Idle";
    const baseHue = isIdle ? COLOR_IDLE_BODY : currentColor.current;
    bodyTintTarget.current.copy(COLOR_OBSIDIAN).lerp(baseHue, isIdle ? 0.26 : 0.2);

    if (bodyMatRef.current) {
      bodyMatRef.current.color.copy(bodyTintTarget.current);
    }
    if (rimOutlineMatRef.current) {
      rimOutlineMatRef.current.color.copy(currentColor.current);
      rimOutlineMatRef.current.emissive.copy(currentColor.current);
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.copy(currentColor.current);
    }

    // Glow intensity & tasteful risk behavior
    let glow = 1.15;
    if (!reducedMotion) {
      if (effectiveLevel === "Idle" || effectiveLevel === "Low") {
        glow = 1.05 + Math.sin(t * 1.6) * 0.22;
      } else if (effectiveLevel === "Medium") {
        glow = 1.25 + Math.sin(t * 3.1) * 0.42;
      } else {
        // High risk: subtle flicker
        const flicker = Math.sin(t * 17.0) * 0.2 + Math.sin(t * 7.3) * 0.25;
        glow = 1.45 + Math.max(-0.45, flicker);
      }
    }

    if (emissiveIsActive(emblemMatRef.current)) {
      emblemMatRef.current.color.copy(currentColor.current);
      emblemMatRef.current.emissive.copy(currentColor.current);
      emblemMatRef.current.emissiveIntensity = glow;
    }

    if (haloMatRef.current) {
      haloMatRef.current.color.copy(currentColor.current);
      haloMatRef.current.opacity = reducedMotion ? 0.24 : 0.18 + (glow - 1.0) * 0.14;
    }

    if (groupRef.current) {
      if (reducedMotion) {
        groupRef.current.rotation.set(0, 0, 0);
        groupRef.current.position.set(0, 0, 0);
        groupRef.current.scale.setScalar(1);
      } else {
        // Sway speed by risk level (±20° ~ ±0.35 rad)
        const swaySpeed = effectiveLevel === "Medium" ? 0.85 : effectiveLevel === "High" ? 1.05 : 0.55;
        const baseY = Math.sin(t * swaySpeed) * 0.34;
        const pointerTiltY = pointerRef.current.x * 0.14;
        const pointerTiltX = -pointerRef.current.y * 0.11;

        let glitchX = 0;
        let glitchY = 0;
        let glitchRotZ = 0;
        if (effectiveLevel === "High") {
          const cycle = t % 3.4;
          if (cycle < 0.18) {
            glitchX = Math.sin(t * 68) * 0.032;
            glitchY = Math.cos(t * 54) * 0.018;
            glitchRotZ = Math.sin(t * 45) * 0.035;
          }
        }

        groupRef.current.rotation.y = THREE.MathUtils.lerp(
          groupRef.current.rotation.y,
          baseY + pointerTiltY,
          0.1
        );
        groupRef.current.rotation.x = THREE.MathUtils.lerp(
          groupRef.current.rotation.x,
          pointerTiltX,
          0.1
        );
        groupRef.current.rotation.z = glitchRotZ;
        groupRef.current.position.set(glitchX, Math.sin(t * 1.1) * 0.04 + glitchY, 0);

        // 0.6s new-analysis scale pulse
        if (pulseTimer.current > 0) {
          pulseTimer.current = Math.max(0, pulseTimer.current - dt);
          const p = 1 - pulseTimer.current / 0.6;
          const pulseScale = 1 + Math.sin(p * Math.PI) * 0.13;
          groupRef.current.scale.setScalar(pulseScale);
        } else {
          groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, 1, 0.15));
        }
      }
    }

    // Particles orbit
    if (particlesRef.current && !reducedMotion) {
      geometries.particleMat.color.copy(currentColor.current);
      geometries.particleMat.emissive.copy(currentColor.current);
      const children = particlesRef.current.children;
      const speedMult = effectiveLevel === "High" ? 1.85 : effectiveLevel === "Medium" ? 1.25 : 0.78;
      for (let i = 0; i < children.length; i++) {
        const seed = particleSeeds[i];
        const mesh = children[i];
        const ang = seed.angle + t * seed.speed * speedMult;
        const jitter = effectiveLevel === "High" ? Math.sin(t * 14 + seed.phase) * 0.05 : 0;
        mesh.position.set(
          Math.cos(ang) * seed.radius + jitter,
          seed.yOffset + Math.sin(t * 1.5 + seed.phase) * 0.08 + jitter,
          Math.sin(ang) * 0.45 - 0.15
        );
        mesh.rotation.y = t * 0.8 + seed.phase;
      }
    }
  });

  return (
    <>
      <directionalLight position={[2.8, 3.6, 4.5]} intensity={2.2} color="#fff7ed" />
      <pointLight ref={rimLightRef} position={[-2.6, 1.2, -2.0]} intensity={5.5} distance={9} />
      <ambientLight intensity={0.35} />

      <Environment resolution={64}>
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#ffffff"
          position={[0, 3, 2]}
          scale={[5, 1.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#d8efe3"
          position={[-3, -1, 2]}
          scale={[3, 2, 1]}
        />
      </Environment>

      <group ref={groupRef}>
        {/* Glossy Low-Poly Shield Body */}
        <mesh geometry={geometries.shieldBody} position={[0, 0, -0.02]}>
          <meshPhysicalMaterial
            ref={bodyMatRef}
            color="#1b2420"
            metalness={0.62}
            roughness={0.24}
            clearcoat={0.92}
            clearcoatRoughness={0.16}
            flatShading
          />
        </mesh>

        {/* Raised Inner Outline */}
        <mesh geometry={geometries.shieldOutline} position={[0, 0, 0.145]}>
          <meshStandardMaterial
            ref={rimOutlineMatRef}
            color="#FF6B1A"
            emissive="#FF6B1A"
            emissiveIntensity={0.65}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>

        {/* Glowing Center Check Emblem */}
        <mesh geometry={geometries.emblem} position={[0.01, 0.02, 0.18]}>
          <meshStandardMaterial
            ref={emblemMatRef}
            color="#FF6B1A"
            emissive="#FF6B1A"
            emissiveIntensity={1.25}
            roughness={0.25}
          />
        </mesh>

        {/* Soft Glowing Halo Behind Shield */}
        <mesh geometry={geometries.haloRing} position={[0, -0.05, -0.35]}>
          <meshBasicMaterial
            ref={haloMatRef}
            color="#FF6B1A"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {!reducedMotion && (
        <group ref={particlesRef}>
          {particleSeeds.map((seed, idx) => (
            <mesh key={idx} geometry={geometries.particleGeo} material={geometries.particleMat} />
          ))}
        </group>
      )}
    </>
  );
}

function emissiveIsActive(mat) {
  return Boolean(mat && mat.emissive);
}

export default function RiskShield3D({ riskScore, riskLevel, analysisKey }) {
  const containerRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [webglOk] = useState(() => isWebGLSupported());
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(() =>
    typeof document === "undefined" ? true : !document.hidden
  );
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabActive(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handlePointerMove = (e) => {
    if (e.pointerType === "touch" || reducedMotion) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerRef.current.x = Math.max(-1, Math.min(1, nx));
    pointerRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  const hasScore = typeof riskScore === "number" && Number.isFinite(riskScore);
  const effectiveLevel = getEffectiveLevel(riskScore, riskLevel);
  const srStatus = hasScore
    ? `Risk ${Math.round(riskScore)} out of 100, ${effectiveLevel} risk.`
    : "No scan analyzed yet. Shield status idle.";

  if (!webglOk) {
    return <span className="sr-only">{srStatus}</span>;
  }

  const shouldAnimate = !reducedMotion && isVisible && isTabActive;

  return (
    <ShieldErrorBoundary>
      <div
        ref={containerRef}
        className="risk-shield-3d-wrap"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="risk-shield-3d-canvas" aria-hidden="true">
          <Canvas
            dpr={[1, 1.5]}
            frameloop={shouldAnimate ? "always" : "demand"}
            camera={{ position: [0, 0, 4.15], fov: 38 }}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          >
            <ShieldScene
              riskScore={riskScore}
              riskLevel={riskLevel}
              analysisKey={analysisKey}
              pointerRef={pointerRef}
              reducedMotion={reducedMotion}
            />
          </Canvas>
        </div>

        <div className={`risk-shield-caption risk-caption-${effectiveLevel.toLowerCase()}`}>
          {hasScore ? `Risk ${Math.round(riskScore)} / 100 · ${effectiveLevel}` : "Shield · Idle"}
        </div>

        <span className="sr-only" aria-live="polite">
          {srStatus}
        </span>
      </div>
    </ShieldErrorBoundary>
  );
}
